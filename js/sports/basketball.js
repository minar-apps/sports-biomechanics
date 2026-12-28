/**
 * Basketball biomechanics analysis engine — shooting-first (Jump Shot, Free Throw, Three-Pointer)
 * plus Driving Layup & Floater. Uses aspect-ratio-corrected 2D geometry, 3D worldLandmarks
 * for interior joint angles, and in-frame boundary guards.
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

const STATUS_SEVERITY = {
  unknown: 0,
  good: 1,
  watch: 2,
  fix: 3,
};

function mergeStatus(existing, incoming) {
  if (!existing) return incoming;
  return (STATUS_SEVERITY[incoming] || 0) > (STATUS_SEVERITY[existing] || 0)
    ? incoming
    : existing;
}

function scoreForStatus(status, deviationRatio = 0) {
  const d = clamp(deviationRatio, 0, 1);
  if (status === 'good') return Math.round(96 - d * 11);
  if (status === 'watch') return Math.round(74 - d * 14);
  if (status === 'fix') return Math.round(48 - d * 22);
  return null;
}

function getPoint(landmarks, idx, rawLandmarks = null) {
  if (!Array.isArray(landmarks)) return null;
  const pt = landmarks[idx];
  const rawPt = Array.isArray(rawLandmarks) ? rawLandmarks[idx] : pt;
  return isInFrame(rawPt) && isVisible(pt) ? pt : null;
}

function getBasketballIndices(handedness) {
  const isRight = handedness !== 'left';
  if (isRight) {
    return {
      shootShoulder: LANDMARKS.RIGHT_SHOULDER,
      shootElbow: LANDMARKS.RIGHT_ELBOW,
      shootWrist: LANDMARKS.RIGHT_WRIST,
      shootIndex: LANDMARKS.RIGHT_INDEX,
      guideShoulder: LANDMARKS.LEFT_SHOULDER,
      guideElbow: LANDMARKS.LEFT_ELBOW,
      guideWrist: LANDMARKS.LEFT_WRIST,
      leadHip: LANDMARKS.RIGHT_HIP,
      leadKnee: LANDMARKS.RIGHT_KNEE,
      leadAnkle: LANDMARKS.RIGHT_ANKLE,
      leadHeel: LANDMARKS.RIGHT_HEEL,
      leadFoot: LANDMARKS.RIGHT_FOOT_INDEX,
      trailHip: LANDMARKS.LEFT_HIP,
      trailKnee: LANDMARKS.LEFT_KNEE,
      trailAnkle: LANDMARKS.LEFT_ANKLE,
    };
  }
  return {
    shootShoulder: LANDMARKS.LEFT_SHOULDER,
    shootElbow: LANDMARKS.LEFT_ELBOW,
    shootWrist: LANDMARKS.LEFT_WRIST,
    shootIndex: LANDMARKS.LEFT_INDEX,
    guideShoulder: LANDMARKS.RIGHT_SHOULDER,
    guideElbow: LANDMARKS.RIGHT_ELBOW,
    guideWrist: LANDMARKS.RIGHT_WRIST,
    leadHip: LANDMARKS.LEFT_HIP,
    leadKnee: LANDMARKS.LEFT_KNEE,
    leadAnkle: LANDMARKS.LEFT_ANKLE,
    leadHeel: LANDMARKS.LEFT_HEEL,
    leadFoot: LANDMARKS.LEFT_FOOT_INDEX,
    trailHip: LANDMARKS.RIGHT_HIP,
    trailKnee: LANDMARKS.RIGHT_KNEE,
    trailAnkle: LANDMARKS.RIGHT_ANKLE,
  };
}

/**
 * Compute launch angle above horizontal (0..90 deg) on aspect-corrected points.
 */
function calcElevationAngleDeg(fromPt, toPt) {
  if (!fromPt || !toPt) return null;
  const dx = Math.abs(toPt.x - fromPt.x);
  const dy = fromPt.y - toPt.y; // + when toPt is higher than fromPt
  if (Math.hypot(dx, dy) < 1e-5) return null;
  return clamp(Math.atan2(dy, Math.max(dx, 1e-5)) * (180 / Math.PI), 0, 90);
}

/**
 * Determine facing direction (+1 right, -1 left) from nose/ears/wrists.
 */
function inferFacingSign(scaled, raw, idx) {
  const nose = getPoint(scaled, LANDMARKS.NOSE, raw);
  const lEar = getPoint(scaled, LANDMARKS.LEFT_EAR, raw);
  const rEar = getPoint(scaled, LANDMARKS.RIGHT_EAR, raw);
  const sSh = getPoint(scaled, idx.shootShoulder, raw);
  const sWr = getPoint(scaled, idx.shootWrist, raw);

  if (nose && (lEar || rEar)) {
    const earX = lEar && rEar ? (lEar.x + rEar.x) * 0.5 : (lEar || rEar).x;
    if (Math.abs(nose.x - earX) > 0.008) {
      return nose.x >= earX ? 1 : -1;
    }
  }
  if (sSh && sWr && Math.abs(sWr.x - sSh.x) > 0.015) {
    return sWr.x >= sSh.x ? 1 : -1;
  }
  return 1;
}

/**
 * Compute relative vertical jump elevation (% of standing body height) using in-frame ankles.
 */
function computeJumpElevation(rawLandmarks, idx, history, bodyHeight) {
  const leadAnkle = getPoint(rawLandmarks, idx.leadAnkle, rawLandmarks);
  const trailAnkle = getPoint(rawLandmarks, idx.trailAnkle, rawLandmarks);
  const curAnkleY = leadAnkle && trailAnkle
    ? Math.max(leadAnkle.y, trailAnkle.y)
    : (leadAnkle || trailAnkle)?.y;

  if (!Number.isFinite(curAnkleY) || !Number.isFinite(bodyHeight) || bodyHeight < 0.1) {
    return { liftPct: 0, baselineAnkleY: curAnkleY ?? 0.85, rising: false, descending: false, valid: false };
  }

  let baselineY = curAnkleY;
  let prevAnkleY = null;
  if (Array.isArray(history) && history.length > 0) {
    for (const rec of history) {
      const lm = rec?.landmarks;
      if (!Array.isArray(lm)) continue;
      const la = lm[idx.leadAnkle];
      const ta = lm[idx.trailAnkle];
      const ay = isInFrame(la) && isInFrame(ta)
        ? Math.max(la.y, ta.y)
        : isInFrame(la) ? la.y : isInFrame(ta) ? ta.y : null;
      if (Number.isFinite(ay) && ay > baselineY) {
        baselineY = ay;
      }
    }
    const recent = history[history.length - 1]?.landmarks;
    if (Array.isArray(recent)) {
      const rla = recent[idx.leadAnkle];
      const rta = recent[idx.trailAnkle];
      prevAnkleY = isInFrame(rla) && isInFrame(rta)
        ? Math.max(rla.y, rta.y)
        : isInFrame(rla) ? rla.y : isInFrame(rta) ? rta.y : null;
    }
  }

  const liftNorm = Math.max(0, baselineY - curAnkleY);
  const liftPct = clamp((liftNorm / bodyHeight) * 100, 0, 50);
  const dy = prevAnkleY != null ? curAnkleY - prevAnkleY : 0;
  return {
    liftPct,
    baselineAnkleY: baselineY,
    rising: dy < -0.0025,
    descending: dy > 0.0025,
    valid: true,
  };
}

