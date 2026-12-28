/**
 * Interactive synthetic cricket demo player with anatomically proportioned
 * forward-kinematics 33-landmark pose animation and stylized pitch/athlete renderer.
 * Zero external dependencies.
 */

import { LANDMARKS, clamp } from './biomechanics-core.js';

const DEG = Math.PI / 180;

// Anatomical segment lengths in normalized image coordinates (assuming ~16:9 or 4:3 frame)
const SEG = {
  torso: 0.215,
  neck: 0.055,
  headRadius: 0.036,
  upperArm: 0.118,
  forearm: 0.110,
  thigh: 0.158,
  shin: 0.156,
  foot: 0.058,
  heel: 0.022,
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

/**
 * Interpolate a keyframe pose dictionary at time `sec`.
 */
function sampleKeyframes(keyframes, sec) {
  if (sec <= keyframes[0].t) return { ...keyframes[0] };
  const last = keyframes[keyframes.length - 1];
  if (sec >= last.t) return { ...last };

  for (let i = 0; i < keyframes.length - 1; i++) {
    const k0 = keyframes[i];
    const k1 = keyframes[i + 1];
    if (sec >= k0.t && sec <= k1.t) {
      const span = Math.max(1e-6, k1.t - k0.t);
      const u = smoothstep((sec - k0.t) / span);
      const out = { t: sec };
      for (const key of Object.keys(k0)) {
        if (key === 't') continue;
        out[key] = lerp(k0[key], k1[key], u);
      }
      return out;
    }
  }
  return { ...last };
}

/**
 * Compute endpoint of a limb segment given start point, length, and angle in degrees
 * measured clockwise from straight DOWN (+y):
 *   0°   = straight down
 *  +90°  = forward (+x, right)
 *  -90°  = backward (-x, left)
 * ±180°  = straight up (-y)
 */
function segEnd(origin, length, angleDegFromDown) {
  const rad = angleDegFromDown * DEG;
  return {
    x: origin.x + Math.sin(rad) * length,
    y: origin.y + Math.cos(rad) * length,
  };
}

/**
 * Build full 33-point MediaPipe Pose landmark array from forward-kinematics state.
 * Facing direction is left-to-right (+x).
 *
 * State parameters:
 * - hipX, hipY: pelvis center
 * - trunkLean: degrees forward from vertical (+ = leaning right/forward)
 * - headTilt: degrees nose drops/rises from horizontal (+ = tilted down/off-level)
 * - lHipDeg, lKneeBend: left leg thigh angle from down (+ forward), knee bend (0 = straight, + = shin bends backward)
 * - rHipDeg, rKneeBend: right leg thigh angle from down, knee bend
 * - lShDeg, lElbBend: left arm upper-arm angle from down, elbow bend (0 = straight, + = forearm bends forward/up)
 * - rShDeg, rElbBend: right arm upper-arm angle from down, elbow bend
 * - shoulderTwist: small x-offset separating left/right shoulders & hips for realistic 3/4 depth
 */
function buildLandmarksFromFK(s) {
  const twist = s.shoulderTwist ?? 0.014;
  const hipTwist = twist * 0.7;

  // Pelvis
  const hipMid = { x: s.hipX, y: s.hipY };
  const lHip = { x: hipMid.x + hipTwist, y: hipMid.y, z: -0.04, visibility: 0.99 };
  const rHip = { x: hipMid.x - hipTwist, y: hipMid.y, z: 0.04, visibility: 0.99 };

  // Spine -> shoulders (trunkLean = 0 straight up, + leans right)
  const trunkRad = s.trunkLean * DEG;
  const shoulderMid = {
    x: hipMid.x + Math.sin(trunkRad) * SEG.torso,
    y: hipMid.y - Math.cos(trunkRad) * SEG.torso,
  };
  const lShoulder = { x: shoulderMid.x + twist, y: shoulderMid.y, z: -0.06, visibility: 0.99 };
  const rShoulder = { x: shoulderMid.x - twist, y: shoulderMid.y, z: 0.06, visibility: 0.99 };

  // Neck & head
  const headCenter = {
    x: shoulderMid.x + Math.sin(trunkRad * 0.45) * SEG.neck,
    y: shoulderMid.y - Math.cos(trunkRad * 0.45) * SEG.neck,
  };
  const hTiltRad = (s.headTilt || 0) * DEG;
  const earOffsetBack = 0.012;
  const noseOffsetFwd = 0.036;

  // Place ears slightly behind head center, nose forward; tilt controls ear->nose horizontal angle
  const earMid = {
    x: headCenter.x - Math.cos(hTiltRad) * earOffsetBack,
    y: headCenter.y - Math.sin(hTiltRad) * earOffsetBack,
  };
  const nose = {
    x: headCenter.x + Math.cos(hTiltRad) * noseOffsetFwd,
    y: headCenter.y + Math.sin(hTiltRad) * noseOffsetFwd,
    z: -0.02,
    visibility: 0.99,
  };
  const lEar = { x: earMid.x + 0.005, y: earMid.y - 0.002, z: -0.05, visibility: 0.96 };
  const rEar = { x: earMid.x - 0.005, y: earMid.y + 0.002, z: 0.05, visibility: 0.94 };
  const eyeMid = {
    x: headCenter.x + Math.cos(hTiltRad) * 0.022,
    y: headCenter.y - 0.012 + Math.sin(hTiltRad) * 0.022,
  };
  const lEye = { x: eyeMid.x + 0.004, y: eyeMid.y - 0.002, z: -0.03, visibility: 0.98 };
  const rEye = { x: eyeMid.x - 0.004, y: eyeMid.y + 0.002, z: 0.03, visibility: 0.96 };

  // Legs: kneeBend > 0 bends shin backward (anatomical knee flexion)
  const lKneePos = segEnd(lHip, SEG.thigh, s.lHipDeg);
  const lAnklePos = segEnd(lKneePos, SEG.shin, s.lHipDeg - s.lKneeBend);
  const lHeel = { x: lAnklePos.x - SEG.heel, y: lAnklePos.y + 0.012, z: -0.04, visibility: 0.95 };
  const lFoot = { x: lAnklePos.x + SEG.foot, y: lAnklePos.y + 0.014, z: -0.04, visibility: 0.96 };

  const rKneePos = segEnd(rHip, SEG.thigh, s.rHipDeg);
  const rAnklePos = segEnd(rKneePos, SEG.shin, s.rHipDeg - s.rKneeBend);
  const rHeel = { x: rAnklePos.x - SEG.heel, y: rAnklePos.y + 0.012, z: 0.04, visibility: 0.93 };
  const rFoot = { x: rAnklePos.x + SEG.foot, y: rAnklePos.y + 0.014, z: 0.04, visibility: 0.94 };

  // Arms: elbBend > 0 bends forearm forward/upward (anatomical elbow flexion)
  const lElbowPos = segEnd(lShoulder, SEG.upperArm, s.lShDeg);
  const lWristPos = segEnd(lElbowPos, SEG.forearm, s.lShDeg + s.lElbBend);

  const rElbowPos = segEnd(rShoulder, SEG.upperArm, s.rShDeg);
  const rWristPos = segEnd(rElbowPos, SEG.forearm, s.rShDeg + s.rElbBend);

  // Assemble all 33 landmarks
  const lms = new Array(33);
  const mk = (x, y, z = 0, visibility = 0.98) => ({ x, y, z, visibility });

  lms[LANDMARKS.NOSE] = nose;
  lms[LANDMARKS.LEFT_EYE_INNER] = mk(lEye.x - 0.003, lEye.y, -0.03, 0.95);
  lms[LANDMARKS.LEFT_EYE] = lEye;
  lms[LANDMARKS.LEFT_EYE_OUTER] = mk(lEye.x + 0.003, lEye.y, -0.03, 0.95);
  lms[LANDMARKS.RIGHT_EYE_INNER] = mk(rEye.x + 0.003, rEye.y, 0.03, 0.93);
  lms[LANDMARKS.RIGHT_EYE] = rEye;
  lms[LANDMARKS.RIGHT_EYE_OUTER] = mk(rEye.x - 0.003, rEye.y, 0.03, 0.93);
  lms[LANDMARKS.LEFT_EAR] = lEar;
  lms[LANDMARKS.RIGHT_EAR] = rEar;
  lms[LANDMARKS.MOUTH_LEFT] = mk(nose.x - 0.006, nose.y + 0.016, -0.02, 0.94);
  lms[LANDMARKS.MOUTH_RIGHT] = mk(nose.x - 0.010, nose.y + 0.016, 0.02, 0.92);

  lms[LANDMARKS.LEFT_SHOULDER] = lShoulder;
  lms[LANDMARKS.RIGHT_SHOULDER] = rShoulder;
  lms[LANDMARKS.LEFT_ELBOW] = mk(lElbowPos.x, lElbowPos.y, -0.06, 0.98);
  lms[LANDMARKS.RIGHT_ELBOW] = mk(rElbowPos.x, rElbowPos.y, 0.06, 0.97);
  lms[LANDMARKS.LEFT_WRIST] = mk(lWristPos.x, lWristPos.y, -0.06, 0.98);
  lms[LANDMARKS.RIGHT_WRIST] = mk(rWristPos.x, rWristPos.y, 0.06, 0.97);

  // Hand fingertips derived cleanly from wrist direction (supports optional gooseneck wristSnap)
  const lHandDir = (s.lShDeg + s.lElbBend - (s.lWristSnap || 0)) * DEG;
  const rHandDir = (s.rShDeg + s.rElbBend - (s.rWristSnap || 0)) * DEG;
  const lTip = { x: lWristPos.x + Math.sin(lHandDir) * 0.025, y: lWristPos.y + Math.cos(lHandDir) * 0.025 };
  const rTip = { x: rWristPos.x + Math.sin(rHandDir) * 0.025, y: rWristPos.y + Math.cos(rHandDir) * 0.025 };

  lms[LANDMARKS.LEFT_PINKY] = mk(lTip.x, lTip.y + 0.004, -0.06, 0.92);
  lms[LANDMARKS.RIGHT_PINKY] = mk(rTip.x, rTip.y + 0.004, 0.06, 0.90);
  lms[LANDMARKS.LEFT_INDEX] = mk(lTip.x + 0.004, lTip.y, -0.06, 0.94);
  lms[LANDMARKS.RIGHT_INDEX] = mk(rTip.x + 0.004, rTip.y, 0.06, 0.92);
  lms[LANDMARKS.LEFT_THUMB] = mk(lWristPos.x + 0.010, lWristPos.y - 0.006, -0.06, 0.92);
  lms[LANDMARKS.RIGHT_THUMB] = mk(rWristPos.x + 0.010, rWristPos.y - 0.006, 0.06, 0.90);

  lms[LANDMARKS.LEFT_HIP] = lHip;
  lms[LANDMARKS.RIGHT_HIP] = rHip;
  lms[LANDMARKS.LEFT_KNEE] = mk(lKneePos.x, lKneePos.y, -0.05, 0.99);
  lms[LANDMARKS.RIGHT_KNEE] = mk(rKneePos.x, rKneePos.y, 0.05, 0.97);
  lms[LANDMARKS.LEFT_ANKLE] = mk(lAnklePos.x, lAnklePos.y, -0.05, 0.99);
  lms[LANDMARKS.RIGHT_ANKLE] = mk(rAnklePos.x, rAnklePos.y, 0.05, 0.97);
  lms[LANDMARKS.LEFT_HEEL] = lHeel;
  lms[LANDMARKS.RIGHT_HEEL] = rHeel;
  lms[LANDMARKS.LEFT_FOOT_INDEX] = lFoot;
  lms[LANDMARKS.RIGHT_FOOT_INDEX] = rFoot;

  return lms;
}

/**
 * BOWLING DEMO (3.2s, side-on right-arm fast bowler moving left -> right)
 * - 0.00–0.80s: Run-up & Gather
 * - 0.80–1.30s: Back-foot contact & coil (high front arm)
 * - 1.30–1.85s: Front-foot contact (intentional front knee collapse ~140° RED + bowling arm bend ~158° YELLOW)
 * - 1.85–2.30s: Ball release (bowling arm reaches top arc ~170°, front knee braces slightly to ~150°)
 * - 2.30–3.20s: Follow-through
 */
const BOWLING_KEYFRAMES = [
  // 0.00s Run-up stride 1
  {
    t: 0.0, hipX: 0.22, hipY: 0.54, trunkLean: 14, headTilt: 3, shoulderTwist: 0.014,
    lHipDeg: 28, lKneeBend: 38, rHipDeg: -22, rKneeBend: 48,
    lShDeg: 25, lElbBend: 68, rShDeg: -28, rElbBend: 75,
  },
  // 0.42s Run-up stride 2
  {
    t: 0.42, hipX: 0.30, hipY: 0.53, trunkLean: 15, headTilt: 3, shoulderTwist: 0.014,
    lHipDeg: -20, lKneeBend: 46, rHipDeg: 28, rKneeBend: 32,
    lShDeg: -15, lElbBend: 72, rShDeg: 22, rElbBend: 82,
  },
  // 0.80s Gather jump into Back-Foot Contact
  {
    t: 0.80, hipX: 0.37, hipY: 0.50, trunkLean: 10, headTilt: 4, shoulderTwist: 0.018,
    lHipDeg: 42, lKneeBend: 65, rHipDeg: 4, rKneeBend: 24,
    lShDeg: 118, lElbBend: 32, rShDeg: 18, rElbBend: 78,
  },
  // 1.10s Back-Foot Contact & Coil (high front arm, front leg lifted)
  {
    t: 1.10, hipX: 0.41, hipY: 0.535, trunkLean: 9, headTilt: 4, shoulderTwist: 0.020,
    lHipDeg: 46, lKneeBend: 58, rHipDeg: -6, rKneeBend: 22,
    lShDeg: 142, lElbBend: 24, rShDeg: -38, rElbBend: 36,
  },
  // 1.38s Early Front-Foot Contact (front foot plants, stride ~1.65x, knee starts buckling)
  {
    t: 1.38, hipX: 0.49, hipY: 0.565, trunkLean: 15, headTilt: 5, shoulderTwist: 0.018,
    lHipDeg: 38, lKneeBend: 36, rHipDeg: -36, rKneeBend: 18,
    lShDeg: 115, lElbBend: 35, rShDeg: -88, rElbBend: 22,
  },
  // 1.62s Peak Front-Foot Contact (front knee = 180 - 40 = 140° RED, bowling elbow = 180 - 22 = 158° YELLOW)
  {
    t: 1.62, hipX: 0.525, hipY: 0.578, trunkLean: 20, headTilt: 6, shoulderTwist: 0.016,
    lHipDeg: 40, lKneeBend: 40, rHipDeg: -42, rKneeBend: 24,
    lShDeg: 68, lElbBend: 55, rShDeg: -118, rElbBend: 22,
  },
  // 1.85s Transition into Release (arm rising over top, knee still ~146° watch)
  {
    t: 1.85, hipX: 0.555, hipY: 0.565, trunkLean: 23, headTilt: 6, shoulderTwist: 0.015,
    lHipDeg: 30, lKneeBend: 34, rHipDeg: -45, rKneeBend: 34,
    lShDeg: 18, lElbBend: 72, rShDeg: -166, rElbBend: 16,
  },
  // 2.08s Peak Release (bowling arm overhead ~170°, front knee ~151° watch, front arm tucked)
  {
    t: 2.08, hipX: 0.585, hipY: 0.555, trunkLean: 26, headTilt: 5, shoulderTwist: 0.014,
    lHipDeg: 18, lKneeBend: 29, rHipDeg: -42, rKneeBend: 44,
    lShDeg: -18, lElbBend: 82, rShDeg: 168, rElbBend: 10,
  },
  // 2.35s Early Follow-Through (bowling arm whips forward-down)
  {
    t: 2.35, hipX: 0.625, hipY: 0.558, trunkLean: 30, headTilt: 6, shoulderTwist: 0.014,
    lHipDeg: -6, lKneeBend: 26, rHipDeg: 10, rKneeBend: 52,
    lShDeg: -34, lElbBend: 84, rShDeg: 82, rElbBend: 18,
  },
  // 2.75s Mid Follow-Through
  {
    t: 2.75, hipX: 0.68, hipY: 0.55, trunkLean: 24, headTilt: 5, shoulderTwist: 0.014,
    lHipDeg: -26, lKneeBend: 38, rHipDeg: 30, rKneeBend: 34,
    lShDeg: -25, lElbBend: 74, rShDeg: 14, rElbBend: 46,
  },
  // 3.20s Deceleration stride
  {
    t: 3.20, hipX: 0.73, hipY: 0.54, trunkLean: 16, headTilt: 4, shoulderTwist: 0.014,
    lHipDeg: 14, lKneeBend: 32, rHipDeg: -18, rKneeBend: 36,
    lShDeg: 10, lElbBend: 65, rShDeg: -18, rElbBend: 62,
  },
];

/**
 * BATTING DEMO (3.0s, side-on right-handed batter playing a cover drive, facing/striding right)
 * - 0.00–0.70s: Stance (balanced, level head ~3°, soft knees ~158°)
 * - 0.70–1.30s: Backlift & trigger movement
 * - 1.30–2.00s: Front-foot stride & cover drive contact (front knee ~138° GREEN, slight head tilt ~14° YELLOW watch!)
 * - 2.00–3.00s: High follow-through
 */
const BATTING_KEYFRAMES = [
  // 0.00s Balanced Stance
  {
    t: 0.0, hipX: 0.42, hipY: 0.56, trunkLean: 12, headTilt: 3, shoulderTwist: 0.016,
    lHipDeg: 18, lKneeBend: 22, rHipDeg: -10, rKneeBend: 22,
    lShDeg: 6, lElbBend: 34, rShDeg: -4, rElbBend: 44,
  },
  // 0.65s Settled Stance before trigger
  {
    t: 0.65, hipX: 0.425, hipY: 0.562, trunkLean: 13, headTilt: 4, shoulderTwist: 0.016,
    lHipDeg: 19, lKneeBend: 23, rHipDeg: -10, rKneeBend: 22,
    lShDeg: 5, lElbBend: 36, rShDeg: -6, rElbBend: 46,
  },
  // 1.05s Backlift (hands rise up & back toward back hip/shoulder)
  {
    t: 1.05, hipX: 0.435, hipY: 0.558, trunkLean: 15, headTilt: 5, shoulderTwist: 0.018,
    lHipDeg: 22, lKneeBend: 26, rHipDeg: -12, rKneeBend: 24,
    lShDeg: -26, lElbBend: 72, rShDeg: -52, rElbBend: 82,
  },
  // 1.35s Front-Foot Stride opening (leading with head & front shoulder)
  {
    t: 1.35, hipX: 0.485, hipY: 0.578, trunkLean: 21, headTilt: 10, shoulderTwist: 0.018,
    lHipDeg: 38, lKneeBend: 38, rHipDeg: -28, rKneeBend: 24,
    lShDeg: -12, lElbBend: 68, rShDeg: -38, rElbBend: 74,
  },
  // 1.68s Cover Drive Contact / Impact (front knee = 180 - 42 = 138° GREEN, headTilt = 14° YELLOW watch, high front elbow ~138° GREEN)
  {
    t: 1.68, hipX: 0.525, hipY: 0.588, trunkLean: 24, headTilt: 14, shoulderTwist: 0.016,
    lHipDeg: 42, lKneeBend: 42, rHipDeg: -32, rKneeBend: 22,
    lShDeg: 38, lElbBend: 42, rShDeg: 18, rElbBend: 48,
  },
  // 1.98s Extension through Contact
  {
    t: 1.98, hipX: 0.54, hipY: 0.582, trunkLean: 22, headTilt: 13, shoulderTwist: 0.015,
    lHipDeg: 38, lKneeBend: 39, rHipDeg: -30, rKneeBend: 20,
    lShDeg: 68, lElbBend: 38, rShDeg: 48, rElbBend: 44,
  },
  // 2.45s High Balanced Follow-Through
  {
    t: 2.45, hipX: 0.548, hipY: 0.568, trunkLean: 14, headTilt: 7, shoulderTwist: 0.015,
    lHipDeg: 34, lKneeBend: 34, rHipDeg: -28, rKneeBend: 20,
    lShDeg: 122, lElbBend: 48, rShDeg: 104, rElbBend: 58,
  },
  // 3.00s Held Finish Pose
  {
    t: 3.00, hipX: 0.55, hipY: 0.566, trunkLean: 12, headTilt: 5, shoulderTwist: 0.015,
    lHipDeg: 32, lKneeBend: 32, rHipDeg: -26, rKneeBend: 20,
    lShDeg: 128, lElbBend: 52, rShDeg: 112, rElbBend: 62,
  },
];

/**
 * BASKETBALL JUMP SHOT DEMO (2.8s, side-on right-handed mid-range shooter facing right toward hoop)
 * - 0.00–0.65s: Catch & Dip/Load (athletic knee bend ~128°, balanced base)
 * - 0.65–1.10s: Set Point (compact ~92° elbow under ball, rising smoothly)
 * - 1.10–1.45s: Jump Rise (explosive vertical lift ~14% body height)
 * - 1.45–1.85s: Peak Release (high ~168° arm extension, ~43° slightly flat release cue to demonstrate live coaching!)
 * - 1.85–2.80s: Gooseneck Follow-Through & Soft Balanced Landing
 */
const BASKETBALL_JUMPSHOT_KEYFRAMES = [
  {
    t: 0.0, hipX: 0.36, hipY: 0.56, trunkLean: 6, headTilt: 0, shoulderTwist: 0.014,
    lHipDeg: 14, lKneeBend: 26, rHipDeg: 22, rKneeBend: 28,
    lShDeg: 22, lElbBend: 66, rShDeg: 28, rElbBend: 74, rWristSnap: 0,
  },
  // 0.52s Athletic Dip / Load (knee bend = 180 - 52 = 128° GREEN, compact pocket)
  {
    t: 0.52, hipX: 0.365, hipY: 0.612, trunkLean: 11, headTilt: -2, shoulderTwist: 0.015,
    lHipDeg: 32, lKneeBend: 52, rHipDeg: 36, rKneeBend: 54,
    lShDeg: 38, lElbBend: 78, rShDeg: 44, rElbBend: 84, rWristSnap: 0,
  },
  // 0.96s Set Point (forehead pocket, shooting elbow ~92° GREEN)
  {
    t: 0.96, hipX: 0.37, hipY: 0.575, trunkLean: 8, headTilt: -4, shoulderTwist: 0.014,
    lHipDeg: 20, lKneeBend: 36, rHipDeg: 24, rKneeBend: 38,
    lShDeg: 90, lElbBend: 82, rShDeg: 92, rElbBend: 88, rWristSnap: 0,
  },
  // 1.32s Jump Rise (hips & ankles elevate smoothly off hardwood)
  {
    t: 1.32, hipX: 0.382, hipY: 0.485, trunkLean: 7, headTilt: -5, shoulderTwist: 0.013,
    lHipDeg: 6, lKneeBend: 12, rHipDeg: 10, rKneeBend: 12,
    lShDeg: 112, lElbBend: 48, rShDeg: 118, rElbBend: 44, rWristSnap: 6,
  },
  // 1.62s Peak Release (apex jump ~14% lift, full ~168° extension, slightly flat 43° launch for coaching cue!)
  {
    t: 1.62, hipX: 0.392, hipY: 0.455, trunkLean: 8, headTilt: -5, shoulderTwist: 0.012,
    lHipDeg: 2, lKneeBend: 8, rHipDeg: 5, rKneeBend: 8,
    lShDeg: 116, lElbBend: 28, rShDeg: 125, rElbBend: 12, rWristSnap: 42,
  },
  // 2.02s Gooseneck Follow-Through (ball soaring in arc, landing softly)
  {
    t: 2.02, hipX: 0.40, hipY: 0.545, trunkLean: 6, headTilt: -3, shoulderTwist: 0.013,
    lHipDeg: 14, lKneeBend: 24, rHipDeg: 18, rKneeBend: 24,
    lShDeg: 106, lElbBend: 32, rShDeg: 132, rElbBend: 12, rWristSnap: 58,
  },
  // 2.48s Balanced Landing Hold
  {
    t: 2.48, hipX: 0.402, hipY: 0.568, trunkLean: 5, headTilt: -2, shoulderTwist: 0.014,
    lHipDeg: 18, lKneeBend: 30, rHipDeg: 22, rKneeBend: 30,
    lShDeg: 92, lElbBend: 40, rShDeg: 130, rElbBend: 14, rWristSnap: 56,
  },
  {
    t: 2.80, hipX: 0.402, hipY: 0.565, trunkLean: 5, headTilt: -2, shoulderTwist: 0.014,
    lHipDeg: 16, lKneeBend: 26, rHipDeg: 20, rKneeBend: 26,
    lShDeg: 78, lElbBend: 48, rShDeg: 126, rElbBend: 18, rWristSnap: 50,
  },
];

/**
 * BASKETBALL FREE THROW DEMO (2.8s, grounded set-shot rhythm with textbook 52° release & 49° arc)
 */
const BASKETBALL_FREETHROW_KEYFRAMES = [
  {
    t: 0.0, hipX: 0.37, hipY: 0.562, trunkLean: 4, headTilt: -1, shoulderTwist: 0.014,
    lHipDeg: 10, lKneeBend: 18, rHipDeg: 18, rKneeBend: 18,
    lShDeg: 20, lElbBend: 64, rShDeg: 24, rElbBend: 72, rWristSnap: 0,
  },
  // 0.65s Deep Rhythmic Free-Throw Dip (~132° knee bend)
  {
    t: 0.65, hipX: 0.37, hipY: 0.606, trunkLean: 8, headTilt: -2, shoulderTwist: 0.014,
    lHipDeg: 28, lKneeBend: 46, rHipDeg: 34, rKneeBend: 48,
    lShDeg: 40, lElbBend: 78, rShDeg: 46, rElbBend: 86, rWristSnap: 0,
  },
  // 1.15s Smooth Set Point (90° elbow)
  {
    t: 1.15, hipX: 0.372, hipY: 0.578, trunkLean: 5, headTilt: -3, shoulderTwist: 0.014,
    lHipDeg: 18, lKneeBend: 30, rHipDeg: 24, rKneeBend: 32,
    lShDeg: 90, lElbBend: 84, rShDeg: 92, rElbBend: 88, rWristSnap: 0,
  },
  // 1.62s High Release onto Toes (textbook 53° release, grounded heels-lifted finish)
  {
    t: 1.62, hipX: 0.376, hipY: 0.538, trunkLean: 4, headTilt: -4, shoulderTwist: 0.013,
    lHipDeg: 4, lKneeBend: 8, rHipDeg: 10, rKneeBend: 8,
    lShDeg: 118, lElbBend: 24, rShDeg: 136, rElbBend: 10, rWristSnap: 46,
  },
  // 2.15s Frozen Gooseneck Hold
  {
    t: 2.15, hipX: 0.376, hipY: 0.548, trunkLean: 4, headTilt: -3, shoulderTwist: 0.013,
    lHipDeg: 6, lKneeBend: 12, rHipDeg: 12, rKneeBend: 12,
    lShDeg: 112, lElbBend: 28, rShDeg: 136, rElbBend: 10, rWristSnap: 60,
  },
  {
    t: 2.80, hipX: 0.376, hipY: 0.556, trunkLean: 4, headTilt: -2, shoulderTwist: 0.013,
    lHipDeg: 8, lKneeBend: 16, rHipDeg: 14, rKneeBend: 16,
    lShDeg: 98, lElbBend: 38, rShDeg: 132, rElbBend: 14, rWristSnap: 54,
  },
];

const DEMO_CONFIGS = {
  'bowling-demo': {
    meta: {
      id: 'bowling-demo',
      sport: 'cricket',
      title: 'Fast Bowler — Side-On Delivery',
      mode: 'bowling',
      subMode: 'fast',
      handedness: 'right',
      cameraAngle: 'side',
      duration: 3.2,
      fps: 30,
      description: 'Right-arm fast bowler moving left to right. Demonstrates a collapsing front knee (~140°) at front-foot contact and a mild bowling-arm bend (~158°) for instant coaching feedback.',
    },
    keyframes: BOWLING_KEYFRAMES,
  },
  'batting-demo': {
    meta: {
      id: 'batting-demo',
      sport: 'cricket',
      title: 'Batter — Front-Foot Cover Drive',
      mode: 'batting',
      subMode: 'drive',
      handedness: 'right',
      cameraAngle: 'side',
      duration: 3.0,
      fps: 30,
      description: 'Right-handed batter playing a cover drive. Features a strong front-knee bend (~138°) and high front elbow, with a subtle head tilt (~14°) triggering a watch cue.',
    },
    keyframes: BATTING_KEYFRAMES,
  },
  'basketball-jumpshot': {
    meta: {
      id: 'basketball-jumpshot',
      sport: 'basketball',
      title: 'Basketball — Mid-Range Jump Shot',
      mode: 'shooting',
      subMode: 'jumpshot',
      handedness: 'right',
      cameraAngle: 'side',
      duration: 2.8,
      fps: 30,
      description: 'Right-handed shooter executing a mid-range jump shot with athletic knee load, 90° set point, vertical lift, and a slightly flat release angle to demonstrate instant coaching cues.',
    },
    keyframes: BASKETBALL_JUMPSHOT_KEYFRAMES,
  },
  'basketball-freethrow': {
    meta: {
      id: 'basketball-freethrow',
      sport: 'basketball',
      title: 'Basketball — Free Throw Routine',
      mode: 'shooting',
      subMode: 'freethrow',
      handedness: 'right',
      cameraAngle: 'side',
      duration: 2.8,
      fps: 30,
      description: 'Grounded free-throw set shot demonstrating textbook knee rhythm, high 53° release, optimal rainbow arc, and frozen gooseneck follow-through.',
    },
    keyframes: BASKETBALL_FREETHROW_KEYFRAMES,
  },
  'volleyball-spike': {
    meta: {
      id: 'volleyball-spike',
      sport: 'volleyball',
      title: 'Volleyball — Approach & Power Spike',
      mode: 'spike',
      subMode: 'spike',
      handedness: 'right',
      cameraAngle: 'side',
      duration: 2.8,
      fps: 30,
      description: 'Right-handed outside hitter demonstrating penultimate knee load, bow-and-arrow elbow draw, high peak contact, and wrist snap.',
    },
    keyframes: [
      { t: 0.00, hipX: 0.24, hipY: 0.56, trunkLean: 10, headTilt: -4, lHipDeg: 26, lKneeBend: 24, rHipDeg: -22, rKneeBend: 30, lShDeg: 40, lElbBend: 48, rShDeg: -28, rElbBend: 28, shoulderTwist: 0.015 },
      { t: 0.55, hipX: 0.36, hipY: 0.62, trunkLean: 18, headTilt: -8, lHipDeg: 48, lKneeBend: 62, rHipDeg: -10, rKneeBend: 44, lShDeg: -42, lElbBend: 18, rShDeg: -50, rElbBend: 16, shoulderTwist: 0.016 },
      { t: 1.05, hipX: 0.44, hipY: 0.50, trunkLean: 6, headTilt: -12, lHipDeg: 18, lKneeBend: 34, rHipDeg: -16, rKneeBend: 48, lShDeg: 145, lElbBend: 28, rShDeg: 132, rElbBend: 82, shoulderTwist: 0.018 },
      { t: 1.38, hipX: 0.48, hipY: 0.41, trunkLean: -4, headTilt: -14, lHipDeg: 10, lKneeBend: 46, rHipDeg: -20, rKneeBend: 62, lShDeg: 142, lElbBend: 22, rShDeg: -118, rElbBend: 112, shoulderTwist: 0.018 },
      { t: 1.66, hipX: 0.51, hipY: 0.40, trunkLean: 14, headTilt: -10, lHipDeg: 18, lKneeBend: 26, rHipDeg: -8, rKneeBend: 32, lShDeg: 38, lElbBend: 78, rShDeg: 174, rElbBend: 8, shoulderTwist: 0.017 },
      { t: 2.05, hipX: 0.54, hipY: 0.49, trunkLean: 22, headTilt: -2, lHipDeg: 26, lKneeBend: 38, rHipDeg: -4, rKneeBend: 26, lShDeg: 12, lElbBend: 68, rShDeg: 78, rElbBend: 26, shoulderTwist: 0.016 },
      { t: 2.80, hipX: 0.56, hipY: 0.59, trunkLean: 12, headTilt: 0, lHipDeg: 28, lKneeBend: 46, rHipDeg: -12, rKneeBend: 44, lShDeg: 24, lElbBend: 36, rShDeg: 16, rElbBend: 32, shoulderTwist: 0.014 },
    ],
  },
  'volleyball-pass': {
    meta: {
      id: 'volleyball-pass',
      sport: 'volleyball',
      title: 'Volleyball — Frozen Forearm Pass',
      mode: 'pass',
      subMode: 'forearm',
      handedness: 'right',
      cameraAngle: 'side',
      duration: 2.6,
      fps: 30,
      description: 'Low athletic libero platform demonstrating locked straight elbows, 38° rebound angle, knee absorption, and quiet head.',
    },
    keyframes: [
      { t: 0.00, hipX: 0.44, hipY: 0.62, trunkLean: 18, headTilt: 4, lHipDeg: 36, lKneeBend: 56, rHipDeg: 20, rKneeBend: 54, lShDeg: 54, lElbBend: 6, rShDeg: 54, rElbBend: 6, shoulderTwist: 0.013 },
      { t: 0.85, hipX: 0.44, hipY: 0.64, trunkLean: 20, headTilt: 5, lHipDeg: 40, lKneeBend: 64, rHipDeg: 24, rKneeBend: 62, lShDeg: 58, lElbBend: 4, rShDeg: 58, rElbBend: 4, shoulderTwist: 0.013 },
      { t: 1.35, hipX: 0.45, hipY: 0.61, trunkLean: 17, headTilt: 3, lHipDeg: 34, lKneeBend: 52, rHipDeg: 18, rKneeBend: 50, lShDeg: 52, lElbBend: 4, rShDeg: 52, rElbBend: 4, shoulderTwist: 0.013 },
      { t: 2.00, hipX: 0.46, hipY: 0.59, trunkLean: 14, headTilt: 2, lHipDeg: 30, lKneeBend: 46, rHipDeg: 16, rKneeBend: 44, lShDeg: 48, lElbBend: 5, rShDeg: 48, rElbBend: 5, shoulderTwist: 0.013 },
      { t: 2.60, hipX: 0.45, hipY: 0.62, trunkLean: 18, headTilt: 4, lHipDeg: 36, lKneeBend: 56, rHipDeg: 20, rKneeBend: 54, lShDeg: 54, lElbBend: 6, rShDeg: 54, rElbBend: 6, shoulderTwist: 0.013 },
    ],
  },
  'soccer-instep': {
    meta: {
      id: 'soccer-instep',
      sport: 'soccer',
      title: 'Soccer — Instep Power Drive',
      mode: 'shooting',
      subMode: 'instep',
      handedness: 'right',
      cameraAngle: 'side',
      duration: 2.6,
      fps: 30,
      description: 'Right-footed striker executing a driven instep strike with braced 140° plant knee, coiled backswing, and chest-over-ball lean.',
    },
    keyframes: [
      { t: 0.00, hipX: 0.27, hipY: 0.56, trunkLean: 12, headTilt: 4, lHipDeg: 24, lKneeBend: 24, rHipDeg: -24, rKneeBend: 36, lShDeg: 38, lElbBend: 44, rShDeg: -28, rElbBend: 42, shoulderTwist: 0.016 },
      { t: 0.72, hipX: 0.40, hipY: 0.58, trunkLean: 15, headTilt: 8, lHipDeg: 24, lKneeBend: 40, rHipDeg: -42, rKneeBend: 92, lShDeg: 78, lElbBend: 28, rShDeg: -46, rElbBend: 48, shoulderTwist: 0.018 },
      { t: 1.28, hipX: 0.45, hipY: 0.57, trunkLean: 16, headTilt: 10, lHipDeg: 14, lKneeBend: 36, rHipDeg: 18, rKneeBend: 40, lShDeg: 52, lElbBend: 58, rShDeg: -34, rElbBend: 34, shoulderTwist: 0.018 },
      { t: 1.72, hipX: 0.50, hipY: 0.55, trunkLean: 10, headTilt: 4, lHipDeg: -10, lKneeBend: 32, rHipDeg: 58, rKneeBend: 22, lShDeg: -24, lElbBend: 48, rShDeg: 42, rElbBend: 42, shoulderTwist: 0.016 },
      { t: 2.60, hipX: 0.55, hipY: 0.56, trunkLean: 8, headTilt: 0, lHipDeg: -22, lKneeBend: 24, rHipDeg: 28, rKneeBend: 34, lShDeg: 16, lElbBend: 32, rShDeg: 12, rElbBend: 28, shoulderTwist: 0.014 },
    ],
  },
  'soccer-finesse': {
    meta: {
      id: 'soccer-finesse',
      sport: 'soccer',
      title: 'Soccer — Curled Finesse Shot',
      mode: 'shooting',
      subMode: 'finesse',
      handedness: 'right',
      cameraAngle: 'side',
      duration: 2.6,
      fps: 30,
      description: 'Open-hip curled finesse strike showcasing balanced torso tilt, compact wrap-around swing, and sweeping far-post follow-through.',
    },
    keyframes: [
      { t: 0.00, hipX: 0.30, hipY: 0.56, trunkLean: 6, headTilt: 4, lHipDeg: 20, lKneeBend: 22, rHipDeg: -18, rKneeBend: 30, lShDeg: 34, lElbBend: 38, rShDeg: -24, rElbBend: 34, shoulderTwist: 0.016 },
      { t: 0.72, hipX: 0.42, hipY: 0.57, trunkLean: 2, headTilt: 8, lHipDeg: 22, lKneeBend: 38, rHipDeg: -34, rKneeBend: 82, lShDeg: 84, lElbBend: 24, rShDeg: -38, rElbBend: 40, shoulderTwist: 0.020 },
      { t: 1.28, hipX: 0.46, hipY: 0.57, trunkLean: -4, headTilt: 8, lHipDeg: 12, lKneeBend: 34, rHipDeg: 20, rKneeBend: 44, lShDeg: 64, lElbBend: 44, rShDeg: -26, rElbBend: 36, shoulderTwist: 0.020 },
      { t: 1.78, hipX: 0.50, hipY: 0.55, trunkLean: -6, headTilt: 2, lHipDeg: -6, lKneeBend: 28, rHipDeg: 50, rKneeBend: 34, lShDeg: -12, lElbBend: 52, rShDeg: 48, rElbBend: 36, shoulderTwist: 0.018 },
      { t: 2.60, hipX: 0.54, hipY: 0.56, trunkLean: 0, headTilt: 0, lHipDeg: -14, lKneeBend: 22, rHipDeg: 22, rKneeBend: 28, lShDeg: 18, lElbBend: 32, rShDeg: 14, rElbBend: 26, shoulderTwist: 0.015 },
    ],
  },
};

export class DemoPlayer {
  constructor() {
    this.demoId = 'bowling-demo';
    this.currentTime = 0;
    this.playing = false;
    this.playbackRate = 1.0;
    this._lastNowMs = null;
    this._cachedTime = -1;
    this._cachedLandmarks = null;
    this._cachedState = null;
    this.load('bowling-demo');
  }

  load(demoId) {
    const id = DEMO_CONFIGS[demoId] ? demoId : 'bowling-demo';
    this.demoId = id;
    this.currentTime = 0;
    this._lastNowMs = null;
    this._cachedTime = -1;
    this._cachedLandmarks = null;
    this._cachedState = null;
    return this.getMeta();
  }

  getMeta() {
    return { ...DEMO_CONFIGS[this.demoId].meta };
  }

  get duration() {
    return DEMO_CONFIGS[this.demoId].meta.duration;
  }

  get paused() {
    return !this.playing;
  }

  play() {
    this.playing = true;
    this._lastNowMs = null;
  }

  pause() {
    this.playing = false;
    this._lastNowMs = null;
  }

  seek(timeSec) {
    const duration = DEMO_CONFIGS[this.demoId].meta.duration;
    this.currentTime = clamp(Number(timeSec) || 0, 0, duration);
    this._cachedTime = -1;
  }

  stepFrame(deltaFrames) {
    const { duration, fps } = DEMO_CONFIGS[this.demoId].meta;
    this.playing = false;
    this._lastNowMs = null;
    const dt = (deltaFrames || 0) / fps;
    let next = this.currentTime + dt;
    if (next < 0) next = duration + (next % duration);
    if (next > duration) next = next % duration;
    this.currentTime = clamp(next, 0, duration);
    this._cachedTime = -1;
    return {
      time: this.currentTime,
      landmarks: this.getCurrentLandmarks(),
    };
  }

  setPlaybackRate(rate) {
    this.playbackRate = clamp(Number(rate) || 1, 0.1, 2.0);
  }

  update(nowMs) {
    const duration = DEMO_CONFIGS[this.demoId].meta.duration;
    const now = Number.isFinite(nowMs) ? nowMs : performance.now();

    if (this.playing) {
      if (this._lastNowMs !== null) {
        const dtSec = clamp((now - this._lastNowMs) / 1000, 0, 0.15);
        this.currentTime = (this.currentTime + dtSec * this.playbackRate) % duration;
        this._cachedTime = -1;
      }
      this._lastNowMs = now;
    } else {
      this._lastNowMs = null;
    }

    return {
      time: this.currentTime,
      landmarks: this.getCurrentLandmarks(),
    };
  }

  _ensureSampled() {
    if (this._cachedTime === this.currentTime && this._cachedLandmarks) {
      return;
    }
    const cfg = DEMO_CONFIGS[this.demoId];
    const state = sampleKeyframes(cfg.keyframes, this.currentTime);
    this._cachedState = state;
    this._cachedLandmarks = buildLandmarksFromFK(state);
    this._cachedTime = this.currentTime;
  }

  getCurrentLandmarks() {
    this._ensureSampled();
    return this._cachedLandmarks.map((lm) => ({ ...lm }));
  }

  /**
   * Render stylized cricket pitch/net backdrop + athletic shaded silhouette
   * + ball/bat props matching the exact current landmarks.
   */
  renderFrame(ctx, width, height) {
    if (!ctx || width <= 0 || height <= 0) return;
    this._ensureSampled();
    const lms = this._cachedLandmarks;
    const isBasketball = this.demoId.startsWith('basketball-');
    const isVolleyball = this.demoId.startsWith('volleyball-');
    const isSoccer = this.demoId.startsWith('soccer-');
    const isBowling = this.demoId === 'bowling-demo';

    ctx.save();

    if (isBasketball) {
      this._drawBasketballBackdrop(ctx, width, height);
    } else if (isVolleyball) {
      this._drawVolleyballBackdrop(ctx, width, height);
    } else if (isSoccer) {
      this._drawSoccerBackdrop(ctx, width, height);
    } else {
      this._drawBackdrop(ctx, width, height, isBowling);
    }

    // 2. Ground Shadow under athlete
    const lAnkle = lms[LANDMARKS.LEFT_ANKLE];
    const rAnkle = lms[LANDMARKS.RIGHT_ANKLE];
    const shadowX = ((lAnkle.x + rAnkle.x) * 0.5) * width;
    const groundY = height * 0.858;
    const liftRatio = Math.max(0, 0.84 - Math.max(lAnkle.y, rAnkle.y));
    const shadowScale = clamp(1 - liftRatio * 2.2, 0.45, 1);
    const shadowW = Math.max(width * 0.06, (Math.abs(lAnkle.x - rAnkle.x) * width * 0.72 + width * 0.05) * shadowScale);
    const shadowGrad = ctx.createRadialGradient(shadowX, groundY, 2, shadowX, groundY, shadowW);
    shadowGrad.addColorStop(0, `rgba(6, 14, 11, ${(0.52 * shadowScale).toFixed(2)})`);
    shadowGrad.addColorStop(1, 'rgba(6, 14, 11, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(shadowX, groundY, shadowW, height * 0.02 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Shaded Athletic Silhouette matching exact landmarks
    if (isBasketball) {
      this._drawBasketballAthlete(ctx, lms, width, height);
      this._drawBasketballProps(ctx, lms, width, height);
    } else if (isVolleyball) {
      this._drawBasketballAthlete(ctx, lms, width, height);
      this._drawVolleyballProps(ctx, lms, width, height);
    } else if (isSoccer) {
      this._drawBasketballAthlete(ctx, lms, width, height);
      this._drawSoccerProps(ctx, lms, width, height);
    } else {
      this._drawAthlete(ctx, lms, width, height, isBowling);
      if (isBowling) {
        this._drawBowlingBall(ctx, lms, width, height);
      } else {
        this._drawBattingProps(ctx, lms, width, height);
      }
    }

    ctx.restore();
  }

  _drawBackdrop(ctx, w, h, isBowling) {
    const horizonY = h * 0.66;
    const pitchTopY = h * 0.76;
    const groundY = h * 0.86;

    // Deep pavilion twilight emerald-slate gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#081410');
    skyGrad.addColorStop(0.55, '#0F241D');
    skyGrad.addColorStop(1, '#16342A');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY);

    // Warm golden stadium floodlight glow
    const glow = ctx.createRadialGradient(w * 0.52, h * 0.16, 10, w * 0.52, h * 0.24, w * 0.45);
    glow.addColorStop(0, 'rgba(223, 184, 97, 0.14)');
    glow.addColorStop(1, 'rgba(223, 184, 97, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, horizonY);

    // Subtle biomechanics reference grid in warm champagne gold
    ctx.strokeStyle = 'rgba(223, 184, 97, 0.055)';
    ctx.lineWidth = 1;
    const stepX = w / 12;
    const stepY = h / 8;
    ctx.beginPath();
    for (let x = stepX; x < w; x += stepX) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, horizonY);
    }
    for (let y = stepY; y < horizonY; y += stepY) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Practice net poles & faint sightscreen/netting mesh
    ctx.strokeStyle = 'rgba(200, 220, 240, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = w * 0.08; x <= w * 0.92; x += w * 0.035) {
      ctx.moveTo(x, h * 0.24);
      ctx.lineTo(x, horizonY);
    }
    ctx.moveTo(w * 0.08, h * 0.24);
    ctx.lineTo(w * 0.92, h * 0.24);
    ctx.stroke();

    // Turf outfield strip
    const turfGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    turfGrad.addColorStop(0, '#16422c');
    turfGrad.addColorStop(0.45, '#1d5738');
    turfGrad.addColorStop(1, '#113522');
    ctx.fillStyle = turfGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Pitch strip (warm clay/tan sports turf)
    const pitchGrad = ctx.createLinearGradient(0, pitchTopY, 0, h);
    pitchGrad.addColorStop(0, '#6e5e49');
    pitchGrad.addColorStop(0.55, '#8a765c');
    pitchGrad.addColorStop(1, '#5c4d3b');
    ctx.fillStyle = pitchGrad;
    ctx.fillRect(0, pitchTopY, w, h - pitchTopY);

    // Pitch edge border line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, pitchTopY);
    ctx.lineTo(w, pitchTopY);
    ctx.stroke();

    // Popping crease & bowling crease markings
    const creaseX = isBowling ? w * 0.61 : w * 0.45;
    const stumpX = isBowling ? w * 0.51 : w * 0.34;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = Math.max(2, w * 0.003);
    ctx.beginPath();
    // Popping crease
    ctx.moveTo(creaseX - w * 0.015, pitchTopY + 3);
    ctx.lineTo(creaseX + w * 0.025, h * 0.96);
    // Bowling crease
    ctx.moveTo(stumpX - w * 0.01, pitchTopY + 3);
    ctx.lineTo(stumpX + w * 0.018, h * 0.94);
    ctx.stroke();

    // Wooden stumps + bails
    const stumpTopY = groundY - h * 0.145;
    const stumpBaseY = groundY - h * 0.01;
    const stumpW = Math.max(3, w * 0.0055);
    ctx.fillStyle = '#d9b578';
    ctx.strokeStyle = '#6b4f26';
    ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i++) {
      const sx = stumpX + i * (stumpW * 1.45);
      ctx.fillRect(sx - stumpW * 0.5, stumpTopY, stumpW, stumpBaseY - stumpTopY);
      ctx.strokeRect(sx - stumpW * 0.5, stumpTopY, stumpW, stumpBaseY - stumpTopY);
    }
    // Bails
    ctx.fillStyle = '#f2d399';
    ctx.fillRect(stumpX - stumpW * 2.1, stumpTopY - 3, stumpW * 4.2, 3.5);
  }

  _drawAthlete(ctx, lms, w, h, isBowling) {
    const pt = (idx) => ({ x: lms[idx].x * w, y: lms[idx].y * h });
    const scale = Math.min(w, h);

    const drawLimb = (a, b, widthPx, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    };

    const drawShoe = (ankle, heel, toe, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(heel.x, heel.y);
      ctx.lineTo(ankle.x, ankle.y - scale * 0.008);
      ctx.lineTo(toe.x, toe.y);
      ctx.lineTo(heel.x, heel.y + scale * 0.006);
      ctx.closePath();
      ctx.fill();
    };

    const lSh = pt(LANDMARKS.LEFT_SHOULDER);
    const rSh = pt(LANDMARKS.RIGHT_SHOULDER);
    const lEl = pt(LANDMARKS.LEFT_ELBOW);
    const rEl = pt(LANDMARKS.RIGHT_ELBOW);
    const lWr = pt(LANDMARKS.LEFT_WRIST);
    const rWr = pt(LANDMARKS.RIGHT_WRIST);
    const lHip = pt(LANDMARKS.LEFT_HIP);
    const rHip = pt(LANDMARKS.RIGHT_HIP);
    const lKn = pt(LANDMARKS.LEFT_KNEE);
    const rKn = pt(LANDMARKS.RIGHT_KNEE);
    const lAn = pt(LANDMARKS.LEFT_ANKLE);
    const rAn = pt(LANDMARKS.RIGHT_ANKLE);
    const lHeel = pt(LANDMARKS.LEFT_HEEL);
    const rHeel = pt(LANDMARKS.RIGHT_HEEL);
    const lFoot = pt(LANDMARKS.LEFT_FOOT_INDEX);
    const rFoot = pt(LANDMARKS.RIGHT_FOOT_INDEX);
    const nose = pt(LANDMARKS.NOSE);
    const lEar = pt(LANDMARKS.LEFT_EAR);
    const rEar = pt(LANDMARKS.RIGHT_EAR);

    const thighW = scale * 0.044;
    const shinW = scale * 0.034;
    const padW = scale * 0.046;
    const upperArmW = scale * 0.032;
    const forearmW = scale * 0.025;

    // Palette: crisp cricket whites with subtle shadow depth for far side
    const farKit = '#aeb9c7';
    const nearKit = '#d7e0eb';
    const skinNear = '#c99778';
    const skinFar = '#a6795d';
    const padColor = '#e6edf5';
    const accentTrim = '#1b5e3a';

    // Back (Right) Leg
    drawLimb(rHip, rKn, thighW, farKit);
    drawLimb(rKn, rAn, isBowling ? shinW : padW * 0.92, isBowling ? farKit : '#cbd5e1');
    drawShoe(rAn, rHeel, rFoot, '#334155');

    // Back (Right) Arm
    drawLimb(rSh, rEl, upperArmW, farKit);
    drawLimb(rEl, rWr, forearmW, skinFar);

    // Torso (tapered jersey)
    const shMid = { x: (lSh.x + rSh.x) * 0.5, y: (lSh.y + rSh.y) * 0.5 };
    const hipMid = { x: (lHip.x + rHip.x) * 0.5, y: (lHip.y + rHip.y) * 0.5 };
    const torsoGrad = ctx.createLinearGradient(shMid.x - scale * 0.05, shMid.y, shMid.x + scale * 0.05, hipMid.y);
    torsoGrad.addColorStop(0, '#dde5ef');
    torsoGrad.addColorStop(1, '#bcc7d6');
    ctx.strokeStyle = torsoGrad;
    ctx.lineWidth = scale * 0.072;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shMid.x, shMid.y);
    ctx.lineTo(hipMid.x, hipMid.y);
    ctx.stroke();

    // Subtle green athletic jersey stripe
    ctx.strokeStyle = accentTrim;
    ctx.lineWidth = scale * 0.011;
    ctx.beginPath();
    ctx.moveTo(shMid.x + scale * 0.018, shMid.y + scale * 0.015);
    ctx.lineTo(hipMid.x + scale * 0.014, hipMid.y - scale * 0.01);
    ctx.stroke();

    // Head & Helmet / Cap
    const headX = (lEar.x + rEar.x) * 0.35 + nose.x * 0.30;
    const headY = (lEar.y + rEar.y) * 0.38 + nose.y * 0.24;
    const headR = scale * 0.036;

    // Neck
    drawLimb(shMid, { x: headX, y: headY + headR * 0.5 }, scale * 0.026, skinNear);

    // Head circle
    ctx.fillStyle = skinNear;
    ctx.beginPath();
    ctx.arc(headX, headY, headR, 0, Math.PI * 2);
    ctx.fill();

    if (isBowling) {
      // Hair / athletic cap top
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(headX - headR * 0.1, headY - headR * 0.15, headR * 0.96, Math.PI * 0.95, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
    } else {
      // Cricket batting helmet + peak + grille
      ctx.fillStyle = '#154734';
      ctx.beginPath();
      ctx.arc(headX - headR * 0.05, headY - headR * 0.08, headR * 1.12, Math.PI * 0.82, Math.PI * 2.08);
      ctx.closePath();
      ctx.fill();

      // Helmet peak
      ctx.strokeStyle = '#154734';
      ctx.lineWidth = scale * 0.010;
      ctx.beginPath();
      ctx.moveTo(headX + headR * 0.55, headY - headR * 0.2);
      ctx.lineTo(nose.x + headR * 0.65, nose.y - headR * 0.25);
      ctx.stroke();

      // Helmet face grille
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(nose.x + headR * 0.35, nose.y - headR * 0.1);
      ctx.lineTo(nose.x + headR * 0.25, nose.y + headR * 0.55);
      ctx.lineTo(headX + headR * 0.15, headY + headR * 0.65);
      ctx.stroke();
    }

    // Near (Left) Leg
    drawLimb(lHip, lKn, thighW, nearKit);
    drawLimb(lKn, lAn, isBowling ? shinW : padW, isBowling ? nearKit : padColor);
    if (!isBowling) {
      // Batting pad knee roll highlight
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(lKn.x + scale * 0.008, lKn.y, scale * 0.016, -0.8, 0.8);
      ctx.stroke();
    }
    drawShoe(lAn, lHeel, lFoot, '#1e293b');

    // Near (Left) Arm
    drawLimb(lSh, lEl, upperArmW, nearKit);
    drawLimb(lEl, lWr, forearmW, skinNear);

    // Batting gloves
    if (!isBowling) {
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(lWr.x, lWr.y, scale * 0.017, 0, Math.PI * 2);
      ctx.arc(rWr.x, rWr.y, scale * 0.016, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawBowlingBall(ctx, lms, w, h) {
    const scale = Math.min(w, h);
    const releaseT = 2.08;
    const rWr = lms[LANDMARKS.RIGHT_WRIST];
    const rIdx = lms[LANDMARKS.RIGHT_INDEX];

    let bx = (rWr.x * 0.4 + rIdx.x * 0.6) * w;
    let by = (rWr.y * 0.4 + rIdx.y * 0.6) * h;
    let drawTrail = false;

    if (this.currentTime > releaseT) {
      const dt = this.currentTime - releaseT;
      // Ball flies quickly toward right target after release
      const releaseState = sampleKeyframes(BOWLING_KEYFRAMES, releaseT);
      const releaseLms = buildLandmarksFromFK(releaseState);
      const sx = releaseLms[LANDMARKS.RIGHT_INDEX].x * w;
      const sy = releaseLms[LANDMARKS.RIGHT_INDEX].y * h;
      bx = sx + dt * w * 0.72;
      by = sy + dt * h * 0.28 + dt * dt * h * 0.25;
      drawTrail = true;
    }

    if (bx > w + 20) return;

    if (drawTrail) {
      const grad = ctx.createLinearGradient(bx - w * 0.14, by - h * 0.05, bx, by);
      grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0.55)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(3, scale * 0.012);
      ctx.beginPath();
      ctx.moveTo(bx - w * 0.12, by - h * 0.045);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    // Crimson leather cricket ball
    const r = Math.max(4.5, scale * 0.0125);
    ctx.fillStyle = '#c81e2b';
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();

    // White seam
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.72, -0.5, 2.1);
    ctx.stroke();
  }

  _drawBattingProps(ctx, lms, w, h) {
    const scale = Math.min(w, h);
    const lWr = lms[LANDMARKS.LEFT_WRIST];
    const rWr = lms[LANDMARKS.RIGHT_WRIST];
    const gripX = ((lWr.x + rWr.x) * 0.5) * w;
    const gripY = ((lWr.y + rWr.y) * 0.5) * h;

    // Bat angle in degrees (0 = pointing straight down, + = forward/up, - = back/up)
    const batAngles = [
      { t: 0.0, deg: 8 },
      { t: 0.65, deg: 10 },
      { t: 1.05, deg: -125 }, // high backlift
      { t: 1.35, deg: -90 },  // downswing start
      { t: 1.68, deg: 12 },   // clean straight bat at cover-drive impact
      { t: 1.98, deg: 58 },   // extending through line
      { t: 2.45, deg: 145 },  // high follow-through over shoulder
      { t: 3.00, deg: 152 },
    ];
    const sampled = sampleKeyframes(batAngles, this.currentTime);
    const rad = sampled.deg * DEG;
    const dx = Math.sin(rad);
    const dy = Math.cos(rad);

    const handleLen = scale * 0.065;
    const bladeLen = scale * 0.185;
    const bladeW = scale * 0.027;

    const handleEndX = gripX + dx * handleLen;
    const handleEndY = gripY + dy * handleLen;
    const toeX = gripX + dx * (handleLen + bladeLen);
    const toeY = gripY + dy * (handleLen + bladeLen);

    // Handle (dark rubber grip)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(4, scale * 0.011);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gripX - dx * scale * 0.018, gripY - dy * scale * 0.018);
    ctx.lineTo(handleEndX, handleEndY);
    ctx.stroke();

    // Willow blade
    const nx = -dy;
    const ny = dx;
    ctx.fillStyle = '#e8cfa0';
    ctx.strokeStyle = '#9a7b4c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(handleEndX + nx * bladeW * 0.42, handleEndY + ny * bladeW * 0.42);
    ctx.lineTo(toeX + nx * bladeW * 0.5, toeY + ny * bladeW * 0.5);
    ctx.lineTo(toeX - nx * bladeW * 0.5, toeY - ny * bladeW * 0.5);
    ctx.lineTo(handleEndX - nx * bladeW * 0.42, handleEndY - ny * bladeW * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ball approaching & struck cleanly along the carpet at t = 1.68s
    const impactT = 1.68;
    const impactX = gripX + dx * (handleLen + bladeLen * 0.72);
    const impactY = gripY + dy * (handleLen + bladeLen * 0.72);

    if (this.currentTime >= 1.1 && this.currentTime <= 2.35) {
      let bx;
      let by;
      if (this.currentTime <= impactT) {
        const u = (this.currentTime - 1.1) / (impactT - 1.1);
        bx = lerp(w * 0.96, impactX, u);
        // Bounce arc at u ≈ 0.72
        const bounce = u < 0.72
          ? lerp(h * 0.62, h * 0.85, u / 0.72)
          : lerp(h * 0.85, impactY, (u - 0.72) / 0.28);
        by = bounce;
      } else {
        const dt = this.currentTime - impactT;
        bx = impactX + dt * w * 0.78;
        by = impactY + dt * h * 0.14;
      }

      if (bx >= 0 && bx <= w + 15) {
        const r = Math.max(4.5, scale * 0.012);
        ctx.fillStyle = '#c81e2b';
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawBasketballBackdrop(ctx, w, h) {
    const floorY = h * 0.76;
    const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
    wallGrad.addColorStop(0, '#081310');
    wallGrad.addColorStop(0.6, '#10241D');
    wallGrad.addColorStop(1, '#173127');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, floorY);

    // Warm overhead court spotlight
    const glow = ctx.createRadialGradient(w * 0.54, h * 0.14, 12, w * 0.54, h * 0.24, w * 0.48);
    glow.addColorStop(0, 'rgba(223, 184, 97, 0.16)');
    glow.addColorStop(1, 'rgba(223, 184, 97, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, floorY);

    // Subtle biomechanics wall grid
    ctx.strokeStyle = 'rgba(223, 184, 97, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = w / 12; x < w; x += w / 12) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, floorY);
    }
    for (let y = h / 8; y < floorY; y += h / 8) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Polished maple hardwood floor
    const courtGrad = ctx.createLinearGradient(0, floorY, 0, h);
    courtGrad.addColorStop(0, '#7c5d37');
    courtGrad.addColorStop(0.45, '#9b7748');
    courtGrad.addColorStop(1, '#684c2b');
    ctx.fillStyle = courtGrad;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Deep-green apron trim & gold free-throw line
    ctx.fillStyle = '#114B38';
    ctx.fillRect(0, floorY, w, h * 0.018);

    ctx.strokeStyle = 'rgba(250, 246, 236, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.41, floorY + 6);
    ctx.lineTo(w * 0.44, h * 0.96);
    ctx.moveTo(w * 0.62, floorY + 6);
    ctx.lineTo(w * 0.68, h * 0.96);
    ctx.stroke();

    // Hoop stanchion, glass backboard, orange rim & net on right side
    const postX = w * 0.945;
    const boardX = w * 0.895;
    const rimY = h * 0.255;
    const rimLeftX = boardX - w * 0.055;

    // Stanchion pole
    ctx.strokeStyle = '#1F2F29';
    ctx.lineWidth = Math.max(5, w * 0.008);
    ctx.beginPath();
    ctx.moveTo(postX, floorY + h * 0.04);
    ctx.lineTo(postX, rimY - h * 0.04);
    ctx.lineTo(boardX + 3, rimY - h * 0.04);
    ctx.stroke();

    // Glass backboard
    ctx.fillStyle = 'rgba(246, 243, 235, 0.14)';
    ctx.strokeStyle = 'rgba(246, 243, 235, 0.72)';
    ctx.lineWidth = 2;
    ctx.fillRect(boardX - 4, rimY - h * 0.12, 8, h * 0.15);
    ctx.strokeRect(boardX - 4, rimY - h * 0.12, 8, h * 0.15);

    // Rim
    ctx.strokeStyle = '#E0642B';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rimLeftX, rimY);
    ctx.lineTo(boardX - 3, rimY);
    ctx.stroke();

    // Crisp net mesh
    ctx.strokeStyle = 'rgba(250, 246, 236, 0.65)';
    ctx.lineWidth = 1.25;
    const netBottomY = rimY + h * 0.068;
    ctx.beginPath();
    ctx.moveTo(rimLeftX + 2, rimY + 1);
    ctx.lineTo(rimLeftX + w * 0.012, netBottomY);
    ctx.moveTo(boardX - 6, rimY + 1);
    ctx.lineTo(boardX - w * 0.016, netBottomY);
    ctx.moveTo(rimLeftX + w * 0.014, rimY + 1);
    ctx.lineTo(boardX - w * 0.022, netBottomY);
    ctx.moveTo(boardX - w * 0.018, rimY + 1);
    ctx.lineTo(rimLeftX + w * 0.018, netBottomY);
    ctx.stroke();
  }

  _drawBasketballAthlete(ctx, lms, w, h) {
    const pt = (idx) => ({ x: lms[idx].x * w, y: lms[idx].y * h });
    const scale = Math.min(w, h);
    const drawLimb = (a, b, widthPx, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    };

    const lSh = pt(LANDMARKS.LEFT_SHOULDER);
    const rSh = pt(LANDMARKS.RIGHT_SHOULDER);
    const lEl = pt(LANDMARKS.LEFT_ELBOW);
    const rEl = pt(LANDMARKS.RIGHT_ELBOW);
    const lWr = pt(LANDMARKS.LEFT_WRIST);
    const rWr = pt(LANDMARKS.RIGHT_WRIST);
    const lHip = pt(LANDMARKS.LEFT_HIP);
    const rHip = pt(LANDMARKS.RIGHT_HIP);
    const lKn = pt(LANDMARKS.LEFT_KNEE);
    const rKn = pt(LANDMARKS.RIGHT_KNEE);
    const lAn = pt(LANDMARKS.LEFT_ANKLE);
    const rAn = pt(LANDMARKS.RIGHT_ANKLE);
    const lHeel = pt(LANDMARKS.LEFT_HEEL);
    const rHeel = pt(LANDMARKS.RIGHT_HEEL);
    const lFoot = pt(LANDMARKS.LEFT_FOOT_INDEX);
    const rFoot = pt(LANDMARKS.RIGHT_FOOT_INDEX);
    const nose = pt(LANDMARKS.NOSE);
    const lEar = pt(LANDMARKS.LEFT_EAR);
    const rEar = pt(LANDMARKS.RIGHT_EAR);

    const shortsFar = '#0E3B2C';
    const shortsNear = '#15543E';
    const jerseyTop = '#185E45';
    const jerseyBot = '#0F3F2E';
    const goldTrim = '#DFB861';
    const skinNear = '#c99778';
    const skinFar = '#a6795d';

    // Far (Left) leg + guide arm
    drawLimb(lHip, lKn, scale * 0.044, shortsFar);
    drawLimb(lKn, lAn, scale * 0.029, skinFar);
    drawLimb(lAn, lFoot, scale * 0.022, '#FAF6EC');
    drawLimb(lSh, lEl, scale * 0.028, skinFar);
    drawLimb(lEl, lWr, scale * 0.023, skinFar);

    // Torso jersey (deep pavilion green + gold stripe!)
    const shMid = { x: (lSh.x + rSh.x) * 0.5, y: (lSh.y + rSh.y) * 0.5 };
    const hipMid = { x: (lHip.x + rHip.x) * 0.5, y: (lHip.y + rHip.y) * 0.5 };
    const jGrad = ctx.createLinearGradient(shMid.x, shMid.y, hipMid.x, hipMid.y);
    jGrad.addColorStop(0, jerseyTop);
    jGrad.addColorStop(1, jerseyBot);
    drawLimb(shMid, hipMid, scale * 0.072, jGrad);
    drawLimb(
      { x: shMid.x + scale * 0.016, y: shMid.y + scale * 0.012 },
      { x: hipMid.x + scale * 0.012, y: hipMid.y - scale * 0.008 },
      scale * 0.009,
      goldTrim
    );

    // Head
    const headX = (lEar.x + rEar.x) * 0.35 + nose.x * 0.30;
    const headY = (lEar.y + rEar.y) * 0.38 + nose.y * 0.24;
    const headR = scale * 0.036;
    drawLimb(shMid, { x: headX, y: headY + headR * 0.5 }, scale * 0.025, skinNear);
    ctx.fillStyle = skinNear;
    ctx.beginPath();
    ctx.arc(headX, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1A2420';
    ctx.beginPath();
    ctx.arc(headX - headR * 0.08, headY - headR * 0.14, headR * 0.96, Math.PI * 0.95, Math.PI * 2.02);
    ctx.closePath();
    ctx.fill();

    // Near (Right) shooting-side leg & arm
    drawLimb(rHip, rKn, scale * 0.046, shortsNear);
    drawLimb(rKn, rAn, scale * 0.031, skinNear);
    drawLimb(rHeel, rFoot, scale * 0.024, '#FAF6EC');
    drawLimb(rSh, rEl, scale * 0.03, skinNear);
    drawLimb(rEl, rWr, scale * 0.024, skinNear);
  }

  _drawBasketballProps(ctx, lms, w, h) {
    const scale = Math.min(w, h);
    const releaseT = 1.62;
    const rWr = lms[LANDMARKS.RIGHT_WRIST];
    const rIdx = lms[LANDMARKS.RIGHT_INDEX];
    const ballR = Math.max(9, scale * 0.029);

    let bx = (rWr.x * 0.45 + rIdx.x * 0.55) * w + ballR * 0.45;
    let by = (rWr.y * 0.45 + rIdx.y * 0.55) * h - ballR * 0.45;

    if (this.currentTime > releaseT) {
      const cfg = DEMO_CONFIGS[this.demoId];
      const relState = sampleKeyframes(cfg.keyframes, releaseT);
      const relLms = buildLandmarksFromFK(relState);
      const sx = (relLms[LANDMARKS.RIGHT_WRIST].x * 0.45 + relLms[LANDMARKS.RIGHT_INDEX].x * 0.55) * w + ballR * 0.45;
      const sy = (relLms[LANDMARKS.RIGHT_WRIST].y * 0.45 + relLms[LANDMARKS.RIGHT_INDEX].y * 0.55) * h - ballR * 0.45;
      const targetX = w * 0.868;
      const targetY = h * 0.255;
      const flightDur = 0.88;
      const u = clamp((this.currentTime - releaseT) / flightDur, 0, 1.35);
      const apexLift = this.demoId === 'basketball-freethrow' ? h * 0.27 : h * 0.21;

      // Dotted gold parabolic arc preview
      ctx.save();
      ctx.strokeStyle = 'rgba(223, 184, 97, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const s = i / 24;
        const ax = lerp(sx, targetX, s);
        const ay = lerp(sy, targetY, s) - Math.sin(s * Math.PI) * apexLift;
        if (i === 0) ctx.moveTo(ax, ay);
        else ctx.lineTo(ax, ay);
      }
      ctx.stroke();
      ctx.restore();

      if (u <= 1) {
        bx = lerp(sx, targetX, u);
        by = lerp(sy, targetY, u) - Math.sin(u * Math.PI) * apexLift;
      } else {
        // Swish drop through net
        const drop = u - 1;
        bx = targetX;
        by = targetY + drop * h * 0.58;
      }
    }

    if (by > h + ballR) return;

    // Textured leather basketball
    const bGrad = ctx.createRadialGradient(bx - ballR * 0.3, by - ballR * 0.3, 2, bx, by, ballR);
    bGrad.addColorStop(0, '#EA7C35');
    bGrad.addColorStop(0.75, '#C8561B');
    bGrad.addColorStop(1, '#8C360E');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(bx, by, ballR, 0, Math.PI * 2);
    ctx.fill();

    // Seams
    ctx.strokeStyle = 'rgba(30, 18, 10, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(bx, by, ballR, 0, Math.PI * 2);
    ctx.moveTo(bx - ballR, by);
    ctx.lineTo(bx + ballR, by);
    ctx.moveTo(bx, by - ballR);
    ctx.lineTo(bx, by + ballR);
    ctx.stroke();
  }

  _drawVolleyballBackdrop(ctx, w, h) {
    const floorY = h * 0.72;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, floorY);
    skyGrad.addColorStop(0, '#0A0D12');
    skyGrad.addColorStop(1, '#121922');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, floorY);

    // Court floor
    const courtGrad = ctx.createLinearGradient(0, floorY, 0, h);
    courtGrad.addColorStop(0, '#1B2D3D');
    courtGrad.addColorStop(1, '#101A24');
    ctx.fillStyle = courtGrad;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Court boundary lines
    ctx.strokeStyle = 'rgba(92, 225, 198, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.05, h * 0.858);
    ctx.lineTo(w * 0.95, h * 0.858);
    ctx.stroke();

    // Volleyball net on right for spike demo
    if (this.demoId === 'volleyball-spike') {
      const netX = w * 0.76;
      const netTop = h * 0.16;
      const netBot = h * 0.56;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1;
      for (let y = netTop; y <= netBot; y += 16) {
        ctx.beginPath();
        ctx.moveTo(netX, y);
        ctx.lineTo(netX + 24, y - 6);
        ctx.stroke();
      }
      ctx.strokeStyle = '#5CE1C6';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(netX, netTop);
      ctx.lineTo(netX + 24, netTop - 6);
      ctx.stroke();
      // Pole & antenna
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(netX, netTop);
      ctx.lineTo(netX, h * 0.858);
      ctx.stroke();
    }
  }

  _drawVolleyballProps(ctx, lms, w, h) {
    const ballR = Math.max(9, Math.min(w, h) * 0.028);
    let bx = w * 0.56;
    let by = h * 0.22;

    if (this.demoId === 'volleyball-spike') {
      const contactT = 1.66;
      if (this.currentTime < contactT) {
        const u = clamp(this.currentTime / contactT, 0, 1);
        bx = lerp(w * 0.68, w * 0.585, u);
        by = lerp(h * 0.32, h * 0.14, Math.sin(u * Math.PI * 0.78));
      } else {
        const u = clamp((this.currentTime - contactT) / 0.85, 0, 1.3);
        bx = lerp(w * 0.585, w * 0.94, u);
        by = lerp(h * 0.16, h * 0.76, u * u * 0.9);
      }
    } else {
      const contactT = 1.1;
      const rWr = lms[LANDMARKS.RIGHT_WRIST];
      const cx = rWr.x * w + 12;
      const cy = rWr.y * h - ballR - 4;
      if (this.currentTime < contactT) {
        const u = clamp(this.currentTime / contactT, 0, 1);
        bx = lerp(w * 0.90, cx, u);
        by = lerp(h * 0.22, cy, u);
      } else {
        const u = clamp((this.currentTime - contactT) / 1.1, 0, 1);
        bx = lerp(cx, w * 0.86, u);
        by = lerp(cy, h * 0.24, u) - Math.sin(u * Math.PI) * h * 0.18;
      }
    }

    const g = ctx.createRadialGradient(bx - 3, by - 3, 2, bx, by, ballR);
    g.addColorStop(0, '#F7F9FB');
    g.addColorStop(0.65, '#CBD5E1');
    g.addColorStop(1, '#64748B');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, ballR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, ballR * 0.65, 0.3, 2.4);
    ctx.stroke();
    ctx.strokeStyle = '#F5B942';
    ctx.beginPath();
    ctx.arc(bx, by, ballR * 0.55, 3.2, 5.2);
    ctx.stroke();
  }

  _drawSoccerBackdrop(ctx, w, h) {
    const horizonY = h * 0.65;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#090E12');
    skyGrad.addColorStop(1, '#102026');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY);

    // Floodlight glow
    const glow = ctx.createRadialGradient(w * 0.82, h * 0.18, 8, w * 0.82, h * 0.18, w * 0.45);
    glow.addColorStop(0, 'rgba(92, 225, 198, 0.14)');
    glow.addColorStop(1, 'rgba(92, 225, 198, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, horizonY);

    // Dark pitch turf
    const turfGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    turfGrad.addColorStop(0, '#0F2A22');
    turfGrad.addColorStop(1, '#091A15');
    ctx.fillStyle = turfGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Touchline
    ctx.strokeStyle = 'rgba(247, 249, 251, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.04, h * 0.858);
    ctx.lineTo(w * 0.96, h * 0.858);
    ctx.stroke();

    // Goal frame on right edge
    ctx.strokeStyle = 'rgba(247, 249, 251, 0.72)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.89, h * 0.858);
    ctx.lineTo(w * 0.89, h * 0.42);
    ctx.lineTo(w * 0.97, h * 0.42);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let x = w * 0.90; x < w * 0.97; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.42);
      ctx.lineTo(x, h * 0.858);
      ctx.stroke();
    }
  }

  _drawSoccerProps(ctx, lms, w, h) {
    const ballR = Math.max(8, Math.min(w, h) * 0.025);
    const contactT = 1.28;
    const startX = w * 0.56;
    const startY = h * 0.858 - ballR;
    let bx = startX;
    let by = startY;

    if (this.currentTime > contactT) {
      const u = clamp((this.currentTime - contactT) / 0.85, 0, 1.2);
      if (this.demoId === 'soccer-finesse') {
        ctx.save();
        ctx.strokeStyle = 'rgba(92, 225, 198, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(w * 0.74, h * 0.36, w * 0.92, h * 0.52);
        ctx.stroke();
        ctx.restore();
        const t = clamp(u, 0, 1);
        bx = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * (w * 0.74) + t * t * (w * 0.92);
        by = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * (h * 0.36) + t * t * (h * 0.52);
      } else {
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 185, 66, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(w * 0.92, h * 0.62);
        ctx.stroke();
        ctx.restore();
        const t = clamp(u, 0, 1);
        bx = lerp(startX, w * 0.92, t);
        by = lerp(startY, h * 0.62, t) - Math.sin(t * Math.PI) * h * 0.05;
      }
    }

    const g = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, ballR);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(1, '#94A3B8');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, ballR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(bx, by, ballR * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
}
