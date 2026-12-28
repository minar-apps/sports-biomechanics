/**
 * FormLab — MediaPipe Pose Engine
 * Loads @mediapipe/tasks-vision PoseLandmarker (GPU with automatic CPU fallback),
 * supports multi-pose detection (numPoses: 3) with primary-subject continuity locking
 * so tracking doesn't hijack onto bystanders, enforces monotonic video timestamps,
 * and smooths both 2D and 3D world landmarks via adaptive One-Euro filtering.
 */

import { LANDMARKS, LandmarkSmoother, isVisible } from './biomechanics-core.js';

export const MEDIAPIPE_LOCAL_ESM_URL = '../vendor/mediapipe/vision_bundle.mjs';
export const MEDIAPIPE_LOCAL_WASM_URL = './vendor/mediapipe/wasm';

export const MEDIAPIPE_ESM_URL =
  'https://unpkg.com/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs';

export const MEDIAPIPE_WASM_URL =
  'https://unpkg.com/@mediapipe/tasks-vision@0.10.18/wasm';

export const POSE_MODEL_URLS = Object.freeze({
  lite: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  full: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
});

function summarizePoseGeometry(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 29) return null;
  const torsoIds = [
    LANDMARKS.LEFT_SHOULDER,
    LANDMARKS.RIGHT_SHOULDER,
    LANDMARKS.LEFT_HIP,
    LANDMARKS.RIGHT_HIP,
  ];
  let sumX = 0;
  let sumY = 0;
  let count = 0;
  let visSum = 0;
  for (const id of torsoIds) {
    const p = landmarks[id];
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
      sumX += p.x;
      sumY += p.y;
      visSum += p.visibility ?? 1;
      count += 1;
    }
  }
  if (count === 0) return null;

  const cx = sumX / count;
  const cy = sumY / count;
  const avgVis = visSum / count;

  const lSh = landmarks[LANDMARKS.LEFT_SHOULDER];
  const rSh = landmarks[LANDMARKS.RIGHT_SHOULDER];
  const lHip = landmarks[LANDMARKS.LEFT_HIP];
  const rHip = landmarks[LANDMARKS.RIGHT_HIP];

  let torsoH = 0.18;
  if (isVisible(lSh, 0.2) && isVisible(rSh, 0.2) && isVisible(lHip, 0.2) && isVisible(rHip, 0.2)) {
    const shY = (lSh.y + rSh.y) * 0.5;
    const hipY = (lHip.y + rHip.y) * 0.5;
    torsoH = Math.max(0.05, Math.abs(hipY - shY));
  } else {
    // Bounding box fallback
    let minY = 1;
    let maxY = 0;
    for (const p of landmarks) {
      if (isVisible(p, 0.3)) {
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
    }
    torsoH = Math.max(0.05, (maxY - minY) * 0.32);
  }

  return { cx, cy, torsoH, avgVis };
}

export class PoseEngine {
  constructor() {
    this.landmarker = null;
    this.visionModule = null;
    this.filesetResolver = null;
    this.smoother = new LandmarkSmoother({ minCutoff: 1.2, beta: 0.035, dCutoff: 1.0 });
    this.worldSmoother = new LandmarkSmoother({ minCutoff: 1.4, beta: 0.04, dCutoff: 1.0 });
    this.quality = 'lite';
    this.delegate = null;
    this.ready = false;
    this.error = null;
    this.lastTimestampMs = 0;
    this._initPromise = null;

    // Multi-pose primary-subject lock state
    this._trackedCentroid = null;
    this._trackedTorsoScale = null;
    this._subjectLocked = false;
    this._missedFrames = 0;
    this._lastCandidates = [];
  }