/**
 * Detect shooting phase from pose + recent trajectory.
 */
function detectShootingPhase(raw, idx, elbowAngle, kneeAngle, jumpInfo, history, torsoH) {
  const sSh = getPoint(raw, idx.shootShoulder, raw);
  const sWr = getPoint(raw, idx.shootWrist, raw);
  const nose = getPoint(raw, LANDMARKS.NOSE, raw);
  const th = torsoH || 0.2;
  const refHeadY = nose ? nose.y : (sSh ? sSh.y - th * 0.42 : 0.3);

  const wristHigh = sWr && sSh ? sWr.y < refHeadY - th * 0.16 : false;
  const wristInSetZone = sWr && sSh ? sWr.y < sSh.y + th * 0.12 : false;

  let sawReleaseRecently = false;
  if (Array.isArray(history) && history.length >= 2) {
    const tail = history.slice(-14);
    sawReleaseRecently = tail.some(
      (r) => r?.analysis?.phase === 'Release' || r?.analysis?.phase === 'Follow-Through'
    );
  }

  if (wristHigh && Number.isFinite(elbowAngle) && elbowAngle >= 146) {
    if (sawReleaseRecently && (jumpInfo.descending || jumpInfo.liftPct < 3 || elbowAngle >= 162)) {
      return 'Follow-Through';
    }
    return 'Release';
  }

  if (sawReleaseRecently && wristInSetZone && Number.isFinite(elbowAngle) && elbowAngle >= 132) {
    return 'Follow-Through';
  }

  if (jumpInfo.valid && jumpInfo.liftPct >= 3.5 && wristInSetZone) {
    return 'Rise / Jump';
  }

  if (wristInSetZone && Number.isFinite(elbowAngle) && elbowAngle < 146) {
    return 'Set Point';
  }

  if (Number.isFinite(kneeAngle) && kneeAngle < 148) {
    return 'Dip / Load';
  }

  return 'Gather / Setup';
}

