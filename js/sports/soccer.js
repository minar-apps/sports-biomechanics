/**
 * Soccer biomechanics analysis engine — Instep Power Drive, Curled / Finesse Shot,
 * Dead-Ball Free Kick, Side-Foot Pass, and First-Touch Cushion.
 * Uses 3D worldLandmarks when available + aspect-ratio-corrected 2D fallback
 * and in-frame boundary guards.
 * Zero external dependencies.
 */

import {
  LANDMARKS,
  calcJointAngle,
  calcSegmentTiltFromVertical,
  calcSegmentTiltFromHorizontal,
  scaleLandmarksForAspect,
  midpoint,
  isVisible,
  isInFrame,
  clamp,
  SportRegistry,
} from '../biomechanics-core.js';

const STATUS_SEVERITY = { unknown: 0, good: 1, watch: 2, fix: 3 };

function mergeStatus(a, b) {
  if (!a) return b;
  return (STATUS_SEVERITY[b] || 0) > (STATUS_SEVERITY[a] || 0) ? b : a;
}

function getPt(landmarks, idx, rawLandmarks = null) {
  if (!Array.isArray(landmarks)) return null;
  const pt = landmarks[idx];
  const rawPt = Array.isArray(rawLandmarks) ? rawLandmarks[idx] : pt;
  return isInFrame(rawPt) && isVisible(pt) ? pt : null;
}

function getSoccerIndices(handedness) {
  const isRight = handedness !== 'left';
  if (isRight) {
    return {
      kickHip: LANDMARKS.RIGHT_HIP,
      kickKnee: LANDMARKS.RIGHT_KNEE,
      kickAnkle: LANDMARKS.RIGHT_ANKLE,
      kickFoot: LANDMARKS.RIGHT_FOOT_INDEX,
      plantHip: LANDMARKS.LEFT_HIP,
      plantKnee: LANDMARKS.LEFT_KNEE,
      plantAnkle: LANDMARKS.LEFT_ANKLE,
      balShoulder: LANDMARKS.LEFT_SHOULDER,
      balElbow: LANDMARKS.LEFT_ELBOW,
      balWrist: LANDMARKS.LEFT_WRIST,
      kickShoulder: LANDMARKS.RIGHT_SHOULDER,
      kickWrist: LANDMARKS.RIGHT_WRIST,
    };
  }
  return {
    kickHip: LANDMARKS.LEFT_HIP,
    kickKnee: LANDMARKS.LEFT_KNEE,
    kickAnkle: LANDMARKS.LEFT_ANKLE,
    kickFoot: LANDMARKS.LEFT_FOOT_INDEX,
    plantHip: LANDMARKS.RIGHT_HIP,
    plantKnee: LANDMARKS.RIGHT_KNEE,
    plantAnkle: LANDMARKS.RIGHT_ANKLE,
    balShoulder: LANDMARKS.RIGHT_SHOULDER,
    balElbow: LANDMARKS.RIGHT_ELBOW,
    balWrist: LANDMARKS.RIGHT_WRIST,
    kickShoulder: LANDMARKS.LEFT_SHOULDER,
    kickWrist: LANDMARKS.LEFT_WRIST,
  };
}

function inferFacing(scaled, raw) {
  const nose = getPt(scaled, LANDMARKS.NOSE, raw);
  const le = getPt(scaled, LANDMARKS.LEFT_EAR, raw);
  const re = getPt(scaled, LANDMARKS.RIGHT_EAR, raw);
  if (nose && (le || re)) {
    const earX = le && re ? (le.x + re.x) * 0.5 : (le || re).x;
    if (Math.abs(nose.x - earX) > 0.008) return nose.x >= earX ? 1 : -1;
  }
  return 1;
}

function computeOverallScore(metrics) {
  let sum = 0;
  let count = 0;
  for (const m of metrics) {
    if (m.status === 'good') sum += 92;
    else if (m.status === 'watch') sum += 70;
    else if (m.status === 'fix') sum += 44;
    else continue;
    count += 1;
  }
  if (count === 0) return { overallScore: 0, overallStatus: 'unknown' };
  const overallScore = clamp(Math.round(sum / count), 0, 100);
  const hasFix = metrics.some((m) => m.status === 'fix');
  const hasWatch = metrics.some((m) => m.status === 'watch');
  const overallStatus = hasFix && overallScore < 82 ? 'fix' : hasFix || hasWatch || overallScore < 80 ? 'watch' : 'good';
  return { overallScore, overallStatus };
}

