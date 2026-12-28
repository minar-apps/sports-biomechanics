/**
 * FormLab — High-DPI Canvas Overlay Renderer
 * Renders video/image source with exact contain/cover viewport math, camera framing guides,
 * biomechanical reference lines, motion trails, status-coded stick skeleton, Spotlight/Focus Fix
 * dimming, subject-lock reticle, joint dots, angle arcs & floating degree pills, user annotations,
 * and optional HUD export banner.
 */

import {
  SKELETON_CONNECTIONS,
  KEY_JOINT_INDICES,
  calcAngle,
  isVisible,
} from './biomechanics-core.js';

const STATUS_COLORS = Object.freeze({
  fix: '#EF4444',
  watch: '#F59E0B',
  good: '#22C55E',
  neutral: '#38BDF8',
  default: '#38BDF8',
});

const STATUS_SEVERITY = Object.freeze({
  fix: 3,
  watch: 2,
  good: 1,
  neutral: 0,
});

const TRAIL_COLORS = Object.freeze({
  wrist: '#38BDF8',
  head: '#FBBF24',
  elbow: '#A78BFA',
  ankle: '#34D399',
});

function statusColor(status) {
  return STATUS_COLORS[status] || STATUS_COLORS.default;
}

function worstStatus(a, b) {
  const sa = STATUS_SEVERITY[a] ?? -1;
  const sb = STATUS_SEVERITY[b] ?? -1;
  if (sa < 0 && sb < 0) return null;
  return sa >= sb ? a : b;
}

