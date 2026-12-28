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

  // Hand fingertips derived cleanly from wrist direction
  const lHandDir = (s.lShDeg + s.lElbBend) * DEG;
  const rHandDir = (s.rShDeg + s.rElbBend) * DEG;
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

const DEMO_CONFIGS = {
  'bowling-demo': {
    meta: {
      id: 'bowling-demo',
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
    const isBowling = this.demoId === 'bowling-demo';

    ctx.save();

    // 1. Stylized Cricket Net / Stadium Backdrop
    this._drawBackdrop(ctx, width, height, isBowling);

    // 2. Ground Shadow under athlete
    const lAnkle = lms[LANDMARKS.LEFT_ANKLE];
    const rAnkle = lms[LANDMARKS.RIGHT_ANKLE];
    const shadowX = ((lAnkle.x + rAnkle.x) * 0.5) * width;
    const groundY = height * 0.858;
    const shadowW = Math.max(width * 0.08, Math.abs(lAnkle.x - rAnkle.x) * width * 0.72 + width * 0.05);
    const shadowGrad = ctx.createRadialGradient(shadowX, groundY, 2, shadowX, groundY, shadowW);
    shadowGrad.addColorStop(0, 'rgba(6, 12, 20, 0.55)');
    shadowGrad.addColorStop(1, 'rgba(6, 12, 20, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(shadowX, groundY, shadowW, height * 0.022, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Shaded Athletic Silhouette matching exact landmarks
    this._drawAthlete(ctx, lms, width, height, isBowling);

    // 4. Cricket Ball / Bat Props
    if (isBowling) {
      this._drawBowlingBall(ctx, lms, width, height);
    } else {
      this._drawBattingProps(ctx, lms, width, height);
    }

    ctx.restore();
  }

  _drawBackdrop(ctx, w, h, isBowling) {
    const horizonY = h * 0.66;
    const pitchTopY = h * 0.76;
    const groundY = h * 0.86;

    // Sky / indoor sports-lab twilight gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#0b1322');
    skyGrad.addColorStop(0.55, '#132238');
    skyGrad.addColorStop(1, '#1a314a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY);

    // Subtle stadium floodlight glow
    const glow = ctx.createRadialGradient(w * 0.52, h * 0.16, 10, w * 0.52, h * 0.24, w * 0.45);
    glow.addColorStop(0, 'rgba(120, 185, 255, 0.14)');
    glow.addColorStop(1, 'rgba(120, 185, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, horizonY);

    // Subtle biomechanics reference grid in background
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.06)';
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
}
