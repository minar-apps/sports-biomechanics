/**
 * FormLab — Video, Camera, Drawing, Export & Session Storage Tools
 * Provides CameraManager, DrawingController, ClipExporter, and SessionStore.
 */

import { calcAngle } from './biomechanics-core.js';

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function formatFileTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-` +
    `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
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

function truncateText(ctx, text, maxWidth) {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = String(text);
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function getStatusColor(status) {
  if (status === 'fix') return '#EF4444';
  if (status === 'watch') return '#F59E0B';
  if (status === 'good') return '#22C55E';
  return '#0A84FF';
}

/* -------------------------------------------------------------------------- */
/*  1. CameraManager                                                          */
/* -------------------------------------------------------------------------- */

export class CameraManager {
  constructor() {
    this.stream = null;
    this.facingMode = 'environment';
    this.fps = 60;
    this.videoEl = null;
  }

  async start(videoEl, { facingMode = 'environment', fps = 60 } = {}) {
    if (!videoEl) {
      throw new Error('A target HTMLVideoElement is required to start the camera.');
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error(
        'Camera access is unavailable in this browser context (HTTPS or localhost required).'
      );
    }

    this.stop(videoEl);
    this.videoEl = videoEl;
    this.facingMode = facingMode;
    this.fps = fps;

    const attempts = [
      {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: fps, max: Math.max(fps, 60) },
        },
        audio: false,
      },
      {
        video: {
          facingMode,
        },
        audio: false,
      },
      {
        video: true,
        audio: false,
      },
    ];

    let stream = null;
    let lastError = null;
    for (const constraints of attempts) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        lastError = err;
        // Do not retry if the user explicitly denied camera permissions
        if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
          throw err;
        }
      }
    }

    if (!stream) {
      throw lastError || new Error('Unable to access camera.');
    }

    this.stream = stream;
    videoEl.srcObject = stream;
    videoEl.playsInline = true;
    videoEl.setAttribute('playsinline', '');
    videoEl.muted = true;
    videoEl.autoplay = true;

    await new Promise((resolve) => {
      if (videoEl.readyState >= 1 && videoEl.videoWidth > 0) {
        resolve();
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        videoEl.removeEventListener('loadedmetadata', done);
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(done, 2500);
      videoEl.addEventListener('loadedmetadata', done, { once: true });
    });

    try {
      await videoEl.play();
    } catch (playErr) {
      console.warn('[CameraManager] videoEl.play() warning:', playErr);
    }

    const track = stream.getVideoTracks()[0];
    const settings = track && typeof track.getSettings === 'function' ? track.getSettings() : {};
    if (settings.facingMode === 'user' || settings.facingMode === 'environment') {
      this.facingMode = settings.facingMode;
    }

    return {
      width: videoEl.videoWidth || settings.width || 1280,
      height: videoEl.videoHeight || settings.height || 720,
      facingMode: this.facingMode,
    };
  }

  async flip(videoEl) {
    const targetVideo = videoEl || this.videoEl;
    const nextFacing = this.facingMode === 'environment' ? 'user' : 'environment';
    return this.start(targetVideo, { facingMode: nextFacing, fps: this.fps });
  }

  stop(videoEl) {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        try {
          track.stop();
        } catch (_) {
          // Ignore track stop errors
        }
      }
      this.stream = null;
    }

    const targetVideo = videoEl || this.videoEl;
    if (targetVideo && targetVideo.srcObject) {
      targetVideo.pause();
      targetVideo.srcObject = null;
    }
  }

  isActive() {
    if (!this.stream) return false;
    return this.stream.getTracks().some((t) => t.readyState === 'live');
  }

  getFacingMode() {
    return this.facingMode;
  }
}

/* -------------------------------------------------------------------------- */
/*  2. DrawingController                                                      */
/* -------------------------------------------------------------------------- */

export class DrawingController {
  constructor(canvas, renderer, { onChange } = {}) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.onChange = typeof onChange === 'function' ? onChange : null;

