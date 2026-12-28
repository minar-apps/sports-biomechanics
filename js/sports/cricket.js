/**
 * Cricket biomechanics analysis rules for bowling (fast/medium & spin)
 * and batting (front-foot drive, stance & setup, pull/cut).
 * Uses 3D worldLandmarks when available + aspect-ratio-corrected 2D fallback
 * and in-frame boundary guards.
 */

import {
  LANDMARKS,
  calcAngle,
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
  if (status === 'good') return Math.round(96 - d * 12);
  if (status === 'watch') return Math.round(74 - d * 14);
  if (status === 'fix') return Math.round(48 - d * 22);
  return null;
}

function getCricketIndices(mode, handedness) {
  const isRight = handedness !== 'left';
  if (mode === 'bowling') {
    if (isRight) {
      return {
        bowlShoulder: LANDMARKS.RIGHT_SHOULDER,
        bowlElbow: LANDMARKS.RIGHT_ELBOW,
        bowlWrist: LANDMARKS.RIGHT_WRIST,
        frontShoulder: LANDMARKS.LEFT_SHOULDER,
        frontElbow: LANDMARKS.LEFT_ELBOW,
        frontWrist: LANDMARKS.LEFT_WRIST,
        frontHip: LANDMARKS.LEFT_HIP,
        frontKnee: LANDMARKS.LEFT_KNEE,
        frontAnkle: LANDMARKS.LEFT_ANKLE,
        backHip: LANDMARKS.RIGHT_HIP,
        backKnee: LANDMARKS.RIGHT_KNEE,
        backAnkle: LANDMARKS.RIGHT_ANKLE,
      };
    }
    return {
      bowlShoulder: LANDMARKS.LEFT_SHOULDER,
      bowlElbow: LANDMARKS.LEFT_ELBOW,
      bowlWrist: LANDMARKS.LEFT_WRIST,
      frontShoulder: LANDMARKS.RIGHT_SHOULDER,
      frontElbow: LANDMARKS.RIGHT_ELBOW,
      frontWrist: LANDMARKS.RIGHT_WRIST,
      frontHip: LANDMARKS.RIGHT_HIP,
      frontKnee: LANDMARKS.RIGHT_KNEE,
      frontAnkle: LANDMARKS.RIGHT_ANKLE,
      backHip: LANDMARKS.LEFT_HIP,
      backKnee: LANDMARKS.LEFT_KNEE,
      backAnkle: LANDMARKS.LEFT_ANKLE,
    };
  }

  // Batting: right-handed batter has LEFT front/lead side and RIGHT back/bottom side
  if (isRight) {
    return {
      leadShoulder: LANDMARKS.LEFT_SHOULDER,
      leadElbow: LANDMARKS.LEFT_ELBOW,
      leadWrist: LANDMARKS.LEFT_WRIST,
      bottomShoulder: LANDMARKS.RIGHT_SHOULDER,
      bottomElbow: LANDMARKS.RIGHT_ELBOW,
      bottomWrist: LANDMARKS.RIGHT_WRIST,
      frontHip: LANDMARKS.LEFT_HIP,
      frontKnee: LANDMARKS.LEFT_KNEE,
      frontAnkle: LANDMARKS.LEFT_ANKLE,
      backHip: LANDMARKS.RIGHT_HIP,
      backKnee: LANDMARKS.RIGHT_KNEE,
      backAnkle: LANDMARKS.RIGHT_ANKLE,
    };
  }
  return {
    leadShoulder: LANDMARKS.RIGHT_SHOULDER,
    leadElbow: LANDMARKS.RIGHT_ELBOW,
    leadWrist: LANDMARKS.RIGHT_WRIST,
    bottomShoulder: LANDMARKS.LEFT_SHOULDER,
    bottomElbow: LANDMARKS.LEFT_ELBOW,
    bottomWrist: LANDMARKS.LEFT_WRIST,
    frontHip: LANDMARKS.RIGHT_HIP,
    frontKnee: LANDMARKS.RIGHT_KNEE,
    frontAnkle: LANDMARKS.RIGHT_ANKLE,
    backHip: LANDMARKS.LEFT_HIP,
    backKnee: LANDMARKS.LEFT_KNEE,
    backAnkle: LANDMARKS.LEFT_ANKLE,
  };
}

function getPoint(landmarks, idx, rawLandmarks = null) {
  if (!Array.isArray(landmarks)) return null;
  const pt = landmarks[idx];
  const rawPt = Array.isArray(rawLandmarks) ? rawLandmarks[idx] : pt;
  return isInFrame(rawPt) && isVisible(pt) ? pt : null;
}

/**
 * Measure head tilt from horizontal in degrees (always >= 0) using aspect-scaled landmarks.
 * Uses ear-to-ear or eye-to-eye in front/back views, and ear-to-eye (Frankfort horizontal plane)
 * in side-on views instead of ear-to-nose pitch.
 */
function measureHeadTilt(scaled, raw, cameraAngle, torsoH) {
  const lEar = getPoint(scaled, LANDMARKS.LEFT_EAR, raw);
  const rEar = getPoint(scaled, LANDMARKS.RIGHT_EAR, raw);
  const lEye = getPoint(scaled, LANDMARKS.LEFT_EYE, raw);
  const rEye = getPoint(scaled, LANDMARKS.RIGHT_EYE, raw);

  const minSpan = Math.max(0.025, (torsoH || 0.2) * 0.14);

  if (cameraAngle === 'front') {
    if (lEye && rEye && Math.abs(rEye.x - lEye.x) >= minSpan * 0.35) {
      const t = calcSegmentTiltFromHorizontal(lEye, rEye);
      if (t !== null) return Math.abs(t);
    }
    if (lEar && rEar && Math.abs(rEar.x - lEar.x) >= minSpan * 0.45) {
      const t = calcSegmentTiltFromHorizontal(lEar, rEar);
      if (t !== null) return Math.abs(t);
    }
  }

  if (lEar && rEar && Math.abs(rEar.x - lEar.x) >= minSpan) {
    const t = calcSegmentTiltFromHorizontal(lEar, rEar);
    if (t !== null) return Math.abs(t);
  }
  // Side-on Frankfort plane: ear-to-eye is anatomically level (~0°) when head is upright
  const earRef = (lEar && rEar) ? midpoint(lEar, rEar) : (lEar || rEar);
  const eyeRef = (lEye && rEye) ? midpoint(lEye, rEye) : (lEye || rEye);
  if (eyeRef && earRef && Math.abs(eyeRef.x - earRef.x) > 0.008) {
    const t = calcSegmentTiltFromHorizontal(earRef, eyeRef);
    if (t !== null) return Math.abs(t);
  }
  if (lEye && rEye) {
    const t = calcSegmentTiltFromHorizontal(lEye, rEye);
    if (t !== null) return Math.abs(t);
  }
  return null;
}

/**
 * Detect bowling delivery phase from aspect-corrected pose geometry and optional frame history.
 */
