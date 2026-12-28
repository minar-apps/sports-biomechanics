/**
 * Core biomechanics math, MediaPipe Pose landmark definitions,
 * aspect-ratio geometry normalization, 3D world-landmark angle math,
 * adaptive One-Euro landmark filtering, and extensible sport registry.
 * Zero external dependencies.
 */

export const LANDMARKS = Object.freeze({
  NOSE: 0,
  LEFT_EYE_INNER: 1,
  LEFT_EYE: 2,
  LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4,
  RIGHT_EYE: 5,
  RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  MOUTH_LEFT: 9,
  MOUTH_RIGHT: 10,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_PINKY: 17,
  RIGHT_PINKY: 18,
  LEFT_INDEX: 19,
  RIGHT_INDEX: 20,
  LEFT_THUMB: 21,
  RIGHT_THUMB: 22,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
});

export const SKELETON_CONNECTIONS = Object.freeze([
  // Head & neck cues
  [LANDMARKS.NOSE, LANDMARKS.LEFT_EYE],
  [LANDMARKS.LEFT_EYE, LANDMARKS.LEFT_EAR],
  [LANDMARKS.NOSE, LANDMARKS.RIGHT_EYE],
  [LANDMARKS.RIGHT_EYE, LANDMARKS.RIGHT_EAR],
  [LANDMARKS.LEFT_EAR, LANDMARKS.LEFT_SHOULDER],
  [LANDMARKS.RIGHT_EAR, LANDMARKS.RIGHT_SHOULDER],

  // Shoulders & torso
  [LANDMARKS.LEFT_SHOULDER, LANDMARKS.RIGHT_SHOULDER],
  [LANDMARKS.LEFT_SHOULDER, LANDMARKS.LEFT_HIP],
  [LANDMARKS.RIGHT_SHOULDER, LANDMARKS.RIGHT_HIP],
  [LANDMARKS.LEFT_HIP, LANDMARKS.RIGHT_HIP],

  // Arms
  [LANDMARKS.LEFT_SHOULDER, LANDMARKS.LEFT_ELBOW],
  [LANDMARKS.LEFT_ELBOW, LANDMARKS.LEFT_WRIST],
  [LANDMARKS.RIGHT_SHOULDER, LANDMARKS.RIGHT_ELBOW],
  [LANDMARKS.RIGHT_ELBOW, LANDMARKS.RIGHT_WRIST],

  // Legs
  [LANDMARKS.LEFT_HIP, LANDMARKS.LEFT_KNEE],
  [LANDMARKS.LEFT_KNEE, LANDMARKS.LEFT_ANKLE],
  [LANDMARKS.RIGHT_HIP, LANDMARKS.RIGHT_KNEE],
  [LANDMARKS.RIGHT_KNEE, LANDMARKS.RIGHT_ANKLE],

  // Feet
  [LANDMARKS.LEFT_ANKLE, LANDMARKS.LEFT_HEEL],
  [LANDMARKS.LEFT_ANKLE, LANDMARKS.LEFT_FOOT_INDEX],
  [LANDMARKS.LEFT_HEEL, LANDMARKS.LEFT_FOOT_INDEX],
  [LANDMARKS.RIGHT_ANKLE, LANDMARKS.RIGHT_HEEL],
  [LANDMARKS.RIGHT_ANKLE, LANDMARKS.RIGHT_FOOT_INDEX],
  [LANDMARKS.RIGHT_HEEL, LANDMARKS.RIGHT_FOOT_INDEX],
]);

export const KEY_JOINT_INDICES = Object.freeze([
  0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28,
]);

/**
 * Clamp a numeric value to [min, max].
 */
export function clamp(val, min, max) {
  if (!Number.isFinite(val)) return min;
  return Math.min(Math.max(val, min), max);
}

/**
 * Check whether a landmark has valid coordinates and meets visibility threshold.
 * Missing visibility defaults to 1 so synthetic/demo landmarks work seamlessly.
 */
