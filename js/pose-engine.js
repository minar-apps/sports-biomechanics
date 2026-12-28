/**
 * FormLab — MediaPipe Pose Engine
 * Loads @mediapipe/tasks-vision PoseLandmarker (GPU with automatic CPU fallback),
 * enforces monotonic video timestamps, and smooths landmarks via LandmarkSmoother.
 */

import { LandmarkSmoother } from './biomechanics-core.js';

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

export class PoseEngine {
  constructor() {
    this.landmarker = null;
    this.visionModule = null;
    this.filesetResolver = null;
    this.smoother = new LandmarkSmoother();
    this.quality = 'lite';
    this.delegate = null;
    this.ready = false;
    this.error = null;
    this.lastTimestampMs = 0;
    this._initPromise = null;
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

    // Dispose any existing instance before loading a new one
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
          numPoses: 1,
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
        timestampMs,
      };
    }

    const rawLandmarks = result?.landmarks?.[0] || null;
    const worldLandmarks = result?.worldLandmarks?.[0] || null;

    let landmarks = rawLandmarks;
    if (rawLandmarks && smooth && this.smoother) {
      if (typeof this.smoother.smooth === 'function') {
        landmarks = this.smoother.smooth(rawLandmarks, timestampMs);
      } else if (typeof this.smoother.update === 'function') {
        landmarks = this.smoother.update(rawLandmarks, timestampMs);
      }
    }

    return {
      landmarks,
      worldLandmarks,
      timestampMs,
    };
  }

  resetSmoother() {
    if (this.smoother && typeof this.smoother.reset === 'function') {
      this.smoother.reset();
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
  }
}