function analyzeShootingFrame(landmarks, options) {
  const {
    subMode = 'jumpshot',
    handedness = 'right',
    cameraAngle = 'side',
    history = [],
    aspectRatio = 1,
    worldLandmarks = null,
  } = options;
  const idx = getBasketballIndices(handedness);
  const isFreeThrow = subMode === 'freethrow';
  const isThreePt = subMode === 'threept';
  const scaled = scaleLandmarksForAspect(landmarks, aspectRatio);

  const sSh = getPoint(scaled, idx.shootShoulder, landmarks);
  const sEl = getPoint(scaled, idx.shootElbow, landmarks);
  const sWr = getPoint(scaled, idx.shootWrist, landmarks);
  const gSh = getPoint(scaled, idx.guideShoulder, landmarks);
  const lHip = getPoint(scaled, idx.leadHip, landmarks);
  const lAnkle = getPoint(scaled, idx.leadAnkle, landmarks);
  const tHip = getPoint(scaled, idx.trailHip, landmarks);
  const tAnkle = getPoint(scaled, idx.trailAnkle, landmarks);
  const nose = getPoint(scaled, LANDMARKS.NOSE, landmarks);

  // Raw coordinates for canvas overlay guides
  const rawSWr = getPoint(landmarks, idx.shootWrist, landmarks);
  const rawSSh = getPoint(landmarks, idx.shootShoulder, landmarks);
  const rawGSh = getPoint(landmarks, idx.guideShoulder, landmarks);
  const rawLHip = getPoint(landmarks, idx.leadHip, landmarks);
  const rawTHip = getPoint(landmarks, idx.trailHip, landmarks);
  const rawLAnkle = getPoint(landmarks, idx.leadAnkle, landmarks);
  const rawTAnkle = getPoint(landmarks, idx.trailAnkle, landmarks);
  const rawShMid = rawSSh && rawGSh ? midpoint(rawSSh, rawGSh) : (rawSSh || rawGSh);
  const rawHipMid = rawLHip && rawTHip ? midpoint(rawLHip, rawTHip) : (rawLHip || rawTHip);
  const rawAnkleMid = rawLAnkle && rawTAnkle ? midpoint(rawLAnkle, rawTAnkle) : (rawLAnkle || rawTAnkle);

  const shMid = sSh && gSh ? midpoint(sSh, gSh) : (sSh || gSh);
  const hipMid = lHip && tHip ? midpoint(lHip, tHip) : (lHip || tHip);
  const ankleMid = lAnkle && tAnkle ? midpoint(lAnkle, tAnkle) : (lAnkle || tAnkle);
  const torsoH = shMid && hipMid ? Math.max(0.08, distance2D(shMid, hipMid)) : 0.21;
  const bodyH = nose && ankleMid ? Math.max(0.32, Math.abs(ankleMid.y - nose.y) * 1.12) : torsoH * 3.1;

  const elbowRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.shootShoulder, idx.shootElbow, idx.shootWrist);
  const leadKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.leadHip, idx.leadKnee, idx.leadAnkle);
  const trailKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.trailHip, idx.trailKnee, idx.trailAnkle);
  const wristSnapRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.shootElbow, idx.shootWrist, idx.shootIndex);

  const elbowAngle = elbowRes.angle;
  const kneeAngle = Number.isFinite(leadKneeRes.angle) && Number.isFinite(trailKneeRes.angle)
    ? (leadKneeRes.angle + trailKneeRes.angle) * 0.5
    : (leadKneeRes.angle ?? trailKneeRes.angle);
  const has3D = elbowRes.source === '3D' || leadKneeRes.source === '3D' || trailKneeRes.source === '3D';

  const jumpInfo = computeJumpElevation(landmarks, idx, history, bodyH);
  const phase = detectShootingPhase(landmarks, idx, elbowAngle, kneeAngle, jumpInfo, history, torsoH);
  const facing = inferFacingSign(scaled, landmarks, idx);

  const metrics = [];
  const jointStatuses = {};
  const guides = [];

  const recordJoints = (joints, status) => {
    for (const j of joints) {
      if (typeof j === 'number') {
        jointStatuses[j] = mergeStatus(jointStatuses[j], status);
      }
    }
  };

  /* 1. Release Angle (aspect-corrected!) */
  let releaseAngleDeg = null;
  if (sEl && sWr && sSh) {
    const forearmDeg = calcElevationAngleDeg(sEl, sWr);
    const armLineDeg = calcElevationAngleDeg(sSh, sWr);
    if (Number.isFinite(forearmDeg) && Number.isFinite(armLineDeg)) {
      releaseAngleDeg = phase === 'Release' || phase === 'Follow-Through'
        ? forearmDeg * 0.65 + armLineDeg * 0.35
        : forearmDeg * 0.5 + armLineDeg * 0.5;
    } else {
      releaseAngleDeg = forearmDeg ?? armLineDeg;
    }

    const idealMin = isFreeThrow ? 49 : isThreePt ? 46 : 48;
    const idealMax = isFreeThrow ? 58 : isThreePt ? 55 : 57;
    const activeShotPhase = phase === 'Release' || phase === 'Follow-Through' || phase === 'Rise / Jump';

    let status = 'good';
    let summary = '';
    let fix = '';

    if (!activeShotPhase) {
      status = 'good';
      summary = `Arm is loading in ${phase} — release angle locks in as you extend upward toward the rim.`;
      fix = 'Keep your forearm stacked smoothly underneath the ball so it launches straight up and out at release.';
    } else if (releaseAngleDeg >= idealMin && releaseAngleDeg <= idealMax) {
      status = 'good';
      summary = `Crisp ${Math.round(releaseAngleDeg)}° release trajectory — right in the high-percentage NBA/FIBA launch window.`;
      fix = 'Maintain this high elbow finish through the brow for consistent soft touch.';
    } else if (releaseAngleDeg < idealMin) {
      const deficit = idealMin - releaseAngleDeg;
      status = deficit >= 6 ? 'fix' : 'watch';
      summary = `Release is slightly flat (${Math.round(releaseAngleDeg)}°), reducing your margin for error at the rim.`;
      fix = 'Lift your shooting elbow above your eyebrow at release instead of pushing forward from chest level.';
    } else {
      const excess = releaseAngleDeg - idealMax;
      status = excess >= 9 ? 'fix' : 'watch';
      summary = `Release angle is very steep (${Math.round(releaseAngleDeg)}°), which can rob distance and leave shots short.`;
      fix = 'Direct your fingertips slightly more toward the front of the rim while keeping your elbow tall.';
    }

    metrics.push({
      id: 'release_angle',
      name: 'Release Angle',
      value: Math.round(releaseAngleDeg),
      unit: '°',
      displayValue: `${Math.round(releaseAngleDeg)}°`,
      targetText: `${idealMin}°–${idealMax}°`,
      status,
      summary,
      fix,
      drill: 'One-Hand Form Shooting (3 ft): Shoot 20 swishes finishing with your shooting elbow above eyebrow height.',
      joints: [idx.shootShoulder, idx.shootElbow, idx.shootWrist],
      angleVertex: null,
    });
    recordJoints([idx.shootWrist], status);

    if (activeShotPhase && rawSWr) {
      const rad = releaseAngleDeg * (Math.PI / 180);
      const rayLen = 0.16;
      const ar = Number.isFinite(aspectRatio) && aspectRatio > 0.1 ? aspectRatio : 1;
      guides.push({
        p1: { x: rawSWr.x, y: rawSWr.y },
        p2: {
          x: clamp(rawSWr.x + (facing * Math.cos(rad) * rayLen) / ar, 0.04, 0.96),
          y: clamp(rawSWr.y - Math.sin(rad) * rayLen, 0.04, 0.92),
        },
        status,
        dashed: true,
        label: `Release ${Math.round(releaseAngleDeg)}°`,
      });
    }
  }

  /* 2. Projected Shot Arc */
  let projectedArcDeg = null;
  if (Number.isFinite(releaseAngleDeg) && sWr && (ankleMid || hipMid)) {
    const baseY = ankleMid ? ankleMid.y : (hipMid.y + torsoH * 1.55);
    const releaseHeightRatio = clamp((baseY - sWr.y) / bodyH, 0.55, 1.35);
    const heightBonus = (releaseHeightRatio - 0.95) * 6;
    projectedArcDeg = clamp(releaseAngleDeg - 4 + heightBonus, 24, 65);
    const arcMin = 44;
    const arcMax = 53;
    const activeShotPhase = phase === 'Release' || phase === 'Follow-Through';

    let status = 'good';
    let summary = '';
    let fix = '';

    if (!activeShotPhase) {
      status = 'good';
      summary = 'Shot arc is projected at peak release and follow-through based on launch angle and release height.';
      fix = 'Rise fully through your hips and finish high to give the ball a soft, forgiving entry angle.';
    } else if (projectedArcDeg >= arcMin && projectedArcDeg <= arcMax) {
      status = 'good';
      summary = `Estimated ${Math.round(projectedArcDeg)}° rim entry arc — maximizes effective rim width for soft shooter's bounces.`;
      fix = 'Keep repeating this smooth upward lift; your peak flight height looks ideal.';
    } else if (projectedArcDeg < arcMin) {
      const diff = arcMin - projectedArcDeg;
      status = diff >= 5 ? 'fix' : 'watch';
      summary = `Projected arc is flat (${Math.round(projectedArcDeg)}°), shrinking the target area of the hoop.`;
      fix = 'Think "up, not out" — drive upward through your legs and finish with your elbow finishing above your eyes.';
    } else {
      const diff = projectedArcDeg - arcMax;
      status = diff >= 8 ? 'fix' : 'watch';
      summary = `Projected arc is extra high (${Math.round(projectedArcDeg)}°), which requires extra force from deep range.`;
      fix = 'Blend your upward lift with a smooth forward wrist snap toward the back rim.';
    }

    metrics.push({
      id: 'shot_arc',
      name: 'Projected Shot Arc',
      value: Math.round(projectedArcDeg),
      unit: '°',
      displayValue: `${Math.round(projectedArcDeg)}°`,
      targetText: `${arcMin}°–${arcMax}° entry`,
      status,
      summary,
      fix,
      drill: 'Rainbow Over-the-Hand Drill: Shoot from 6 ft over a coach or stick held high in front to groove a 47°+ rainbow arc.',
      joints: [idx.shootWrist],
      angleVertex: null,
    });
  }

  /* 3. Shooting Elbow */
  if (sSh && sEl && sWr && Number.isFinite(elbowAngle)) {
    let status = 'good';
    let displayValue = `${Math.round(elbowAngle)}°`;
    let targetText = '85°–105° set · 160°+ rel';
    let summary = '';
    let fix = '';

    if (cameraAngle === 'front') {
      const expectedX = (sSh.x + sWr.x) * 0.5;
      const flareRatio = Math.abs(sEl.x - expectedX) / torsoH;
      const flareDeg = Math.round(clamp(flareRatio * 68, 0, 45));
      displayValue = `${flareDeg}° flare`;
      targetText = '≤ 10° tucked';

      if (flareDeg <= 10) {
        status = 'good';
        summary = `Shooting elbow stays neatly stacked under the ball (${flareDeg}° flare) for a straight flight path.`;
        fix = 'Keep your shooting elbow, hip, and rim aligned in the same vertical plane.';
      } else if (flareDeg <= 18) {
        status = 'watch';
        summary = `Slight elbow flare (${flareDeg}°) ("chicken wing") — can cause left/right misses.`;
        fix = 'Turn your feet slightly (10°–15°) away from your shooting side so your elbow tucks naturally under the ball.';
      } else {
        status = 'fix';
        summary = `Noticeable elbow flare (${flareDeg}°) pulling the shooting forearm out of line with the basket.`;
        fix = 'Slight 15° foot turn + relax your shooting shoulder so the elbow points straight at the rim.';
      }

      metrics.push({
        id: 'shooting_elbow',
        name: 'Elbow Alignment (Tuck)',
        value: flareDeg,
        unit: '°',
        displayValue,
        targetText,
        status,
        source: elbowRes.source,
        summary,
        fix,
        drill: 'Wall Elbow-Slide Drill: Stand sideways next to a wall and lift into your set point without your elbow flaring out.',
        joints: [idx.shootShoulder, idx.shootElbow, idx.shootWrist],
        angleVertex: idx.shootElbow,
      });
      recordJoints([idx.shootShoulder, idx.shootElbow, idx.shootWrist], status);
    } else {
      if (phase === 'Set Point' || phase === 'Dip / Load' || phase === 'Gather / Setup') {
        targetText = '85°–105° at set';
        if (elbowAngle >= 82 && elbowAngle <= 112) {
          status = 'good';
          summary = `Compact ${Math.round(elbowAngle)}° shooting pocket — strong spring-loaded lever underneath the ball.`;
          fix = 'Keep the ball resting on your finger pads with a small daylight gap under your palm.';
        } else if (elbowAngle < 82) {
          status = elbowAngle < 68 ? 'fix' : 'watch';
          summary = `Elbow is tightly pinched (${Math.round(elbowAngle)}°), pulling the ball back over your head like a catapult.`;
          fix = 'Open your forearm slightly forward near 90° so the shot flows upward in one smooth motion.';
        } else {
          status = elbowAngle > 134 ? 'fix' : 'watch';
          summary = `Elbow is quite open (${Math.round(elbowAngle)}°) in the pocket, which can turn the shot into a two-handed push.`;
          fix = 'Load the elbow closer to a crisp 90° "L" under the ball before driving upward.';
        }
      } else {
        targetText = '158°–180° at release';
        if (elbowAngle >= 156) {
          status = 'good';
          summary = `Full ${Math.round(elbowAngle)}° arm extension at release — clean power transfer and repeatable range.`;
          fix = 'Keep locking out smoothly without snapping harshly at the shoulder.';
        } else if (elbowAngle >= 142) {
          status = 'watch';
          summary = `Slightly short-armed release (${Math.round(elbowAngle)}°) — leaves easy power and arc on the table.`;
          fix = 'Finish tall by extending your shooting elbow fully through the release point.';
        } else {
          status = 'fix';
          summary = `Short-armed release (${Math.round(elbowAngle)}°) — cutting extension early causes inconsistent distance.`;
          fix = 'Reach high toward the top of the backboard square and finish with a fully straight shooting arm.';
        }
      }

      metrics.push({
        id: 'shooting_elbow',
        name: 'Shooting Elbow',
        value: Math.round(elbowAngle),
        unit: '°',
        displayValue,
        targetText,
        status,
        source: elbowRes.source,
        summary,
        fix,
        drill: 'BEEF Mirror Form Shots: Pause 1 second at your 90° set point, then extend straight up to a 170°+ finish.',
        joints: [idx.shootShoulder, idx.shootElbow, idx.shootWrist],
        angleVertex: idx.shootElbow,
      });
      recordJoints([idx.shootShoulder, idx.shootElbow, idx.shootWrist], status);
    }
  }

  /* 4. Knee Bend (Athletic Load & Triple Extension) */
  if (Number.isFinite(kneeAngle)) {
    let status = 'good';
    let targetText = '115°–142° load · 160°+ rise';
    let summary = '';
    let fix = '';

    if (phase === 'Dip / Load' || phase === 'Gather / Setup' || phase === 'Set Point') {
      const minKnee = isThreePt ? 110 : 115;
      const maxKnee = isFreeThrow ? 148 : 142;
      targetText = `${minKnee}°–${maxKnee}° load`;
      if (kneeAngle >= minKnee && kneeAngle <= maxKnee) {
        status = 'good';
        summary = `Athletic ${Math.round(kneeAngle)}° knee bend — legs are coiled to generate smooth, effortless range.`;
        fix = 'Sync your hip drop with the ball dip so legs and arms rise together in one rhythm.';
      } else if (kneeAngle > maxKnee) {
        status = kneeAngle > maxKnee + 13 ? 'fix' : 'watch';
        summary = `Legs are too stiff (${Math.round(kneeAngle)}°), forcing your upper body and arms to push the shot.`;
        fix = 'Drop your hips slightly into an athletic chair stance (120°–135° knee bend) before lifting the ball.';
      } else {
        status = kneeAngle < 96 ? 'fix' : 'watch';
        summary = `Very deep knee squat (${Math.round(kneeAngle)}°) slows your release speed and hurts rhythm.`;
        fix = 'Keep a quick, springy athletic bend rather than sitting all the way down.';
      }
    } else {
      targetText = '158°–180° extension';
      if (kneeAngle >= 156) {
        status = 'good';
        summary = `Clean leg extension (${Math.round(kneeAngle)}°) driving smooth vertical lift into the release.`;
        fix = 'Keep transferring energy straight up through ankles, knees, and hips.';
      } else if (kneeAngle >= 142) {
        status = 'watch';
        summary = `Knees stay slightly bent (${Math.round(kneeAngle)}°) through release — leaving leg power unused.`;
        fix = 'Drive fully through the balls of your feet as the shooting arm extends upward.';
      } else {
        status = 'fix';
        summary = `Releasing while still crouched (${Math.round(kneeAngle)}°) breaks the kinetic chain and flattens the shot.`;
        fix = 'Push the floor away cleanly before releasing at the top of your rise.';
      }
    }

    metrics.push({
      id: 'knee_bend',
      name: 'Knee Bend (Leg Drive)',
      value: Math.round(kneeAngle),
      unit: '°',
      displayValue: `${Math.round(kneeAngle)}°`,
      targetText,
      status,
      source: leadKneeRes.source || trailKneeRes.source,
      summary,
      fix,
      drill: 'Drop-and-Pop Rhythm Shots: Catch on the hop with knees loaded near 130°, then rise smoothly in one fluid beat.',
      joints: [idx.leadHip, idx.leadKnee, idx.leadAnkle],
      angleVertex: idx.leadKnee,
    });
    recordJoints([idx.leadHip, idx.leadKnee, idx.leadAnkle], status);
  }

  /* 5. Follow-Through (Gooseneck Hold & High Finish) */
  if (sEl && sWr && sSh) {
    const wristSnapAngle = wristSnapRes.angle;
    const headTopY = nose ? nose.y - torsoH * 0.16 : sSh.y - torsoH * 0.5;
    const wristAboveHead = sWr.y < headTopY;
    const isFinishPhase = phase === 'Release' || phase === 'Follow-Through';

    let status = 'good';
    let displayValue = wristAboveHead ? 'High Finish' : 'Loading';
    let summary = '';
    let fix = '';

    if (!isFinishPhase) {
      displayValue = 'Pending';
      summary = 'Follow-through gooseneck is graded at release and finish once the arm extends overhead.';
      fix = 'Plan to snap your wrist softly down ("hand in the cookie jar") and hold it until the ball reaches the rim.';
    } else {
      const hasFullExt = Number.isFinite(elbowAngle) && elbowAngle >= 156;
      const hasSnap = !Number.isFinite(wristSnapAngle) || wristSnapAngle <= 155;
      displayValue = wristAboveHead && hasFullExt ? 'Locked High' : wristAboveHead ? 'Partial Ext.' : 'Low Finish';

      if (wristAboveHead && hasFullExt && hasSnap) {
        status = 'good';
        summary = 'Textbook gooseneck follow-through — wrist high above head with clean finger flick for tight backspin.';
        fix = 'Hold that exact gooseneck pose until the ball swishes through the net.';
      } else if (wristAboveHead && (hasFullExt || hasSnap)) {
        status = 'watch';
        summary = hasFullExt
          ? 'Arm extends tall, but wrist snap looks slightly stiff — snap index & middle fingers softly down.'
          : 'Finish height is good, but extend your shooting elbow slightly further before snapping your wrist.';
        fix = 'Let your index and middle fingers roll off the ball last, pointing gently down toward the rim.';
      } else {
        status = 'fix';
        summary = 'Low or pulled-back follow-through — recoiling early kills backspin and causes short misses.';
        fix = 'Freeze your shooting hand high above your forehead ("reach into the cookie jar") for 1 full second.';
      }
    }

    metrics.push({
      id: 'follow_through',
      name: 'Follow-Through (Gooseneck)',
      value: isFinishPhase ? (status === 'good' ? 95 : status === 'watch' ? 72 : 45) : 90,
      unit: '',
      displayValue,
      targetText: 'High wrist + full snap',
      status,
      summary,
      fix,
      drill: '2-Second Cookie Jar Freeze: Make 15 close-range shots where you hold your gooseneck frozen until the ball bounces twice.',
      joints: [idx.shootElbow, idx.shootWrist],
      angleVertex: null,
    });
    recordJoints([idx.shootWrist], status);
  }

  /* 6. Balance & Posture */
  if (shMid && hipMid) {
    const torsoTiltAbs = Math.abs(calcSegmentTiltFromVertical(shMid, hipMid) || 0);
    const shLevelAbs = sSh && gSh ? Math.abs(calcSegmentTiltFromHorizontal(sSh, gSh) || 0) : 0;
    const balanceVal = cameraAngle === 'front' ? Math.max(torsoTiltAbs, shLevelAbs) : torsoTiltAbs;
    const maxGood = isFreeThrow ? 9 : 13;
    const maxWatch = isFreeThrow ? 16 : 21;

    let status = 'good';
    let summary = '';
    let fix = '';

    if (balanceVal <= maxGood) {
      status = 'good';
      summary = `Composed, upright balance (${Math.round(balanceVal)}° torso lean) keeping your eyes quiet on the rim.`;
      fix = 'Keep jumping straight up and landing softly on the exact same spot.';
    } else if (balanceVal <= maxWatch) {
      status = 'watch';
      summary = `Mild torso drift (${Math.round(balanceVal)}°) — slight forward or backward sway reduces repeatability.`;
      fix = 'Keep your chest stacked over your hips and let your shoulders sway slightly back naturally without lunging.';
    } else {
      status = 'fix';
      summary = `Noticeable balance drift (${Math.round(balanceVal)}° torso lean), throwing off shot alignment and touch.`;
      fix = 'Widen your base to shoulder width, quiet your head, and rise vertically instead of lunging forward or fading away.';
    }

    metrics.push({
      id: 'shot_balance',
      name: 'Balance & Posture',
      value: Math.round(balanceVal),
      unit: '°',
      displayValue: `${Math.round(balanceVal)}° lean`,
      targetText: `≤ ${maxGood}° upright`,
      status,
      summary,
      fix,
      drill: 'Stick-the-Landing Shots: Draw a chalk box around your feet and land balanced inside it on every jump shot.',
      joints: [idx.shootShoulder, idx.guideShoulder, idx.leadHip, idx.trailHip],
      angleVertex: null,
    });
    recordJoints([idx.leadHip, idx.trailHip], status);

    if (rawHipMid && rawShMid) {
      guides.push({
        type: 'vertical',
        x: rawHipMid.x,
        y1: Math.max(0.06, rawShMid.y - 0.14),
        y2: Math.min(0.94, (rawAnkleMid?.y ?? rawHipMid.y + 0.3) + 0.04),
        status,
        dashed: true,
        label: 'Balance Line',
      });
    }
  }

  /* 7. Jump Elevation & Energy Transfer */
  {
    const liftPct = Math.round(jumpInfo.liftPct);
    let status = 'good';
    let targetText = isFreeThrow ? '0%–5% grounded' : '8%–24% smooth lift';
    let displayValue = !jumpInfo.valid
      ? 'Feet cropped'
      : isFreeThrow && liftPct <= 3 ? 'Grounded' : `${liftPct}% lift`;
    let summary = '';
    let fix = '';

    if (!jumpInfo.valid) {
      status = 'unknown';
      summary = 'Ankles are outside the frame — step back slightly so both feet stay visible for jump elevation tracking.';
      fix = 'Frame full body head-to-toe to measure vertical lift and release timing.';
    } else if (isFreeThrow) {
      if (liftPct <= 5) {
        status = 'good';
        summary = 'Stable, grounded free-throw base rising smoothly onto the balls of your feet without jumping over the line.';
        fix = 'Keep both heels lifting evenly through your finish for repeatable free-throw rhythm.';
      } else {
        status = liftPct > 10 ? 'fix' : 'watch';
        summary = `Excessive hop (${liftPct}% lift) on a free throw adds unnecessary timing variability.`;
        fix = 'Stay grounded through your toes so your free-throw routine stays effortless and identical under pressure.';
      }
    } else if (phase === 'Release' || phase === 'Rise / Jump' || phase === 'Follow-Through') {
      if (liftPct >= 7 && liftPct <= 28) {
        if (phase === 'Release' && jumpInfo.descending) {
          status = 'watch';
          summary = `Good ${liftPct}% jump height, but you appear to release slightly on the way down ("hitch").`;
          fix = 'Release a split-second earlier — just before the apex of your jump — so upward momentum powers the ball.';
        } else {
          status = 'good';
          summary = `Balanced ${liftPct}% vertical jump lift with crisp energy transfer into your release.`;
          fix = 'Keep jumping straight up on balance rather than drifting sideways.';
        }
      } else if (liftPct < 7) {
        status = isThreePt ? 'good' : 'watch';
        summary = isThreePt
          ? `Compact ${liftPct}% lift — great 1-motion energy transfer for deep range.`
          : `Low jump elevation (${liftPct}% lift) — adding a crisp athletic pop helps shoot over contests.`;
        fix = 'Load your knees smoothly and explode straight up off the balls of your feet.';
      } else {
        status = 'watch';
        summary = `Very high jump (${liftPct}% lift) can make release timing harder to repeat consistently.`;
        fix = 'Prioritize a smooth, repeatable vertical lift over max-effort jumping on open catch-and-shoot looks.';
      }
    } else {
      displayValue = liftPct > 1 ? `${liftPct}% lift` : 'Loading';
      summary = 'Jump elevation and upward energy transfer are measured as you elevate into release.';
      fix = 'Keep weight balanced on the balls of your feet so you can spring vertically in one motion.';
    }

    metrics.push({
      id: 'jump_lift',
      name: isFreeThrow ? 'Base Stability (Heel Lift)' : 'Jump Elevation & Timing',
      value: jumpInfo.valid ? liftPct : null,
      unit: '%',
      displayValue,
      targetText,
      status,
      summary,
      fix,
      drill: isFreeThrow
        ? 'No-Jump Rhythm Free Throws: Shoot 15 consecutive free throws rising smoothly onto your toes without leaving the floor.'
        : '1-2 Rhythm Hop Shooting: Step into your catch, rise straight up, and release cleanly right before peak jump height.',
      joints: [idx.leadAnkle, idx.trailAnkle],
      angleVertex: null,
    });
    if (status !== 'unknown') recordJoints([idx.leadAnkle, idx.trailAnkle], status);
  }

  const scores = metrics
    .map((m) => scoreForStatus(m.status, 0.25))
    .filter((v) => typeof v === 'number');
  const overallScore = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : 80;
  const hasFix = metrics.some((m) => m.status === 'fix');
  const hasWatch = metrics.some((m) => m.status === 'watch');
  const overallStatus = hasFix ? 'fix' : hasWatch ? 'watch' : 'good';

  return {
    phase,
    measurementMode: has3D ? '3D' : '2D',
    overallScore,
    overallStatus,
    metrics,
    jointStatuses,
    guides,
    telemetry: {
      releaseAngleDeg: Number.isFinite(releaseAngleDeg) ? Math.round(releaseAngleDeg) : null,
      projectedArcDeg: Number.isFinite(projectedArcDeg) ? Math.round(projectedArcDeg) : null,
      jumpLiftPct: jumpInfo.valid ? Math.round(jumpInfo.liftPct) : null,
    },
  };
}