function detectBowlingPhase(scaled, raw, idx, torsoH, strideRatio, history, bowlElbowAngle) {
  const bShoulder = getPoint(scaled, idx.bowlShoulder, raw);
  const bWrist = getPoint(scaled, idx.bowlWrist, raw);
  const fShoulder = getPoint(scaled, idx.frontShoulder, raw);
  const fWrist = getPoint(scaled, idx.frontWrist, raw);
  const fAnkle = getPoint(scaled, idx.frontAnkle, raw);
  const bAnkle = getPoint(scaled, idx.backAnkle, raw);
  const fHip = getPoint(scaled, idx.frontHip, raw);
  const bHip = getPoint(scaled, idx.backHip, raw);
  const hipMid = fHip && bHip ? midpoint(fHip, bHip) : (fHip || bHip);
  const shoulderMid = bShoulder && fShoulder ? midpoint(bShoulder, fShoulder) : (bShoulder || fShoulder);

  const th = torsoH || 0.2;
  const recentPhases = Array.isArray(history)
    ? history.slice(-12).map((h) => h?.phase || h?.analysis?.phase).filter(Boolean)
    : [];
  const sawReleaseRecently = recentPhases.includes('Release') || recentPhases.includes('Follow-Through');

  const dir = (fAnkle && bAnkle && Math.abs(fAnkle.x - bAnkle.x) > 0.03)
    ? (fAnkle.x >= bAnkle.x ? 1 : -1)
    : 1;

  // 1. Release: bowling wrist high overhead near top of delivery arc
  const backLegSwungForward = fAnkle && bAnkle && ((bAnkle.x - fAnkle.x) * dir > -th * 0.25);
  if (bWrist && bShoulder && bWrist.y < bShoulder.y - th * 0.52 && !backLegSwungForward) {
    return 'Release';
  }

  // 2. Follow-Through: recently passed Release and arm is coming down/through
  if (bWrist && hipMid && shoulderMid) {
    const wristForwardOfHip = (bWrist.x - hipMid.x) * dir > th * 0.18;
    const armDescendingAfterRelease = sawReleaseRecently && (bWrist.y > bShoulder.y - th * 0.45 || backLegSwungForward);
    if (armDescendingAfterRelease || (wristForwardOfHip && bWrist.y > hipMid.y - th * 0.08 && (strideRatio === null || strideRatio < 1.32))) {
      return 'Follow-Through';
    }
  }

  // 3. Back-Foot Contact: front foot lifted higher than back foot while front arm is raised in gather/coil
  if (fAnkle && bAnkle && fAnkle.y < bAnkle.y - 0.025) {
    if (fWrist && shoulderMid && fWrist.y < shoulderMid.y + th * 0.12) {
      return 'Back-Foot Contact';
    }
  }

  // 4. Front-Foot Contact: wide planted delivery stride
  const frontFootPlantedAhead = fAnkle && hipMid && ((fAnkle.x - hipMid.x) * dir > th * 0.35);
  const deliveryArmOpening = (bowlElbowAngle === null || bowlElbowAngle >= 120)
    || (fWrist && shoulderMid && fWrist.y < shoulderMid.y + th * 0.25);

  if (strideRatio !== null && strideRatio >= 1.25 && frontFootPlantedAhead && deliveryArmOpening) {
    return 'Front-Foot Contact';
  }

  return 'Run-Up / Gather';
}

/**
 * Detect batting shot phase from aspect-corrected pose geometry.
 */
function detectBattingPhase(scaled, raw, idx, torsoH, widthRatio, subMode) {
  const lShoulder = getPoint(scaled, idx.leadShoulder, raw);
  const bShoulder = getPoint(scaled, idx.bottomShoulder, raw);
  const lWrist = getPoint(scaled, idx.leadWrist, raw);
  const fHip = getPoint(scaled, idx.frontHip, raw);
  const bHip = getPoint(scaled, idx.backHip, raw);
  const fAnkle = getPoint(scaled, idx.frontAnkle, raw);
  const bAnkle = getPoint(scaled, idx.backAnkle, raw);

  const shoulderMid = lShoulder && bShoulder ? midpoint(lShoulder, bShoulder) : (lShoulder || bShoulder);
  const hipMid = fHip && bHip ? midpoint(fHip, bHip) : (fHip || bHip);
  const th = torsoH || 0.2;

  const dir = (fAnkle && bAnkle && Math.abs(fAnkle.x - bAnkle.x) > 0.02)
    ? (fAnkle.x >= bAnkle.x ? 1 : -1)
    : 1;

  if (subMode === 'stance' && (widthRatio === null || widthRatio < 1.65)) {
    return 'Stance';
  }

  if (lWrist && shoulderMid && hipMid) {
    const wristAhead = (lWrist.x - hipMid.x) * dir > th * 0.08;
    if (lWrist.y <= shoulderMid.y + th * 0.18 && wristAhead) {
      return 'Follow-Through';
    }
  }

  if (widthRatio !== null && widthRatio >= 1.55) {
    if (lWrist && hipMid && shoulderMid) {
      const wristNearFront = (lWrist.x - hipMid.x) * dir > th * 0.20;
      if (wristNearFront && lWrist.y > shoulderMid.y + th * 0.18) {
        return 'Contact / Impact';
      }
    }
    return 'Stride';
  }

  if (lWrist && hipMid && shoulderMid) {
    const wristBack = (lWrist.x - hipMid.x) * dir < -th * 0.08;
    const wristHigh = lWrist.y < shoulderMid.y + th * 0.42;
    if (wristBack || wristHigh) {
      return 'Backlift';
    }
  }

  return 'Stance';
}

/**
 * Compute elbow extension delta across delivery arc (only FFC / Release frames).
 */
function computeHistoryElbowDelta(currentAngle, phase, bWrist, bShoulder, history, torsoH) {
  if (currentAngle === null || !Array.isArray(history) || history.length < 2) {
    return null;
  }
  const th = torsoH || 0.2;
  const relevant = [];
  for (const rec of history.slice(-24)) {
    const m = rec?.analysis?.metrics?.find?.((item) => item.id === 'bowling_elbow')
      || rec?.metrics?.find?.((item) => item.id === 'bowling_elbow');
    const p = rec?.phase || rec?.analysis?.phase;
    if (m && Number.isFinite(m.value) && (p === 'Front-Foot Contact' || p === 'Release')) {
      relevant.push(m.value);
    }
  }
  if ((phase === 'Front-Foot Contact' || phase === 'Release') && bWrist && bShoulder && bWrist.y <= bShoulder.y + th * 0.25) {
    relevant.push(currentAngle);
  }
  if (relevant.length < 3) return null;

  let minBefore = relevant[0];
  let maxDelta = 0;
  for (let i = 1; i < relevant.length; i++) {
    if (relevant[i] < minBefore) {
      minBefore = relevant[i];
    } else {
      const delta = relevant[i] - minBefore;
      if (delta > maxDelta) maxDelta = delta;
    }
  }
  return Math.round(maxDelta);
}

