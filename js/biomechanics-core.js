/**
 * Core biomechanics math, MediaPipe Pose landmark definitions,
 * landmark smoothing, and extensible sport registry.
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
 * Compute the interior angle in degrees (0..180) at vertex b formed by points a-b-c.
 * Returns null if any point is missing or a segment has zero length.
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
 * Exponential moving average smoother for 33-landmark pose arrays.
 */
export class LandmarkSmoother {
  constructor(alpha = 0.45) {
    this.alpha = clamp(alpha, 0.05, 1);
    this._prev = null;
  }

  smooth(landmarks) {
    if (!Array.isArray(landmarks) || landmarks.length === 0) {
      return landmarks;
    }

    if (!this._prev || this._prev.length !== landmarks.length) {
      this._prev = landmarks.map((lm) => (lm ? {
        x: lm.x,
        y: lm.y,
        z: Number.isFinite(lm.z) ? lm.z : 0,
        visibility: lm.visibility === undefined || lm.visibility === null ? 1 : lm.visibility,
      } : null));
      return this._prev.map((lm) => (lm ? { ...lm } : null));
    }

    const a = this.alpha;
    const inv = 1 - a;
    const next = landmarks.map((lm, i) => {
      const prev = this._prev[i];
      if (!lm || !Number.isFinite(lm.x) || !Number.isFinite(lm.y)) {
        return prev ? { ...prev } : null;
      }
      const z = Number.isFinite(lm.z) ? lm.z : 0;
      const vis = lm.visibility === undefined || lm.visibility === null ? 1 : lm.visibility;
      if (!prev) {
        return { x: lm.x, y: lm.y, z, visibility: vis };
      }
      return {
        x: prev.x * inv + lm.x * a,
        y: prev.y * inv + lm.y * a,
        z: prev.z * inv + z * a,
        visibility: prev.visibility * inv + vis * a,
      };
    });

    this._prev = next;
    return next.map((lm) => (lm ? { ...lm } : null));
  }

  reset() {
    this._prev = null;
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
