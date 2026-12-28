/**
 * Volleyball biomechanics analysis engine — Attack/Spike, Jump Serve, Float Serve,
 * Forearm Pass (Bump), and Overhead Set.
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
  distance2D,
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

function getVolleyballIndices(handedness) {
  const isRight = handedness !== 'left';
  if (isRight) {
    return {
      hitShoulder: LANDMARKS.RIGHT_SHOULDER,
      hitElbow: LANDMARKS.RIGHT_ELBOW,
      hitWrist: LANDMARKS.RIGHT_WRIST,
      hitIndex: LANDMARKS.RIGHT_INDEX,
      guideShoulder: LANDMARKS.LEFT_SHOULDER,
      guideElbow: LANDMARKS.LEFT_ELBOW,
      guideWrist: LANDMARKS.LEFT_WRIST,
      leadHip: LANDMARKS.RIGHT_HIP,
      leadKnee: LANDMARKS.RIGHT_KNEE,
      leadAnkle: LANDMARKS.RIGHT_ANKLE,
      trailHip: LANDMARKS.LEFT_HIP,
      trailKnee: LANDMARKS.LEFT_KNEE,
      trailAnkle: LANDMARKS.LEFT_ANKLE,
    };
  }
  return {
    hitShoulder: LANDMARKS.LEFT_SHOULDER,
    hitElbow: LANDMARKS.LEFT_ELBOW,
    hitWrist: LANDMARKS.LEFT_WRIST,
    hitIndex: LANDMARKS.LEFT_INDEX,
    guideShoulder: LANDMARKS.RIGHT_SHOULDER,
    guideElbow: LANDMARKS.RIGHT_ELBOW,
    guideWrist: LANDMARKS.RIGHT_WRIST,
    leadHip: LANDMARKS.LEFT_HIP,
    leadKnee: LANDMARKS.LEFT_KNEE,
    leadAnkle: LANDMARKS.LEFT_ANKLE,
    trailHip: LANDMARKS.RIGHT_HIP,
    trailKnee: LANDMARKS.RIGHT_KNEE,
    trailAnkle: LANDMARKS.RIGHT_ANKLE,
  };
}

function computeJumpLiftPct(rawLandmarks, idx, history, bodyH) {
  const la = getPt(rawLandmarks, idx.leadAnkle, rawLandmarks);
  const ta = getPt(rawLandmarks, idx.trailAnkle, rawLandmarks);
  const curY = la && ta ? Math.max(la.y, ta.y) : (la || ta)?.y;
  if (!Number.isFinite(curY) || !Number.isFinite(bodyH) || bodyH < 0.1) return 0;

  let baselineY = curY;
  if (Array.isArray(history)) {
    for (const rec of history) {
      const lm = rec?.landmarks;
      if (!Array.isArray(lm)) continue;
      const rla = lm[idx.leadAnkle];
      const rta = lm[idx.trailAnkle];
      const ay = isInFrame(rla) && isInFrame(rta)
        ? Math.max(rla.y, rta.y)
        : isInFrame(rla) ? rla.y : isInFrame(rta) ? rta.y : null;
      if (Number.isFinite(ay) && ay > baselineY) baselineY = ay;
    }
  }
  return clamp(((baselineY - curY) / bodyH) * 100, 0, 55);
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

function analyzeSpikeFrame(landmarks, options) {
  const {
    subMode = 'spike',
    handedness = 'right',
    cameraAngle = 'side',
    history = [],
    aspectRatio = 1,
    worldLandmarks = null,
  } = options;
  const idx = getVolleyballIndices(handedness);
  const isFloat = subMode === 'floatserve';
  const scaled = scaleLandmarksForAspect(landmarks, aspectRatio);

  const hSh = getPt(scaled, idx.hitShoulder, landmarks);
  const hEl = getPt(scaled, idx.hitElbow, landmarks);
  const hWr = getPt(scaled, idx.hitWrist, landmarks);
  const gSh = getPt(scaled, idx.guideShoulder, landmarks);
  const gWr = getPt(scaled, idx.guideWrist, landmarks);
  const lHip = getPt(scaled, idx.leadHip, landmarks);
  const lAnkle = getPt(scaled, idx.leadAnkle, landmarks);
  const tHip = getPt(scaled, idx.trailHip, landmarks);
  const tAnkle = getPt(scaled, idx.trailAnkle, landmarks);
  const nose = getPt(scaled, LANDMARKS.NOSE, landmarks);

  const rawHSh = getPt(landmarks, idx.hitShoulder, landmarks);
  const rawGSh = getPt(landmarks, idx.guideShoulder, landmarks);
  const rawLHip = getPt(landmarks, idx.leadHip, landmarks);
  const rawTHip = getPt(landmarks, idx.trailHip, landmarks);
  const rawShMid = rawHSh && rawGSh ? midpoint(rawHSh, rawGSh) : (rawHSh || rawGSh);
  const rawHipMid = rawLHip && rawTHip ? midpoint(rawLHip, rawTHip) : (rawLHip || rawTHip);

  const shMid = hSh && gSh ? midpoint(hSh, gSh) : (hSh || gSh);
  const hipMid = lHip && tHip ? midpoint(lHip, tHip) : (lHip || tHip);
  const ankleMid = lAnkle && tAnkle ? midpoint(lAnkle, tAnkle) : (lAnkle || tAnkle);
  const torsoH = shMid && hipMid ? Math.max(0.08, distance2D(shMid, hipMid)) : 0.21;
  const bodyH = nose && ankleMid ? Math.max(0.32, Math.abs(ankleMid.y - nose.y) * 1.12) : torsoH * 3.1;

  const elbowRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.hitShoulder, idx.hitElbow, idx.hitWrist);
  const shAbdRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.leadHip, idx.hitShoulder, idx.hitElbow);
  const leadKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.leadHip, idx.leadKnee, idx.leadAnkle);
  const trailKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.trailHip, idx.trailKnee, idx.trailAnkle);

  const elbowAngle = elbowRes.angle;
  const shoulderAbd = shAbdRes.angle;
  const kneeAngle = Number.isFinite(leadKneeRes.angle) && Number.isFinite(trailKneeRes.angle)
    ? (leadKneeRes.angle + trailKneeRes.angle) * 0.5
    : (leadKneeRes.angle ?? trailKneeRes.angle);
  const has3D = elbowRes.source === '3D' || shAbdRes.source === '3D' || leadKneeRes.source === '3D';

  const jumpLiftPct = computeJumpLiftPct(landmarks, idx, history, bodyH);
  const reachPct = hWr && ankleMid ? clamp(Math.round(((ankleMid.y - hWr.y) / bodyH) * 100), 40, 165) : null;

  const refHeadY = nose ? nose.y : (hSh ? hSh.y - 0.08 : 0.3);
  const wristHigh = hWr && hWr.y < refHeadY - 0.05;
  const sawContact = Array.isArray(history) && history.slice(-12).some((r) => r?.analysis?.phase === 'Contact');

  let phase = 'Approach';
  if (wristHigh && Number.isFinite(elbowAngle) && elbowAngle >= 146) {
    phase = sawContact && (jumpLiftPct < 4 || elbowAngle < 156) ? 'Follow-Through' : 'Contact';
  } else if (sawContact && hWr && hSh && hWr.y > hSh.y - 0.02) {
    phase = 'Follow-Through';
  } else if (jumpLiftPct >= 3 || (hEl && hSh && hEl.y <= hSh.y + 0.05 && Number.isFinite(elbowAngle) && elbowAngle <= 115)) {
    phase = 'Bow & Arrow Draw';
  } else if (Number.isFinite(kneeAngle) && kneeAngle < 142) {
    phase = 'Plant / Load';
  }

  const metrics = [];
  const jointStatuses = {};
  const guides = [];
  const recJoints = (js, st) => js.forEach((j) => { if (typeof j === 'number') jointStatuses[j] = mergeStatus(jointStatuses[j], st); });

  let drawElbowDeg = null;
  let contactExtDeg = null;

  /* 1. Elbow Draw & Contact Extension */
  if (hSh && hEl && hWr && Number.isFinite(elbowAngle)) {
    let status = 'good';
    let targetText = '30°–90° draw · 160°+ contact';
    let summary = '';
    let fix = '';

    if (phase === 'Bow & Arrow Draw') {
      drawElbowDeg = Math.round(elbowAngle);
      targetText = '30°–90° cocked';
      if (elbowAngle >= 30 && elbowAngle <= 96) {
        status = 'good';
        summary = `Elastic bow-and-arrow draw (${Math.round(elbowAngle)}° elbow) shortens the lever for explosive whip speed.`;
        fix = 'Hold your hitting elbow high and back while your non-hitting arm tracks the ball.';
      } else if (elbowAngle <= 122) {
        status = 'watch';
        summary = `Draw elbow is slightly wide (${Math.round(elbowAngle)}°), slowing down your arm acceleration.`;
        fix = 'Pull your elbow back closer toward your ear like drawing a bowstring before firing.';
      } else {
        status = 'fix';
        summary = `Arm stayed nearly straight during the draw (${Math.round(elbowAngle)}°), causing a slow, pushy swing.`;
        fix = 'Bend the elbow aggressively behind your shoulder during the cocking phase to create a fast whip.';
      }
    } else if (phase === 'Contact') {
      contactExtDeg = Math.round(elbowAngle);
      targetText = isFloat ? '145°–168° firm' : '160°–180° full reach';
      const minGood = isFloat ? 145 : 158;
      if (elbowAngle >= minGood) {
        status = 'good';
        summary = `High, commanding contact extension (${Math.round(elbowAngle)}°) — hits over the block with steep downward angle.`;
        fix = 'Snap your wrist smoothly through the top-back of the ball at this peak height.';
      } else if (elbowAngle >= minGood - 15) {
        status = 'watch';
        summary = `Slightly bent contact arm (${Math.round(elbowAngle)}°), sacrificing peak reach and power.`;
        fix = 'Contact the ball slightly further in front and higher above your hitting shoulder.';
      } else {
        status = 'fix';
        summary = `Low, cramped contact (${Math.round(elbowAngle)}°) — puts extra strain on the shoulder and hits into the net.`;
        fix = 'Time your approach a half-beat later so you meet the ball at full arm extension above your eyebrow.';
      }
    } else {
      summary = phase === 'Follow-Through'
        ? `Arm accelerating through finish (${Math.round(elbowAngle)}°).`
        : `Arm loading into swing (${Math.round(elbowAngle)}°).`;
      fix = 'Keep the arm relaxed during the approach so the shoulder can store elastic whip energy.';
    }

    metrics.push({
      id: 'spike_elbow',
      name: phase === 'Bow & Arrow Draw' ? 'Elbow Draw (Cocking)' : 'Hitting Elbow Extension',
      value: Math.round(elbowAngle),
      unit: '°',
      displayValue: `${Math.round(elbowAngle)}°`,
      targetText,
      status,
      source: elbowRes.source,
      summary,
      fix,
      drill: 'Wall Bow-and-Arrow Reps: Practice 20 slow-to-fast high elbow draws finishing against a wall high overhead.',
      joints: [idx.hitShoulder, idx.hitElbow, idx.hitWrist],
      angleVertex: idx.hitElbow,
    });
    recJoints([idx.hitShoulder, idx.hitElbow, idx.hitWrist], status);
  }

  /* 2. Shoulder Abduction & Torque */
  if (Number.isFinite(shoulderAbd)) {
    const isSwing = phase === 'Bow & Arrow Draw' || phase === 'Contact';
    let status = 'good';
    let summary = '';
    let fix = '';

    if (!isSwing) {
      summary = `Shoulder position during ${phase} (${Math.round(shoulderAbd)}°).`;
      fix = 'Stay loose until takeoff so your hips lead your torso into rotation.';
    } else if (shoulderAbd >= 90 && shoulderAbd <= 155) {
      status = 'good';
      summary = `Safe, high-torque shoulder line (${Math.round(shoulderAbd)}° abduction) maximizing power while protecting the rotator cuff.`;
      fix = 'Let your hips open first, then whip your shoulder over the top of the ball.';
    } else if (shoulderAbd >= 72) {
      status = 'watch';
      summary = `Shoulder elbow is drifting slightly low (${Math.round(shoulderAbd)}°), increasing joint shear.`;
      fix = 'Keep your hitting elbow at or above shoulder height during the draw and swing.';
    } else {
      status = 'fix';
      summary = `Dropped hitting elbow (${Math.round(shoulderAbd)}°) — reduces attack height and stresses the front of the shoulder.`;
      fix = 'Lead your arm swing upward past ear height instead of swinging side-arm across your chest.';
    }

    metrics.push({
      id: 'shoulder_torque',
      name: 'Shoulder Abduction (Height)',
      value: Math.round(shoulderAbd),
      unit: '°',
      displayValue: `${Math.round(shoulderAbd)}°`,
      targetText: '90°–150° high line',
      status,
      source: shAbdRes.source,
      summary,
      fix,
      drill: 'High-Elbow Band Pulls: 2×12 external rotations with elbow pinned at 90° shoulder height.',
      joints: [idx.leadHip, idx.hitShoulder, idx.hitElbow],
      angleVertex: idx.hitShoulder,
    });
    recJoints([idx.hitShoulder], status);
  }

  /* 3. Contact Reach Height */
  if (Number.isFinite(reachPct)) {
    const activeHigh = phase === 'Contact';
    let status = 'good';
    let summary = '';
    let fix = '';
    if (!activeHigh) {
      summary = `Tracking peak reach relative to standing body height (${reachPct}%).`;
      fix = 'Convert horizontal approach speed into vertical lift with a punchy penultimate step.';
    } else if (reachPct >= 122) {
      status = 'good';
      summary = `Elite vertical contact height (${reachPct}% of body height) — towering cleanly above the net plane.`;
      fix = 'Maintain this tall reach with your guide arm pulling smoothly down into your ribs.';
    } else if (reachPct >= 108) {
      status = 'watch';
      summary = `Solid contact reach (${reachPct}% of body height), with room to extend taller.`;
      fix = 'Reach completely through your hitting shoulder and delay your snap by a fraction of a second.';
    } else {
      status = 'fix';
      summary = `Low contact point (${reachPct}% of body height) — you are meeting the ball too low or on the way down.`;
      fix = 'Keep the ball in front of your hitting shoulder and drive higher with both arms on takeoff.';
    }

    metrics.push({
      id: 'reach_height',
      name: 'Contact Reach Height',
      value: reachPct,
      unit: '%',
      displayValue: `${reachPct}%`,
      targetText: '≥ 122% body ht',
      status,
      summary,
      fix,
      drill: 'Approach Touch Marker: Jump off your penultimate plant step and tap a hanging target at max reach 10×.',
      joints: [idx.hitWrist],
      angleVertex: null,
    });
  }

  /* 4. Approach Knee Load */
  if (Number.isFinite(kneeAngle)) {
    const isLoad = phase === 'Plant / Load' || phase === 'Approach';
    let status = 'good';
    let summary = '';
    let fix = '';

    if (!isLoad) {
      summary = `Airborne / recovery leg position (${Math.round(kneeAngle)}°). Prepare to absorb landing softly through both knees.`;
      fix = 'Land balanced on two feet with soft knees to protect your patellar tendons.';
    } else if (kneeAngle >= 102 && kneeAngle <= 138) {
      status = 'good';
      summary = `Explosive plant knee load (${Math.round(kneeAngle)}°), transferring run-up momentum straight into vertical jump height.`;
      fix = 'Block the penultimate step heel-to-toe and swing both arms forcefully upward.';
    } else if (kneeAngle > 138 && kneeAngle <= 156) {
      status = 'watch';
      summary = `Shallow knee bend (${Math.round(kneeAngle)}°), leaving vertical inches on the floor.`;
      fix = 'Drop your hips slightly deeper on the final two steps before exploding up.';
    } else if (kneeAngle < 102) {
      status = 'watch';
      summary = `Very deep squat (${Math.round(kneeAngle)}°), slowing down your upward spring.`;
      fix = 'Keep the penultimate plant quick and springy rather than pausing at the bottom.';
    } else {
      status = 'fix';
      summary = `Upright legs on plant (${Math.round(kneeAngle)}°) — missing the elastic spring of the approach.`;
      fix = 'Use a longer low-to-high second-to-last step with both knees flexed around 120°.';
    }

    metrics.push({
      id: 'approach_knee',
      name: 'Approach Knee Load',
      value: Math.round(kneeAngle),
      unit: '°',
      displayValue: `${Math.round(kneeAngle)}°`,
      targetText: '105°–135° load',
      status,
      source: leadKneeRes.source || trailKneeRes.source,
      summary,
      fix,
      drill: 'Penultimate Block Jumps: 3×6 explosive 2-step block jumps focusing on a fast heel-toe plant.',
      joints: [idx.leadHip, idx.leadKnee, idx.leadAnkle],
      angleVertex: idx.leadKnee,
    });
    recJoints([idx.leadHip, idx.leadKnee, idx.leadAnkle], status);
  }

  /* 5. Torso Whip & Posture */
  if (shMid && hipMid) {
    const tiltAbs = Math.abs(calcSegmentTiltFromVertical(shMid, hipMid) || 0);
    const shLevelAbs = hSh && gSh ? Math.abs(calcSegmentTiltFromHorizontal(hSh, gSh) || 0) : 0;
    const val = cameraAngle === 'front' ? Math.max(tiltAbs, shLevelAbs) : tiltAbs;
    let status = 'good';
    let summary = '';
    let fix = '';

    if (val <= 20) {
      status = 'good';
      summary = `Controlled core posture (${Math.round(val)}° trunk lean), transferring leg drive cleanly into the hitting arm.`;
      fix = 'Keep your chest open to the setter during the draw, then crunch forward through contact.';
    } else if (val <= 30) {
      status = 'watch';
      summary = `Moderate trunk lean (${Math.round(val)}°) — check that you are not falling sideways under the ball.`;
      fix = 'Keep the ball aligned in front of your hitting shoulder rather than reaching far behind your head.';
    } else {
      status = 'fix';
      summary = `Excessive trunk arch/tilt (${Math.round(val)}°) — loses kinetic transfer and stresses the lower back.`;
      fix = 'Stay slightly behind the ball and snap your abs forward into contact rather than leaning back.';
    }

    metrics.push({
      id: 'torso_whip',
      name: 'Torso Whip & Control',
      value: Math.round(val),
      unit: '°',
      displayValue: `${Math.round(val)}°`,
      targetText: '≤ 20° controlled',
      status,
      summary,
      fix,
      drill: 'Medicine Ball Overhead Crunch Throw: 2×10 reps driving chest through hips in the air.',
      joints: [idx.hitShoulder, idx.leadHip],
      angleVertex: null,
    });

    if (rawShMid && rawHipMid) {
      guides.push({
        x: (rawShMid.x + rawHipMid.x) * 0.5,
        y1: Math.max(0.08, rawShMid.y - 0.08),
        y2: Math.min(0.92, rawHipMid.y + 0.16),
        status,
        dashed: true,
        label: 'Jump Axis',
      });
    }
  }

  /* 6. Guide-Arm Pull Tracking */
  if (gWr && hSh && gSh) {
    const pulledDown = gWr.y > gSh.y + 0.02;
    const isContact = phase === 'Contact' || phase === 'Follow-Through';
    const status = !isContact ? 'good' : pulledDown ? 'good' : 'watch';
    metrics.push({
      id: 'guide_arm',
      name: 'Guide Arm (Hip Torque)',
      value: pulledDown ? 92 : 68,
      unit: '',
      displayValue: !isContact ? 'Tracking Ball' : pulledDown ? 'Tucked Pull' : 'High / Floating',
      targetText: 'Pull down at swing',
      status,
      summary: !isContact
        ? 'Guide arm helps align the ball and elevate the hitting shoulder.'
        : pulledDown
        ? 'Non-hitting arm pulled cleanly into ribs — drives rotational shoulder torque.'
        : 'Guide arm dropped early or stayed floating — slightly reduces rotational whip.',
      fix: 'Point your guide hand at the ball, then tuck that elbow down to your side as your hitting shoulder fires.',
      drill: 'Hip-to-Rib Guide Arm Drill: Pair 15 self-toss spikes focusing solely on pulling the non-hitting elbow down.',
      joints: [idx.guideShoulder, idx.guideElbow, idx.guideWrist],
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
      drawElbowDeg: drawElbowDeg ?? (Number.isFinite(elbowAngle) && phase === 'Bow & Arrow Draw' ? Math.round(elbowAngle) : null),
      contactExtDeg: contactExtDeg ?? (Number.isFinite(elbowAngle) && phase === 'Contact' ? Math.round(elbowAngle) : null),
      reachPct,
    },
  };
}