function analyzeBowlingFrame(landmarks, options) {
  const {
    subMode = 'fast',
    handedness = 'right',
    cameraAngle = 'side',
    history,
    aspectRatio = 1,
    worldLandmarks = null,
  } = options;
  const idx = getCricketIndices('bowling', handedness);
  const isSpin = subMode === 'spin';
  const scaled = scaleLandmarksForAspect(landmarks, aspectRatio);

  const lShoulder = getPoint(scaled, LANDMARKS.LEFT_SHOULDER, landmarks);
  const rShoulder = getPoint(scaled, LANDMARKS.RIGHT_SHOULDER, landmarks);
  const lHip = getPoint(scaled, LANDMARKS.LEFT_HIP, landmarks);
  const rHip = getPoint(scaled, LANDMARKS.RIGHT_HIP, landmarks);
  const shoulderMid = lShoulder && rShoulder ? midpoint(lShoulder, rShoulder) : (lShoulder || rShoulder);
  const hipMid = lHip && rHip ? midpoint(lHip, rHip) : (lHip || rHip);
  const torsoH = shoulderMid && hipMid ? distance2D(shoulderMid, hipMid) : null;

  // Raw coordinates for canvas overlay guides
  const rawNose = getPoint(landmarks, LANDMARKS.NOSE, landmarks);
  const rawLSh = getPoint(landmarks, LANDMARKS.LEFT_SHOULDER, landmarks);
  const rawRSh = getPoint(landmarks, LANDMARKS.RIGHT_SHOULDER, landmarks);
  const rawLHip = getPoint(landmarks, LANDMARKS.LEFT_HIP, landmarks);
  const rawRHip = getPoint(landmarks, LANDMARKS.RIGHT_HIP, landmarks);
  const rawShMid = rawLSh && rawRSh ? midpoint(rawLSh, rawRSh) : (rawLSh || rawRSh);
  const rawHipMid = rawLHip && rawRHip ? midpoint(rawLHip, rawRHip) : (rawLHip || rawRHip);
  const rawFrontAnkle = getPoint(landmarks, idx.frontAnkle, landmarks);

  const frontAnkle = getPoint(scaled, idx.frontAnkle, landmarks);
  const backAnkle = getPoint(scaled, idx.backAnkle, landmarks);

  const bowlShoulder = getPoint(scaled, idx.bowlShoulder, landmarks);
  const bowlWrist = getPoint(scaled, idx.bowlWrist, landmarks);
  const frontShoulder = getPoint(scaled, idx.frontShoulder, landmarks);
  const frontWrist = getPoint(scaled, idx.frontWrist, landmarks);

  const ankleDist = frontAnkle && backAnkle ? distance2D(frontAnkle, backAnkle) : null;
  const strideRatio = ankleDist !== null && torsoH && torsoH > 0.03 ? ankleDist / torsoH : null;

  const frontKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.frontHip, idx.frontKnee, idx.frontAnkle);
  const bowlElbowRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.bowlShoulder, idx.bowlElbow, idx.bowlWrist);
  const frontArmRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.frontShoulder, idx.frontElbow, idx.frontWrist);

  const has3D = frontKneeRes.source === '3D' || bowlElbowRes.source === '3D' || frontArmRes.source === '3D';
  const phase = detectBowlingPhase(scaled, landmarks, idx, torsoH, strideRatio, history, bowlElbowRes.angle);
  const metrics = [];
  const metricScores = [];
  const guides = [];

  // 1. Front-Knee Brace Angle
  const frontKneeAngle = frontKneeRes.angle;
  {
    let status = 'unknown';
    let score = null;
    let summary = 'Front leg landmarks not clearly visible in frame.';
    const targetText = isSpin ? '145°–175°' : '158°–180°';
    const fix = isSpin
      ? 'Keep a controlled, stable pivot through the front knee so energy transfers into spin rather than sinking.'
      : 'Plant the front leg firmly and brace into a straighter front knee (≥158°) to block momentum and protect your lower back.';
    const drill = isSpin
      ? 'Pivot-and-Spin Drill: Bowl from a 3-step walk-in focusing on rotating cleanly over a firm front leg.'
      : 'Stiff-Front-Leg Wall Drill: Walk into front-foot contact with a braced front leg, then progress to 5-step delivery bounds.';

    if (frontKneeAngle !== null) {
      const inKeyDelivery = phase === 'Front-Foot Contact' || phase === 'Release';
      if (!inKeyDelivery) {
        status = 'good';
        score = scoreForStatus('good', 0.25);
        summary = `Front knee at ${Math.round(frontKneeAngle)}° (${phase} — bracing is graded at front-foot contact & release).`;
      } else if (isSpin) {
        if (frontKneeAngle >= 145 && frontKneeAngle <= 175) {
          status = 'good';
          score = scoreForStatus('good', Math.abs(frontKneeAngle - 160) / 15);
          summary = 'Controlled front-knee pivot—good balance for imparting revolutions.';
        } else if ((frontKneeAngle >= 132 && frontKneeAngle < 145) || frontKneeAngle > 175) {
          status = 'watch';
          score = scoreForStatus('watch', 0.5);
          summary = frontKneeAngle > 175
            ? 'Front knee is quite locked; a slight cushion helps smooth pivot through the crease.'
            : 'Front knee is flexing slightly deep; keep your base firm through release.';
        } else {
          status = 'fix';
          score = scoreForStatus('fix', clamp((132 - frontKneeAngle) / 30, 0, 1));
          summary = 'Front knee is collapsing too much, causing loss of height and drift.';
        }
      } else {
        if (frontKneeAngle >= 158) {
          status = 'good';
          score = scoreForStatus('good', clamp((172 - frontKneeAngle) / 20, 0, 1));
          summary = 'Strong braced front leg—efficiently converts run-up speed into ball pace.';
        } else if (frontKneeAngle >= 145) {
          status = 'watch';
          score = scoreForStatus('watch', (158 - frontKneeAngle) / 13);
          summary = 'Slight front-knee flex at delivery—bracing firmer adds pace and stability.';
        } else {
          status = 'fix';
          score = scoreForStatus('fix', clamp((145 - frontKneeAngle) / 30, 0, 1));
          summary = 'Collapsing front knee loses bowling pace and increases stress on the lower back.';
        }
      }
    }

    metrics.push({
      id: 'front_knee',
      name: 'Front-Knee Brace',
      value: frontKneeAngle !== null ? Math.round(frontKneeAngle) : null,
      unit: '°',
      displayValue: frontKneeAngle !== null ? `${Math.round(frontKneeAngle)}°` : '—',
      targetText,
      status,
      source: frontKneeRes.source,
      joints: [idx.frontHip, idx.frontKnee, idx.frontAnkle],
      angleVertex: idx.frontKnee,
      summary,
      fix,
      drill,
    });
    if (score !== null) metricScores.push({ score, weight: 1.5 });
  }

  // 2. Bowling-Arm Extension (ICC 15° elbow straightening tolerance — phase-gated to delivery arc)
  const bowlElbowAngle = bowlElbowRes.angle;
  const elbowFlexDelta = computeHistoryElbowDelta(bowlElbowAngle, phase, bowlWrist, bowlShoulder, history, torsoH);
  {
    let status = 'unknown';
    let score = null;
    let summary = 'Bowling arm not fully visible in this frame.';
    const targetText = '165°–180° (≤15° delta)';
    const fix = 'Keep the bowling arm long and straight from the moment the hand passes shoulder height all the way through release.';
    const drill = 'Straight-Arm Mirror & Target Drill: Practice slow-motion shadow deliveries from side-on, keeping the elbow extended past the ear.';

    if (bowlElbowAngle !== null) {
      const bendDeg = Math.max(0, Math.round(180 - bowlElbowAngle));
      const inDeliveryArc = phase === 'Front-Foot Contact' || phase === 'Release';

      if (!inDeliveryArc) {
        status = 'good';
        score = scoreForStatus('good', 0.25);
        summary = `${phase} arm angle (${Math.round(bowlElbowAngle)}°) — ICC 15° straightening is graded from shoulder-height to release.`;
      } else {
        if (bowlElbowAngle >= 165) {
          status = 'good';
          score = scoreForStatus('good', (180 - bowlElbowAngle) / 15);
          summary = `Clean straight bowling arm (~${bendDeg}° bend, well within ICC 15° guide).`;
        } else if (bowlElbowAngle >= 152) {
          status = 'watch';
          score = scoreForStatus('watch', (165 - bowlElbowAngle) / 13);
          summary = `Mild static elbow bend (~${bendDeg}°)—ICC permits a fixed bend if straightening through release stays ≤15°.`;
        } else {
          status = 'fix';
          score = scoreForStatus('fix', clamp((152 - bowlElbowAngle) / 30, 0, 1));
          summary = `Noticeable arm bend (~${bendDeg}°) in delivery arc—check for elbow straightening toward release.`;
        }

        if (elbowFlexDelta !== null && elbowFlexDelta > 15) {
          status = 'fix';
          score = Math.min(score ?? 45, 42);
          summary += ` Detected ~${elbowFlexDelta}° extension straightening through the delivery arc.`;
        } else if (elbowFlexDelta !== null && elbowFlexDelta >= 10 && status === 'good') {
          status = 'watch';
          score = Math.min(score ?? 72, 70);
          summary += ` (~${elbowFlexDelta}° flex change across delivery).`;
        }
      }
    }

    metrics.push({
      id: 'bowling_elbow',
      name: 'Bowling-Arm Extension',
      value: bowlElbowAngle !== null ? Math.round(bowlElbowAngle) : null,
      unit: '°',
      displayValue: bowlElbowAngle !== null ? `${Math.round(bowlElbowAngle)}°` : '—',
      targetText,
      status,
      source: bowlElbowRes.source,
      joints: [idx.bowlShoulder, idx.bowlElbow, idx.bowlWrist],
      angleVertex: idx.bowlElbow,
      elbowFlexDelta,
      summary,
      fix,
      drill,
    });
    if (score !== null) metricScores.push({ score, weight: 1.4 });
  }

  // 3. Torso Alignment / Falling Away
  const torsoTiltSigned = calcSegmentTiltFromVertical(shoulderMid, hipMid);
  const torsoTilt = torsoTiltSigned !== null ? Math.abs(torsoTiltSigned) : null;
  {
    let status = 'unknown';
    let score = null;
    const isFront = cameraAngle === 'front';
    const name = isFront ? 'Torso Side-Lean' : 'Torso Forward Flexion';
    const targetText = isFront ? '≤18° lateral' : '10°–35° forward';
    let summary = 'Torso landmarks not fully visible.';
    const fix = isFront
      ? 'Stay tall through the crease and drive your chest straight down the target line instead of falling away to the side.'
      : 'Drive the chest forward smoothly over the front leg at release (10°–35°) without collapsing sharply at the waist.';
    const drill = isFront
      ? 'Target-Line Gate Drill: Place two cones along the pitch line and finish your follow-through straight between them.'
      : 'Medicine-Ball Overhead Throw: Practice driving torso flexion cleanly over a braced front leg.';

    if (torsoTilt !== null) {
      if (isFront) {
        if (torsoTilt <= 18) {
          status = 'good';
          score = scoreForStatus('good', torsoTilt / 18);
          summary = 'Tall, upright trunk alignment—staying cleanly on the target line.';
        } else if (torsoTilt <= 28) {
          status = 'watch';
          score = scoreForStatus('watch', (torsoTilt - 18) / 10);
          summary = 'Moderate lateral lean—watch for falling away from the target line.';
        } else {
          status = 'fix';
          score = scoreForStatus('fix', clamp((torsoTilt - 28) / 18, 0, 1));
          summary = 'Falling away off-line—drags the bowling arm wide and increases side-strain risk.';
        }
      } else {
        if (torsoTilt >= 8 && torsoTilt <= 36) {
          status = 'good';
          score = scoreForStatus('good', Math.abs(torsoTilt - 22) / 16);
          summary = 'Balanced forward trunk drive through delivery.';
        } else if (torsoTilt < 8 || (torsoTilt > 36 && torsoTilt <= 46)) {
          status = 'watch';
          score = scoreForStatus('watch', 0.45);
          summary = torsoTilt < 8
            ? 'Very upright trunk—allow a smooth forward drive over the front leg at release.'
            : 'Heavy forward trunk flexion—avoid collapsing at the waist after landing.';
        } else {
          status = 'fix';
          score = scoreForStatus('fix', clamp((torsoTilt - 46) / 20, 0, 1));
          summary = 'Excessive forward trunk collapse—cuts off release height and control.';
        }
      }

      if (rawHipMid && rawShMid) {
        guides.push({
          type: 'vertical',
          from: { x: rawHipMid.x, y: rawHipMid.y },
          to: { x: rawHipMid.x, y: Math.max(0.05, rawShMid.y - 0.08) },
          status,
          label: 'Vertical Ref',
        });
      }
    }

    metrics.push({
      id: 'torso_lean',
      name,
      value: torsoTilt !== null ? Math.round(torsoTilt) : null,
      unit: '°',
      displayValue: torsoTilt !== null ? `${Math.round(torsoTilt)}°` : '—',
      targetText,
      status,
      joints: [LANDMARKS.LEFT_SHOULDER, LANDMARKS.RIGHT_SHOULDER, LANDMARKS.LEFT_HIP, LANDMARKS.RIGHT_HIP],
      angleVertex: null,
      summary,
      fix,
      drill,
    });
    if (score !== null) metricScores.push({ score, weight: 1.1 });
  }

  // 4. Head Stability & Levelness
  const headTilt = measureHeadTilt(scaled, landmarks, cameraAngle, torsoH);
  {
    let status = 'unknown';
    let score = null;
    const targetText = '≤10° tilt';
    let summary = 'Head landmarks not clearly visible.';
    const fix = 'Keep your eyes level and locked on your landing spot from gather through release so your body tracks straight.';
    const drill = 'Fixed-Target Sight Drill: Place a bright marker on a good length and keep eyes level on it until after follow-through.';

    if (headTilt !== null) {
      if (headTilt <= 10) {
        status = 'good';
        score = scoreForStatus('good', headTilt / 10);
        summary = 'Head stays level and steady—strong visual lock on the target.';
      } else if (headTilt <= 18) {
        status = 'watch';
        score = scoreForStatus('watch', (headTilt - 10) / 8);
        summary = 'Slight head tilt—keep eyes level to prevent shoulders drifting off-line.';
      } else {
        status = 'fix';
        score = scoreForStatus('fix', clamp((headTilt - 18) / 18, 0, 1));
        summary = 'Head falling off-level—pulls your torso and bowling line away from the target.';
      }

      if (rawNose && rawFrontAnkle) {
        guides.push({
          type: 'vertical',
          from: { x: rawNose.x, y: rawNose.y },
          to: { x: rawNose.x, y: rawFrontAnkle.y },
          status,
          label: 'Head Line',
        });
      }
    }

    metrics.push({
      id: 'head_alignment',
      name: 'Head Stability',
      value: headTilt !== null ? Math.round(headTilt) : null,
      unit: '°',
      displayValue: headTilt !== null ? `${Math.round(headTilt)}°` : '—',
      targetText,
      status,
      joints: [LANDMARKS.NOSE, LANDMARKS.LEFT_EAR, LANDMARKS.RIGHT_EAR],
      angleVertex: null,
      summary,
      fix,
      drill,
    });
    if (score !== null) metricScores.push({ score, weight: 1.0 });
  }

  // 5. Front (Non-Bowling) Arm Pull / Height
  const frontArmAngle = frontArmRes.angle;
  {
    let status = 'unknown';
    let score = null;
    const targetText = 'High → strong pull';
    let summary = 'Front arm landmarks not clearly visible.';
    const fix = 'Reach your front arm high toward the target at gather, then pull the elbow firmly down into your hip as you release.';
    const drill = 'Pull-the-Rope Drill: Imagine grabbing an overhead rope with your front hand and pulling it past your ribcage at delivery.';

    if (frontArmAngle !== null && frontShoulder && frontWrist) {
      const th = torsoH || 0.2;
      const droppedEarly = (phase === 'Back-Foot Contact' || phase === 'Front-Foot Contact')
        && frontWrist.y > frontShoulder.y + th * 0.45
        && (!bowlWrist || bowlWrist.y > frontShoulder.y - th * 0.05);

      if (droppedEarly) {
        status = 'fix';
        score = scoreForStatus('fix', 0.45);
        summary = 'Front arm dropped early—loses alignment and rotational leverage into release.';
      } else if (frontArmAngle >= 65 && frontArmAngle <= 162) {
        status = 'good';
        score = scoreForStatus('good', 0.25);
        summary = phase === 'Release' || phase === 'Follow-Through'
          ? 'Front arm pulls cleanly down into the body to accelerate the bowling arm.'
          : 'Front arm held in a strong guiding position toward the target.';
      } else if (frontArmAngle >= 48 && frontArmAngle <= 172) {
        status = 'watch';
        score = scoreForStatus('watch', 0.4);
        summary = frontArmAngle < 65
          ? 'Front arm is tucked very tight early—extend slightly higher before pulling down.'
          : 'Front arm is quite stiff—bend the elbow cleanly as you pull down into release.';
      } else {
        status = 'fix';
        score = scoreForStatus('fix', 0.5);
        summary = 'Front arm position lacks controlled pull—keep it guiding high then tucking cleanly.';
      }
    }

    metrics.push({
      id: 'front_arm',
      name: 'Front-Arm Pull',
      value: frontArmAngle !== null ? Math.round(frontArmAngle) : null,
      unit: '°',
      displayValue: frontArmAngle !== null ? `${Math.round(frontArmAngle)}°` : '—',
      targetText,
      status,
      source: frontArmRes.source,
      joints: [idx.frontShoulder, idx.frontElbow, idx.frontWrist],
      angleVertex: idx.frontElbow,
      summary,
      fix,
      drill,
    });
    if (score !== null) metricScores.push({ score, weight: 0.9 });
  }

  // 6. Stride Length Ratio (aspect-corrected!)
  {
    let status = 'unknown';
    let score = null;
    const isFront = cameraAngle === 'front';
    const targetText = isSpin ? '1.1x–1.7x torso' : '1.4x–2.0x torso';
    let summary = 'Ankle or torso landmarks not clearly visible in frame.';
    const fix = 'Aim for a balanced, athletic delivery stride—neither cramped nor over-extended—so your front leg can brace cleanly.';
    const drill = 'Stride-Marker Drill: Place tape markers at your ideal delivery stride length and groove consistent foot placement.';

    if (strideRatio !== null) {
      const rounded = Math.round(strideRatio * 100) / 100;
      const isDeliveryStride = phase === 'Front-Foot Contact';

      if (isFront) {
        status = strideRatio > 2.25 ? 'watch' : 'good';
        score = scoreForStatus(status, 0.2);
        summary = 'Stride length is best evaluated from a side-on camera angle.';
      } else if (!isDeliveryStride) {
        status = 'good';
        score = scoreForStatus('good', 0.3);
        summary = `Current stride ratio ${rounded.toFixed(2)}x (${phase}—key measurement is at front-foot contact).`;
      } else if (isSpin) {
        if (strideRatio >= 1.05 && strideRatio <= 1.75) {
          status = 'good';
          score = scoreForStatus('good', Math.abs(strideRatio - 1.4) / 0.35);
          summary = 'Balanced spin delivery stride—good base to pivot through the crease.';
        } else if ((strideRatio >= 0.85 && strideRatio < 1.05) || (strideRatio > 1.75 && strideRatio <= 2.0)) {
          status = 'watch';
          score = scoreForStatus('watch', 0.45);
          summary = strideRatio > 1.75
            ? 'Slightly long stride for spin—may restrict hip rotation.'
            : 'Slightly short stride—extend smoothly into the crease for fuller momentum.';
        } else {
          status = 'fix';
          score = scoreForStatus('fix', 0.6);
          summary = strideRatio > 2.0
            ? 'Over-striding for spin—makes it hard to pivot up and over the front leg.'
            : 'Very cramped stride—limits energy transfer into the delivery.';
        }
      } else {
        if (strideRatio >= 1.35 && strideRatio <= 2.05) {
          status = 'good';
          score = scoreForStatus('good', Math.abs(strideRatio - 1.7) / 0.35);
          summary = 'Optimal fast-bowling stride length for front-leg bracing and momentum.';
        } else if ((strideRatio >= 1.1 && strideRatio < 1.35) || (strideRatio > 2.05 && strideRatio <= 2.25)) {
          status = 'watch';
          score = scoreForStatus('watch', 0.45);
          summary = strideRatio > 2.05
            ? 'Slightly long delivery stride—watch that it does not force the front knee to collapse.'
            : 'Slightly short stride—allow your momentum to carry naturally into front-foot contact.';
        } else {
          status = 'fix';
          score = scoreForStatus('fix', 0.65);
          summary = strideRatio > 2.25
            ? 'Over-striding (>2.2x)—causes heavy braking force and front-knee collapse.'
            : 'Short delivery stride—loses rhythm and forward drive through the crease.';
        }
      }

      metrics.push({
        id: 'stride_ratio',
        name: 'Delivery Stride',
        value: rounded,
        unit: 'x',
        displayValue: `${rounded.toFixed(2)}x`,
        targetText,
        status,
        joints: [idx.frontAnkle, idx.backAnkle, LANDMARKS.LEFT_HIP, LANDMARKS.RIGHT_HIP],
        angleVertex: null,
        summary,
        fix,
        drill,
      });
      if (score !== null) metricScores.push({ score, weight: isFront ? 0.5 : 1.0 });
    } else {
      metrics.push({
        id: 'stride_ratio',
        name: 'Delivery Stride',
        value: null,
        unit: 'x',
        displayValue: '—',
        targetText,
        status,
        joints: [idx.frontAnkle, idx.backAnkle],
        angleVertex: null,
        summary,
        fix,
        drill,
      });
    }
  }

  return finalizeFrameResult(metrics, metricScores, phase, guides, has3D ? '3D' : '2D');
}