    this.tool = 'none';
    this.color = '#FF3B30';
    this.annotations = [];
    this.draft = null;
    this.anglePoints = [];
    this.activePointerId = null;
    this.destroyed = false;

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onPointerCancel = this._handlePointerCancel.bind(this);

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointercancel', this._onPointerCancel);
  }

  _emitChange() {
    if (this.onChange) {
      this.onChange(this.getAnnotations(), this.getDraft());
    }
  }

  _computeNormalizedRadius(center, edge) {
    const vp = this.renderer?.lastViewport;
    if (vp && vp.dw > 0 && vp.dh > 0) {
      const scaleRef = Math.min(vp.dw, vp.dh) || 1;
      const distPx = Math.hypot((edge.x - center.x) * vp.dw, (edge.y - center.y) * vp.dh);
      return distPx / scaleRef;
    }
    return Math.hypot(edge.x - center.x, edge.y - center.y);
  }

  _computeAngleDeg(p1, vertex, p2) {
    const vp = this.renderer?.lastViewport;
    if (vp && vp.dw > 0 && vp.dh > 0) {
      return calcAngle(
        { x: p1.x * vp.dw, y: p1.y * vp.dh },
        { x: vertex.x * vp.dw, y: vertex.y * vp.dh },
        { x: p2.x * vp.dw, y: p2.y * vp.dh }
      );
    }
    return calcAngle(p1, vertex, p2);
  }

  _handlePointerDown(e) {
    if (this.destroyed || this.tool === 'none') return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

    e.preventDefault();
    const pt = this.renderer.screenToNormalized(e.clientX, e.clientY);

    // 3-click / 3-tap custom angle protractor
    if (this.tool === 'angle') {
      this.anglePoints.push(pt);
      if (this.anglePoints.length < 3) {
        this.draft = {
          type: 'angle',
          color: this.color,
          points: [...this.anglePoints],
        };
      } else {
        const [a, v, c] = this.anglePoints;
        const angleDeg = this._computeAngleDeg(a, v, c);
        this.annotations.push({
          type: 'angle',
          color: this.color,
          points: [a, v, c],
          angleDeg,
        });
        this.anglePoints = [];
        this.draft = null;
      }
      this._emitChange();
      return;
    }

    // Drag-based tools: pen, line, circle
    this.activePointerId = e.pointerId;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch (_) {
      // Ignore capture errors on synthetic events
    }

    if (this.tool === 'pen') {
      this.draft = {
        type: 'pen',
        color: this.color,
        points: [pt],
      };
    } else if (this.tool === 'line') {
      this.draft = {
        type: 'line',
        color: this.color,
        start: pt,
        end: pt,
      };
    } else if (this.tool === 'circle') {
      this.draft = {
        type: 'circle',
        color: this.color,
        center: pt,
        radius: 0,
      };
    }

    this._emitChange();
  }

  _handlePointerMove(e) {
    if (this.destroyed || this.tool === 'none') return;

    // Live rubber-band preview for 3-tap angle tool
    if (this.tool === 'angle') {
      if (this.anglePoints.length === 1 || this.anglePoints.length === 2) {
        const pt = this.renderer.screenToNormalized(e.clientX, e.clientY);
        this.draft = {
          type: 'angle',
          color: this.color,
          points: [...this.anglePoints, pt],
        };
        this._emitChange();
      }
      return;
    }

    if (this.activePointerId !== e.pointerId || !this.draft) return;
    e.preventDefault();
    const pt = this.renderer.screenToNormalized(e.clientX, e.clientY);

    if (this.draft.type === 'pen') {
      const last = this.draft.points[this.draft.points.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 0.002) {
        this.draft.points.push(pt);
        this._emitChange();
      }
    } else if (this.draft.type === 'line') {
      this.draft.end = pt;
      this._emitChange();
    } else if (this.draft.type === 'circle') {
      this.draft.radius = this._computeNormalizedRadius(this.draft.center, pt);
      this._emitChange();
    }
  }

  _handlePointerUp(e) {
    if (this.destroyed || this.tool === 'angle') return;
    if (this.activePointerId !== e.pointerId) return;

    this.activePointerId = null;
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch (_) {
      // Ignore
    }

    if (!this.draft) return;

    if (this.draft.type === 'pen') {
      if (this.draft.points.length >= 2) {
        this.annotations.push(this.draft);
      }
    } else if (this.draft.type === 'line') {
      const len = Math.hypot(
        this.draft.end.x - this.draft.start.x,
        this.draft.end.y - this.draft.start.y
      );
      if (len >= 0.006) {
        this.annotations.push(this.draft);
      }
    } else if (this.draft.type === 'circle') {
      if (this.draft.radius >= 0.006) {
        this.annotations.push(this.draft);
      }
    }

    this.draft = null;
    this._emitChange();
  }

  _handlePointerCancel(e) {
    if (this.activePointerId !== e.pointerId) return;
    this.activePointerId = null;
    this.draft = null;
    this._emitChange();
  }

  setTool(tool) {
    const valid = ['none', 'pen', 'line', 'circle', 'angle'];
    this.tool = valid.includes(tool) ? tool : 'none';
    this.draft = null;
    this.anglePoints = [];
    this.activePointerId = null;

    if (this.canvas) {
      this.canvas.style.touchAction = this.tool === 'none' ? '' : 'none';
      this.canvas.style.cursor = this.tool === 'none' ? '' : 'crosshair';
    }

    this._emitChange();
  }

  setColor(color) {
    if (typeof color === 'string' && color.trim()) {
      this.color = color.trim();
      if (this.draft) {
        this.draft.color = this.color;
        this._emitChange();
      }
    }
  }

  undo() {
    if (this.anglePoints.length > 0) {
      this.anglePoints.pop();
      this.draft =
        this.anglePoints.length > 0
          ? { type: 'angle', color: this.color, points: [...this.anglePoints] }
          : null;
      this._emitChange();
      return;
    }

    if (this.annotations.length > 0) {
      this.annotations.pop();
      this._emitChange();
    }
  }

  clear() {
    this.annotations = [];
    this.draft = null;
    this.anglePoints = [];
    this.activePointerId = null;
    this._emitChange();
  }

  getAnnotations() {
    return [...this.annotations];
  }

  getDraft() {
    return this.draft;
  }

  setAnnotations(list) {
    this.annotations = Array.isArray(list) ? [...list] : [];
    this.draft = null;
    this.anglePoints = [];
    this._emitChange();
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointercancel', this._onPointerCancel);
    this.canvas.style.touchAction = '';
    this.canvas.style.cursor = '';
  }
}