function analyzeLayupFrame(landmarks, options) {
  const {
    subMode = 'layup',
    handedness = 'right',
    history = [],
    aspectRatio = 1,
    worldLandmarks = null,
  } = options;
  const idx = getBasketballIndices(handedness);
  const isFloater = subMode === 'floater';
  const scaled = scaleLandmarksForAspect(landmarks, aspectRatio);

  const sSh = getPoint(scaled, idx.shootShoulder, landmarks);
  const sEl = getPoint(scaled, idx.shootElbow, landmarks);
  const sWr = getPoint(scaled, idx.shootWrist, landmarks);
  const gSh = getPoint(scaled, idx.guideShoulder, landmarks);
  const lHip = getPoint(scaled, idx.leadHip, landmarks);
  const lAnkle = getPoint(scaled, idx.leadAnkle, landmarks);
  const tHip = getPoint(scaled, idx.trailHip, landmarks);
  const tAnkle = getPoint(scaled, idx.trailAnkle, landmarks);
  const nose = getPoint(scaled, LANDMARKS.NOSE, landmarks);

  const rawSSh = getPoint(landmarks, idx.shootShoulder, landmarks);
  const rawGSh = getPoint(landmarks, idx.guideShoulder, landmarks);
  const rawLHip = getPoint(landmarks, idx.leadHip, landmarks);
  const rawTHip = getPoint(landmarks, idx.trailHip, landmarks);
  const rawLAnkle = getPoint(landmarks, idx.leadAnkle, landmarks);
  const rawTAnkle = getPoint(landmarks, idx.trailAnkle, landmarks);
  const rawShMid = rawSSh && rawGSh ? midpoint(rawSSh, rawGSh) : (rawSSh || rawGSh);
  const rawHipMid = rawLHip && rawTHip ? midpoint(rawLHip, rawTHip) : (rawLHip || rawTHip);
  const rawAnkleMid = rawLAnkle && rawTAnkle ? midpoint(rawLAnkle, rawTAnkle) : (rawLAnkle || rawTAnkle);

  const shMid = sSh && gSh ? midpoint(sSh, gSh) : (sSh || gSh);
  const hipMid = lHip && tHip ? midpoint(lHip, tHip) : (lHip || tHip);
  const ankleMid = lAnkle && tAnkle ? midpoint(lAnkle, tAnkle) : (lAnkle || tAnkle);
  const bodyH = nose && ankleMid ? Math.max(0.32, Math.abs(ankleMid.y - nose.y) * 1.12) : 0.65;

  const elbowRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.shootShoulder, idx.shootElbow, idx.shootWrist);
  const driveKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.leadHip, idx.leadKnee, idx.leadAnkle);
  const elbowAngle = elbowRes.angle;
  const driveKneeAngle = driveKneeRes.angle;
  const has3D = elbowRes.source === '3D' || driveKneeRes.source === '3D';

  const jumpInfo = computeJumpElevation(landmarks, idx, history, bodyH);
  const releaseAngleDeg = sEl && sWr ? calcElevationAngleDeg(sEl, sWr) : null;

  const wristHigh = sWr && nose ? sWr.y < nose.y - 0.03 : false;
  const phase = wristHigh && jumpInfo.liftPct >= 5
    ? 'Finish / Release'
    : jumpInfo.liftPct >= 3
    ? 'Takeoff / Knee Drive'
    : 'Gather / Two-Step';

  const metrics = [];
  const jointStatuses = {};
  const guides = [];
  const recordJoints = (joints, status) => {
    for (const j of joints) {
      if (typeof j === 'number') jointStatuses[j] = mergeStatus(jointStatuses[j], status);
    }
  };

  if (Number.isFinite(elbowAngle)) {
    const target = isFloater ? 148 : 158;
    const status = phase !== 'Finish / Release' ? 'good' : elbowAngle >= target ? 'good' : elbowAngle >= target - 16 ? 'watch' : 'fix';
    metrics.push({
      id: 'finish_extension',
      name: isFloater ? 'Floater Release Extension' : 'Rim Extension Height',
      value: Math.round(elbowAngle),
      unit: '°',
      displayValue: `${Math.round(elbowAngle)}°`,
      targetText: `${target}°+ finish`,
      status,
      source: elbowRes.source,
      summary: status === 'good'
        ? 'High, soft finish extending cleanly away from shot blockers.'
        : 'Finish is a little low — extend high toward the top corner of the backboard square.',
      fix: 'Reach tall with your finishing arm and kiss the ball softly high off the glass.',
      drill: 'Mikan Finishing Drill: 20 alternating high-glass layups focusing on full arm extension.',
      joints: [idx.shootShoulder, idx.shootElbow, idx.shootWrist],
      angleVertex: idx.shootElbow,
    });
    recordJoints([idx.shootShoulder, idx.shootElbow, idx.shootWrist], status);
  }

  if (Number.isFinite(releaseAngleDeg)) {
    const minAng = isFloater ? 52 : 48;
    const status = phase !== 'Finish / Release' ? 'good' : releaseAngleDeg >= minAng ? 'good' : releaseAngleDeg >= minAng - 8 ? 'watch' : 'fix';
    metrics.push({
      id: 'release_angle',
      name: isFloater ? 'Floater Arc Angle' : 'Soft-Touch Launch Angle',
      value: Math.round(releaseAngleDeg),
      unit: '°',
      displayValue: `${Math.round(releaseAngleDeg)}°`,
      targetText: `${minAng}°+ upward`,
      status,
      summary: status === 'good'
        ? `Soft upward touch (${Math.round(releaseAngleDeg)}°) giving the ball gentle hang time.`
        : `Angle is slightly flat (${Math.round(releaseAngleDeg)}°) — can bounce hard off the backboard.`,
      fix: 'Lift your palm softly toward the ceiling as you lay the ball up rather than pushing it forward.',
      drill: 'High-Glass Touch Drill: Aim for the top edge of the backboard box on 10 reps per hand.',
      joints: [idx.shootElbow, idx.shootWrist],
      angleVertex: null,
    });
  }

  if (Number.isFinite(driveKneeAngle)) {
    const status = phase === 'Gather / Two-Step'
      ? 'good'
      : driveKneeAngle <= 118 ? 'good' : driveKneeAngle <= 136 ? 'watch' : 'fix';
    metrics.push({
      id: 'knee_drive',
      name: 'Shooting-Side Knee Drive',
      value: Math.round(driveKneeAngle),
      unit: '°',
      displayValue: `${Math.round(driveKneeAngle)}°`,
      targetText: '≤ 115° high knee drive',
      status,
      source: driveKneeRes.source,
      summary: status === 'good'
        ? 'Explosive knee drive lifting your body vertically toward the basket.'
        : 'Drive your shooting-side knee up higher (like a string tied from elbow to knee) for extra lift.',
      fix: 'Punch your inside knee upward aggressively off your plant foot to convert horizontal speed into vertical height.',
      drill: 'One-Step Knee-Drive Layups: Focus on snapping knee and finishing wrist upward together.',
      joints: [idx.leadHip, idx.leadKnee, idx.leadAnkle],
      angleVertex: idx.leadKnee,
    });
    recordJoints([idx.leadHip, idx.leadKnee, idx.leadAnkle], status);
  }

  if (shMid && hipMid) {
    const lean = Math.round(Math.abs(calcSegmentTiltFromVertical(shMid, hipMid) || 0));
    const status = lean <= 16 ? 'good' : lean <= 24 ? 'watch' : 'fix';
    metrics.push({
      id: 'shot_balance',
      name: 'Airborne Body Control',
      value: lean,
      unit: '°',
      displayValue: `${lean}° lean`,
      targetText: '≤ 16° controlled',
      status,
      summary: status === 'good'
        ? `Controlled ${lean}° torso angle through takeoff and finish.`
        : `Body is leaning hard (${lean}°), making it harder to absorb contact and finish softly.`,
      fix: 'Keep your chest tall and eyes locked on your backboard target square.',
      drill: 'Two-Foot Power Gather Layups: Gather balanced on two feet before rising vertically.',
      joints: [idx.shootShoulder, idx.leadHip],
      angleVertex: null,
    });
    if (rawHipMid && rawShMid) {
      guides.push({
        type: 'vertical',
        x: rawHipMid.x,
        y1: Math.max(0.08, rawShMid.y - 0.12),
        y2: Math.min(0.94, (rawAnkleMid?.y ?? 0.85) + 0.04),
        status,
        dashed: true,
        label: 'Balance',
      });
    }
  }

  const scores = metrics.map((m) => scoreForStatus(m.status, 0.25)).filter((v) => typeof v === 'number');
  const overallScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 82;
  const hasFix = metrics.some((m) => m.status === 'fix');
  const hasWatch = metrics.some((m) => m.status === 'watch');

  return {
    phase,
    measurementMode: has3D ? '3D' : '2D',
    overallScore,
    overallStatus: hasFix ? 'fix' : hasWatch ? 'watch' : 'good',
    metrics,
    jointStatuses,
    guides,
    telemetry: {
      releaseAngleDeg: Number.isFinite(releaseAngleDeg) ? Math.round(releaseAngleDeg) : null,
      projectedArcDeg: null,
      jumpLiftPct: jumpInfo.valid ? Math.round(jumpInfo.liftPct) : null,
    },
  };
}

