/**
 * FormLab v3.2 — Zero-Dependency Interactive 360° 3D Biomechanics Viewer
 * Renders a depth-sorted 3D articulated athlete, color-coded biomechanics skeleton,
 * sport-specific court/pitch context, 3D motion trail, and floating joint angles.
 * Supports both real MediaPipe 3D worldLandmarks and anatomically reconstructed 3D demo poses.
 */

import { LANDMARKS } from './biomechanics-core.js';

const STATUS_HEX = {
  good: '#5CE1C6',
  watch: '#F5B942',
  fix: '#FF5C6C',
  na: '#94A3B8',
};

const LIMB_SEGMENTS = [
  // [a, b, radiusA, radiusB, group]
  [LANDMARKS.LEFT_SHOULDER, LANDMARKS.LEFT_ELBOW, 0.048, 0.038, 'left_arm'],
  [LANDMARKS.LEFT_ELBOW, LANDMARKS.LEFT_WRIST, 0.036, 0.026, 'left_arm'],
  [LANDMARKS.RIGHT_SHOULDER, LANDMARKS.RIGHT_ELBOW, 0.048, 0.038, 'right_arm'],
  [LANDMARKS.RIGHT_ELBOW, LANDMARKS.RIGHT_WRIST, 0.036, 0.026, 'right_arm'],
  [LANDMARKS.LEFT_HIP, LANDMARKS.LEFT_KNEE, 0.068, 0.050, 'left_leg'],
  [LANDMARKS.LEFT_KNEE, LANDMARKS.LEFT_ANKLE, 0.048, 0.034, 'left_leg'],
  [LANDMARKS.LEFT_ANKLE, LANDMARKS.LEFT_FOOT_INDEX, 0.032, 0.024, 'left_leg'],
  [LANDMARKS.RIGHT_HIP, LANDMARKS.RIGHT_KNEE, 0.068, 0.050, 'right_leg'],
  [LANDMARKS.RIGHT_KNEE, LANDMARKS.RIGHT_ANKLE, 0.048, 0.034, 'right_leg'],
  [LANDMARKS.RIGHT_ANKLE, LANDMARKS.RIGHT_FOOT_INDEX, 0.032, 0.024, 'right_leg'],
];

const KEY_JOINTS = [
  LANDMARKS.LEFT_SHOULDER,
  LANDMARKS.RIGHT_SHOULDER,
  LANDMARKS.LEFT_ELBOW,
  LANDMARKS.RIGHT_ELBOW,
  LANDMARKS.LEFT_WRIST,
  LANDMARKS.RIGHT_WRIST,
  LANDMARKS.LEFT_HIP,
  LANDMARKS.RIGHT_HIP,
  LANDMARKS.LEFT_KNEE,
  LANDMARKS.RIGHT_KNEE,
  LANDMARKS.LEFT_ANKLE,
  LANDMARKS.RIGHT_ANKLE,
];

const RIGHT_SIDE_SET = new Set([
  LANDMARKS.RIGHT_EYE,
  LANDMARKS.RIGHT_EAR,
  LANDMARKS.RIGHT_SHOULDER,
  LANDMARKS.RIGHT_ELBOW,
  LANDMARKS.RIGHT_WRIST,
  LANDMARKS.RIGHT_PINKY,
  LANDMARKS.RIGHT_INDEX,
  LANDMARKS.RIGHT_THUMB,
  LANDMARKS.RIGHT_HIP,
  LANDMARKS.RIGHT_KNEE,
  LANDMARKS.RIGHT_ANKLE,
  LANDMARKS.RIGHT_HEEL,
  LANDMARKS.RIGHT_FOOT_INDEX,
]);