/* -------------------------------------------------------------------------- */
/*  3. ClipExporter                                                           */
/* -------------------------------------------------------------------------- */

export const ClipExporter = {
  /**
   * Exports a high-resolution PNG combining the current annotated canvas frame
   * with a clean Apple-style coaching footer strip.
   */
  exportSnapshotPNG(canvas, analysis = null, meta = {}) {
    const srcW = Math.max(1, canvas.width || 960);
    const srcH = Math.max(1, canvas.height || 540);
    const outW = Math.max(960, srcW);
    const scale = outW / srcW;
    const frameH = Math.round(srcH * scale);

    const footerH = Math.round(Math.max(188, outW * 0.19));
    const offscreen = document.createElement('canvas');
    offscreen.width = outW;
    offscreen.height = frameH + footerH;

    const ctx = offscreen.getContext('2d');
    const pad = Math.round(outW * 0.028);

    // Draw annotated video frame
    ctx.fillStyle = '#090D16';
    ctx.fillRect(0, 0, outW, frameH);
    ctx.drawImage(canvas, 0, 0, outW, frameH);

    // Apple-style clean light coaching footer strip
    const fy = frameH;
    ctx.fillStyle = '#F5F5F7';
    ctx.fillRect(0, fy, outW, footerH);

    // Hairline divider
    ctx.fillStyle = '#D2D2D7';
    ctx.fillRect(0, fy, outW, 1);

    const title = meta.title || 'FormLab Cricket Biomechanics';
    const modeLabel = (meta.mode || analysis?.mode || 'Cricket')
      .toString()
      .replace(/^\w/, (c) => c.toUpperCase());
    const subModeLabel = meta.subMode ? ` · ${meta.subMode}` : '';
    const phaseLabel =
      meta.phase || analysis?.phase || analysis?.phaseLabel || '';
    const playerLabel = meta.playerName ? `${meta.playerName} · ` : '';
    const subtitleParts = [
      `${playerLabel}${modeLabel}${subModeLabel}`,
      phaseLabel,
      new Date().toLocaleDateString(),
    ].filter(Boolean);
    const subtitle = subtitleParts.join(' · ');

    const score =
      typeof analysis?.score === 'number'
        ? Math.round(analysis.score)
        : typeof meta.score === 'number'
        ? Math.round(meta.score)
        : null;
    const overallStatus =
      analysis?.overallStatus ||
      meta.overallStatus ||
      (score != null ? (score >= 80 ? 'good' : score >= 60 ? 'watch' : 'fix') : 'neutral');

    // Header row inside footer
    const titleSize = Math.round(Math.max(20, outW * 0.022));
    const subSize = Math.round(Math.max(13, outW * 0.0135));
    const headerTop = fy + Math.round(footerH * 0.12);

    ctx.fillStyle = '#1D1D1F';
    ctx.font = `700 ${titleSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(truncateText(ctx, title, outW - pad * 2 - 150), pad, headerTop);

    ctx.fillStyle = '#6E6E73';
    ctx.font = `500 ${subSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`;
    ctx.fillText(
      truncateText(ctx, subtitle, outW - pad * 2 - 150),
      pad,
      headerTop + titleSize + 5
    );

    // Score badge on top-right
    if (score !== null) {
      const badgeW = Math.round(Math.max(108, outW * 0.11));
      const badgeH = Math.round(Math.max(42, footerH * 0.24));
      const badgeX = outW - pad - badgeW;
      const badgeY = headerTop;
      const badgeColor = getStatusColor(overallStatus);

      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 12);
      ctx.fill();
      ctx.strokeStyle = badgeColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = badgeColor;
      ctx.font = `700 ${Math.round(badgeH * 0.44)}px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${score}/100`, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);
    }

    // Top 3 measured angles & fix notes cards
    const metrics = Array.isArray(analysis?.metrics) ? [...analysis.metrics] : [];
    const rank = { fix: 0, watch: 1, good: 2, neutral: 3 };
    metrics.sort((a, b) => (rank[a?.status] ?? 3) - (rank[b?.status] ?? 3));
    const topMetrics = metrics.slice(0, 3);

    const cardTop = headerTop + titleSize + subSize + 18;
    const cardH = Math.max(66, fy + footerH - cardTop - Math.round(footerH * 0.1));
    const gap = Math.round(outW * 0.014);
    const cols = Math.max(1, topMetrics.length);
    const cardW = (outW - pad * 2 - gap * (cols - 1)) / cols;

    if (topMetrics.length > 0) {
      topMetrics.forEach((m, idx) => {
        const cx = pad + idx * (cardW + gap);
        const cy = cardTop;
        const stColor = getStatusColor(m.status);

        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, cx, cy, cardW, cardH, 12);
        ctx.fill();
        ctx.strokeStyle = '#E5E5EA';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Status dot
        ctx.fillStyle = stColor;
        ctx.beginPath();
        ctx.arc(cx + 14, cy + 19, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Metric value on top-right of card
        const valText =
          typeof m.displayValue === 'string' && m.displayValue
            ? m.displayValue
            : typeof m.value === 'number' && Number.isFinite(m.value)
            ? `${Math.round(m.value)}${m.unit != null ? m.unit : '°'}`
            : '—';

        const valSize = Math.round(Math.max(14, outW * 0.0155));
        ctx.font = `700 ${valSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif`;
        ctx.fillStyle = '#1D1D1F';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(valText, cx + cardW - 12, cy + 19);

        // Metric label
        const valWidth = ctx.measureText(valText).width;
        const labelSize = Math.round(Math.max(12, outW * 0.013));
        ctx.font = `600 ${labelSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`;
        ctx.fillStyle = '#1D1D1F';
        ctx.textAlign = 'left';
        ctx.fillText(
          truncateText(ctx, m.label || m.name || m.id || 'Metric', cardW - valWidth - 42),
          cx + 25,
          cy + 19
        );

        // Coaching fix / feedback note
        const note =
          m.fix || m.cue || m.tip || m.advice || m.feedback || m.note || (m.ideal ? `Target: ${m.ideal}` : '');
        const noteSize = Math.round(Math.max(11, outW * 0.0115));
        ctx.font = `400 ${noteSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`;
        ctx.fillStyle = '#6E6E73';
        ctx.textBaseline = 'top';
        ctx.fillText(
          truncateText(ctx, note || 'Within tracked biomechanical corridor.', cardW - 24),
          cx + 12,
          cy + 36
        );
      });
    } else {
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, pad, cardTop, outW - pad * 2, cardH, 12);
      ctx.fill();
      ctx.strokeStyle = '#E5E5EA';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#6E6E73';
      ctx.font = `500 ${subSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'Annotated frame captured with FormLab Biomechanics.',
        pad + 16,
        cardTop + cardH / 2
      );
    }

    const filename = `formlab-cricket-snapshot-${formatFileTimestamp()}.png`;
    const dataUrl = offscreen.toDataURL('image/png');
    const blob = dataUrlToBlob(dataUrl);

    if (meta.autoDownload !== false) {
      ClipExporter.downloadBlob(blob, filename);
    }

    return { blob, dataUrl, filename };
  },

  /**
   * Records the annotated canvas at 30fps using the best supported MediaRecorder MIME type.
   */
  startCanvasRecording(canvas, { fps = 30, videoBitsPerSecond = 4_000_000 } = {}) {
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('Video recording (MediaRecorder) is not supported in this browser.');
    }
    if (!canvas || typeof canvas.captureStream !== 'function') {
      throw new Error('Canvas stream capture is not supported in this browser.');
    }

    const candidates = [
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType =
      candidates.find((t) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(t)) ||
      '';

    const stream = canvas.captureStream(fps);
    const options = mimeType
      ? { mimeType, videoBitsPerSecond }
      : { videoBitsPerSecond };

    const recorder = new MediaRecorder(stream, options);
    const chunks = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    recorder.start(250);

    let stopPromise = null;

    return {
      mimeType: recorder.mimeType || mimeType || 'video/webm',
      isRecording: () => recorder.state === 'recording',
      stop: () => {
        if (stopPromise) return stopPromise;
        stopPromise = new Promise((resolve, reject) => {
          const finalize = () => {
            for (const track of stream.getTracks()) {
              try {
                track.stop();
              } catch (_) {
                // Ignore
              }
            }
            const resolvedMime = recorder.mimeType || mimeType || 'video/webm';
            const ext = resolvedMime.includes('mp4') ? 'mp4' : 'webm';
            const blob = new Blob(chunks, { type: resolvedMime });
            const url = URL.createObjectURL(blob);
            const filename = `formlab-cricket-clip-${formatFileTimestamp()}.${ext}`;
            resolve({ blob, url, filename, mimeType: resolvedMime });
          };

          recorder.onerror = (ev) => {
            reject(ev?.error || new Error('Recording error'));
          };
          recorder.onstop = finalize;

          if (recorder.state !== 'inactive') {
            recorder.stop();
          } else {
            finalize();
          }
        });
        return stopPromise;
      },
    };
  },

  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `formlab-export-${formatFileTimestamp()}`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try {
        document.body.removeChild(a);
      } catch (_) {
        // Ignore
      }
      URL.revokeObjectURL(url);
    }, 1000);
  },

  async shareOrDownload(blob, filename, title = 'FormLab Cricket Analysis') {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof File !== 'undefined'
    ) {
      try {
        const file = new File([blob], filename, {
          type: blob.type || 'application/octet-stream',
        });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ title, files: [file] });
          return { shared: true, downloaded: false };
        }
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return { shared: false, downloaded: false, cancelled: true };
        }
        // Fall through to direct download on unsupported share errors
      }
    }

    ClipExporter.downloadBlob(blob, filename);
    return { shared: false, downloaded: true };
  },
};