function summarizeBasketballSession(frameRecords, options = {}) {
  const mode = options.mode || 'shooting';
  const validFrames = (frameRecords || []).filter(
    (r) => r && r.analysis && Array.isArray(r.analysis.metrics) && r.analysis.metrics.length > 0
  );

  if (validFrames.length === 0) {
    return {
      overallScore: 0,
      overallStatus: 'unknown',
      frameCount: 0,
      keyFrames: [],
      topFixes: [],
      strengths: [],
      peakReleaseAngleDeg: null,
      peakProjectedArcDeg: null,
      peakJumpLiftPct: 0,
    };
  }

  const keyPhaseNames = mode === 'shooting'
    ? new Set(['Set Point', 'Release', 'Follow-Through'])
    : new Set(['Takeoff / Knee Drive', 'Finish / Release']);

  let scoreSum = 0;
  let weightSum = 0;
  let peakReleaseAngleDeg = null;
  let peakProjectedArcDeg = null;
  let peakJumpLiftPct = 0;

  for (const rec of validFrames) {
    const w = keyPhaseNames.has(rec.analysis.phase) ? 2 : 1;
    scoreSum += (rec.analysis.overallScore || 0) * w;
    weightSum += w;
    const tel = rec.analysis.telemetry;
    if (tel) {
      if (typeof tel.jumpLiftPct === 'number') {
        peakJumpLiftPct = Math.max(peakJumpLiftPct, tel.jumpLiftPct);
      }
      if (rec.analysis.phase === 'Release' || rec.analysis.phase === 'Finish / Release') {
        if (typeof tel.releaseAngleDeg === 'number') peakReleaseAngleDeg = tel.releaseAngleDeg;
        if (typeof tel.projectedArcDeg === 'number') peakProjectedArcDeg = tel.projectedArcDeg;
      }
    }
  }
  const overallScore = Math.round(scoreSum / weightSum);

  const pickPrimaryMetricId = (analysis) => {
    const sorted = [...analysis.metrics].sort(
      (a, b) => (STATUS_SEVERITY[b.status] || 0) - (STATUS_SEVERITY[a.status] || 0)
    );
    return sorted[0]?.id || null;
  };

  const keyFrames = [];
  const addKeyFrame = (label, rec, preferredMetricId = null) => {
    if (!rec) return;
    keyFrames.push({
      label,
      time: Math.round((rec.time || 0) * 100) / 100,
      status: rec.analysis.overallStatus,
      score: rec.analysis.overallScore,
      metricId: preferredMetricId || pickPrimaryMetricId(rec.analysis),
    });
  };

  if (mode === 'shooting') {
    const dipFrames = validFrames.filter((r) => r.analysis.phase === 'Dip / Load');
    const setFrames = validFrames.filter((r) => r.analysis.phase === 'Set Point');
    const relFrames = validFrames.filter((r) => r.analysis.phase === 'Release');
    const ftFrames = validFrames.filter((r) => r.analysis.phase === 'Follow-Through');

    if (dipFrames.length > 0) {
      const deepestDip = dipFrames.reduce((best, cur) => {
        const ck = cur.analysis.metrics.find((m) => m.id === 'knee_bend')?.value ?? 180;
        const bk = best.analysis.metrics.find((m) => m.id === 'knee_bend')?.value ?? 180;
        return ck < bk ? cur : best;
      }, dipFrames[0]);
      addKeyFrame('Dip / Load', deepestDip, 'knee_bend');
    }
    if (setFrames.length > 0) {
      addKeyFrame('Set Point', setFrames[Math.floor(setFrames.length / 2)], 'shooting_elbow');
    }
    if (relFrames.length > 0) {
      addKeyFrame('Peak Release', relFrames[Math.floor(relFrames.length / 2)], 'release_angle');
    }
    if (ftFrames.length > 0) {
      addKeyFrame('Follow-Through', ftFrames[Math.floor(ftFrames.length / 2)], 'follow_through');
    }
  } else {
    const takeFrames = validFrames.filter((r) => r.analysis.phase === 'Takeoff / Knee Drive');
    const finFrames = validFrames.filter((r) => r.analysis.phase === 'Finish / Release');
    if (takeFrames.length > 0) addKeyFrame('Takeoff / Knee Drive', takeFrames[Math.floor(takeFrames.length / 2)], 'knee_drive');
    if (finFrames.length > 0) addKeyFrame('Finish / Release', finFrames[Math.floor(finFrames.length / 2)], 'finish_extension');
  }

  const keyPhasePool = validFrames.filter((r) => keyPhaseNames.has(r.analysis.phase));
  const pool = keyPhasePool.length > 0 ? keyPhasePool : validFrames;
  const worstFrame = pool.reduce(
    (worst, cur) => (cur.analysis.overallScore < worst.analysis.overallScore ? cur : worst),
    pool[0]
  );
  if (worstFrame) {
    addKeyFrame('Needs Most Attention', worstFrame, pickPrimaryMetricId(worstFrame.analysis));
  }

  const metricStats = new Map();
  for (const rec of validFrames) {
    const inKey = keyPhaseNames.has(rec.analysis.phase);
    for (const m of rec.analysis.metrics) {
      if (m.status === 'unknown') continue;
      if (!metricStats.has(m.id)) metricStats.set(m.id, { all: [], keyOnly: [] });
      const bucket = metricStats.get(m.id);
      const entry = { time: rec.time || 0, metric: m };
      bucket.all.push(entry);
      if (inKey) bucket.keyOnly.push(entry);
    }
  }

  const topFixes = [];
  const strengths = [];
  for (const [metricId, bucket] of metricStats.entries()) {
    const entries = bucket.keyOnly.length > 0 && metricId !== 'knee_bend' ? bucket.keyOnly : bucket.all;
    let worst = entries[0];
    let fixFrames = 0;
    let watchFrames = 0;
    let goodFrames = 0;

    for (const e of entries) {
      const s = e.metric.status;
      if (s === 'fix') fixFrames++;
      else if (s === 'watch') watchFrames++;
      else if (s === 'good') goodFrames++;

      if ((STATUS_SEVERITY[s] || 0) > (STATUS_SEVERITY[worst.metric.status] || 0)) {
        worst = e;
      }
    }

    if (fixFrames > 0 || watchFrames > 0) {
      topFixes.push({
        metricId,
        name: worst.metric.name,
        worstValue: worst.metric.displayValue,
        targetText: worst.metric.targetText,
        status: worst.metric.status,
        time: Math.round(worst.time * 100) / 100,
        summary: worst.metric.summary,
        fix: worst.metric.fix,
        drill: worst.metric.drill,
        _severity: fixFrames > 0 ? 3 : 2,
        _count: fixFrames * 3 + watchFrames,
      });
    } else if (goodFrames > 0) {
      const rep = entries[Math.floor(entries.length / 2)].metric;
      strengths.push({
        name: rep.name,
        displayValue: rep.displayValue,
        summary: rep.summary,
      });
    }
  }

  topFixes.sort((a, b) => (b._severity - a._severity) || (b._count - a._count));
  const cleanedFixes = topFixes.slice(0, 4).map(({ _severity, _count, ...rest }) => rest);

  const hasFix = cleanedFixes.some((f) => f.status === 'fix');
  const hasWatch = cleanedFixes.some((f) => f.status === 'watch');
  let overallStatus = 'good';
  if (hasFix && overallScore < 84) overallStatus = 'fix';
  else if (hasFix || hasWatch || overallScore < 80) overallStatus = 'watch';

  return {
    overallScore,
    overallStatus,
    frameCount: validFrames.length,
    peakReleaseAngleDeg,
    peakProjectedArcDeg,
    peakJumpLiftPct,
    keyFrames,
    topFixes: cleanedFixes,
    strengths: strengths.slice(0, 4),
  };
}