const LEFT_SIDE_SET = new Set([
  LANDMARKS.LEFT_EYE,
  LANDMARKS.LEFT_EAR,
  LANDMARKS.LEFT_SHOULDER,
  LANDMARKS.LEFT_ELBOW,
  LANDMARKS.LEFT_WRIST,
  LANDMARKS.LEFT_PINKY,
  LANDMARKS.LEFT_INDEX,
  LANDMARKS.LEFT_THUMB,
  LANDMARKS.LEFT_HIP,
  LANDMARKS.LEFT_KNEE,
  LANDMARKS.LEFT_ANKLE,
  LANDMARKS.LEFT_HEEL,
  LANDMARKS.LEFT_FOOT_INDEX,
]);

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export class Biomechanics3DViewer {
  constructor(canvas, { onCameraChange = null } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onCameraChange = onCameraChange;

    // Camera orbit parameters (radians, meters)
    this.yaw = 0.54;
    this.pitch = 0.24;
    this.distance = 3.15;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.targetDistance = this.distance;
    this.targetY = 0.92;

    this.autoOrbit = false;
    this.activePreset = 'iso';

    // Pointer interaction state
    this.isDragging = false;
    this.lastPtrX = 0;
    this.lastPtrY = 0;
    this.pinchDist = 0;
    this.activePointers = new Map();

    // 3D motion trail buffer in world meters
    this.trail3D = [];

    this._bindEvents();
  }

  _bindEvents() {
    const el = this.canvas;
    if (!el) return;

    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture?.(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 1) {
        this.isDragging = true;
        this.autoOrbit = false;
        this.activePreset = 'custom';
        this.lastPtrX = e.clientX;
        this.lastPtrY = e.clientY;
        el.style.cursor = 'grabbing';
        this.onCameraChange?.({ preset: 'custom', autoOrbit: false });
      } else if (this.activePointers.size === 2) {
        this.isDragging = false;
        const pts = [...this.activePointers.values()];
        this.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    });

    el.addEventListener('pointermove', (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2) {
        const pts = [...this.activePointers.values()];
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this.pinchDist > 0) {
          const scale = this.pinchDist / Math.max(10, d);
          this.targetDistance = clamp(this.targetDistance * scale, 1.75, 5.2);
          this.distance = this.targetDistance;
        }
        this.pinchDist = d;
        return;
      }

      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPtrX;
      const dy = e.clientY - this.lastPtrY;
      this.lastPtrX = e.clientX;
      this.lastPtrY = e.clientY;

      this.targetYaw -= dx * 0.0085;
      this.targetPitch = clamp(this.targetPitch + dy * 0.0068, -0.18, 1.42);
      this.yaw = this.targetYaw;
      this.pitch = this.targetPitch;
    });

    const endPtr = (e) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size === 0) {
        this.isDragging = false;
        el.style.cursor = 'grab';
      }
    };
    el.addEventListener('pointerup', endPtr);
    el.addEventListener('pointercancel', endPtr);

    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 1.07 : 0.93;
        this.targetDistance = clamp(this.targetDistance * factor, 1.75, 5.2);
      },
      { passive: false }
    );

    el.addEventListener('dblclick', () => {
      this.setPreset('iso');
    });

    el.style.cursor = 'grab';
  }

  setPreset(preset) {
    this.autoOrbit = false;
    this.activePreset = preset;
    if (preset === 'side') {
      this.targetYaw = 0;
      this.targetPitch = 0.10;
      this.targetDistance = 3.05;
    } else if (preset === 'front') {
      this.targetYaw = Math.PI / 2;
      this.targetPitch = 0.14;
      this.targetDistance = 2.95;
    } else if (preset === 'back') {
      this.targetYaw = -Math.PI / 2;
      this.targetPitch = 0.14;
      this.targetDistance = 2.95;
    } else if (preset === 'top') {
      this.targetYaw = 0.18;
      this.targetPitch = 1.38;
      this.targetDistance = 3.4;
    } else {
      // 'iso' (3/4 Pro)
      this.activePreset = 'iso';
      this.targetYaw = 0.54;
      this.targetPitch = 0.24;
      this.targetDistance = 3.15;
    }
    this.onCameraChange?.({ preset: this.activePreset, autoOrbit: false });
  }

  toggleAutoOrbit(force) {
    this.autoOrbit = typeof force === 'boolean' ? force : !this.autoOrbit;
    if (this.autoOrbit) {
      this.activePreset = 'orbit';
    }
    this.onCameraChange?.({ preset: this.activePreset, autoOrbit: this.autoOrbit });
    return this.autoOrbit;
  }

  resetTrail() {
    this.trail3D = [];
  }

  /**
   * Convert either MediaPipe 3D worldLandmarks or normalized 2D landmarks into
   * a grounded 3D studio coordinate array (meters, Y-up, floor at y=0).
   */
  build3DPose(landmarks, worldLandmarks, { sport = 'cricket', mode = 'bowling', handedness = 'right', aspectRatio = 16 / 9 } = {}) {
    const pts = new Array(33).fill(null);

    if (Array.isArray(worldLandmarks) && worldLandmarks.length >= 33) {
      // MediaPipe worldLandmarks: meters, hip-centered, X right, Y down, Z toward camera
      let minY = Infinity;
      for (let i = 0; i < 33; i++) {
        const lm = worldLandmarks[i];
        const lm2 = landmarks?.[i];
        if (!lm) continue;
        const vis = lm2?.visibility ?? lm.visibility ?? 1;
        const p = { x: lm.x, y: -lm.y, z: -lm.z, visibility: vis };
        pts[i] = p;
        if (vis >= 0.3 && p.y < minY) minY = p.y;
      }
      const floorShift = Number.isFinite(minY) ? -minY : 0.92;
      for (let i = 0; i < 33; i++) {
        if (pts[i]) pts[i].y += floorShift;
      }
      return { pts, isReal3D: true };
    }

    if (!Array.isArray(landmarks) || landmarks.length < 33) {
      return { pts: null, isReal3D: false };
    }

    // Reconstruct true volumetric 3D coordinates from 2D side-on landmarks
    const hipL = landmarks[LANDMARKS.LEFT_HIP];
    const hipR = landmarks[LANDMARKS.RIGHT_HIP];
    const shL = landmarks[LANDMARKS.LEFT_SHOULDER];
    const shR = landmarks[LANDMARKS.RIGHT_SHOULDER];
    const midHipX = hipL && hipR ? (hipL.x + hipR.x) / 2 : 0.5;
    const midHipY = hipL && hipR ? (hipL.y + hipR.y) / 2 : 0.55;
    const midShY = shL && shR ? (shL.y + shR.y) / 2 : 0.34;
    const torsoH = Math.max(0.12, Math.abs(midHipY - midShY));
    const scaleY = 0.52 / torsoH; // ~0.52m torso length -> meters
    const scaleX = scaleY * aspectRatio;

    // Subtle sport-specific torso/hip twist for natural 3D depth separation
    const isRight = handedness !== 'left';
    const handSign = isRight ? 1 : -1;

    let minY = Infinity;
    for (let i = 0; i < 33; i++) {
      const lm = landmarks[i];
      if (!lm) continue;
      const x = (lm.x - midHipX) * scaleX;
      const y = (midHipY - lm.y) * scaleY;

      // Bilateral anatomical Z-depth
      let z = 0;
      if (RIGHT_SIDE_SET.has(i)) {
        if (i === LANDMARKS.RIGHT_SHOULDER) z = 0.19;
        else if (i === LANDMARKS.RIGHT_ELBOW) z = 0.23;
        else if (i === LANDMARKS.RIGHT_WRIST || i === LANDMARKS.RIGHT_INDEX || i === LANDMARKS.RIGHT_PINKY || i === LANDMARKS.RIGHT_THUMB) z = 0.24;
        else if (i === LANDMARKS.RIGHT_HIP) z = 0.115;
        else if (i === LANDMARKS.RIGHT_KNEE) z = 0.125;
        else if (i === LANDMARKS.RIGHT_ANKLE || i === LANDMARKS.RIGHT_HEEL || i === LANDMARKS.RIGHT_FOOT_INDEX) z = 0.12;
        else if (i === LANDMARKS.RIGHT_EAR) z = 0.075;
        else if (i === LANDMARKS.RIGHT_EYE) z = 0.032;
      } else if (LEFT_SIDE_SET.has(i)) {
        if (i === LANDMARKS.LEFT_SHOULDER) z = -0.19;
        else if (i === LANDMARKS.LEFT_ELBOW) z = -0.23;
        else if (i === LANDMARKS.LEFT_WRIST || i === LANDMARKS.LEFT_INDEX || i === LANDMARKS.LEFT_PINKY || i === LANDMARKS.LEFT_THUMB) z = -0.24;
        else if (i === LANDMARKS.LEFT_HIP) z = -0.115;
        else if (i === LANDMARKS.LEFT_KNEE) z = -0.125;
        else if (i === LANDMARKS.LEFT_ANKLE || i === LANDMARKS.LEFT_HEEL || i === LANDMARKS.LEFT_FOOT_INDEX) z = -0.12;
        else if (i === LANDMARKS.LEFT_EAR) z = -0.075;
        else if (i === LANDMARKS.LEFT_EYE) z = -0.032;
      }

      // Sport-specific 3D adjustments (e.g., basketball hands converge near midline, volleyball forearm pass converges)
      if (sport === 'basketball' && (i === LANDMARKS.RIGHT_WRIST || i === LANDMARKS.LEFT_WRIST)) {
        z *= 0.42;
      } else if (sport === 'volleyball' && mode === 'passing' && (i === LANDMARKS.RIGHT_WRIST || i === LANDMARKS.LEFT_WRIST)) {
        z *= 0.18;
      } else if (sport === 'cricket' && mode === 'batting' && (i === LANDMARKS.RIGHT_WRIST || i === LANDMARKS.LEFT_WRIST)) {
        z = (i === LANDMARKS.RIGHT_WRIST ? 0.06 : -0.04) * handSign;
      }

      pts[i] = { x, y, z, visibility: lm.visibility ?? 1 };
      if ((lm.visibility ?? 1) >= 0.3 && y < minY) minY = y;
    }

    const floorShift = Number.isFinite(minY) ? -minY : 0.92;
    for (let i = 0; i < 33; i++) {
      if (pts[i]) pts[i].y += floorShift;
    }
    return { pts, isReal3D: false };
  }

  /**
   * Project 3D world point (x, y, z) to 2D canvas coordinates + camera depth.
   */
  _project(p, width, height) {
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);

    const tx = p.x;
    const ty = p.y - this.targetY;
    const tz = p.z;

    // Rotate around Y (yaw)
    const rx = tx * cy - tz * sy;
    const rz = tx * sy + tz * cy;

    // Rotate around X (pitch)
    const ry = ty * cp - rz * sp;
    const zCam = ty * sp + rz * cp + this.distance;

    const fov = Math.min(width, height) * 1.12;
    const inv = fov / Math.max(0.35, zCam);
    return {
      x: width * 0.5 + rx * inv,
      y: height * 0.53 - ry * inv,
      z: zCam,
      scale: inv,
    };
  }

  _resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width * dpr));
    const h = Math.max(220, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return { width: w, height: h, dpr };
  }

  _drawFloorAndProps(ctx, width, height, sport, pts, handedness) {
    // 1. Perspective Studio Grid on y = 0
    const gridHalf = 2.2;
    const step = 0.44;
    ctx.save();
    ctx.lineWidth = 1;
    for (let g = -gridHalf; g <= gridHalf + 0.001; g += step) {
      const isCenter = Math.abs(g) < 0.01;
      ctx.strokeStyle = isCenter ? 'rgba(92, 225, 198, 0.22)' : 'rgba(148, 163, 184, 0.11)';

      const a1 = this._project({ x: g, y: 0, z: -gridHalf }, width, height);
      const b1 = this._project({ x: g, y: 0, z: gridHalf }, width, height);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.stroke();

      const a2 = this._project({ x: -gridHalf, y: 0, z: g }, width, height);
      const b2 = this._project({ x: gridHalf, y: 0, z: g }, width, height);
      ctx.beginPath();
      ctx.moveTo(a2.x, a2.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.stroke();
    }

    // 2. Sport-specific 3D reference markings
    if (sport === 'cricket') {
      // Popping crease line
      const cA = this._project({ x: 0.45, y: 0.003, z: -1.1 }, width, height);
      const cB = this._project({ x: 0.45, y: 0.003, z: 1.1 }, width, height);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cA.x, cA.y);
      ctx.lineTo(cB.x, cB.y);
      ctx.stroke();

      // 3D Stumps behind crease
      for (const sz of [-0.11, 0, 0.11]) {
        const sb = this._project({ x: -0.78, y: 0, z: sz }, width, height);
        const st = this._project({ x: -0.78, y: 0.71, z: sz }, width, height);
        ctx.strokeStyle = 'rgba(245, 185, 66, 0.55)';
        ctx.lineWidth = Math.max(2, sb.scale * 0.022);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sb.x, sb.y);
        ctx.lineTo(st.x, st.y);
        ctx.stroke();
      }
    } else if (sport === 'volleyball') {
      // Translucent 3D Volleyball Net at x = 0.78
      const netX = 0.78;
      const nBL = this._project({ x: netX, y: 1.45, z: -1.6 }, width, height);
      const nBR = this._project({ x: netX, y: 1.45, z: 1.6 }, width, height);
      const nTL = this._project({ x: netX, y: 2.24, z: -1.6 }, width, height);
      const nTR = this._project({ x: netX, y: 2.24, z: 1.6 }, width, height);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
      ctx.beginPath();
      ctx.moveTo(nBL.x, nBL.y);
      ctx.lineTo(nBR.x, nBR.y);
      ctx.lineTo(nTR.x, nTR.y);
      ctx.lineTo(nTL.x, nTL.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(nTL.x, nTL.y);
      ctx.lineTo(nTR.x, nTR.y);
      ctx.stroke();
    } else if (sport === 'basketball') {
      // Free-throw / key arc on floor
      ctx.strokeStyle = 'rgba(245, 185, 66, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = -Math.PI / 2 + (i / 24) * Math.PI;
        const p = this._project({ x: 0.35 + Math.cos(a) * 0.9, y: 0.003, z: Math.sin(a) * 0.9 }, width, height);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    } else if (sport === 'soccer') {
      // Penalty spot
      const spot = this._project({ x: 0.36, y: 0.003, z: 0 }, width, height);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.5)';
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, Math.max(3, spot.scale * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Soft Ground Shadow under athlete
    if (pts && pts[LANDMARKS.LEFT_HIP] && pts[LANDMARKS.RIGHT_HIP]) {
      const cx = (pts[LANDMARKS.LEFT_HIP].x + pts[LANDMARKS.RIGHT_HIP].x) / 2;
      const cz = (pts[LANDMARKS.LEFT_HIP].z + pts[LANDMARKS.RIGHT_HIP].z) / 2;
      const sh = this._project({ x: cx, y: 0.002, z: cz }, width, height);
      const radX = Math.max(18, sh.scale * 0.38);
      const radY = Math.max(7, radX * Math.max(0.22, Math.sin(Math.abs(this.pitch) + 0.25)));
      const grad = ctx.createRadialGradient(sh.x, sh.y, 2, sh.x, sh.y, radX);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(sh.x, sh.y, radX, radY, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawCapsule(ctx, p1, p2, r1, r2, fillStyle, rimStyle, alpha = 1) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;

    const nx = -dy / len;
    const ny = dx / len;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(p1.x + nx * r1, p1.y + ny * r1);
    ctx.lineTo(p2.x + nx * r2, p2.y + ny * r2);
    ctx.arc(p2.x, p2.y, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
    ctx.lineTo(p1.x - nx * r1, p1.y - ny * r1);
    ctx.arc(p1.x, p1.y, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
    ctx.closePath();

    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.strokeStyle = rimStyle;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Inner biomechanics bone axis line
    ctx.strokeStyle = rimStyle;
    ctx.lineWidth = Math.max(1.8, (r1 + r2) * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawAxisGizmo(ctx, width, height, dpr) {
    const cx = 42 * dpr;
    const cy = height - 86 * dpr;
    const r = 20 * dpr;
    const axes = [
      { label: 'X', vec: { x: 1, y: 0, z: 0 }, color: '#FF5C6C' },
      { label: 'Y', vec: { x: 0, y: 1, z: 0 }, color: '#5CE1C6' },
      { label: 'Z', vec: { x: 0, y: 0, z: 1 }, color: '#38BDF8' },
    ];

    const cyaw = Math.cos(this.yaw);
    const syaw = Math.sin(this.yaw);
    const cpitch = Math.cos(this.pitch);
    const spitch = Math.sin(this.pitch);

    ctx.save();
    ctx.fillStyle = 'rgba(13, 17, 23, 0.72)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 27 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (const ax of axes) {
      const rx = ax.vec.x * cyaw - ax.vec.z * syaw;
      const rz = ax.vec.x * syaw + ax.vec.z * cyaw;
      const ry = ax.vec.y * cpitch - rz * spitch;
      const ex = cx + rx * r;
      const ey = cy - ry * r;
      ctx.strokeStyle = ax.color;
      ctx.lineWidth = 1.8 * dpr;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.fillStyle = ax.color;
      ctx.font = `700 ${9 * dpr}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ax.label, cx + rx * (r + 7 * dpr), cy - ry * (r + 7 * dpr));
    }
    ctx.restore();
  }

  render({
    landmarks = null,
    worldLandmarks = null,
    analysis = null,
    options = {},
  } = {}) {
    const { width, height, dpr } = this._resizeCanvas();
    const ctx = this.ctx;

    // Smooth camera damping + optional auto-orbit
    if (this.autoOrbit && !this.isDragging) {
      this.targetYaw += 0.011;
    }
    this.yaw = lerp(this.yaw, this.targetYaw, 0.16);
    this.pitch = lerp(this.pitch, this.targetPitch, 0.16);
    this.distance = lerp(this.distance, this.targetDistance, 0.16);

    // Background studio gradient
    const bgGrad = ctx.createRadialGradient(width * 0.5, height * 0.42, 20, width * 0.5, height * 0.5, Math.max(width, height) * 0.75);
    bgGrad.addColorStop(0, '#131A23');
    bgGrad.addColorStop(0.6, '#0C1016');
    bgGrad.addColorStop(1, '#07090C');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const sport = options.sport || 'cricket';
    const mode = options.mode || 'bowling';
    const handedness = options.handedness || 'right';
    const aspectRatio = options.aspectRatio || 16 / 9;
    const highlightMetricId = options.highlightMetricId || null;

    const { pts, isReal3D } = this.build3DPose(landmarks, worldLandmarks, {
      sport,
      mode,
      handedness,
      aspectRatio,
    });

    this._drawFloorAndProps(ctx, width, height, sport, pts, handedness);

    if (!pts) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = `600 ${14 * dpr}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('Load a demo or video to inspect in 360° 3D', width / 2, height / 2);
      this._drawAxisGizmo(ctx, width, height, dpr);
      return;
    }

    // Build status map per landmark from analysis metrics
    const jointStatus = new Map();
    const highlightedJoints = new Set();
    const metrics = Array.isArray(analysis?.metrics) ? analysis.metrics : [];
    for (const m of metrics) {
      const joints = Array.isArray(m.joints) ? m.joints : [];
      for (const jIdx of joints) {
        jointStatus.set(jIdx, m.status || 'good');
        if (highlightMetricId && m.id === highlightMetricId) {
          highlightedJoints.add(jIdx);
        }
      }
    }

    // Update 3D motion trail for primary hand/foot
    const trailIdx =
      sport === 'soccer'
        ? handedness === 'right'
          ? LANDMARKS.RIGHT_ANKLE
          : LANDMARKS.LEFT_ANKLE
        : handedness === 'right'
        ? LANDMARKS.RIGHT_WRIST
        : LANDMARKS.LEFT_WRIST;

    if (pts[trailIdx] && (pts[trailIdx].visibility ?? 1) >= 0.35) {
      const prev = this.trail3D[this.trail3D.length - 1];
      const cur = pts[trailIdx];
      if (!prev || Math.hypot(cur.x - prev.x, cur.y - prev.y, cur.z - prev.z) > 0.015) {
        this.trail3D.push({ x: cur.x, y: cur.y, z: cur.z });
        if (this.trail3D.length > 32) this.trail3D.shift();
      }
    }

    // Project all landmarks
    const proj = pts.map((p) => (p ? this._project(p, width, height) : null));

    // Draw 3D Motion Trail
    if (options.showTrail !== false && this.trail3D.length >= 2) {
      ctx.save();
      for (let i = 1; i < this.trail3D.length; i++) {
        const a = this._project(this.trail3D[i - 1], width, height);
        const b = this._project(this.trail3D[i], width, height);
        const t = i / this.trail3D.length;
        ctx.strokeStyle = `rgba(92, 225, 198, ${(t * 0.78).toFixed(2)})`;
        ctx.lineWidth = Math.max(1.5, t * 4.5 * dpr);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Assemble depth-sorted 3D drawables (limbs, torso, head, joints)
    const drawables = [];

    // Torso quad
    const ls = proj[LANDMARKS.LEFT_SHOULDER];
    const rs = proj[LANDMARKS.RIGHT_SHOULDER];
    const lh = proj[LANDMARKS.LEFT_HIP];
    const rh = proj[LANDMARKS.RIGHT_HIP];
    if (ls && rs && lh && rh) {
      const zAvg = (ls.z + rs.z + lh.z + rh.z) / 4;
      drawables.push({
        z: zAvg,
        draw: () => {
          ctx.save();
          ctx.globalAlpha = highlightMetricId ? 0.45 : 0.94;
          const grad = ctx.createLinearGradient(ls.x, ls.y, rh.x, rh.y);
          grad.addColorStop(0, '#273242');
          grad.addColorStop(1, '#161C25');
          ctx.fillStyle = grad;
          ctx.strokeStyle = 'rgba(92, 225, 198, 0.55)';
          ctx.lineWidth = 1.6 * dpr;
          ctx.beginPath();
          ctx.moveTo(ls.x, ls.y);
          ctx.lineTo(rs.x, rs.y);
          ctx.lineTo(rh.x, rh.y);
          ctx.lineTo(lh.x, lh.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        },
      });
    }

    // Limbs
    for (const [aIdx, bIdx, rA, rB] of LIMB_SEGMENTS) {
      const pa = proj[aIdx];
      const pb = proj[bIdx];
      if (!pa || !pb) continue;
      const isFocused = !highlightMetricId || highlightedJoints.has(aIdx) || highlightedJoints.has(bIdx);
      const st = jointStatus.get(bIdx) || jointStatus.get(aIdx) || 'good';
      const rim = STATUS_HEX[st] || '#5CE1C6';
      const zAvg = (pa.z + pb.z) / 2;
      drawables.push({
        z: zAvg,
        draw: () => {
          this._drawCapsule(
            ctx,
            pa,
            pb,
            Math.max(3, rA * pa.scale),
            Math.max(2.5, rB * pb.scale),
            'rgba(30, 39, 51, 0.94)',
            rim,
            isFocused ? 1 : 0.25
          );
        },
      });
    }

    // Head sphere + nose direction dot
    const nose = proj[LANDMARKS.NOSE];
    const earL = proj[LANDMARKS.LEFT_EAR];
    const earR = proj[LANDMARKS.RIGHT_EAR];
    if (nose) {
      const headCenter =
        earL && earR
          ? {
              x: (earL.x + earR.x + nose.x) / 3,
              y: (earL.y + earR.y + nose.y) / 3,
              z: (earL.z + earR.z + nose.z) / 3,
              scale: nose.scale,
            }
          : nose;
      drawables.push({
        z: headCenter.z,
        draw: () => {
          const rad = Math.max(8, 0.105 * headCenter.scale);
          ctx.save();
          ctx.globalAlpha = highlightMetricId ? 0.5 : 0.98;
          const g = ctx.createRadialGradient(
            headCenter.x - rad * 0.3,
            headCenter.y - rad * 0.3,
            rad * 0.15,
            headCenter.x,
            headCenter.y,
            rad
          );
          g.addColorStop(0, '#475569');
          g.addColorStop(1, '#151B24');
          ctx.fillStyle = g;
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
          ctx.lineWidth = 1.4 * dpr;
          ctx.beginPath();
          ctx.arc(headCenter.x, headCenter.y, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Directional visor dot showing facing direction
          ctx.fillStyle = '#5CE1C6';
          ctx.beginPath();
          ctx.arc(nose.x, nose.y, Math.max(2.5, rad * 0.22), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        },
      });
    }

    // Joint spheres
    for (const jIdx of KEY_JOINTS) {
      const pj = proj[jIdx];
      if (!pj) continue;
      const isFocused = !highlightMetricId || highlightedJoints.has(jIdx);
      const st = jointStatus.get(jIdx) || 'good';
      const col = STATUS_HEX[st] || '#5CE1C6';
      drawables.push({
        z: pj.z - 0.02,
        draw: () => {
          const rad = Math.max(3.5, 0.032 * pj.scale * (highlightMetricId && isFocused ? 1.35 : 1));
          ctx.save();
          ctx.globalAlpha = isFocused ? 1 : 0.22;
          ctx.fillStyle = col;
          ctx.shadowColor = col;
          ctx.shadowBlur = isFocused ? 12 * dpr : 0;
          ctx.beginPath();
          ctx.arc(pj.x, pj.y, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#090D12';
          ctx.lineWidth = 1.5 * dpr;
          ctx.stroke();
          ctx.restore();
        },
      });
    }

    // Sort back-to-front (largest zCam drawn first)
    drawables.sort((a, b) => b.z - a.z);
    for (const d of drawables) d.draw();

    // Floating 3D Angle Badges
    if (options.showAngles !== false && metrics.length > 0) {
      ctx.save();
      ctx.font = `700 ${11 * dpr}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const m of metrics) {
        if (!Array.isArray(m.joints) || m.joints.length < 2) continue;
        if (highlightMetricId && m.id !== highlightMetricId) continue;
        const vertexIdx = m.joints.length >= 3 ? m.joints[1] : m.joints[0];
        const pv = proj[vertexIdx];
        if (!pv) continue;
        const label = m.displayValue || '';
        if (!label || label === '—') continue;

        const col = STATUS_HEX[m.status] || '#5CE1C6';
        const padX = 7 * dpr;
        const tw = ctx.measureText(label).width + padX * 2;
        const th = 20 * dpr;
        const bx = pv.x + 18 * dpr;
        const by = pv.y - 14 * dpr;

        ctx.fillStyle = 'rgba(9, 13, 18, 0.86)';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4 * dpr;
        ctx.beginPath();
        ctx.roundRect(bx - tw / 2, by - th / 2, tw, th, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.fillText(label, bx, by + 0.5 * dpr);
      }
      ctx.restore();
    }

    // Bottom-left 3D axis gizmo + mode pill
    this._drawAxisGizmo(ctx, width, height, dpr);

    // Subtle top-left 3D telemetry hint
    ctx.save();
    const yawDeg = (((Math.round((this.yaw * 180) / Math.PI) % 360) + 360) % 360);
    const pitchDeg = Math.round((this.pitch * 180) / Math.PI);
    const hudText = `${isReal3D ? '3D World Pose' : '3D Kinematic Model'} · Yaw ${yawDeg}° · Tilt ${pitchDeg}°`;
    ctx.font = `600 ${11 * dpr}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.textAlign = 'right';
    ctx.fillText(hudText, width - 16 * dpr, height - 68 * dpr);
    ctx.restore();
  }
}