function analyzeShootingFrame(landmarks, options) {
  const {
    subMode = 'instep',
    handedness = 'right',
    history = [],
    aspectRatio = 1,
    worldLandmarks = null,
  } = options;
  const idx = getSoccerIndices(handedness);
  const isFinesse = subMode === 'finesse';
  const scaled = scaleLandmarksForAspect(landmarks, aspectRatio);
  const facing = inferFacing(scaled, landmarks);

  const kHip = getPt(scaled, idx.kickHip, landmarks);
  const kAnkle = getPt(scaled, idx.kickAnkle, landmarks);
  const pHip = getPt(scaled, idx.plantHip, landmarks);
  const pKnee = getPt(scaled, idx.plantKnee, landmarks);
  const bSh = getPt(scaled, idx.balShoulder, landmarks);
  const kSh = getPt(scaled, idx.kickShoulder, landmarks);
  const bWr = getPt(scaled, idx.balWrist, landmarks);

  const rawBSh = getPt(landmarks, idx.balShoulder, landmarks);
  const rawKSh = getPt(landmarks, idx.kickShoulder, landmarks);
  const rawPHip = getPt(landmarks, idx.plantHip, landmarks);
  const rawKHip = getPt(landmarks, idx.kickHip, landmarks);
  const rawShMid = rawBSh && rawKSh ? midpoint(rawBSh, rawKSh) : (rawBSh || rawKSh);
  const rawHipMid = rawPHip && rawKHip ? midpoint(rawPHip, rawKHip) : (rawPHip || rawKHip);

  const shMid = bSh && kSh ? midpoint(bSh, kSh) : (bSh || kSh);
  const hipMid = pHip && kHip ? midpoint(pHip, kHip) : (pHip || kHip);

  const plantKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.plantHip, idx.plantKnee, idx.plantAnkle);
  const kickKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.kickHip, idx.kickKnee, idx.kickAnkle);
  const plantKneeDeg = plantKneeRes.angle;
  const kickKneeDeg = kickKneeRes.angle;
  const has3D = plantKneeRes.source === '3D' || kickKneeRes.source === '3D';

  const signedTorsoLean = shMid && hipMid ? (calcSegmentTiltFromVertical(shMid, hipMid) || 0) * facing : 0;

  let phase = 'Approach';
  const ankleBehind = kAnkle && kHip ? (kAnkle.x - kHip.x) * facing < -0.04 : false;
  const ankleAhead = kAnkle && kHip ? (kAnkle.x - kHip.x) * facing > 0.05 : false;
  const sawContact = Array.isArray(history) && history.slice(-10).some((r) => r?.analysis?.phase === 'Contact');

  if (ankleAhead && Number.isFinite(kickKneeDeg) && kickKneeDeg >= 132) {
    phase = sawContact || (kAnkle && pKnee && kAnkle.y < pKnee.y + 0.02) ? 'Follow-Through' : 'Contact';
  } else if (ankleAhead) {
    phase = 'Contact';
  } else if (ankleBehind || (Number.isFinite(kickKneeDeg) && kickKneeDeg < 102)) {
    phase = 'Backswing';
  } else if (Number.isFinite(plantKneeDeg) && plantKneeDeg < 156) {
    phase = 'Plant';
  }

  const metrics = [];
  const jointStatuses = {};
  const guides = [];
  const recJoints = (js, st) => js.forEach((j) => { if (typeof j === 'number') jointStatuses[j] = mergeStatus(jointStatuses[j], st); });

  /* 1. Plant-Foot Knee Flex */
  if (Number.isFinite(plantKneeDeg)) {
    const status = plantKneeDeg >= 128 && plantKneeDeg <= 156 ? 'good' : plantKneeDeg > 156 && plantKneeDeg <= 168 ? 'watch' : 'fix';
    metrics.push({
      id: 'plant_knee',
      name: 'Plant-Foot Knee Flex',
      value: Math.round(plantKneeDeg),
      unit: '°',
      displayValue: `${Math.round(plantKneeDeg)}°`,
      targetText: '130°–152° braced',
      status,
      source: plantKneeRes.source,
      summary: status === 'good'
        ? `Strong, shock-absorbing plant knee (${Math.round(plantKneeDeg)}°) anchoring 2–3× body weight for a clean hip whip.`
        : status === 'watch'
        ? `Plant knee is slightly stiff (${Math.round(plantKneeDeg)}°), limiting hip rotation and stability.`
        : `Plant leg is locked out or collapsed (${Math.round(plantKneeDeg)}°), hurting balance and shot consistency.`,
      fix: 'Plant your support foot 5–10 cm beside the ball with a soft 140° knee flex pointing at the target.',
      drill: 'Freeze-Plant Approach: 3-step run-up, plant beside a stationary ball and hold balance for 2 seconds before kicking.',
      joints: [idx.plantHip, idx.plantKnee, idx.plantAnkle],
      angleVertex: idx.plantKnee,
    });
    recJoints([idx.plantHip, idx.plantKnee, idx.plantAnkle], status);
  }

  /* 2. Kicking-Leg Whip */
  if (Number.isFinite(kickKneeDeg)) {
    let status = 'good';
    let targetText = '≤ 98° load · 130°–150° strike';
    let summary = '';
    let fix = '';

    if (phase === 'Backswing') {
      targetText = '65°–102° coiled';
      if (kickKneeDeg <= 105) {
        status = 'good';
        summary = `Elastic backswing coil (${Math.round(kickKneeDeg)}° knee) loading the quads like a rubber band for whip speed.`;
        fix = 'Keep your ankle relaxed on backswing, then lock the instep rigid right before impact.';
      } else if (kickKneeDeg <= 125) {
        status = 'watch';
        summary = `Moderate backswing (${Math.round(kickKneeDeg)}°) — a tighter heel-to-glute coil unlocks extra shot velocity.`;
        fix = 'Snap your heel closer toward your glutes as your hip extends backward.';
      } else {
        status = 'fix';
        summary = `Flat backswing (${Math.round(kickKneeDeg)}°) — missing the whip phase makes shots weak or pushed.`;
        fix = 'Drive your kicking knee forward first while letting the lower leg lag back before snapping through.';
      }
    } else if (phase === 'Contact') {
      targetText = isFinesse ? '122°–148° wrap' : '130°–152° locked';
      if (kickKneeDeg >= 125 && kickKneeDeg <= 156) {
        status = 'good';
        summary = isFinesse
          ? `Clean wrapped strike knee (${Math.round(kickKneeDeg)}°), brushing cleanly across the ball for side-spin dip.`
          : `Crisp instep extension at impact (${Math.round(kickKneeDeg)}°), transferring hip whip cleanly into ball speed.`;
        fix = 'Keep toes pointed down (instep locked) and follow straight through toward your target.';
      } else {
        status = 'watch';
        summary = `Slightly jammed or over-extended contact knee (${Math.round(kickKneeDeg)}°).`;
        fix = 'Adjust your plant-foot distance so your thigh swings naturally into the center of the ball.';
      }
    } else {
      summary = `Follow-through leg deceleration (${Math.round(kickKneeDeg)}°).`;
      fix = isFinesse ? 'Finish your kicking foot wrapping smoothly across your body toward the far post.' : 'Land smoothly on your kicking foot ("hop-through") to maximize power transfer.';
    }

    metrics.push({
      id: 'kick_whip',
      name: phase === 'Backswing' ? 'Backswing Knee Coil' : 'Kicking-Leg Whip',
      value: Math.round(kickKneeDeg),
      unit: '°',
      displayValue: `${Math.round(kickKneeDeg)}°`,
      targetText,
      status,
      source: kickKneeRes.source,
      summary,
      fix,
      drill: 'Hip-Snap Wall Kicks: 15 quick-whip strikes from 6 yds focusing on heel-to-glute backswing and locked laces.',
      joints: [idx.kickHip, idx.kickKnee, idx.kickAnkle],
      angleVertex: idx.kickKnee,
    });
    recJoints([idx.kickHip, idx.kickKnee, idx.kickAnkle], status);
  }

  /* 3. Torso Lean */
  if (shMid && hipMid) {
    const leanRounded = Math.round(signedTorsoLean);
    const minGood = isFinesse ? -12 : 4;
    const maxGood = isFinesse ? 10 : 24;
    const inGood = leanRounded >= minGood && leanRounded <= maxGood;
    const inWatch = leanRounded >= minGood - 10 && leanRounded <= maxGood + 10;
    const status = inGood ? 'good' : inWatch ? 'watch' : 'fix';

    metrics.push({
      id: 'torso_lean',
      name: isFinesse ? 'Torso Tilt (Curl Control)' : 'Chest Over Ball (Lean)',
      value: leanRounded,
      unit: '°',
      displayValue: `${leanRounded >= 0 ? '+' : ''}${leanRounded}°`,
      targetText: isFinesse ? '−10° to +10° open' : '+6° to +22° fwd',
      status,
      summary: status === 'good'
        ? isFinesse
          ? `Balanced open torso (${leanRounded}°) letting your kicking hip wrap effortlessly around the ball for whip & dip.`
          : `Aggressive chest-over-ball lean (+${leanRounded}°), keeping driven shots low and piercing under the crossbar.`
        : isFinesse
        ? `Torso lean (${leanRounded}°) is restricting your hip wrap or pulling shots off line.`
        : leanRounded < minGood
        ? `Leaning backward (${leanRounded}°) — common cause of shots ballooning over the crossbar.`
        : `Over-leaning forward (+${leanRounded}°), jamming your swing path.`,
      fix: isFinesse
        ? 'Drop your non-kicking shoulder slightly away from the ball as you open your hip for the curl.'
        : 'Tuck your chin and keep your chest stacked over the ball right through contact (like Ronaldo’s power drive).',
      drill: isFinesse
        ? 'Far-Post Curl Cone Gate: Curl 15 finesse shots around a dummy/pole 12 yds out aiming inside the far post.'
        : 'Low-Crossbar Driven Shots: Hit 15 instep drives trying to keep the ball below waist height into a target zone.',
      joints: [idx.kickShoulder, idx.kickHip],
      angleVertex: null,
    });
    if (rawShMid && rawHipMid) {
      guides.push({
        x: rawShMid.x,
        y1: Math.max(0.08, rawShMid.y - 0.06),
        y2: Math.min(0.92, rawHipMid.y + 0.14),
        status,
        dashed: true,
        label: `Lean ${leanRounded >= 0 ? '+' : ''}${leanRounded}°`,
      });
    }
  }

  /* 4. Non-Kicking Balance Arm Counter-Rotation */
  if (bSh && bWr && kSh) {
    const shSpread = Math.abs(calcSegmentTiltFromHorizontal(bSh, kSh) || 0);
    const armOut = Math.abs(bWr.x - bSh.x) > 0.055;
    const status = armOut && shSpread <= 26 ? 'good' : 'watch';
    metrics.push({
      id: 'balance_arm',
      name: 'Balance Arm & Counter-Torque',
      value: armOut ? 90 : 68,
      unit: '',
      displayValue: armOut ? 'Extended' : 'Tucked',
      targetText: 'Wide counter-balance',
      status,
      summary: status === 'good'
        ? 'Non-kicking arm sweeps out cleanly to stabilize your plant hip and boost rotational torque.'
        : 'Non-kicking arm tucked too close to the torso — misses extra hip-to-shoulder rotational power.',
      fix: 'Reach your non-kicking arm out slightly for balance during backswing, then pull it into your side on impact.',
      drill: 'Slow-Mo Arm Sweep: Rehearse 10 air swings stretching your balance arm forward-and-out as the leg cocks back.',
      joints: [idx.balShoulder, idx.balElbow, idx.balWrist],
      angleVertex: null,
    });
  }

  /* 5. Follow-Through & Strike Plane */
  if (kAnkle && pKnee) {
    const isFT = phase === 'Follow-Through';
    const footHeightGood = !isFT || kAnkle.y <= pKnee.y + 0.04;
    const status = footHeightGood ? 'good' : 'watch';
    metrics.push({
      id: 'follow_through',
      name: 'Follow-Through Drive',
      value: footHeightGood ? 92 : 70,
      unit: '',
      displayValue: !isFT ? 'Loading' : footHeightGood ? 'High Drive' : 'Low / Cut Off',
      targetText: 'Knee+ smooth finish',
      status,
      summary: !isFT
        ? 'Tracks follow-through momentum after impact.'
        : footHeightGood
        ? 'Full, flowing follow-through — confirms energy drove completely through the ball rather than stopping at contact.'
        : 'Follow-through stopped abruptly, reducing ball velocity and increasing hamstring deceleration load.',
      fix: isFinesse ? 'Swing your instep across your chest line toward the far corner.' : 'Finish through the ball and land softly on your kicking foot.',
      drill: 'Hop-Through Instep Finishes: 12 driven strikes landing forward on your kicking foot every rep.',
      joints: [idx.kickAnkle],
      angleVertex: null,
    });
  }

  const { overallScore, overallStatus } = computeOverallScore(metrics);
  return {
    phase,
    measurementMode: has3D ? '3D' : '2D',
    overallScore,
    overallStatus,
    metrics,
    jointStatuses,
    guides,
    telemetry: {
      plantKneeDeg: Number.isFinite(plantKneeDeg) ? Math.round(plantKneeDeg) : null,
      torsoLeanDeg: Math.round(signedTorsoLean),
      kickKneeDeg: Number.isFinite(kickKneeDeg) ? Math.round(kickKneeDeg) : null,
    },
  };
}