  /**
   * Initializes or reloads the MediaPipe PoseLandmarker model.
   * Tries GPU delegate first and automatically falls back to CPU on error.
   */
  async init({ quality = 'lite', onStatus } = {}) {
    const normalizedQuality = quality === 'full' ? 'full' : 'lite';
    const report = (msg) => {
      if (typeof onStatus === 'function') {
        try {
          onStatus(msg);
        } catch (_) {
          // Ignore status callback errors
        }
      }
    };

    this._closeLandmarkerOnly();
    this.ready = false;
    this.error = null;
    this.delegate = null;

    const loadTask = (async () => {
      try {
        if (!this.visionModule) {
          report('Loading MediaPipe vision runtime…');
          let mod = null;
          try {
            mod = await import(MEDIAPIPE_LOCAL_ESM_URL);
          } catch (_) {
            mod = await import(MEDIAPIPE_ESM_URL);
          }
          this.visionModule = mod?.PoseLandmarker ? mod : (mod?.default || mod);
        }

        const { FilesetResolver, PoseLandmarker } = this.visionModule || {};
        if (!FilesetResolver || !PoseLandmarker) {
          throw new Error('Failed to resolve MediaPipe PoseLandmarker exports.');
        }

        if (!this.filesetResolver) {
          report('Loading WebAssembly vision binaries…');
          try {
            this.filesetResolver = await FilesetResolver.forVisionTasks(MEDIAPIPE_LOCAL_WASM_URL);
          } catch (_) {
            this.filesetResolver = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
          }
        }

        const modelAssetPath = POSE_MODEL_URLS[normalizedQuality];
        const commonOptions = {
          runningMode: 'VIDEO',
          numPoses: 3,
          minPoseDetectionConfidence: 0.45,
          minPosePresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        };

        report(
          `Loading ${normalizedQuality === 'full' ? 'Full (High Accuracy)' : 'Lite (Fast)'} pose model (GPU)…`
        );

        let landmarker = null;
        let activeDelegate = 'GPU';

        try {
          landmarker = await PoseLandmarker.createFromOptions(this.filesetResolver, {
            ...commonOptions,
            baseOptions: {
              modelAssetPath,
              delegate: 'GPU',
            },
          });
        } catch (gpuErr) {
          console.warn('[PoseEngine] GPU delegate failed, falling back to CPU:', gpuErr);
          report('GPU delegate unavailable — switching to CPU…');
          activeDelegate = 'CPU';
          landmarker = await PoseLandmarker.createFromOptions(this.filesetResolver, {
            ...commonOptions,
            baseOptions: {
              modelAssetPath,
              delegate: 'CPU',
            },
          });
        }

        this.landmarker = landmarker;
        this.quality = normalizedQuality;
        this.delegate = activeDelegate;
        this.ready = true;
        this.error = null;
        this.resetSmoother();
        this.resetSubjectLock();

        report(`Pose AI ready (${normalizedQuality.toUpperCase()} · ${activeDelegate})`);
        return true;
      } catch (err) {
        this.error = err instanceof Error ? err : new Error(String(err));
        this.ready = false;
        this.delegate = null;
        this._closeLandmarkerOnly();
        report(`Pose AI failed to load: ${this.error.message}`);
        throw this.error;
      } finally {
        this._initPromise = null;
      }
    })();

    this._initPromise = loadTask;
    return loadTask;
  }

  /**
   * Switches between 'lite' and 'full' models, reloading only when quality changes.
   */
  async setQuality(quality, onStatus) {
    const target = quality === 'full' ? 'full' : 'lite';
    if (this._initPromise) {
      try {
        await this._initPromise;
      } catch (_) {
        // Proceed to re-init on requested quality
      }
    }
    if (this.ready && this.landmarker && this.quality === target) {
      return true;
    }
    return this.init({ quality: target, onStatus });
  }