export function isVisible(lm, threshold = 0.35) {
  if (!lm || !Number.isFinite(lm.x) || !Number.isFinite(lm.y)) {
    return false;
  }
  const vis = lm.visibility === undefined || lm.visibility === null ? 1 : lm.visibility;
  return Number.isFinite(vis) && vis >= threshold;
}

/**
 * Check whether a normalized [0..1] landmark is both visible and genuinely inside
 * the video frame (guards against MediaPipe hallucinating off-screen cropped limbs).
 */
export function isInFrame(lm, margin = 0.015, threshold = 0.35) {
  if (!isVisible(lm, threshold)) return false;
  return (
    lm.x >= margin &&
    lm.x <= 1 - margin &&
    lm.y >= margin &&
    lm.y <= 1 - margin
  );
}

/**
 * Scale normalized [0..1] landmarks into isotropic 2D coordinates using the source
 * video's aspect ratio (width / height).
 * Prevents ±15–30° angle distortion and 44–78% stride ratio error on 16:9 and 9:16 clips.
 */
export function scaleLandmarksForAspect(landmarks, aspectRatio = 1) {
  if (!Array.isArray(landmarks)) return landmarks;
  const ar = Number.isFinite(aspectRatio) && aspectRatio > 0.1 && aspectRatio < 10 ? aspectRatio : 1;
  if (Math.abs(ar - 1) < 1e-4) return landmarks;
  return landmarks.map((lm) => {
    if (!lm || !Number.isFinite(lm.x) || !Number.isFinite(lm.y)) return lm;
    return {
      x: lm.x * ar,
      y: lm.y,
      z: Number.isFinite(lm.z) ? lm.z * ar : 0,
      visibility: lm.visibility,
    };
  });
}

/**
 * Compute Euclidean 2D distance between two landmarks.
 */
export function distance2D(a, b) {
  if (!a || !b || !Number.isFinite(a.x) || !Number.isFinite(a.y) ||
      !Number.isFinite(b.x) || !Number.isFinite(b.y)) {
    return null;
  }
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Compute midpoint between two landmarks.
 */
export function midpoint(a, b) {
  if (!a || !b || !Number.isFinite(a.x) || !Number.isFinite(a.y) ||
      !Number.isFinite(b.x) || !Number.isFinite(b.y)) {
    return null;
  }
  const az = Number.isFinite(a.z) ? a.z : 0;
  const bz = Number.isFinite(b.z) ? b.z : 0;
  const avis = a.visibility === undefined || a.visibility === null ? 1 : a.visibility;
  const bvis = b.visibility === undefined || b.visibility === null ? 1 : b.visibility;
  return {
    x: (a.x + b.x) * 0.5,
    y: (a.y + b.y) * 0.5,
    z: (az + bz) * 0.5,
    visibility: Math.min(avis, bvis),
  };
}

/**
 * Compute the interior 2D angle in degrees (0..180) at vertex b formed by points a-b-c.
 * Pass aspect-scaled landmarks for true geometric angles.
 */
export function calcAngle(a, b, c) {
  if (!a || !b || !c) return null;
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y) ||
      !Number.isFinite(b.x) || !Number.isFinite(b.y) ||
      !Number.isFinite(c.x) || !Number.isFinite(c.y)) {
    return null;
  }

  const bax = a.x - b.x;
  const bay = a.y - b.y;
  const bcx = c.x - b.x;
  const bcy = c.y - b.y;

  const magBA = Math.hypot(bax, bay);
  const magBC = Math.hypot(bcx, bcy);
  if (magBA < 1e-6 || magBC < 1e-6) return null;

  const cosTheta = clamp((bax * bcx + bay * bcy) / (magBA * magBC), -1, 1);
  return Math.acos(cosTheta) * (180 / Math.PI);
}

/**
 * Compute the interior 3D angle in degrees (0..180) at vertex b formed by 3D points a-b-c.
 * Ideal for MediaPipe worldLandmarks (metric 3D hip-centered coordinates, perspective-invariant).
 */