function analyzePassingFrame(landmarks, options) {
  const {
    subMode = 'sidefoot',
    handedness = 'right',
    aspectRatio = 1,
    worldLandmarks = null,
  } = options;
  const idx = getSoccerIndices(handedness);
  const isCushion = subMode === 'firsttouch';
  const scaled = scaleLandmarksForAspect(landmarks, aspectRatio);
  const facing = inferFacing(scaled, landmarks);

  const kHip = getPt(scaled, idx.kickHip, landmarks);
  const pHip = getPt(scaled, idx.plantHip, landmarks);
  const bSh = getPt(scaled, idx.balShoulder, landmarks);
  const kSh = getPt(scaled, idx.kickShoulder, landmarks);
  const shMid = bSh && kSh ? midpoint(bSh, kSh) : (bSh || kSh);
  const hipMid = pHip && kHip ? midpoint(pHip, kHip) : (pHip || kHip);

  const plantKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.plantHip, idx.plantKnee, idx.plantAnkle);
  const kickKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.kickHip, idx.kickKnee, idx.kickAnkle);
  const plantKneeDeg = plantKneeRes.angle;
  const kickKneeDeg = kickKneeRes.angle;
  const has3D = plantKneeRes.source === '3D' || kickKneeRes.source === '3D';

  const leanDeg = shMid && hipMid ? Math.round((calcSegmentTiltFromVertical(shMid, hipMid) || 0) * facing) : 0;

  const metrics = [];
  const jointStatuses = {};
  const guides = [];
  const recJoints = (js, st) => js.forEach((j) => { if (typeof j === 'number') jointStatuses[j] = mergeStatus(jointStatuses[j], st); });

  const phase = isCushion ? 'First Touch Cushion' : 'Side-Foot Pass';

  if (Number.isFinite(plantKneeDeg)) {
    const status = plantKneeDeg >= 132 && plantKneeDeg <= 160 ? 'good' : 'watch';
    metrics.push({
      id: 'pass_plant',
      name: 'Plant-Foot Stability',
      value: Math.round(plantKneeDeg),
      unit: '°',
      displayValue: `${Math.round(plantKneeDeg)}°`,
      targetText: '132°–158° balanced',
      status,
      source: plantKneeRes.source,
      summary: status === 'good'
        ? `Solid support base (${Math.round(plantKneeDeg)}°), pointing accurately toward your target lane.`
        : `Plant leg looks slightly stiff or collapsed (${Math.round(plantKneeDeg)}°).`,
      fix: 'Keep your support foot steady beside the ball with toes aimed straight down the passing lane.',
      drill: 'One-Touch Wall Rhythm: 40 crisp side-foot passes keeping your plant foot soft and quiet.',
      joints: [idx.plantHip, idx.plantKnee, idx.plantAnkle],
      angleVertex: idx.plantKnee,
    });
    recJoints([idx.plantKnee], status);
  }

  if (Number.isFinite(kickKneeDeg)) {
    const status = kickKneeDeg >= 115 && kickKneeDeg <= 155 ? 'good' : 'watch';
    metrics.push({
      id: 'pass_knee',
      name: isCushion ? 'Receiving Leg Cushion' : 'Open-Hip Passing Arc',
      value: Math.round(kickKneeDeg),
      unit: '°',
      displayValue: `${Math.round(kickKneeDeg)}°`,
      targetText: '115°–152° smooth',
      status,
      source: kickKneeRes.source,
      summary: isCushion
        ? 'Withdraw the receiving foot softly on contact to kill pace and set up your next action.'
        : `Controlled side-foot swing (${Math.round(kickKneeDeg)}°) keeping the ball flat across the grass.`,
      fix: isCushion ? 'Let the ball bounce off a relaxed ankle as your knee gently absorbs backward.' : 'Lock your ankle at 90° and push smoothly through the equator of the ball.',
      drill: 'Gate First Touch: Receive 20 driven passes and cushion each ball within 1 yard into the next passing lane.',
      joints: [idx.kickHip, idx.kickKnee, idx.kickAnkle],
      angleVertex: idx.kickKnee,
    });
    recJoints([idx.kickKnee], status);
  }

  const headStatus = Math.abs(leanDeg) <= 18 ? 'good' : 'watch';
  metrics.push({
    id: 'pass_head',
    name: 'Head-Over-Ball Quietness',
    value: leanDeg,
    unit: '°',
    displayValue: `${leanDeg >= 0 ? '+' : ''}${leanDeg}°`,
    targetText: '−16° to +16° quiet',
    status: headStatus,
    summary: headStatus === 'good'
      ? `Composed upright head & torso (${leanDeg}°), giving maximum passing weight accuracy.`
      : `Torso swaying slightly (${leanDeg}°), which can pull passes off line.`,
    fix: 'Scan before the ball arrives, then lock eyes quietly down onto the ball during contact.',
    drill: 'Scan-and-Pass: Call out a color behind you before each one-touch pass to build pro head discipline.',
    joints: [idx.kickShoulder, idx.kickHip],
    angleVertex: null,
  });

  const { overallScore, overallStatus } = computeOverallScore(metrics);
  return {
    phase,
    measurementMode: has3D ? '3D' : '2D',
    overallScore,
    overallStatus,
    metrics,
    jointStatuses,
    guides,
    telemetry: { plantKneeDeg: Number.isFinite(plantKneeDeg) ? Math.round(plantKneeDeg) : null, torsoLeanDeg: leanDeg },
  };
}