function hexToRgba(hex, alpha) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) {
    return `rgba(56, 189, 248, ${alpha})`;
  }
  let clean = hex.slice(1);
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return `rgba(56, 189, 248, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function normalizeSweep(diff) {
  let d = diff;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class OverlayRenderer {
  constructor(canvas, { isOffscreen = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.isOffscreen = Boolean(isOffscreen);
    this.dpr = this.isOffscreen ? 1 : (window.devicePixelRatio || 1);
    this.logicalWidth = canvas.clientWidth || canvas.width || 640;
    this.logicalHeight = canvas.clientHeight || canvas.height || 360;
    this.lastMirror = false;
    this.lastViewport = {
      dx: 0,
      dy: 0,
      dw: this.logicalWidth,
      dh: this.logicalHeight,
      sourceWidth: this.logicalWidth,
      sourceHeight: this.logicalHeight,
      canvasWidth: this.logicalWidth,
      canvasHeight: this.logicalHeight,
    };
  }

  /**
   * Computes exact object-fit: contain or cover viewport rectangle and stores lastViewport.
   */
  computeViewport(sourceWidth, sourceHeight, canvasWidth, canvasHeight, fitMode = 'contain') {
    const cw = Math.max(1, canvasWidth || this.logicalWidth || 1);
    const ch = Math.max(1, canvasHeight || this.logicalHeight || 1);

    if (!sourceWidth || !sourceHeight) {
      const vp = {
        dx: 0,
        dy: 0,
        dw: cw,
        dh: ch,
        sourceWidth: cw,
        sourceHeight: ch,
        canvasWidth: cw,
        canvasHeight: ch,
      };
      this.lastViewport = vp;
      return { dx: vp.dx, dy: vp.dy, dw: vp.dw, dh: vp.dh };
    }

    const sourceAspect = sourceWidth / sourceHeight;
    const canvasAspect = cw / ch;

    let dx = 0;
    let dy = 0;
    let dw = cw;
    let dh = ch;

    if (fitMode === 'cover') {
      if (sourceAspect > canvasAspect) {
        dh = ch;
        dw = ch * sourceAspect;
        dx = (cw - dw) / 2;
        dy = 0;
      } else {
        dw = cw;
        dh = cw / sourceAspect;
        dx = 0;
        dy = (ch - dh) / 2;
      }
    } else if (sourceAspect > canvasAspect) {
      dw = cw;
      dh = cw / sourceAspect;
      dx = 0;
      dy = (ch - dh) / 2;
    } else {
      dh = ch;
      dw = ch * sourceAspect;
      dx = (cw - dw) / 2;
      dy = 0;
    }

    this.lastViewport = {
      dx,
      dy,
      dw,
      dh,
      sourceWidth,
      sourceHeight,
      canvasWidth: cw,
      canvasHeight: ch,
    };

    return { dx, dy, dw, dh };
  }

  /**
   * Converts viewport client pointer coordinates (clientX, clientY) into normalized
   * [0..1] video-space coordinates so annotations and tap-to-lock stay pinned to the video.
   */
  screenToNormalized(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;
    const vp = this.lastViewport;

    let nx;
    let ny;
    if (vp && vp.dw > 0 && vp.dh > 0) {
      nx = (cx - vp.dx) / vp.dw;
      ny = (cy - vp.dy) / vp.dh;
    } else {
      nx = rect.width > 0 ? cx / rect.width : 0.5;
      ny = rect.height > 0 ? cy / rect.height : 0.5;
    }

    if (this.lastMirror) {
      nx = 1 - nx;
    }

    return {
      x: Math.max(0, Math.min(1, nx)),
      y: Math.max(0, Math.min(1, ny)),
    };
  }

  /**
   * Converts normalized [0..1] video-space coordinates into canvas CSS pixel coordinates.
   */
  normalizedToCanvas(nx, ny, mirror = this.lastMirror) {
    const vp = this.lastViewport;
    const ex = mirror ? 1 - nx : nx;
    return {
      x: vp.dx + ex * vp.dw,
      y: vp.dy + ny * vp.dh,
    };
  }

  /**
   * Synchronizes canvas backing store dimensions with CSS size * DPR without flicker.
   */
  _syncCanvasSize() {
    if (this.isOffscreen) {
      this.dpr = 1;
      this.logicalWidth = Math.max(1, this.canvas.width || 960);
      this.logicalHeight = Math.max(1, this.canvas.height || 540);
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(
      1,
      Math.round(rect.width || this.canvas.clientWidth || this.logicalWidth || 640)
    );
    const cssH = Math.max(
      1,
      Math.round(rect.height || this.canvas.clientHeight || this.logicalHeight || 360)
    );
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const targetW = Math.max(1, Math.round(cssW * dpr));
    const targetH = Math.max(1, Math.round(cssH * dpr));

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    this.dpr = dpr;
    this.logicalWidth = cssW;
    this.logicalHeight = cssH;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Main layered render method.
   */
  render({
    source = null,
    sourceWidth = 0,
    sourceHeight = 0,
    landmarks = null,
    analysis = null,
    trails = null,
    annotations = [],
    draftAnnotation = null,
    options = {},
  } = {}) {
    const opts = {
      mirror: false,
      showSkeleton: true,
      showDots: true,
      showAngles: true,
      showGuides: true,
      showTrail: true,
      showCameraGuide: false,
      cameraAngle: 'side',
      mode: 'bowling',
      handedness: 'right',
      drawSource: true,
      fitMode: 'contain',
      highlightMetricId: null,
      subjectLocked: false,
      lockedCentroid: null,
      hudBanner: null,
      ...options,
    };

    this._syncCanvasSize();
    const ctx = this.ctx;
    const cw = this.logicalWidth;
    const ch = this.logicalHeight;
    this.lastMirror = Boolean(opts.mirror);

    const srcW =
      sourceWidth ||
      source?.videoWidth ||
      source?.naturalWidth ||
      source?.width ||
      cw;
    const srcH =
      sourceHeight ||
      source?.videoHeight ||
      source?.naturalHeight ||
      source?.height ||
      ch;

    const vp = this.computeViewport(srcW, srcH, cw, ch, opts.fitMode);

    if (opts.drawSource) {
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, cw, ch);

      if (source) {
        const isVideoReady =
          !(source instanceof HTMLVideoElement) ||
          (source.readyState >= 2 && source.videoWidth > 0);
        if (isVideoReady) {
          ctx.save();
          if (opts.mirror) {
            ctx.translate(vp.dx + vp.dw, vp.dy);
            ctx.scale(-1, 1);
            ctx.drawImage(source, 0, 0, vp.dw, vp.dh);
          } else {
            ctx.drawImage(source, vp.dx, vp.dy, vp.dw, vp.dh);
          }
          ctx.restore();
        }
      }
    } else {
      ctx.clearRect(0, 0, cw, ch);
    }

    // 1. Subtle camera alignment guide
    if (opts.showCameraGuide) {
      this._drawCameraGuide(ctx, vp, opts);
    }

    // 2. Biomechanics reference guides (plumb lines, tilt lines)
    if (opts.showGuides && analysis?.guides) {
      this._drawBiomechanicsGuides(ctx, analysis.guides, opts.mirror);
    }

    // 3. Motion trails (wrist, head, etc.)
    if (opts.showTrail && trails) {
      this._drawMotionTrails(ctx, trails, vp, opts.mirror, Boolean(opts.highlightMetricId));
    }

    // Build per-joint status map and optional Spotlight/Focus Fix joint set
    const jointStatusMap = this._buildJointStatusMap(analysis);
    const focusedJoints = this._buildFocusedJointSet(analysis, opts.highlightMetricId);

    // 4. Color-coded stick skeleton lines
    if (opts.showSkeleton && Array.isArray(landmarks) && landmarks.length > 0) {
      this._drawSkeleton(ctx, landmarks, jointStatusMap, vp, opts.mirror, focusedJoints);
    }

    // 5. Joint dots
    if (opts.showDots && Array.isArray(landmarks) && landmarks.length > 0) {
      this._drawJointDots(ctx, landmarks, jointStatusMap, vp, opts.mirror, focusedJoints);
    }

    // 6. Angle arcs + crisp floating degree pills
    if (
      opts.showAngles &&
      Array.isArray(landmarks) &&
      landmarks.length > 0 &&
      Array.isArray(analysis?.metrics)
    ) {
      this._drawAngleOverlays(
        ctx,
        landmarks,
        analysis.metrics,
        vp,
        opts.mirror,
        opts.highlightMetricId
      );
    }

    // 6b. Subject-lock reticle when user tapped an athlete to lock tracking
    if (opts.subjectLocked && opts.lockedCentroid) {
      this._drawSubjectLockReticle(ctx, opts.lockedCentroid, vp, opts.mirror);
    }

    // 7. User coaching annotations + active draft annotation
    const allAnnotations = [];
    if (Array.isArray(annotations) && annotations.length > 0) {
      allAnnotations.push(...annotations);
    }
    if (draftAnnotation) {
      allAnnotations.push(draftAnnotation);
    }
    if (allAnnotations.length > 0) {
      this._drawAnnotations(ctx, allAnnotations, vp, opts.mirror);
    }

    // 8. Optional HUD export banner
    if (opts.hudBanner) {
      this._drawHudBanner(ctx, opts.hudBanner, vp, opts);
    }
  }

  _buildFocusedJointSet(analysis, highlightMetricId) {
    const set = new Set();
    if (!highlightMetricId || !Array.isArray(analysis?.metrics)) return set;
    const metric = analysis.metrics.find((m) => m && m.id === highlightMetricId);
    if (!metric) return set;

    if (Array.isArray(metric.joints)) {
      for (const idx of metric.joints) {
        if (typeof idx === 'number') set.add(idx);
      }
    }
    const av = metric.angleVertex;
    if (typeof av === 'number') {
      set.add(av);
    } else if (Array.isArray(av)) {
      for (const idx of av) if (typeof idx === 'number') set.add(idx);
    } else if (av && typeof av === 'object') {
      for (const k of ['a', 'b', 'c', 'p1', 'vertex', 'v', 'p2', 'prev', 'next']) {
        if (typeof av[k] === 'number') set.add(av[k]);
      }
    }
    return set;
  }

  _buildJointStatusMap(analysis) {
    const map = new Map();
    if (!analysis) return map;

    const record = (idx, status) => {
      if (typeof idx !== 'number' || Number.isNaN(idx) || !status) return;
      const prev = map.get(idx);
      const next = worstStatus(prev, status);
      if (next) map.set(idx, next);
    };

    if (analysis.jointStatuses && typeof analysis.jointStatuses === 'object') {
      for (const [k, st] of Object.entries(analysis.jointStatuses)) {
        record(Number(k), st);
      }
    }

    if (Array.isArray(analysis.metrics)) {
      for (const metric of analysis.metrics) {
        if (!metric || !metric.status) continue;
        const st = metric.status;

        if (Array.isArray(metric.joints)) {
          for (const idx of metric.joints) record(idx, st);
        }

        const av = metric.angleVertex;
        if (typeof av === 'number') {
          record(av, st);
        } else if (Array.isArray(av)) {
          for (const idx of av) record(idx, st);
        } else if (av && typeof av === 'object') {
          record(av.a ?? av.p1 ?? av.prev, st);
          record(av.b ?? av.vertex ?? av.v, st);
          record(av.c ?? av.p2 ?? av.next, st);
        }
      }
    }

    return map;
  }

  _drawSubjectLockReticle(ctx, centroid, vp, mirror) {
    const pt = this.normalizedToCanvas(centroid.x, centroid.y, mirror);
    const r = Math.max(16, Math.min(26, Math.min(vp.dw, vp.dh) * 0.035));
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 225, 198, 0.88)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crosshair ticks
    const tick = 6;
    ctx.beginPath();
    ctx.moveTo(pt.x - r - tick, pt.y);
    ctx.lineTo(pt.x - r + 2, pt.y);
    ctx.moveTo(pt.x + r - 2, pt.y);
    ctx.lineTo(pt.x + r + tick, pt.y);
    ctx.moveTo(pt.x, pt.y - r - tick);
    ctx.lineTo(pt.x, pt.y - r + 2);
    ctx.moveTo(pt.x, pt.y + r - 2);
    ctx.lineTo(pt.x, pt.y + r + tick);
    ctx.stroke();

    this._drawSmallTag(ctx, 'LOCKED', pt.x, pt.y - r - 12, '#5CE1C6');
    ctx.restore();
  }

  _drawCameraGuide(ctx, vp, opts) {
    const { dx, dy, dw, dh } = vp;
    if (dw < 40 || dh < 40) return;

    const isFrontOrBack =
      opts.cameraAngle === 'front' || opts.cameraAngle === 'back';

    const padX = dw * 0.08;
    const padY = dh * 0.07;
    const boxX = dx + padX;
    const boxY = dy + padY;
    const boxW = dw - padX * 2;
    const boxH = dh - padY * 2;
    const cornerLen = Math.max(14, Math.min(28, Math.min(dw, dh) * 0.055));

    ctx.save();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([6, 6]);
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 14);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 2.25;
    ctx.lineCap = 'round';
    const corners = [
      [boxX, boxY, 1, 1],
      [boxX + boxW, boxY, -1, 1],
      [boxX, boxY + boxH, 1, -1],
      [boxX + boxW, boxY + boxH, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * cornerLen, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + sy * cornerLen);
      ctx.stroke();
    }

    const creaseY = dy + dh * 0.87;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(dx + dw * 0.06, creaseY);
    ctx.lineTo(dx + dw * 0.94, creaseY);
    ctx.stroke();

    if (isFrontOrBack) {
      const midX = dx + dw * 0.5;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.62)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(midX, dy + dh * 0.12);
      ctx.lineTo(midX, dy + dh * 0.9);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    const helperText = isFrontOrBack
      ? opts.sport === 'basketball'
        ? 'Front/Back-On: align center line with the hoop'
        : opts.sport === 'volleyball'
        ? 'Front/Back-On: align center line with the net & court'
        : opts.sport === 'soccer'
        ? 'Front/Back-On: align center line with the ball & goal'
        : 'Front/Back-On: align center line with stumps'
      : 'Side-On: keep full body head-to-feet inside frame';
    const fontSize = Math.max(11, Math.min(13, Math.round(dw * 0.02)));
    ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`;
    const textW = ctx.measureText(helperText).width;
    const pillW = textW + 24;
    const pillH = fontSize + 14;
    const pillX = dx + (dw - pillW) / 2;
    const pillY = dy + Math.max(10, padY * 0.35);

    ctx.fillStyle = 'rgba(10, 15, 28, 0.72)';
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(helperText, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

    ctx.restore();
  }

  _drawBiomechanicsGuides(ctx, guides, mirror) {
    const list = Array.isArray(guides) ? guides : Object.values(guides || {});
    if (!list.length) return;

    ctx.save();
    for (const guide of list) {
      if (!guide || typeof guide !== 'object') continue;
      const color = guide.color || (guide.status ? statusColor(guide.status) : 'rgba(248, 250, 252, 0.78)');

      let p1 = null;
      let p2 = null;

      if (guide.type === 'vertical' || guide.type === 'plumb') {
        if (typeof guide.x === 'number') {
          const y1 = typeof guide.y1 === 'number' ? guide.y1 : (typeof guide.top === 'number' ? guide.top : 0.08);
          const y2 = typeof guide.y2 === 'number' ? guide.y2 : (typeof guide.bottom === 'number' ? guide.bottom : 0.94);
          p1 = this.normalizedToCanvas(guide.x, y1, mirror);
          p2 = this.normalizedToCanvas(guide.x, y2, mirror);
        }
      } else if (guide.type === 'horizontal' || guide.type === 'level') {
        if (typeof guide.y === 'number') {
          const x1 = typeof guide.x1 === 'number' ? guide.x1 : 0.1;
          const x2 = typeof guide.x2 === 'number' ? guide.x2 : 0.9;
          p1 = this.normalizedToCanvas(x1, guide.y, mirror);
          p2 = this.normalizedToCanvas(x2, guide.y, mirror);
        }
      } else if (guide.p1 && guide.p2) {
        p1 = this.normalizedToCanvas(guide.p1.x, guide.p1.y, mirror);
        p2 = this.normalizedToCanvas(guide.p2.x, guide.p2.y, mirror);
      } else if (guide.from && guide.to) {
        p1 = this.normalizedToCanvas(guide.from.x, guide.from.y, mirror);
        p2 = this.normalizedToCanvas(guide.to.x, guide.to.y, mirror);
      } else if (guide.start && guide.end) {
        p1 = this.normalizedToCanvas(guide.start.x, guide.start.y, mirror);
        p2 = this.normalizedToCanvas(guide.end.x, guide.end.y, mirror);
      } else if (
        typeof guide.x1 === 'number' &&
        typeof guide.y1 === 'number' &&
        typeof guide.x2 === 'number' &&
        typeof guide.y2 === 'number'
      ) {
        p1 = this.normalizedToCanvas(guide.x1, guide.y1, mirror);
        p2 = this.normalizedToCanvas(guide.x2, guide.y2, mirror);
      }

      if (!p1 || !p2) continue;

      const dash = guide.dashed === false ? [] : [6, 5];

      ctx.strokeStyle = 'rgba(10, 15, 28, 0.65)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.setLineDash([]);

      if (guide.label) {
        this._drawSmallTag(ctx, guide.label, p1.x, Math.min(p1.y, p2.y) - 8, color);
      }
    }
    ctx.restore();
  }

  _drawSmallTag(ctx, text, cx, cy, accentColor) {
    ctx.save();
    ctx.font = '600 10px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif';
    const textW = ctx.measureText(text).width;
    const padX = 7;
    const h = 18;
    const w = textW + padX * 2;
    const minX = Math.max(6, this.lastViewport.dx + 6);
    const maxX = Math.min(this.logicalWidth - w - 6, this.lastViewport.dx + this.lastViewport.dw - w - 6);
    const minY = Math.max(6, this.lastViewport.dy + 6);
    const maxY = Math.min(this.logicalHeight - h - 6, this.lastViewport.dy + this.lastViewport.dh - h - 6);
    const x = Math.max(minX, Math.min(maxX, cx - w / 2));
    const y = Math.max(minY, Math.min(maxY, cy - h / 2));

    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    drawRoundedRect(ctx, x, y, w, h, 9);
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  _drawMotionTrails(ctx, trails, vp, mirror, dimmed = false) {
    if (!trails || typeof trails !== 'object') return;
    const baseWidth = Math.max(2, Math.min(4.5, Math.min(vp.dw, vp.dh) * 0.006));

    ctx.save();
    if (dimmed) ctx.globalAlpha = 0.25;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const [key, points] of Object.entries(trails)) {
      if (!Array.isArray(points) || points.length < 2) continue;
      const color = TRAIL_COLORS[key] || '#A78BFA';
      const total = points.length;

      for (let i = 1; i < total; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        if (!prev || !curr) continue;

        const jumpDist = Math.hypot(curr.x - prev.x, curr.y - prev.y);
        if (jumpDist > 0.35) continue;

        const progress = i / (total - 1);
        const alpha = 0.08 + progress * progress * 0.82;
        const p1 = this.normalizedToCanvas(prev.x, prev.y, mirror);
        const p2 = this.normalizedToCanvas(curr.x, curr.y, mirror);

        ctx.strokeStyle = hexToRgba(color, alpha);
        ctx.lineWidth = Math.max(1.2, baseWidth * (0.35 + 0.85 * progress));
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      const last = points[total - 1];
      if (last) {
        const tip = this.normalizedToCanvas(last.x, last.y, mirror);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, baseWidth * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawSkeleton(ctx, landmarks, jointStatusMap, vp, mirror, focusedJoints = null) {
    const boneWidth = Math.max(2.6, Math.min(5.2, Math.min(vp.dw, vp.dh) * 0.0075));
    const hasFocus = focusedJoints && focusedJoints.size > 0;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const connection of SKELETON_CONNECTIONS) {
      const [i, j] = connection;
      const lmA = landmarks[i];
      const lmB = landmarks[j];
      if (!lmA || !lmB || !isVisible(lmA) || !isVisible(lmB)) continue;

      const isFocusedBone = hasFocus && focusedJoints.has(i) && focusedJoints.has(j);
      ctx.globalAlpha = hasFocus ? (isFocusedBone ? 1 : 0.24) : 1;

      const pA = this.normalizedToCanvas(lmA.x, lmA.y, mirror);
      const pB = this.normalizedToCanvas(lmB.x, lmB.y, mirror);
      const st = worstStatus(jointStatusMap.get(i), jointStatusMap.get(j));
      const color = statusColor(st);
      const w = isFocusedBone ? boneWidth + 2.2 : boneWidth;

      if (isFocusedBone) {
        ctx.strokeStyle = hexToRgba(color, 0.36);
        ctx.lineWidth = w + 7;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(9, 13, 22, 0.78)';
      ctx.lineWidth = w + 3.4;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawJointDots(ctx, landmarks, jointStatusMap, vp, mirror, focusedJoints = null) {
    const dotRadius = Math.max(3.6, Math.min(6.2, Math.min(vp.dw, vp.dh) * 0.009));
    const hasFocus = focusedJoints && focusedJoints.size > 0;
    const indices = new Set(Array.isArray(KEY_JOINT_INDICES) ? KEY_JOINT_INDICES : []);
    for (const idx of jointStatusMap.keys()) {
      indices.add(idx);
    }

    ctx.save();
    for (const idx of indices) {
      const lm = landmarks[idx];
      if (!lm || !isVisible(lm)) continue;

      const isFocused = hasFocus && focusedJoints.has(idx);
      ctx.globalAlpha = hasFocus ? (isFocused ? 1 : 0.24) : 1;

      const pt = this.normalizedToCanvas(lm.x, lm.y, mirror);
      const st = jointStatusMap.get(idx);
      const coreColor = statusColor(st);
      const r = isFocused ? dotRadius + 2.1 : st === 'fix' ? dotRadius + 1.1 : dotRadius;

      if (isFocused) {
        ctx.fillStyle = hexToRgba(coreColor, 0.34);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r + 6.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r + 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r + 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r - 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _extractMetricAngleTriplet(metric, landmarks) {
    if (!metric) return null;
    const av = metric.angleVertex;

    const resolvePt = (ref) => {
      if (typeof ref === 'number') {
        const lm = landmarks[ref];
        return lm && isVisible(lm) ? lm : null;
      }
      if (ref && typeof ref === 'object' && typeof ref.x === 'number' && typeof ref.y === 'number') {
        return ref;
      }
      return null;
    };

    if (av && typeof av === 'object' && !Array.isArray(av)) {
      const a = resolvePt(av.a ?? av.p1 ?? av.prev);
      const v = resolvePt(av.b ?? av.vertex ?? av.v);
      const c = resolvePt(av.c ?? av.p2 ?? av.next);
      if (a && v && c) return { a, v, c };
      if (v) return { a: null, v, c: null };
    }

    if (Array.isArray(av) && av.length >= 3) {
      const a = resolvePt(av[0]);
      const v = resolvePt(av[1]);
      const c = resolvePt(av[2]);
      if (a && v && c) return { a, v, c };
    }

    if (typeof av === 'number') {
      const v = resolvePt(av);
      if (!v) return null;

      if (Array.isArray(metric.angleRays) && metric.angleRays.length >= 2) {
        const a = resolvePt(metric.angleRays[0]);
        const c = resolvePt(metric.angleRays[1]);
        if (a && c) return { a, v, c };
      }

      if (Array.isArray(metric.joints) && metric.joints.length >= 3) {
        const idxPos = metric.joints.indexOf(av);
        if (idxPos === 1) {
          const a = resolvePt(metric.joints[0]);
          const c = resolvePt(metric.joints[2]);
          if (a && c) return { a, v, c };
        } else {
          const others = metric.joints.filter((idx) => idx !== av);
          if (others.length >= 2) {
            const a = resolvePt(others[0]);
            const c = resolvePt(others[1]);
            if (a && c) return { a, v, c };
          }
        }
      }

      return { a: null, v, c: null };
    }

    return null;
  }

  _drawAngleOverlays(ctx, landmarks, metrics, vp, mirror, highlightMetricId = null) {
    const placedPills = [];

    for (const metric of metrics) {
      if (!metric || metric.angleVertex == null) continue;
      const isDimmed = Boolean(highlightMetricId) && metric.id !== highlightMetricId;
      const triplet = this._extractMetricAngleTriplet(metric, landmarks);
      if (!triplet || !triplet.v) continue;

      const color = statusColor(metric.status);
      const V = this.normalizedToCanvas(triplet.v.x, triplet.v.y, mirror);

      let labelAngle = -Math.PI / 4;
      let computedDeg = null;

      if (triplet.a && triplet.c) {
        const A = this.normalizedToCanvas(triplet.a.x, triplet.a.y, mirror);
        const C = this.normalizedToCanvas(triplet.c.x, triplet.c.y, mirror);

        const lenA = Math.hypot(A.x - V.x, A.y - V.y);
        const lenC = Math.hypot(C.x - V.x, C.y - V.y);
        if (lenA > 4 && lenC > 4) {
          const angA = Math.atan2(A.y - V.y, A.x - V.x);
          const angC = Math.atan2(C.y - V.y, C.x - V.x);
          const sweep = normalizeSweep(angC - angA);
          const anticlockwise = sweep < 0;
          const arcR = Math.max(16, Math.min(34, Math.min(lenA, lenC) * 0.36));

          ctx.save();
          ctx.globalAlpha = isDimmed ? 0.2 : 1;
          ctx.beginPath();
          ctx.moveTo(V.x, V.y);
          ctx.arc(V.x, V.y, arcR, angA, angA + sweep, anticlockwise);
          ctx.closePath();
          ctx.fillStyle = hexToRgba(color, 0.24);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(V.x, V.y, arcR, angA, angA + sweep, anticlockwise);
          ctx.strokeStyle = color;
          ctx.lineWidth = highlightMetricId && !isDimmed ? 3 : 2.2;
          ctx.stroke();
          ctx.restore();

          labelAngle = angA + sweep / 2;
          computedDeg = calcAngle(A, V, C);
        }
      }

      let labelText = null;
      if (typeof metric.displayValue === 'string' && metric.displayValue.trim()) {
        labelText = metric.displayValue.trim();
      } else if (typeof metric.value === 'number' && Number.isFinite(metric.value)) {
        const unit = metric.unit != null ? metric.unit : '°';
        labelText = `${Math.round(metric.value)}${unit}`;
      } else if (typeof computedDeg === 'number' && Number.isFinite(computedDeg)) {
        labelText = `${Math.round(computedDeg)}°`;
      }

      if (!labelText) continue;

      const offsetDist = 34;
      const px = V.x + Math.cos(labelAngle) * offsetDist;
      const py = V.y + Math.sin(labelAngle) * offsetDist;

      this._drawAnglePill(ctx, labelText, px, py, color, vp, placedPills, isDimmed ? 0.22 : 1);
    }
  }

  _drawAnglePill(ctx, text, targetX, targetY, color, vp, placedPills, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const fontSize = Math.max(11, Math.min(13, Math.round(Math.min(vp.dw, vp.dh) * 0.024)));
    ctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`;
    const textW = ctx.measureText(text).width;
    const dotSize = 6;
    const padX = 8;
    const w = padX + dotSize + 5 + textW + padX;
    const h = fontSize + 10;

    let x = targetX - w / 2;
    let y = targetY - h / 2;

    const minX = Math.max(6, vp.dx + 6);
    const maxX = Math.min(this.logicalWidth - w - 6, vp.dx + vp.dw - w - 6);
    const minY = Math.max(6, vp.dy + 6);
    const maxY = Math.min(this.logicalHeight - h - 6, vp.dy + vp.dh - h - 6);
    x = Math.max(minX, Math.min(maxX, x));
    y = Math.max(minY, Math.min(maxY, y));

    for (let attempt = 0; attempt < 5; attempt++) {
      const collides = placedPills.some(
        (b) => x < b.x + b.w + 4 && x + w + 4 > b.x && y < b.y + b.h + 4 && y + h + 4 > b.y
      );
      if (!collides) break;
      y = y - (h + 5) >= minY ? y - (h + 5) : Math.min(maxY, y + (h + 5));
    }

    placedPills.push({ x, y, w, h });

    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    drawRoundedRect(ctx, x, y, w, h, h / 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + padX + dotSize / 2, y + h / 2, dotSize / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + padX + dotSize + 5, y + h / 2 + 0.5);

    ctx.restore();
  }

  _drawAnnotations(ctx, annotations, vp, mirror) {
    const strokeW = Math.max(2.5, Math.min(4.2, Math.min(vp.dw, vp.dh) * 0.0055));
    const scaleRef = Math.min(vp.dw, vp.dh) || 1;
    const placedPills = [];

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const ann of annotations) {
      if (!ann || !ann.type) continue;
      const color = ann.color || '#FF3B30';

      if (ann.type === 'pen' && Array.isArray(ann.points) && ann.points.length > 0) {
        const pts = ann.points.map((p) => this.normalizedToCanvas(p.x, p.y, mirror));
        if (pts.length === 1) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(pts[0].x, pts[0].y, strokeW * 0.8, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        const tracePath = () => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length - 1; i++) {
            const mx = (pts[i].x + pts[i + 1].x) / 2;
            const my = (pts[i].y + pts[i + 1].y) / 2;
            ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
          }
          const last = pts[pts.length - 1];
          ctx.lineTo(last.x, last.y);
        };

        ctx.strokeStyle = 'rgba(9, 13, 22, 0.55)';
        ctx.lineWidth = strokeW + 2.4;
        tracePath();
        ctx.stroke();

        ctx.strokeStyle = color;
        ctx.lineWidth = strokeW;
        tracePath();
        ctx.stroke();
      } else if (ann.type === 'line' && ann.start && ann.end) {
        const p1 = this.normalizedToCanvas(ann.start.x, ann.start.y, mirror);
        const p2 = this.normalizedToCanvas(ann.end.x, ann.end.y, mirror);

        ctx.strokeStyle = 'rgba(9, 13, 22, 0.6)';
        ctx.lineWidth = strokeW + 2.4;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.strokeStyle = color;
        ctx.lineWidth = strokeW;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        for (const p of [p1, p2]) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (ann.type === 'circle' && ann.center && typeof ann.radius === 'number') {
        const c = this.normalizedToCanvas(ann.center.x, ann.center.y, mirror);
        const rPx = Math.max(2, ann.radius * scaleRef);

        ctx.fillStyle = hexToRgba(color, 0.12);
        ctx.beginPath();
        ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(9, 13, 22, 0.55)';
        ctx.lineWidth = strokeW + 2.2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = color;
        ctx.lineWidth = strokeW;
        ctx.beginPath();
        ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ann.type === 'angle' && Array.isArray(ann.points) && ann.points.length > 0) {
        const pts = ann.points.map((p) => this.normalizedToCanvas(p.x, p.y, mirror));

        if (pts.length === 1) {
          this._drawProtractorPoint(ctx, pts[0], color, 5.2);
        } else if (pts.length === 2) {
          ctx.strokeStyle = 'rgba(9, 13, 22, 0.6)';
          ctx.lineWidth = strokeW + 2.2;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          ctx.stroke();

          ctx.strokeStyle = color;
          ctx.lineWidth = strokeW;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          ctx.stroke();

          this._drawProtractorPoint(ctx, pts[0], color, 4.4);
          this._drawProtractorPoint(ctx, pts[1], color, 5.6);
        } else if (pts.length >= 3) {
          const [A, V, C] = pts;

          ctx.strokeStyle = 'rgba(9, 13, 22, 0.62)';
          ctx.lineWidth = strokeW + 2.2;
          ctx.beginPath();
          ctx.moveTo(A.x, A.y);
          ctx.lineTo(V.x, V.y);
          ctx.lineTo(C.x, C.y);
          ctx.stroke();

          ctx.strokeStyle = color;
          ctx.lineWidth = strokeW;
          ctx.beginPath();
          ctx.moveTo(A.x, A.y);
          ctx.lineTo(V.x, V.y);
          ctx.lineTo(C.x, C.y);
          ctx.stroke();

          const lenA = Math.hypot(A.x - V.x, A.y - V.y);
          const lenC = Math.hypot(C.x - V.x, C.y - V.y);
          if (lenA > 4 && lenC > 4) {
            const angA = Math.atan2(A.y - V.y, A.x - V.x);
            const angC = Math.atan2(C.y - V.y, C.x - V.x);
            const sweep = normalizeSweep(angC - angA);
            const arcR = Math.max(18, Math.min(38, Math.min(lenA, lenC) * 0.4));

            ctx.beginPath();
            ctx.moveTo(V.x, V.y);
            ctx.arc(V.x, V.y, arcR, angA, angA + sweep, sweep < 0);
            ctx.closePath();
            ctx.fillStyle = hexToRgba(color, 0.24);
            ctx.fill();

            ctx.beginPath();
            ctx.arc(V.x, V.y, arcR, angA, angA + sweep, sweep < 0);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.2;
            ctx.stroke();

            const deg = calcAngle(A, V, C);
            if (typeof deg === 'number' && Number.isFinite(deg)) {
              const bisector = angA + sweep / 2;
              const pillX = V.x + Math.cos(bisector) * (arcR + 22);
              const pillY = V.y + Math.sin(bisector) * (arcR + 22);
              this._drawAnglePill(ctx, `${Math.round(deg)}°`, pillX, pillY, color, vp, placedPills);
            }
          }

          this._drawProtractorPoint(ctx, A, color, 4.2);
          this._drawProtractorPoint(ctx, V, color, 5.8);
          this._drawProtractorPoint(ctx, C, color, 4.2);
        }
      }
    }

    ctx.restore();
  }

  _drawProtractorPoint(ctx, pt, color, radius) {
    ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, radius + 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, radius + 0.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(2, radius - 0.8), 0, Math.PI * 2);
    ctx.fill();
  }

  _drawHudBanner(ctx, banner, vp, opts) {
    const info = typeof banner === 'string' ? { title: banner } : banner;
    const modeLabel = info.mode || (opts.mode ? opts.mode.toUpperCase() : 'ANALYSIS');
    const phaseLabel = info.phase ? ` · ${info.phase}` : '';
    const leftText = info.title || `FormLab · ${modeLabel}${phaseLabel}`;
    const hasScore = typeof info.score === 'number' && Number.isFinite(info.score);
    const scoreText = hasScore ? `${Math.round(info.score)}/100` : null;
    const scoreColor = statusColor(
      info.status || (hasScore ? (info.score >= 80 ? 'good' : info.score >= 60 ? 'watch' : 'fix') : 'neutral')
    );

    ctx.save();
    const pad = 12;
    const barH = 34;
    const fontSize = 12;
    ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`;

    const leftW = ctx.measureText(leftText).width;
    const scoreW = scoreText ? ctx.measureText(scoreText).width + 20 : 0;
    const maxBarW = Math.max(180, this.logicalWidth - pad * 2);
    const totalW = Math.min(maxBarW, leftW + scoreW + (scoreText ? 34 : 24));
    const x = Math.max(pad, vp.dx + pad);
    const y = Math.max(pad, vp.dy + pad);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    drawRoundedRect(ctx, x, y, totalW, barH, barH / 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(leftText, x + 14, y + barH / 2 + 0.5);

    if (scoreText) {
      const pillW = scoreW;
      const pillH = 22;
      const pillX = x + totalW - pillW - 6;
      const pillY = y + (barH - pillH) / 2;

      ctx.fillStyle = hexToRgba(scoreColor, 0.22);
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.strokeStyle = scoreColor;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 11px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(scoreText, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
    }

    ctx.restore();
  }
}