/* -------------------------------------------------------------------------- */
/*  4. SessionStore (IndexedDB with localStorage fallback)                    */
/* -------------------------------------------------------------------------- */

const DB_NAME = 'formlab_sessions_db';
const DB_VERSION = 1;
const STORE_NAME = 'sessions';
const FALLBACK_KEY = 'formlab_sessions_fallback_v1';

export class SessionStore {
  constructor() {
    this._dbPromise = null;
    this._useFallback = false;
  }

  _normalizeSession(session = {}) {
    const id =
      session.id ||
      (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

    return {
      ...session,
      id,
      createdAt: typeof session.createdAt === 'number' ? session.createdAt : Date.now(),
      title: session.title || 'Untitled Session',
      playerName: session.playerName || '',
      sport: session.sport || 'cricket',
      mode: session.mode || 'bowling',
      subMode: session.subMode || '',
      handedness: session.handedness || 'right',
      cameraAngle: session.cameraAngle || 'side',
      score: typeof session.score === 'number' ? session.score : null,
      overallStatus: session.overallStatus || 'neutral',
      thumbnailDataUrl: session.thumbnailDataUrl || '',
      summary: session.summary ?? null,
    };
  }

  async _openDB() {
    if (this._useFallback) return null;
    if (typeof indexedDB === 'undefined') {
      this._useFallback = true;
      return null;
    }

    if (!this._dbPromise) {
      this._dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open(DB_NAME, DB_VERSION);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
              store.createIndex('createdAt', 'createdAt', { unique: false });
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => {
            this._useFallback = true;
            resolve(null);
          };
          req.onblocked = () => {
            this._useFallback = true;
            resolve(null);
          };
        } catch (_) {
          this._useFallback = true;
          resolve(null);
        }
      });
    }

    return this._dbPromise;
  }

  _readFallback() {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  _writeFallback(list) {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(list));
    } catch (err) {
      // If quota exceeded due to thumbnails, trim oldest items and retry once
      if (list.length > 1) {
        try {
          localStorage.setItem(FALLBACK_KEY, JSON.stringify(list.slice(0, Math.max(1, list.length - 5))));
        } catch (_) {
          console.warn('[SessionStore] localStorage fallback quota exceeded:', err);
        }
      }
    }
  }

  async save(session) {
    const record = this._normalizeSession(session);
    const db = await this._openDB();

    if (!db) {
      const list = this._readFallback().filter((item) => item.id !== record.id);
      list.unshift(record);
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      this._writeFallback(list);
      return record;
    }

    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return record;
    } catch (_) {
      this._useFallback = true;
      return this.save(record);
    }
  }

  async list() {
    const db = await this._openDB();
    if (!db) {
      return this._readFallback().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }

    try {
      const items = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      return items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } catch (_) {
      this._useFallback = true;
      return this._readFallback().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }
  }

  async remove(id) {
    if (!id) return;
    const db = await this._openDB();
    if (!db) {
      const next = this._readFallback().filter((item) => item.id !== id);
      this._writeFallback(next);
      return;
    }

    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      this._useFallback = true;
      const next = this._readFallback().filter((item) => item.id !== id);
      this._writeFallback(next);
    }
  }

  async clearAll() {
    const db = await this._openDB();
    if (!db) {
      try {
        localStorage.removeItem(FALLBACK_KEY);
      } catch (_) {
        // Ignore
      }
      return;
    }

    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      this._useFallback = true;
      try {
        localStorage.removeItem(FALLBACK_KEY);
      } catch (__) {
        // Ignore
      }
    }
  }
}