function analyzePassFrame(landmarks, options) {
  const {
    subMode = 'forearm',
    handedness = 'right',
    aspectRatio = 1,
    worldLandmarks = null,
  } = options;
  const idx = getVolleyballIndices(handedness);
  const isSet = subMode === 'set';
  const scaled = scaleLandmarksForAspect(landmarks, aspectRatio);

  const hSh = getPt(scaled, idx.hitShoulder, landmarks);
  const hWr = getPt(scaled, idx.hitWrist, landmarks);
  const gSh = getPt(scaled, idx.guideShoulder, landmarks);
  const lHip = getPt(scaled, idx.leadHip, landmarks);
  const tHip = getPt(scaled, idx.trailHip, landmarks);
  const nose = getPt(scaled, LANDMARKS.NOSE, landmarks);

  const rawHSh = getPt(landmarks, idx.hitShoulder, landmarks);
  const rawHWr = getPt(landmarks, idx.hitWrist, landmarks);

  const shMid = hSh && gSh ? midpoint(hSh, gSh) : (hSh || gSh);
  const hipMid = lHip && tHip ? midpoint(lHip, tHip) : (lHip || tHip);

  const rElbowRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.hitShoulder, idx.hitElbow, idx.hitWrist);
  const lElbowRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.guideShoulder, idx.guideElbow, idx.guideWrist);
  const lKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.leadHip, idx.leadKnee, idx.leadAnkle);
  const tKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.trailHip, idx.trailKnee, idx.trailAnkle);

  const armElbow = Number.isFinite(rElbowRes.angle) && Number.isFinite(lElbowRes.angle)
    ? (rElbowRes.angle + lElbowRes.angle) * 0.5
    : (rElbowRes.angle ?? lElbowRes.angle);
  const kneeAngle = Number.isFinite(lKneeRes.angle) && Number.isFinite(tKneeRes.angle)
    ? (lKneeRes.angle + tKneeRes.angle) * 0.5
    : (lKneeRes.angle ?? tKneeRes.angle);
  const has3D = rElbowRes.source === '3D' || lKneeRes.source === '3D';

  const metrics = [];
  const jointStatuses = {};
  const guides = [];
  const recJoints = (js, st) => js.forEach((j) => { if (typeof j === 'number') jointStatuses[j] = mergeStatus(jointStatuses[j], st); });

  const phase = isSet ? 'Set Window' : 'Frozen Platform';

  if (isSet) {
    if (hWr && nose) {
      const aboveForehead = hWr.y < nose.y;
      const status = aboveForehead ? 'good' : 'fix';
      metrics.push({
        id: 'set_window',
        name: 'Forehead Contact Window',
        value: aboveForehead ? 94 : 46,
        unit: '',
        displayValue: aboveForehead ? 'Above Brow' : 'Too Low',
        targetText: 'High forehead window',
        status,
        summary: aboveForehead
          ? 'Hands framed cleanly above your forehead — crisp view of both the ball and target.'
          : 'Hands dropped below forehead level, limiting control and inviting double-contact faults.',
        fix: 'Shape a triangle window with your thumbs and index fingers 4 inches above your forehead.',
        drill: 'Wall Rapid Sets: 50 crisp quick-tempo sets keeping both hands above eyebrow height.',
        joints: [idx.hitWrist, idx.guideWrist],
        angleVertex: null,
      });
      recJoints([idx.hitWrist, idx.guideWrist], status);
    }
    if (Number.isFinite(armElbow)) {
      const status = armElbow >= 95 && armElbow <= 165 ? 'good' : 'watch';
      metrics.push({
        id: 'set_elbow',
        name: 'Elbow Cushion & Extension',
        value: Math.round(armElbow),
        unit: '°',
        displayValue: `${Math.round(armElbow)}°`,
        targetText: '95°–160° smooth',
        status,
        source: rElbowRes.source || lElbowRes.source,
        summary: status === 'good'
          ? `Responsive setting elbow arc (${Math.round(armElbow)}°) transferring leg energy smoothly into the ball.`
          : `Elbow angle looks slightly tight or locked (${Math.round(armElbow)}°); let elbows cushion softly then finish tall.`,
        fix: 'Finish with arms extending smoothly toward your target — like holding a big beach ball.',
        drill: 'Cushion-and-Push Partner Sets: Alternate soft low-catch sets and high tempo extensions.',
        joints: [idx.hitShoulder, idx.hitElbow, idx.hitWrist],
        angleVertex: idx.hitElbow,
      });
    }
  } else {
    if (Number.isFinite(armElbow)) {
      const status = armElbow >= 164 ? 'good' : armElbow >= 150 ? 'watch' : 'fix';
      metrics.push({
        id: 'platform_lock',
        name: 'Platform Elbow Lock',
        value: Math.round(armElbow),
        unit: '°',
        displayValue: `${Math.round(armElbow)}°`,
        targetText: '165°–180° locked',
        status,
        source: rElbowRes.source || lElbowRes.source,
        summary: status === 'good'
          ? `Straight, flat rebound platform (${Math.round(armElbow)}°) giving predictable ball control.`
          : status === 'watch'
          ? `Slight bend in platform elbows (${Math.round(armElbow)}°), causing minor shanks on fast serves.`
          : `Bent elbows (${Math.round(armElbow)}°) — breaks the flat surface and makes passes unpredictable.`,
        fix: 'Press your thumbs downward toward the floor and shrug shoulders forward to lock both elbows straight.',
        drill: 'Silent Wall Passes: Pass 25 balls off a wall focusing on zero elbow bend and quiet shoulders.',
        joints: [idx.hitShoulder, idx.hitElbow, idx.hitWrist],
        angleVertex: idx.hitElbow,
      });
      recJoints([idx.hitElbow, idx.guideElbow], status);
    }

    if (hSh && hWr) {
      const dx = Math.abs(hWr.x - hSh.x);
      const dy = hWr.y - hSh.y;
      const platAngle = Math.round(clamp(Math.atan2(Math.max(0, dy), Math.max(dx, 1e-4)) * (180 / Math.PI), 0, 90));
      const status = platAngle >= 26 && platAngle <= 52 ? 'good' : platAngle >= 18 && platAngle <= 64 ? 'watch' : 'fix';
      metrics.push({
        id: 'platform_angle',
        name: 'Platform Angle',
        value: platAngle,
        unit: '°',
        displayValue: `${platAngle}°`,
        targetText: '28°–50° rebound',
        status,
        summary: status === 'good'
          ? `Ideal angled platform (${platAngle}°), redirecting momentum smoothly up to the setter target.`
          : `Platform angle (${platAngle}°) may send the ball too flat or too high overhead.`,
        fix: 'Angle your flat forearms toward your setter by tilting your shoulders — do not swing your arms up.',
        drill: 'Target Basket Pass: Pass 15 tosses freezing your platform angle until the ball lands in the basket.',
        joints: [idx.hitShoulder, idx.hitWrist],
        angleVertex: null,
      });
      if (rawHSh && rawHWr) {
        guides.push({ p1: rawHSh, p2: rawHWr, status, dashed: false, label: `Platform ${platAngle}°` });
      }
    }
  }

  if (Number.isFinite(kneeAngle)) {
    const status = kneeAngle >= 102 && kneeAngle <= 138 ? 'good' : kneeAngle <= 152 ? 'watch' : 'fix';
    metrics.push({
      id: 'knee_absorb',
      name: isSet ? 'Knee-to-Finger Load' : 'Knee Cushion Load',
      value: Math.round(kneeAngle),
      unit: '°',
      displayValue: `${Math.round(kneeAngle)}°`,
      targetText: '105°–135° athletic',
      status,
      source: lKneeRes.source || tKneeRes.source,
      summary: status === 'good'
        ? `Athletic, ready knee bend (${Math.round(kneeAngle)}°) ready to absorb hard serves or push off cleanly.`
        : `Legs are slightly too upright (${Math.round(kneeAngle)}°); get lower so your legs guide the ball instead of arm swing.`,
      fix: 'Stay on the balls of your feet with knees bent and hips low behind the ball.',
      drill: 'Low-Hold Freeze: Hold a 120° base for 2 seconds after every single pass/set rep.',
      joints: [idx.leadHip, idx.leadKnee, idx.leadAnkle],
      angleVertex: idx.leadKnee,
    });
    recJoints([idx.leadKnee, idx.trailKnee], status);
  }

  if (shMid && hipMid) {
    const tiltAbs = Math.abs(calcSegmentTiltFromVertical(shMid, hipMid) || 0);
    const status = tiltAbs <= 24 ? 'good' : tiltAbs <= 34 ? 'watch' : 'fix';
    metrics.push({
      id: 'pass_balance',
      name: 'Posture & Quiet Head',
      value: Math.round(tiltAbs),
      unit: '°',
      displayValue: `${Math.round(tiltAbs)}°`,
      targetText: '≤ 24° balanced',
      status,
      summary: status === 'good'
        ? `Balanced forward posture (${Math.round(tiltAbs)}° lean) keeping your eyes level with the incoming ball.`
        : `Torso tilted too steeply (${Math.round(tiltAbs)}°); keep your chest up and absorb with your knees.`,
      fix: 'Move your feet early so the ball stays right on your midline.',
      drill: 'Shuffle-Stop-Freeze: Lateral shuffle 2 steps, pause balanced, and pass with a quiet head.',
      joints: [idx.hitShoulder, idx.leadHip],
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
    telemetry: {},
  };
}

function summarizeVolleyballSession(frameRecords, options = {}) {
  const validFrames = (frameRecords || []).filter((r) => r?.analysis?.metrics?.length > 0);
  if (validFrames.length === 0) {
    return { overallScore: 0, overallStatus: 'unknown', frameCount: 0, keyFrames: [], topFixes: [], strengths: [] };
  }

  let scoreSum = 0;
  let minDrawElbowDeg = null;
  let peakContactExtDeg = null;
  for (const r of validFrames) {
    scoreSum += r.analysis.overallScore || 0;
    const t = r.analysis.telemetry;
    if (t && typeof t.drawElbowDeg === 'number') {
      minDrawElbowDeg = minDrawElbowDeg == null ? t.drawElbowDeg : Math.min(minDrawElbowDeg, t.drawElbowDeg);
    }
    if (t && typeof t.contactExtDeg === 'number') {
      peakContactExtDeg = peakContactExtDeg == null ? t.contactExtDeg : Math.max(peakContactExtDeg, t.contactExtDeg);
    }
  }
  const overallScore = Math.round(scoreSum / validFrames.length);
  const keyFrames = [];
  const addKF = (label, list) => {
    if (!list.length) return;
    const r = list[Math.floor(list.length / 2)];
    keyFrames.push({ label, time: Math.round((r.time || 0) * 100) / 100, status: r.analysis.overallStatus, score: r.analysis.overallScore });
  };
  if (options.mode === 'pass') {
    addKF('Platform / Contact', validFrames);
  } else {
    addKF('Plant / Load', validFrames.filter((r) => r.analysis.phase === 'Plant / Load'));
    addKF('Bow & Arrow Draw', validFrames.filter((r) => r.analysis.phase === 'Bow & Arrow Draw'));
    addKF('Peak Contact', validFrames.filter((r) => r.analysis.phase === 'Contact'));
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
    minDrawElbowDeg,
    peakContactExtDeg,
    keyFrames: keyFrames.slice(0, 5),
    topFixes: topFixes.slice(0, 4),
    strengths: strengths.slice(0, 4),
  };
}

export const VOLLEYBALL_SPORT = {
  id: 'volleyball',
  name: 'Volleyball',
  icon: '🏐',
  modes: [
    {
      id: 'spike',
      label: 'Attack & Serve',
      subModes: [
        { id: 'spike', label: 'Attack / Spike' },
        { id: 'jumpserve', label: 'Jump Serve' },
        { id: 'floatserve', label: 'Float Serve' },
      ],
    },
    {
      id: 'pass',
      label: 'Pass & Set',
      subModes: [
        { id: 'forearm', label: 'Forearm Pass (Bump)' },
        { id: 'set', label: 'Overhead Set' },
      ],
    },
  ],
  cameraAngles: [
    {
      id: 'side',
      label: 'Side-On',
      tip: 'Place camera 6–8 m to your hitting side so the net, full approach steps, elbow draw, and peak reach stay inside frame.',
    },
    {
      id: 'front',
      label: 'Front / Back-On',
      tip: 'Place camera behind the server/hitter along the attack line to check shoulder alignment, hip rotation, and platform angle.',
    },
  ],
  analyzeFrame(landmarks, options = {}) {
    const normalized = {
      mode: options.mode || 'spike',
      subMode: options.subMode || (options.mode === 'pass' ? 'forearm' : 'spike'),
      handedness: options.handedness || 'right',
      cameraAngle: options.cameraAngle || 'side',
      history: options.history,
      aspectRatio: options.aspectRatio || 1,
      worldLandmarks: options.worldLandmarks || null,
    };
    return normalized.mode === 'pass'
      ? analyzePassFrame(landmarks, normalized)
      : analyzeSpikeFrame(landmarks, normalized);
  },
  summarizeSession(frameRecords, options = {}) {
    return summarizeVolleyballSession(frameRecords, options);
  },
};

SportRegistry.register(VOLLEYBALL_SPORT);