  /**
   * Manually lock tracking to the athlete closest to normalized point (nx, ny) in [0..1].
   */
  lockSubjectAt(nx, ny) {
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
    this._trackedCentroid = { x: nx, y: ny };
    this._subjectLocked = true;
    this._missedFrames = 0;

    // If we have recent candidates, snap scale immediately to the closest one
    if (this._lastCandidates.length > 0) {
      let best = null;
      let bestDist = Infinity;
      for (const c of this._lastCandidates) {
        const d = Math.hypot(c.cx - nx, c.cy - ny);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      if (best && bestDist < 0.35) {
        this._trackedCentroid = { x: best.cx, y: best.cy };
        this._trackedTorsoScale = best.torsoH;
      }
    }
    this.resetSmoother();
    return true;
  }

  resetSubjectLock() {
    this._trackedCentroid = null;
    this._trackedTorsoScale = null;
    this._subjectLocked = false;
    this._missedFrames = 0;
    this._lastCandidates = [];
  }

  isSubjectLocked() {
    return Boolean(this._subjectLocked);
  }

  _selectPrimaryPose(allLandmarks, allWorldLandmarks) {
    if (!Array.isArray(allLandmarks) || allLandmarks.length === 0) {
      this._missedFrames += 1;
      this._lastCandidates = [];
      return { landmarks: null, worldLandmarks: null, index: -1 };
    }

    const candidates = [];
    for (let i = 0; i < allLandmarks.length; i++) {
      const geo = summarizePoseGeometry(allLandmarks[i]);
      if (geo) {
        candidates.push({ index: i, ...geo });
      }
    }
    this._lastCandidates = candidates;
    if (candidates.length === 0) {
      this._missedFrames += 1;
      return { landmarks: null, worldLandmarks: null, index: -1 };
    }

    let chosen = null;

    if (this._trackedCentroid) {
      let bestScore = Infinity;
      let bestCand = null;
      for (const c of candidates) {
        const dist = Math.hypot(c.cx - this._trackedCentroid.x, c.cy - this._trackedCentroid.y);
        const scalePenalty = this._trackedTorsoScale
          ? Math.abs(Math.log(Math.max(0.03, c.torsoH) / Math.max(0.03, this._trackedTorsoScale))) * 0.25
          : 0;
        const cost = dist + scalePenalty;
        if (cost < bestScore) {
          bestScore = cost;
          bestCand = c;
        }
      }

      const distToBest = bestCand
        ? Math.hypot(bestCand.cx - this._trackedCentroid.x, bestCand.cy - this._trackedCentroid.y)
        : Infinity;
      const scaleRatio = bestCand && this._trackedTorsoScale
        ? bestCand.torsoH / this._trackedTorsoScale
        : 1;
      const isBystanderJump = distToBest > 0.34 && (scaleRatio < 0.5 || scaleRatio > 2.0);

      if (bestCand && (!isBystanderJump || (!this._subjectLocked && this._missedFrames > 12))) {
        chosen = bestCand;
        this._missedFrames = 0;
      } else {
        // Reject bystander hijack while subject is momentarily occluded/out-of-frame
        this._missedFrames += 1;
        return { landmarks: null, worldLandmarks: null, index: -1 };
      }
    } else {
      // Initial acquisition: pick the largest, clearest, most centered athlete
      let bestRank = -Infinity;
      for (const c of candidates) {
        const distCenter = Math.hypot(c.cx - 0.5, c.cy - 0.5);
        const rank = c.torsoH * 2.4 + c.avgVis * 0.8 - distCenter * 0.75;
        if (rank > bestRank) {
          bestRank = rank;
          chosen = c;
        }
      }
      this._missedFrames = 0;
    }

    if (chosen) {
      if (!this._trackedCentroid) {
        this._trackedCentroid = { x: chosen.cx, y: chosen.cy };
        this._trackedTorsoScale = chosen.torsoH;
      } else {
        this._trackedCentroid = {
          x: this._trackedCentroid.x * 0.65 + chosen.cx * 0.35,
          y: this._trackedCentroid.y * 0.65 + chosen.cy * 0.35,
        };
        this._trackedTorsoScale = this._trackedTorsoScale
          ? this._trackedTorsoScale * 0.75 + chosen.torsoH * 0.25
          : chosen.torsoH;
      }
      return {
        landmarks: allLandmarks[chosen.index] || null,
        worldLandmarks: allWorldLandmarks?.[chosen.index] || null,
        index: chosen.index,
      };
    }

    return { landmarks: null, worldLandmarks: null, index: -1 };
  }

  /**
   * Runs pose detection on the current video frame using a strictly monotonic timestamp.
   * Safe for backward seeking, frame stepping, and pause-scrubbing.
   */
  detectVideoFrame(videoEl, { smooth = true } = {}) {
    if (!this.ready || !this.landmarker) {
      return null;
    }
    if (
      !videoEl ||
      videoEl.readyState < 2 ||
      !videoEl.videoWidth ||
      !videoEl.videoHeight
    ) {
      return null;
    }

    const timestampMs = Math.max(
      this.lastTimestampMs + 1,
      Math.round(performance.now())
    );
    this.lastTimestampMs = timestampMs;

    let result;
    try {
      result = this.landmarker.detectForVideo(videoEl, timestampMs);
    } catch (err) {
      console.warn('[PoseEngine] detectForVideo frame skipped:', err);
      return {
        landmarks: null,
        worldLandmarks: null,
        allPosesCount: 0,
        subjectLocked: this._subjectLocked,
        timestampMs,
      };
    }

    const allLandmarks = result?.landmarks || [];
    const allWorldLandmarks = result?.worldLandmarks || [];
    const selected = this._selectPrimaryPose(allLandmarks, allWorldLandmarks);

    let landmarks = selected.landmarks;
    let worldLandmarks = selected.worldLandmarks;

    if (landmarks && smooth && this.smoother) {
      landmarks = this.smoother.smooth(landmarks, timestampMs);
    }
    if (worldLandmarks && smooth && this.worldSmoother) {
      worldLandmarks = this.worldSmoother.smooth(worldLandmarks, timestampMs);
    }

    return {
      landmarks,
      worldLandmarks,
      allPosesCount: allLandmarks.length,
      subjectLocked: this._subjectLocked,
      trackedCentroid: this._trackedCentroid ? { ...this._trackedCentroid } : null,
      timestampMs,
    };
  }

  resetSmoother() {
    if (this.smoother && typeof this.smoother.reset === 'function') {
      this.smoother.reset();
    }
    if (this.worldSmoother && typeof this.worldSmoother.reset === 'function') {
      this.worldSmoother.reset();
    }
  }

  isReady() {
    return Boolean(this.ready && this.landmarker);
  }

  getQuality() {
    return this.quality;
  }

  getDelegate() {
    return this.delegate;
  }

  getError() {
    return this.error;
  }

  _closeLandmarkerOnly() {
    if (this.landmarker) {
      try {
        if (typeof this.landmarker.close === 'function') {
          this.landmarker.close();
        }
      } catch (err) {
        console.warn('[PoseEngine] Error closing landmarker:', err);
      }
      this.landmarker = null;
    }
  }

  dispose() {
    this._closeLandmarkerOnly();
    this.ready = false;
    this.delegate = null;
    this.error = null;
    this.resetSmoother();
    this.resetSubjectLock();
  }
}