export function calcAngle3D(a, b, c) {
  if (!a || !b || !c) return null;
  if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(a.z) ||
      !Number.isFinite(b.x) || !Number.isFinite(b.y) || !Number.isFinite(b.z) ||
      !Number.isFinite(c.x) || !Number.isFinite(c.y) || !Number.isFinite(c.z)) {
    return null;
  }

  const bax = a.x - b.x;
  const bay = a.y - b.y;
  const baz = a.z - b.z;
  const bcx = c.x - b.x;
  const bcy = c.y - b.y;
  const bcz = c.z - b.z;

  const magBA = Math.hypot(bax, bay, baz);
  const magBC = Math.hypot(bcx, bcy, bcz);
  if (magBA < 1e-6 || magBC < 1e-6) return null;

  const cosTheta = clamp((bax * bcx + bay * bcy + baz * bcz) / (magBA * magBC), -1, 1);
  return Math.acos(cosTheta) * (180 / Math.PI);
}

/**
 * Compute an interior joint angle preferring 3D worldLandmarks when available and
 * falling back to aspect-corrected 2D landmarks, while enforcing visibility and
 * optional in-frame bounds on the raw normalized 2D landmarks.
 */
export function calcJointAngle(
  raw2D,
  scaled2D,
  worldLandmarks,
  aIdx,
  bIdx,
  cIdx,
  { minVisibility = 0.35, requireInFrame = true, margin = 0.015 } = {}
) {
  if (!Array.isArray(raw2D) || !Array.isArray(scaled2D)) {
    return { angle: null, source: null };
  }
  const check = requireInFrame
    ? (lm) => isInFrame(lm, margin, minVisibility)
    : (lm) => isVisible(lm, minVisibility);

  const ra = raw2D[aIdx];
  const rb = raw2D[bIdx];
  const rc = raw2D[cIdx];
  if (!check(ra) || !check(rb) || !check(rc)) {
    return { angle: null, source: null };
  }

  if (Array.isArray(worldLandmarks) && worldLandmarks.length > Math.max(aIdx, bIdx, cIdx)) {
    const wa = worldLandmarks[aIdx];
    const wb = worldLandmarks[bIdx];
    const wc = worldLandmarks[cIdx];
    const ang3D = calcAngle3D(wa, wb, wc);
    if (ang3D !== null) {
      return { angle: ang3D, source: '3D' };
    }
  }

  const ang2D = calcAngle(scaled2D[aIdx], scaled2D[bIdx], scaled2D[cIdx]);
  return { angle: ang2D, source: ang2D !== null ? '2D' : null };
}

/**
 * Compute the tilt angle (in degrees) of segment bottom->top from straight vertical.
 * Image coordinates: +x is right, +y is down.
 * Returns 0 for straight vertical, positive for tilted right, negative for tilted left.
 */
export function calcSegmentTiltFromVertical(top, bottom) {
  if (!top || !bottom ||
      !Number.isFinite(top.x) || !Number.isFinite(top.y) ||
      !Number.isFinite(bottom.x) || !Number.isFinite(bottom.y)) {
    return null;
  }
  const dx = top.x - bottom.x;
  const dy = bottom.y - top.y; // positive when top is above bottom
  if (Math.hypot(dx, dy) < 1e-6) return null;
  return Math.atan2(dx, dy) * (180 / Math.PI);
}

/**
 * Compute the tilt angle (in degrees, -90..90) of segment a-b from flat horizontal.
 * 0 = level horizontal. Order-independent across left/right orientation.
 */
export function calcSegmentTiltFromHorizontal(a, b) {
  if (!a || !b ||
      !Number.isFinite(a.x) || !Number.isFinite(a.y) ||
      !Number.isFinite(b.x) || !Number.isFinite(b.y)) {
    return null;
  }
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  if (Math.hypot(dx, dy) < 1e-6) return null;

  // Normalize vector to point left-to-right so tilt stays in [-90, 90]
  if (dx < 0) {
    dx = -dx;
    dy = -dy;
  }
  return Math.atan2(dy, dx) * (180 / Math.PI);
}

/**
 * 1D One-Euro low-pass filter (Casiez et al., CHI 2012).
 * Adapts cutoff frequency to velocity: steady when slow (eliminates jitter),
 * responsive when fast (eliminates lag on bowling arms, spikes, kicks, shots).
 */