function analyzeBattingFrame(landmarks, options) {
  const {
    subMode = 'drive',
    handedness = 'right',
    cameraAngle = 'side',
    aspectRatio = 1,
    worldLandmarks = null,
  } = options;
  const idx = getCricketIndices('batting', handedness);
  const scaled = scaleLandmarksForAspect(landmarks, aspectRatio);

  const nose = getPoint(scaled, LANDMARKS.NOSE, landmarks);
  const lShoulder = getPoint(scaled, LANDMARKS.LEFT_SHOULDER, landmarks);
  const rShoulder = getPoint(scaled, LANDMARKS.RIGHT_SHOULDER, landmarks);
  const lHip = getPoint(scaled, LANDMARKS.LEFT_HIP, landmarks);
  const rHip = getPoint(scaled, LANDMARKS.RIGHT_HIP, landmarks);
  const shoulderMid = lShoulder && rShoulder ? midpoint(lShoulder, rShoulder) : (lShoulder || rShoulder);
  const hipMid = lHip && rHip ? midpoint(lHip, rHip) : (lHip || rHip);
  const torsoH = shoulderMid && hipMid ? distance2D(shoulderMid, hipMid) : null;

  const rawNose = getPoint(landmarks, LANDMARKS.NOSE, landmarks);
  const rawFrontKnee = getPoint(landmarks, idx.frontKnee, landmarks);
  const rawFrontAnkle = getPoint(landmarks, idx.frontAnkle, landmarks);

  const frontKnee = getPoint(scaled, idx.frontKnee, landmarks);
  const frontAnkle = getPoint(scaled, idx.frontAnkle, landmarks);
  const backKnee = getPoint(scaled, idx.backKnee, landmarks);
  const backAnkle = getPoint(scaled, idx.backAnkle, landmarks);

  const leadElbow = getPoint(scaled, idx.leadElbow, landmarks);
  const leadWrist = getPoint(scaled, idx.leadWrist, landmarks);

  const shoulderDist = lShoulder && rShoulder ? distance2D(lShoulder, rShoulder) : 0;
  const refShoulderW = torsoH ? Math.max(shoulderDist || 0, torsoH * 0.68) : (shoulderDist || null);
  const ankleDist = frontAnkle && backAnkle ? distance2D(frontAnkle, backAnkle) : null;
  const widthRatio = ankleDist !== null && refShoulderW && refShoulderW > 0.02
    ? ankleDist / refShoulderW
    : null;

  const frontKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.frontHip, idx.frontKnee, idx.frontAnkle);
  const leadElbowRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.leadShoulder, idx.leadElbow, idx.leadWrist);
  const backKneeRes = calcJointAngle(landmarks, scaled, worldLandmarks, idx.backHip, idx.backKnee, idx.backAnkle);
  const has3D = frontKneeRes.source === '3D' || leadElbowRes.source === '3D' || backKneeRes.source === '3D';

  const phase = detectBattingPhase(scaled, landmarks, idx, torsoH, widthRatio, subMode);
  const metrics = [];
  const metricScores = [];
  const guides = [];

  // 1. Eye Level & Head Tilt
  const headTilt = measureHeadTilt(scaled, landmarks, cameraAngle, torsoH);
  {
    let status = 'unknown';
    let score = null;
    const targetText = '≤8° tilt';
    let summary = 'Head landmarks not clearly visible.';
    const fix = 'Keep your eyes horizontal and head still through the shot—tilting your head causes you to misjudge line and play across the ball.';
    const drill = 'Level-Eyes Underarm Drop Drill: Have a partner drop tennis balls while you focus on keeping the brim of your helmet completely flat.';

    if (headTilt !== null) {
      if (headTilt <= 8) {
        status = 'good';
        score = scoreForStatus('good', headTilt / 8);
        summary = 'Eyes are level and still—excellent foundation for judging line and length.';
      } else if (headTilt <= 15) {
        status = 'watch';
        score = scoreForStatus('watch', (headTilt - 8) / 7);
        summary = 'Slight head tilt—keep eyes flat so the bat swings straight through the line.';
      } else {
        status = 'fix';
        score = scoreForStatus('fix', clamp((headTilt - 15) / 15, 0, 1));
        summary = 'Head tilting off-level—leads to playing across the line and losing balance.';
      }

      if (rawNose) {
        guides.push({
          type: 'horizontal',
          from: { x: Math.max(0.05, rawNose.x - 0.09), y: rawNose.y },
          to: { x: Math.min(0.95, rawNose.x + 0.09), y: rawNose.y },
          status,
          label: 'Eye Level',
        });
      }
    }

    metrics.push({
      id: 'head_level',
      name: 'Eye Level & Head Tilt',
      value: headTilt !== null ? Math.round(headTilt) : null,
      unit: '°',
      displayValue: headTilt !== null ? `${Math.round(headTilt)}°` : '—',
      targetText,
      status,
      joints: [LANDMARKS.NOSE, LANDMARKS.LEFT_EYE, LANDMARKS.RIGHT_EYE, LANDMARKS.LEFT_EAR, LANDMARKS.RIGHT_EAR],
      angleVertex: null,
      summary,
      fix,
      drill,
    });
    if (score !== null) metricScores.push({ score, weight: 1.4 });
  }

  // 2. Head-Over-Front-Knee Balance
  {
    let status = 'unknown';
    let score = null;
    let offsetPct = null;
    const targetText = subMode === 'stance' ? 'Centered base' : subMode === 'pull' ? 'Balanced pivot' : 'Over front knee';
    let summary = 'Head or leg landmarks not clearly visible.';
    const fix = subMode === 'pull'
      ? 'Shift weight back decisively onto a firm back leg while keeping your head balanced over your base.'
      : 'Lead with your head toward the pitch of the ball so your nose stacks closely over your bent front knee at contact.';
    const drill = 'Head-First Tee Drive: Hit balls off a batting tee focusing on moving your head and front shoulder into the ball before your hands.';

    if (nose && frontKnee && torsoH && torsoH > 0.03) {
      const dir = (frontAnkle && backAnkle && Math.abs(frontAnkle.x - backAnkle.x) > 0.02)
        ? (frontAnkle.x >= backAnkle.x ? 1 : -1)
        : 1;

      if (subMode === 'stance' || phase === 'Stance') {
        const baseMidX = (frontKnee && backKnee) ? (frontKnee.x + backKnee.x) * 0.5 : frontKnee.x;
        const absOff = Math.abs(nose.x - baseMidX) / torsoH;
        offsetPct = Math.round(absOff * 100);
        if (absOff <= 0.25) {
          status = 'good';
          score = scoreForStatus('good', absOff / 0.25);
          summary = 'Head is nicely centered over your stance—ready to move forward or back.';
        } else if (absOff <= 0.4) {
          status = 'watch';
          score = scoreForStatus('watch', (absOff - 0.25) / 0.15);
          summary = 'Head is drifting slightly off-center in the stance.';
        } else {
          status = 'fix';
          score = scoreForStatus('fix', clamp((absOff - 0.4) / 0.25, 0, 1));
          summary = 'Weight is heavily skewed off-center before ball release.';
        }
      } else if (subMode === 'pull') {
        const signed = ((nose.x - frontKnee.x) * dir) / torsoH;
        offsetPct = Math.round(Math.abs(signed + 0.2) * 100);
        if (signed >= -0.6 && signed <= 0.12) {
          status = 'good';
          score = scoreForStatus('good', 0.25);
          summary = 'Balanced head position for a strong back-foot pull or cut.';
        } else if (signed > 0.12 && signed <= 0.3) {
          status = 'watch';
          score = scoreForStatus('watch', 0.5);
          summary = 'Weight slightly forward for a pull—transfer back more cleanly to free your arms.';
        } else {
          status = 'fix';
          score = scoreForStatus('fix', 0.6);
          summary = signed > 0.3
            ? 'Leaning too far forward for a short-ball shot—creates cramped contact.'
            : 'Falling far backward off balance—stay tall over your back leg.';
        }
      } else {
        const signed = ((nose.x - frontKnee.x) * dir) / torsoH;
        offsetPct = Math.round(Math.abs(signed) * 100);
        if (signed >= -0.28 && signed <= 0.24) {
          status = 'good';
          score = scoreForStatus('good', Math.abs(signed) / 0.28);
          summary = 'Head stacked right over the front knee—clean weight transfer into the ball.';
        } else if ((signed < -0.28 && signed >= -0.52) || (signed > 0.24 && signed <= 0.42)) {
          status = 'watch';
          score = scoreForStatus('watch', 0.45);
          summary = signed < -0.28
            ? 'Head is slightly behind the front knee—commit more weight forward into the drive.'
            : 'Head lunging slightly past the front knee—keep your posture balanced.';
        } else {
          status = 'fix';
          score = scoreForStatus('fix', 0.65);
          summary = signed < -0.52
            ? 'Weight stuck on the back foot—reaching with the hands instead of leaning into the ball.'
            : 'Over-lunging far past the front foot—causes top edges and loss of control.';
        }
      }

      if (rawNose && (rawFrontAnkle || rawFrontKnee)) {
        guides.push({
          type: 'vertical',
          from: { x: rawNose.x, y: rawNose.y },
          to: { x: rawNose.x, y: rawFrontAnkle ? rawFrontAnkle.y : rawFrontKnee.y + 0.12 },
          status,
          label: 'Head Balance',
        });
      }
    }

    metrics.push({
      id: 'head_over_knee',
      name: 'Head-Over-Knee Balance',
      value: offsetPct,
      unit: '%',
      displayValue: offsetPct !== null ? `${offsetPct}% off` : '—',
      targetText,
      status,
      joints: [LANDMARKS.NOSE, idx.frontKnee, idx.frontAnkle],
      angleVertex: null,
      summary,
      fix,
      drill,
    });
    if (score !== null) metricScores.push({ score, weight: 1.3 });
  }

  // 3. Front-Knee Flex (Batting)
  const frontKneeAngle = frontKneeRes.angle;
  {
    let status = 'unknown';
    let score = null;
    const isStance = subMode === 'stance' || phase === 'Stance';
    const isPull = subMode === 'pull';
    const [minG, maxG] = isStance ? [150, 172] : isPull ? [135, 165] : [125, 155];
    const [minW, maxW] = isStance ? [138, 177] : isPull ? [120, 174] : [115, 166];
    const targetText = `${minG}°–${maxG}°`;
    let summary = 'Front leg landmarks not clearly visible.';
    const fix = isStance
      ? 'Keep soft, athletic knees in your stance—avoid locking your legs straight or crouching too deep.'
      : 'Bend your front knee smoothly into the ball (125°–155°) so your head stays over the strike zone with full control.';
    const drill = 'Static Drive Freeze: Hold your impact position for 3 seconds after each shadow drive and check a bent, balanced front knee.';

    if (frontKneeAngle !== null) {
      if (frontKneeAngle >= minG && frontKneeAngle <= maxG) {
        status = 'good';
        score = scoreForStatus('good', Math.abs(frontKneeAngle - (minG + maxG) / 2) / ((maxG - minG) / 2));
        summary = isStance
          ? 'Soft, athletic knee flex in your stance—primed for quick footwork.'
          : 'Great front-knee bend—absorbs stride smoothly and keeps the head over the ball.';
      } else if (frontKneeAngle >= minW && frontKneeAngle <= maxW) {
        status = 'watch';
        score = scoreForStatus('watch', 0.45);
        summary = frontKneeAngle > maxG
          ? 'Front knee is a little straight—soften it slightly to stay balanced through contact.'
          : 'Front knee is flexing slightly deep—keep your base athletic and tall.';
      } else {
        status = 'fix';
        score = scoreForStatus('fix', 0.65);
        summary = frontKneeAngle > maxW
          ? 'Front knee is locked straight—forces you to reach and pop catches up.'
          : 'Front knee is collapsing too deep—reduces swing stability and reach.';
      }
    }

    metrics.push({
      id: 'front_knee_batting',
      name: 'Front-Knee Flex',
      value: frontKneeAngle !== null ? Math.round(frontKneeAngle) : null,
      unit: '°',
      displayValue: frontKneeAngle !== null ? `${Math.round(frontKneeAngle)}°` : '—',
      targetText,
      status,
      source: frontKneeRes.source,
      joints: [idx.frontHip, idx.frontKnee, idx.frontAnkle],
      angleVertex: idx.frontKnee,
      summary,
      fix,
      drill,
    });
    if (score !== null) metricScores.push({ score, weight: 1.3 });
  }

  // 4. Top-Hand (Front) Elbow Angle & Height
  const leadElbowAngle = leadElbowRes.angle;
  {
    let status = 'unknown';
    let score = null;
    const isStance = subMode === 'stance' || phase === 'Stance';
    const isPull = subMode === 'pull';
    const [minG, maxG] = isStance ? [95, 145] : isPull ? [95, 150] : [115, 160];
    const [minW, maxW] = isStance ? [80, 165] : isPull ? [75, 168] : [95, 172];
    const targetText = isStance ? '95°–145° relaxed' : isPull ? '95°–150°' : '115°–160° high';
    let summary = 'Top-hand arm landmarks not clearly visible.';
    const fix = 'Lead the downswing with a high front elbow pointing down the pitch—this keeps the bat face straight and prevents bottom-hand slicing.';
    const drill = 'Top-Hand-Only Drives: Hit gentle bobble-feeds using only your top hand to groove a high front elbow and straight bat path.';

    if (leadElbowAngle !== null && leadElbow && leadWrist) {
      const th = torsoH || 0.2;
      const handsInStrikeZone = shoulderMid ? leadWrist.y > shoulderMid.y + th * 0.42 : true;
      const elbowLowOnDrive = !isStance && !isPull && phase === 'Contact / Impact'
        && handsInStrikeZone
        && leadElbow.y > leadWrist.y + th * 0.06;

      if (elbowLowOnDrive) {
        status = 'fix';
        score = scoreForStatus('fix', 0.55);
        summary = 'Front elbow dropped below the hands—sign of bottom-hand dominance and closed bat face.';
      } else if (leadElbowAngle >= minG && leadElbowAngle <= maxG) {
        status = 'good';
        score = scoreForStatus('good', Math.abs(leadElbowAngle - (minG + maxG) / 2) / ((maxG - minG) / 2));
        summary = isStance
          ? 'Relaxed, ready top-hand elbow position.'
          : 'Strong high front elbow—keeps the bat swinging cleanly down the line.';
      } else if (leadElbowAngle >= minW && leadElbowAngle <= maxW) {
        status = 'watch';
        score = scoreForStatus('watch', 0.45);
        summary = leadElbowAngle < minG
          ? 'Front elbow is slightly cramped—extend cleanly through the line of the ball.'
          : 'Front arm is nearly straight—keep a slight athletic bend to control the bat face.';
      } else {
        status = 'fix';
        score = scoreForStatus('fix', 0.65);
        summary = leadElbowAngle < minW
          ? 'Collapsed top-hand elbow—restricts swing extension and power.'
          : 'Over-extended stiff front arm—reaching away from your body reduces control.';
      }
    }

    metrics.push({
      id: 'top_hand_elbow',
      name: 'Top-Hand Elbow',
      value: leadElbowAngle !== null ? Math.round(leadElbowAngle) : null,
      unit: '°',
      displayValue: leadElbowAngle !== null ? `${Math.round(leadElbowAngle)}°` : '—',
      targetText,
      status,
      source: leadElbowRes.source,
      joints: [idx.leadShoulder, idx.leadElbow, idx.leadWrist],
      angleVertex: idx.leadElbow,
      summary,
      fix,
      drill,
    });
    if (score !== null) metricScores.push({ score, weight: 1.2 });
  }

  // 5. Base / Stride Width Ratio
  {
    let status = 'unknown';
    let score = null;
    const isStance = subMode === 'stance' || phase === 'Stance';
    const isPull = subMode === 'pull';
    const [minG, maxG] = isStance ? [1.0, 1.5] : isPull ? [1.4, 2.3] : [1.8, 2.8];
    const [minW, maxW] = isStance ? [0.8, 1.85] : isPull ? [1.1, 2.7] : [1.45, 3.2];
    const targetText = `${minG.toFixed(1)}x–${maxG.toFixed(1)}x shoulder`;
    let summary = 'Feet landmarks not clearly visible.';
    const fix = isStance
      ? 'Set your feet roughly shoulder-width apart (1.0x–1.5x) for quick balance and explosive first movement.'
      : 'Stride smoothly to the pitch of the ball without over-stretching so your head stays balanced over your front knee.';
    const drill = 'Cone Stride Drill: Place a marker in front of your crease and step cleanly alongside it with a balanced base.';

    if (widthRatio !== null) {
      const rounded = Math.round(widthRatio * 100) / 100;
      if (cameraAngle === 'front' && !isStance) {
        status = 'good';
        score = scoreForStatus('good', 0.25);
        summary = 'Forward stride length is best measured from a side-on camera view.';
      } else if (widthRatio >= minG && widthRatio <= maxG) {
        status = 'good';
        score = scoreForStatus('good', Math.abs(widthRatio - (minG + maxG) / 2) / ((maxG - minG) / 2));
        summary = isStance
          ? 'Well-balanced stance width—stable yet agile.'
          : 'Strong, balanced stride length getting close to the pitch of the ball.';
      } else if (widthRatio >= minW && widthRatio <= maxW) {
        status = 'watch';
        score = scoreForStatus('watch', 0.45);
        summary = widthRatio < minG
          ? 'Slightly narrow base—take a fuller stride to get closer to the ball.'
          : 'Slightly wide stride—avoid stretching too far and losing height.';
      } else {
        status = 'fix';
        score = scoreForStatus('fix', 0.6);
        summary = widthRatio < minW
          ? 'Very narrow stride—leaves you reaching for the ball with your hands.'
          : 'Over-striding—locks hips and drops your eye level too low.';
      }

      metrics.push({
        id: 'stance_width',
        name: isStance ? 'Stance Width' : 'Stride Width',
        value: rounded,
        unit: 'x',
        displayValue: `${rounded.toFixed(2)}x`,
        targetText,
        status,
        joints: [idx.frontAnkle, idx.backAnkle],
        angleVertex: null,
        summary,
        fix,
        drill,
      });
      if (score !== null) metricScores.push({ score, weight: 0.9 });
    } else {
      metrics.push({
        id: 'stance_width',
        name: isStance ? 'Stance Width' : 'Stride Width',
        value: null,
        unit: 'x',
        displayValue: '—',
        targetText,
        status,
        joints: [idx.frontAnkle, idx.backAnkle],
        angleVertex: null,
        summary,
        fix,
        drill,
      });
    }
  }

  // 6. Back-Knee Support & Weight Transfer
  const backKneeAngle = backKneeRes.angle;
  {
    let status = 'unknown';
    let score = null;
    const isStance = subMode === 'stance' || phase === 'Stance';
    const isPull = subMode === 'pull';
    const [minG, maxG] = isStance ? [150, 172] : isPull ? [130, 160] : [140, 174];
    const [minW, maxW] = isStance ? [138, 178] : isPull ? [115, 172] : [125, 179];
    const targetText = `${minG}°–${maxG}°`;
    let summary = 'Back leg landmarks not clearly visible.';
    const fix = isPull
      ? 'Load firmly onto a bent back knee (130°–160°) to generate rotational power through the pull.'
      : 'Drive off your back foot and extend the back leg smoothly as weight transfers into the front foot.';
    const drill = 'Back-Foot Drive Check: Practice front-foot drives focusing on lifting the back heel slightly as weight flows forward.';

    if (backKneeAngle !== null) {
      if (backKneeAngle >= minG && backKneeAngle <= maxG) {
        status = 'good';
        score = scoreForStatus('good', 0.2);
        summary = isPull
          ? 'Strong loaded back leg providing a solid pivot base.'
          : 'Smooth back-leg support transferring weight cleanly into the shot.';
      } else if (backKneeAngle >= minW && backKneeAngle <= maxW) {
        status = 'watch';
        score = scoreForStatus('watch', 0.45);
        summary = backKneeAngle < minG
          ? 'Back knee is bending slightly low—keep weight moving cleanly into your target base.'
          : 'Back leg is quite straight—maintain athletic knee flex for balance.';
      } else {
        status = 'fix';
        score = scoreForStatus('fix', 0.6);
        summary = backKneeAngle < minW
          ? 'Back knee collapsing—keeps weight trapped back instead of driving through the ball.'
          : 'Locked back knee restricts smooth weight transfer.';
      }
    }

    metrics.push({
      id: 'back_leg_support',
      name: 'Back-Leg Support',
      value: backKneeAngle !== null ? Math.round(backKneeAngle) : null,
      unit: '°',
      displayValue: backKneeAngle !== null ? `${Math.round(backKneeAngle)}°` : '—',
      targetText,
      status,
      source: backKneeRes.source,
      joints: [idx.backHip, idx.backKnee, idx.backAnkle],
      angleVertex: idx.backKnee,
      summary,
      fix,
      drill,
    });
    if (score !== null) metricScores.push({ score, weight: 0.9 });
  }

  return finalizeFrameResult(metrics, metricScores, phase, guides, has3D ? '3D' : '2D');
}