export const BASKETBALL_SPORT = {
  id: 'basketball',
  name: 'Basketball',
  icon: '🏀',
  modes: [
    {
      id: 'shooting',
      label: 'Shooting',
      subModes: [
        { id: 'jumpshot', label: 'Jump Shot' },
        { id: 'freethrow', label: 'Free Throw' },
        { id: 'threept', label: 'Three-Pointer' },
      ],
    },
    {
      id: 'layup',
      label: 'Layup & Finish',
      subModes: [
        { id: 'layup', label: 'Driving Layup' },
        { id: 'floater', label: 'Runner / Floater' },
      ],
    },
  ],
  cameraAngles: [
    {
      id: 'side',
      label: 'Side-On',
      tip: 'Place camera 5–7 m to your shooting-arm side at chest height so feet, knees, elbow, and full release arc stay in frame.',
    },
    {
      id: 'front',
      label: 'Front / Back-On',
      tip: 'Place camera directly behind or facing the shooter along the hoop line. Best for elbow tuck alignment and body sway.',
    },
  ],

  analyzeFrame(landmarks, options = {}) {
    const normalized = {
      mode: options.mode || 'shooting',
      subMode: options.subMode || (options.mode === 'layup' ? 'layup' : 'jumpshot'),
      handedness: options.handedness || 'right',
      cameraAngle: options.cameraAngle || 'side',
      history: options.history,
      aspectRatio: options.aspectRatio || 1,
      worldLandmarks: options.worldLandmarks || null,
    };
    if (normalized.mode === 'layup') {
      return analyzeLayupFrame(landmarks, normalized);
    }
    return analyzeShootingFrame(landmarks, normalized);
  },

  summarizeSession(frameRecords, options = {}) {
    return summarizeBasketballSession(frameRecords, options);
  },
};

SportRegistry.register(BASKETBALL_SPORT);