function summarizeSoccerSession(frameRecords, options = {}) {
  const validFrames = (frameRecords || []).filter((r) => r?.analysis?.metrics?.length > 0);
  if (validFrames.length === 0) {
    return { overallScore: 0, overallStatus: 'unknown', frameCount: 0, keyFrames: [], topFixes: [], strengths: [] };
  }

  let scoreSum = 0;
  let contactPlantKneeDeg = null;
  let contactTorsoLeanDeg = null;
  for (const r of validFrames) {
    scoreSum += r.analysis.overallScore || 0;
    if (r.analysis.phase === 'Contact' && r.analysis.telemetry) {
      if (typeof r.analysis.telemetry.plantKneeDeg === 'number') contactPlantKneeDeg = r.analysis.telemetry.plantKneeDeg;
      if (typeof r.analysis.telemetry.torsoLeanDeg === 'number') contactTorsoLeanDeg = r.analysis.telemetry.torsoLeanDeg;
    }
  }
  const overallScore = Math.round(scoreSum / validFrames.length);
  const keyFrames = [];
  const addKF = (label, list) => {
    if (!list.length) return;
    const r = list[Math.floor(list.length / 2)];
    keyFrames.push({ label, time: Math.round((r.time || 0) * 100) / 100, status: r.analysis.overallStatus, score: r.analysis.overallScore });
  };

  if (options.mode === 'passing') {
    addKF('Passing Contact', validFrames);
  } else {
    addKF('Backswing', validFrames.filter((r) => r.analysis.phase === 'Backswing'));
    addKF('Plant', validFrames.filter((r) => r.analysis.phase === 'Plant'));
    addKF('Ball Contact', validFrames.filter((r) => r.analysis.phase === 'Contact'));
    addKF('Follow-Through', validFrames.filter((r) => r.analysis.phase === 'Follow-Through'));
  }

  const worst = validFrames.reduce((a, b) => (b.analysis.overallScore < a.analysis.overallScore ? b : a), validFrames[0]);
  if (worst) keyFrames.push({ label: 'Needs Most Attention', time: Math.round((worst.time || 0) * 100) / 100, status: worst.analysis.overallStatus, score: worst.analysis.overallScore });

  const stats = new Map();
  for (const r of validFrames) {
    for (const m of r.analysis.metrics) {
      if (!stats.has(m.id)) stats.set(m.id, []);
      stats.get(m.id).push({ time: r.time || 0, metric: m });
    }
  }
  const topFixes = [];
  const strengths = [];
  for (const entries of stats.values()) {
    const worstE = entries.reduce((a, b) => ((STATUS_SEVERITY[b.metric.status] || 0) > (STATUS_SEVERITY[a.metric.status] || 0) ? b : a), entries[0]);
    if (worstE.metric.status === 'fix' || worstE.metric.status === 'watch') {
      topFixes.push({
        metricId: worstE.metric.id,
        name: worstE.metric.name,
        worstValue: worstE.metric.displayValue,
        targetText: worstE.metric.targetText,
        status: worstE.metric.status,
        time: Math.round(worstE.time * 100) / 100,
        fix: worstE.metric.fix,
        summary: worstE.metric.summary,
        drill: worstE.metric.drill,
      });
    } else {
      const rep = entries[Math.floor(entries.length / 2)].metric;
      strengths.push({ name: rep.name, displayValue: rep.displayValue, summary: rep.summary });
    }
  }
  const hasFix = topFixes.some((f) => f.status === 'fix');
  return {
    overallScore,
    overallStatus: hasFix && overallScore < 82 ? 'fix' : topFixes.length > 0 || overallScore < 80 ? 'watch' : 'good',
    frameCount: validFrames.length,
    contactPlantKneeDeg,
    contactTorsoLeanDeg,
    keyFrames: keyFrames.slice(0, 5),
    topFixes: topFixes.slice(0, 4),
    strengths: strengths.slice(0, 4),
  };
}