function finalizeFrameResult(metrics, metricScores, phase, guides, measurementMode = '2D') {
  const jointStatuses = {};
  let fixCount = 0;
  let watchCount = 0;

  for (const m of metrics) {
    if (m.status === 'fix') fixCount++;
    else if (m.status === 'watch') watchCount++;

    if (m.status !== 'unknown' && Array.isArray(m.joints)) {
      for (const j of m.joints) {
        jointStatuses[j] = mergeStatus(jointStatuses[j], m.status);
      }
    }
  }

  let overallScore = 0;
  if (metricScores.length > 0) {
    let weightedSum = 0;
    let totalWeight = 0;
    for (const item of metricScores) {
      weightedSum += item.score * item.weight;
      totalWeight += item.weight;
    }
    overallScore = Math.round(weightedSum / totalWeight);
  }

  let overallStatus = 'unknown';
  if (metricScores.length > 0) {
    if (fixCount >= 2 || (fixCount >= 1 && overallScore < 82)) {
      overallStatus = 'fix';
    } else if (fixCount >= 1 || watchCount >= 1 || overallScore < 82) {
      overallStatus = 'watch';
    } else {
      overallStatus = 'good';
    }
  }

  return {
    overallScore,
    overallStatus,
    phase,
    measurementMode,
    metrics,
    jointStatuses,
    guides,
  };
}