class OneEuro1D {
  constructor(minCutoff = 1.2, beta = 0.035, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this._xPrev = null;
    this._dxPrev = 0;
  }

  _alpha(cutoff, dt) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  filter(x, dt) {
    if (!Number.isFinite(x)) return this._xPrev;
    if (this._xPrev === null || !Number.isFinite(dt) || dt <= 0) {
      this._xPrev = x;
      this._dxPrev = 0;
      return x;
    }
    const dx = (x - this._xPrev) / dt;
    const aD = this._alpha(this.dCutoff, dt);
    const dxHat = aD * dx + (1 - aD) * this._dxPrev;

    const cutoff = this.minCutoff + this.beta * Math.abs(dxHat);
    const aX = this._alpha(cutoff, dt);
    const xHat = aX * x + (1 - aX) * this._xPrev;

    this._xPrev = xHat;
    this._dxPrev = dxHat;
    return xHat;
  }

  reset() {
    this._xPrev = null;
    this._dxPrev = 0;
  }
}

/**
 * Adaptive One-Euro smoother for 33-landmark pose arrays (2D or 3D).
 */
export class OneEuroLandmarkFilter {
  constructor({ minCutoff = 1.2, beta = 0.035, dCutoff = 1.0 } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this._filters = null;
    this._lastTsMs = null;
  }

  smooth(landmarks, timestampMs = null) {
    if (!Array.isArray(landmarks) || landmarks.length === 0) {
      return landmarks;
    }

    const nowMs = Number.isFinite(timestampMs) ? timestampMs : performance.now();
    let dt = 1 / 30;
    if (this._lastTsMs !== null) {
      const diffSec = (nowMs - this._lastTsMs) / 1000;
      // If seeking or large gap (>0.5s), reset filter state so we don't smear across cuts
      if (diffSec <= 0 || diffSec > 0.5) {
        this._filters = null;
      } else {
        dt = clamp(diffSec, 1 / 240, 0.25);
      }
    }
    this._lastTsMs = nowMs;

    if (!this._filters || this._filters.length !== landmarks.length) {
      this._filters = landmarks.map(() => ({
        x: new OneEuro1D(this.minCutoff, this.beta, this.dCutoff),
        y: new OneEuro1D(this.minCutoff, this.beta, this.dCutoff),
        z: new OneEuro1D(this.minCutoff, this.beta, this.dCutoff),
        vis: new OneEuro1D(1.5, 0.01, 1.0),
      }));
    }

    return landmarks.map((lm, i) => {
      if (!lm || !Number.isFinite(lm.x) || !Number.isFinite(lm.y)) {
        return null;
      }
      const f = this._filters[i];
      const z = Number.isFinite(lm.z) ? lm.z : 0;
      const vis = lm.visibility === undefined || lm.visibility === null ? 1 : lm.visibility;
      return {
        x: f.x.filter(lm.x, dt),
        y: f.y.filter(lm.y, dt),
        z: f.z.filter(z, dt),
        visibility: clamp(f.vis.filter(vis, dt), 0, 1),
      };
    });
  }

  reset() {
    this._filters = null;
    this._lastTsMs = null;
  }
}

/**
 * Backward-compatible LandmarkSmoother powered by OneEuroLandmarkFilter.
 */
export class LandmarkSmoother extends OneEuroLandmarkFilter {
  constructor(alphaOrOptions = 0.45) {
    if (typeof alphaOrOptions === 'object' && alphaOrOptions !== null) {
      super(alphaOrOptions);
    } else {
      super({ minCutoff: 1.2, beta: 0.035, dCutoff: 1.0 });
    }
  }
}

/**
 * Registry for sport-specific biomechanics modules.
 */
export const SportRegistry = {
  _sports: new Map(),

  register(sport) {
    if (!sport || !sport.id) {
      throw new Error('Sport definition must include a unique "id".');
    }
    this._sports.set(sport.id, sport);
    return sport;
  },

  get(id) {
    return this._sports.get(id) || null;
  },

  list() {
    return Array.from(this._sports.values());
  },
};