export const SOCCER_SPORT = {
  id: 'soccer',
  name: 'Soccer',
  icon: '⚽',
  modes: [
    {
      id: 'shooting',
      label: 'Shooting & Free Kick',
      subModes: [
        { id: 'instep', label: 'Instep Power Drive' },
        { id: 'finesse', label: 'Curled / Finesse Shot' },
        { id: 'freekick', label: 'Dead-Ball Free Kick' },
      ],
    },
    {
      id: 'passing',
      label: 'Passing & First Touch',
      subModes: [
        { id: 'sidefoot', label: 'Side-Foot Pass' },
        { id: 'firsttouch', label: 'First-Touch Cushion' },
      ],
    },
  ],
  cameraAngles: [
    {
      id: 'side',
      label: 'Side-On',
      tip: 'Place camera 6–8 m to the kicking side at waist height so the plant foot, backswing coil, ball contact, and chest lean are crystal clear.',
    },
    {
      id: 'front',
      label: 'Front / Back-On',
      tip: 'Place camera behind the kicker looking toward the goal line to check approach angle, hip opening, and follow-through curl.',
    },
  ],
  analyzeFrame(landmarks, options = {}) {
    const normalized = {
      mode: options.mode || 'shooting',
      subMode: options.subMode || (options.mode === 'passing' ? 'sidefoot' : 'instep'),
      handedness: options.handedness || 'right',
      cameraAngle: options.cameraAngle || 'side',
      history: options.history,
      aspectRatio: options.aspectRatio || 1,
      worldLandmarks: options.worldLandmarks || null,
    };
    return normalized.mode === 'passing'
      ? analyzePassingFrame(landmarks, normalized)
      : analyzeShootingFrame(landmarks, normalized);
  },
  summarizeSession(frameRecords, options = {}) {
    return summarizeSoccerSession(frameRecords, options);
  },
};

SportRegistry.register(SOCCER_SPORT);