function summarizeCricketSession(frameRecords, options = {}) {
  const { mode = 'bowling' } = options;
  const validFrames = Array.isArray(frameRecords)
    ? frameRecords.filter((r) => r && r.analysis && Array.isArray(r.analysis.metrics))
    : [];

  if (validFrames.length === 0) {
    return {
      overallScore: 0,
      overallStatus: 'unknown',
      frameCount: 0,
      elbowExtensionDeltaDeg: null,
      keyFrames: [],
      topFixes: [],
      strengths: [],
    };
  }

  const keyPhaseNames = mode === 'bowling'
    ? new Set(['Front-Foot Contact', 'Release'])
    : new Set(['Contact / Impact', 'Stride']);

  let scoreSum = 0;
  let weightSum = 0;
  for (const rec of validFrames) {
    const w = keyPhaseNames.has(rec.analysis.phase) ? 2 : 1;
    scoreSum += (rec.analysis.overallScore || 0) * w;
    weightSum += w;
  }
  const overallScore = Math.round(scoreSum / weightSum);

  // Bowling elbow extension delta across delivery arc (requires >= 3 delivery-arc frames)
  let elbowExtensionDeltaDeg = null;
  if (mode === 'bowling') {
    const armAngles = [];
    for (const rec of validFrames) {
      const phase = rec.analysis.phase;
      if (phase === 'Front-Foot Contact' || phase === 'Release') {
        const em = rec.analysis.metrics.find((m) => m.id === 'bowling_elbow');
        if (em && Number.isFinite(em.value)) {
          armAngles.push({ angle: em.value, phase });
        }
      }
    }
    if (armAngles.length >= 3) {
      let minAngle = armAngles[0].angle;
      let maxDelta = 0;
      for (let i = 1; i < armAngles.length; i++) {
        if (armAngles[i].angle < minAngle) {
          minAngle = armAngles[i].angle;
        } else {
          maxDelta = Math.max(maxDelta, armAngles[i].angle - minAngle);
        }
      }
      elbowExtensionDeltaDeg = Math.round(maxDelta);
    } else {
      elbowExtensionDeltaDeg = null;
    }
  }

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

  if (mode === 'bowling') {
    const bfcFrames = validFrames.filter((r) => r.analysis.phase === 'Back-Foot Contact');
    const ffcFrames = validFrames.filter((r) => r.analysis.phase === 'Front-Foot Contact');
    const relFrames = validFrames.filter((r) => r.analysis.phase === 'Release');

    if (bfcFrames.length > 0) {
      addKeyFrame('Back-Foot Contact', bfcFrames[Math.floor(bfcFrames.length / 2)], 'front_arm');
    }
    if (ffcFrames.length > 0) {
      const peakFfc = ffcFrames.reduce((best, cur) => {
        const curKnee = cur.analysis.metrics.find((m) => m.id === 'front_knee')?.value ?? 180;
        const bestKnee = best.analysis.metrics.find((m) => m.id === 'front_knee')?.value ?? 180;
        return curKnee < bestKnee ? cur : best;
      }, ffcFrames[0]);
      addKeyFrame('Front-Foot Contact', peakFfc, 'front_knee');
    }
    if (relFrames.length > 0) {
      addKeyFrame('Peak Release', relFrames[Math.floor(relFrames.length / 2)], 'bowling_elbow');
    }
  } else {
    const stanceFrames = validFrames.filter((r) => r.analysis.phase === 'Stance');
    const impactFrames = validFrames.filter((r) => r.analysis.phase === 'Contact / Impact');
    const followFrames = validFrames.filter((r) => r.analysis.phase === 'Follow-Through');

    if (stanceFrames.length > 0) {
      addKeyFrame('Stance / Setup', stanceFrames[Math.floor(stanceFrames.length / 2)], 'stance_width');
    }
    if (impactFrames.length > 0) {
      addKeyFrame('Contact / Impact', impactFrames[Math.floor(impactFrames.length / 2)], 'front_knee_batting');
    }
    if (followFrames.length > 0) {
      addKeyFrame('Follow-Through', followFrames[Math.floor(followFrames.length / 2)], 'top_hand_elbow');
    }
  }

  const keyPhaseFrames = validFrames.filter((r) => keyPhaseNames.has(r.analysis.phase));
  const poolForWorst = keyPhaseFrames.length > 0 ? keyPhaseFrames : validFrames;
  const worstFrame = poolForWorst.reduce(
    (worst, cur) => (cur.analysis.overallScore < worst.analysis.overallScore ? cur : worst),
    poolForWorst[0]
  );
  if (worstFrame) {
    addKeyFrame('Needs Most Attention', worstFrame, pickPrimaryMetricId(worstFrame.analysis));
  }

  const phaseSensitiveMetrics = new Set([
    'front_knee',
    'bowling_elbow',
    'front_arm',
    'stride_ratio',
    'front_knee_batting',
    'top_hand_elbow',
    'stance_width',
    'head_over_knee',
  ]);
  const metricStats = new Map();

  for (const rec of validFrames) {
    const inKeyPhase = keyPhaseNames.has(rec.analysis.phase);
    for (const m of rec.analysis.metrics) {
      if (m.status === 'unknown') continue;
      if (!metricStats.has(m.id)) {
        metricStats.set(m.id, { all: [], keyOnly: [] });
      }
      const bucket = metricStats.get(m.id);
      const entry = { time: rec.time || 0, metric: m };
      bucket.all.push(entry);
      if (inKeyPhase) bucket.keyOnly.push(entry);
    }
  }

  const topFixes = [];
  const strengths = [];

  for (const [metricId, bucket] of metricStats.entries()) {
    const entries = (phaseSensitiveMetrics.has(metricId) && bucket.keyOnly.length > 0)
      ? bucket.keyOnly
      : bucket.all;

    let worst = entries[0];
    let fixFrames = 0;
    let watchFrames = 0;
    let goodFrames = 0;

    for (const e of entries) {
      const s = e.metric.status;
      if (s === 'fix') fixFrames++;
      else if (s === 'watch') watchFrames++;
      else if (s === 'good') goodFrames++;

      const curSev = STATUS_SEVERITY[s] || 0;
      const worstSev = STATUS_SEVERITY[worst.metric.status] || 0;
      if (curSev > worstSev) {
        worst = e;
      } else if (curSev === worstSev && s !== 'good' && Number.isFinite(e.metric.value) && Number.isFinite(worst.metric.value)) {
        const isTiltOrOffset = metricId.includes('tilt') || metricId.includes('head') || metricId.includes('torso');
        if (isTiltOrOffset ? e.metric.value > worst.metric.value : e.metric.value < worst.metric.value) {
          worst = e;
        }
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
    elbowExtensionDeltaDeg,
    keyFrames,
    topFixes: cleanedFixes,
    strengths: strengths.slice(0, 4),
  };
}

export const CRICKET_SPORT = {
  id: 'cricket',
  name: 'Cricket',
  icon: '🏏',
  modes: [
    {
      id: 'bowling',
      label: 'Bowling',
      subModes: [
        { id: 'fast', label: 'Fast / Medium' },
        { id: 'spin', label: 'Spin' },
      ],
    },
    {
      id: 'batting',
      label: 'Batting',
      subModes: [
        { id: 'drive', label: 'Front-Foot Drive' },
        { id: 'stance', label: 'Stance & Setup' },
        { id: 'pull', label: 'Pull / Cut' },
      ],
    },
  ],
  cameraAngles: [
    {
      id: 'side',
      label: 'Side-On',
      tip: 'Place camera 5–8m away at waist height, directly side-on to the crease. Best for front knee, elbow bend, and stride.',
    },
    {
      id: 'front',
      label: 'Front / Back-On',
      tip: 'Place camera behind the bowler or batter along the pitch line. Best for falling away, head alignment, and shoulder tilt.',
    },
  ],

  analyzeFrame(landmarks, options = {}) {
    const normalized = {
      mode: options.mode || 'bowling',
      subMode: options.subMode || (options.mode === 'batting' ? 'drive' : 'fast'),
      handedness: options.handedness || 'right',
      cameraAngle: options.cameraAngle || 'side',
      history: options.history,
      aspectRatio: options.aspectRatio || 1,
      worldLandmarks: options.worldLandmarks || null,
    };
    if (normalized.mode === 'batting') {
      return analyzeBattingFrame(landmarks, normalized);
    }
    return analyzeBowlingFrame(landmarks, normalized);
  },

  summarizeSession(frameRecords, options = {}) {
    return summarizeCricketSession(frameRecords, options);
  },
};

SportRegistry.register(CRICKET_SPORT);
