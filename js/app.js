import { LANDMARKS, SportRegistry } from './biomechanics-core.js';
import { CRICKET_SPORT } from './sports/cricket.js';
import { BASKETBALL_SPORT } from './sports/basketball.js';
import { VOLLEYBALL_SPORT } from './sports/volleyball.js';
import { SOCCER_SPORT } from './sports/soccer.js';
import { SPORT_GUIDES } from './guides-data.js';
import { PoseEngine } from './pose-engine.js';
import { OverlayRenderer } from './renderer.js';
import { FrozenTurntableController } from './studio3d.js';
import { CameraManager, DrawingController, ClipExporter, SessionStore } from './video-tools.js';
import { DemoPlayer } from './demo-generator.js';

const SPORT_UI_COPY = {
  cricket: {
    subtitle: 'Cricket Biomechanics',
    emptyTitle: 'Analyze Your Cricket Action',
    emptyDesc:
      'Upload a slow-motion clip, point your live camera, or explore a built-in demo for stick-line tracking, joint angles, and instant coaching cues.',
    demoPrimary: {
      id: 'bowling-demo',
      label: 'Bowling Demo',
      icon: `<svg class="demo-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.5" stroke="currentColor" stroke-width="1.55"/><path d="M6.2 6C8.3 8 8.3 12 6.2 14M13.8 6C11.7 8 11.7 12 13.8 14" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-dasharray="1.8 1.6"/></svg>`,
    },
    demoSecondary: {
      id: 'batting-demo',
      label: 'Batting Demo',
      icon: `<svg class="demo-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M13.6 3.8L16.2 6.4L8.6 14L6 11.4L13.6 3.8Z" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"/><path d="M6.8 13.2L4.2 15.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    },
    playerPlaceholder: 'e.g., Bilal — Nets Session',
    notePlaceholder: 'e.g., Working on braced front leg and taller release',
  },
  basketball: {
    subtitle: 'Basketball Biomechanics',
    emptyTitle: 'Analyze Your Basketball Shot',
    emptyDesc:
      'Upload a jump shot or free-throw clip, point your live camera, or run a demo to track release angle, projected rim arc, elbow tuck, and balance.',
    demoPrimary: {
      id: 'basketball-jumpshot',
      label: 'Jump Shot Demo',
      icon: `<svg class="demo-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.5" stroke="currentColor" stroke-width="1.55"/><path d="M3.6 10H16.4M10 3.6V16.4M5.4 5.4C7.6 7.6 7.6 12.4 5.4 14.6M14.6 5.4C12.4 7.6 12.4 12.4 14.6 14.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
    },
    demoSecondary: {
      id: 'basketball-freethrow',
      label: 'Free Throw Demo',
      icon: `<svg class="demo-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 14C6.5 6 13.5 6 16 14" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/><circle cx="10" cy="6.2" r="2.1" fill="currentColor"/><path d="M3.5 14.8H16.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`,
    },
    playerPlaceholder: 'e.g., Omar — Shooting Lab',
    notePlaceholder: 'e.g., Higher elbow finish and softer gooseneck hold',
  },
  volleyball: {
    subtitle: 'Volleyball Biomechanics',
    emptyTitle: 'Analyze Your Volleyball Form',
    emptyDesc:
      'Upload a spike, jump serve, or forearm pass clip — or launch a built-in demo to track bow-and-arrow draw, contact reach, and platform lock.',
    demoPrimary: {
      id: 'volleyball-spike',
      label: 'Spike Demo',
      icon: `<svg class="demo-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.5" stroke="currentColor" stroke-width="1.55"/><path d="M10 3.5C10 7.4 12.6 10 16.5 10M4.8 14.2C7.4 11.4 10.6 10.2 15.6 13M4.8 5.6C7.6 8.2 7 12.2 5.2 14.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
    },
    demoSecondary: {
      id: 'volleyball-pass',
      label: 'Forearm Pass Demo',
      icon: `<svg class="demo-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.5 13L10 8.5L16.5 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="5.5" r="2" fill="currentColor"/></svg>`,
    },
    playerPlaceholder: 'e.g., Amina — Outside Hitter',
    notePlaceholder: 'e.g., High bow draw & crisp downward snap',
  },
  soccer: {
    subtitle: 'Soccer Biomechanics',
    emptyTitle: 'Analyze Your Soccer Strike',
    emptyDesc:
      'Upload a shot, free kick, or passing clip — or run a demo to track plant-foot knee flex, backswing whip, and chest-over-ball lean.',
    demoPrimary: {
      id: 'soccer-instep',
      label: 'Instep Drive Demo',
      icon: `<svg class="demo-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="6.5" stroke="currentColor" stroke-width="1.55"/><polygon points="10,7 12.8,9 11.7,12.3 8.3,12.3 7.2,9" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linejoin="round"/></svg>`,
    },
    demoSecondary: {
      id: 'soccer-finesse',
      label: 'Finesse Curl Demo',
      icon: `<svg class="demo-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 14.5C7 5.5 13.5 5.5 16.5 9.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M13.8 9.8H16.8V6.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    },
    playerPlaceholder: 'e.g., Tariq — Finishing Drill',
    notePlaceholder: 'e.g., Braced 140° plant knee and chest over ball',
  },
};

const RING_CIRCUMFERENCE = 2 * Math.PI * 41;
const TRAIL_MAX_POINTS = 28;
const FRAME_STEP_SEC = 1 / 30;

const $ = (id) => document.getElementById(id);

const ui = {
  themeColorMeta: $('themeColorMeta'),
  brandSubtitle: $('brandSubtitle'),
  sportSwitcher: $('sportSwitcher'),
  btnThemeToggle: $('btnThemeToggle'),
  engineStatusPill: $('engineStatusPill'),
  engineStatusText: $('engineStatusText'),
  tabAnalyze: $('tabAnalyze'),
  tabStudio3d: $('tabStudio3d'),
  tabSessions: $('tabSessions'),
  tabGuides: $('tabGuides'),
  navTabs: $('navTabs'),
  navThumb: $('navThumb'),
  sessionsCountBadge: $('sessionsCountBadge'),

  workspaceView: $('workspaceView'),
  studio3dView: $('studio3dView'),
  sessionsView: $('sessionsView'),
  guidesView: $('guidesView'),
  guidesSportPills: $('guidesSportPills'),
  guidesContent: $('guidesContent'),

  btnToggleSetup: $('btnToggleSetup'),
  studioSetupDrawer: $('studioSetupDrawer'),
  setupSummaryText: $('setupSummaryText'),
  overlayTogglesBar: $('overlayTogglesBar'),
  telemetryStrip: $('telemetryStrip'),
  balanceOrbWell: $('balanceOrbWell'),
  balanceReadout: $('balanceReadout'),

  modeControl: $('modeControl'),
  subModeSelect: $('subModeSelect'),
  handednessControl: $('handednessControl'),
  cameraAngleControl: $('cameraAngleControl'),
  formatControl: $('formatControl'),
  cameraTipText: $('cameraTipText'),

  stageCard: $('stageCard'),
  sourceVideo: $('sourceVideo'),
  videoFileInput: $('videoFileInput'),
  stageCanvas: $('stageCanvas'),
  stage3DCanvas: $('stage3DCanvas'),
  stageTopBar: $('stageTopBar'),
  viewModeControl: $('viewModeControl'),
  orbitControlsBar: $('orbitControlsBar'),
  btnOrbitSpin: $('btnOrbitSpin'),
  sourceBadgeDot: $('sourceBadgeDot'),
  sourceTitleText: $('sourceTitleText'),
  recordingIndicator: $('recordingIndicator'),
  recordingTimer: $('recordingTimer'),
  btnResetSubjectLock: $('btnResetSubjectLock'),
  btnReplaceVideo: $('btnReplaceVideo'),
  btnExitSource: $('btnExitSource'),

  emptyStateOverlay: $('emptyStateOverlay'),
  emptyTitle: $('emptyTitle'),
  emptyDesc: $('emptyDesc'),
  scanOverlay: $('scanOverlay'),
  scanStatusTitle: $('scanStatusTitle'),
  scanPctText: $('scanPctText'),
  scanFillBar: $('scanFillBar'),
  scanSubText: $('scanSubText'),
  btnCancelScan: $('btnCancelScan'),

  btnUploadVideo: $('btnUploadVideo'),
  btnLaunchLive: $('btnLaunchLive'),
  btnDemoPrimary: $('btnDemoPrimary'),
  demoPrimaryLabel: $('demoPrimaryLabel'),
  btnDemoSecondary: $('btnDemoSecondary'),
  demoSecondaryLabel: $('demoSecondaryLabel'),

  liveControlsBar: $('liveControlsBar'),
  btnStopCamera: $('btnStopCamera'),
  btnFlipCamera: $('btnFlipCamera'),
  btnLiveRecord: $('btnLiveRecord'),
  liveRecordLabel: $('liveRecordLabel'),
  btnLiveSnapshot: $('btnLiveSnapshot'),

  playbackCard: $('playbackCard'),
  timeReadout: $('timeReadout'),
  timelineMarkerLegend: $('timelineMarkerLegend'),
  timelineScrubber: $('timelineScrubber'),
  timelineMarkers: $('timelineMarkers'),
  btnPlayPause: $('btnPlayPause'),
  iconPlay: $('iconPlay'),
  iconPause: $('iconPause'),
  playPauseLabel: $('playPauseLabel'),
  btnStepBack: $('btnStepBack'),
  btnStepForward: $('btnStepForward'),
  speedPills: $('speedPills'),
  btnAutoScan: $('btnAutoScan'),
  autoScanLabel: $('autoScanLabel'),

  drawingCard: $('drawingCard'),
  drawingTools: $('drawingTools'),
  colorSwatches: $('colorSwatches'),
  btnDrawUndo: $('btnDrawUndo'),
  btnDrawClear: $('btnDrawClear'),
  drawingHint: $('drawingHint'),

  exportCard: $('exportCard'),
  btnSaveSnapshot: $('btnSaveSnapshot'),
  btnExportClip: $('btnExportClip'),
  exportClipLabel: $('exportClipLabel'),
  btnOpenSaveSession: $('btnOpenSaveSession'),

  scoreRingProgress: $('scoreRingProgress'),
  scoreValue: $('scoreValue'),
  formStatusPill: $('formStatusPill'),
  measurementModeBadge: $('measurementModeBadge'),
  phaseBadge: $('phaseBadge'),
  scoreSummaryLine: $('scoreSummaryLine'),
  telemetryStrip: $('telemetryStrip'),
  scoreSparkline: $('scoreSparkline'),
  scoreSparklineLine: $('scoreSparklineLine'),
  scoreSparklineArea: $('scoreSparklineArea'),
  rhythmBars: $('rhythmBars'),
  iccElbowBanner: $('iccElbowBanner'),
  iccElbowTag: $('iccElbowTag'),
  iccElbowTitle: $('iccElbowTitle'),
  iccElbowValue: $('iccElbowValue'),
  iccElbowLimit: $('iccElbowLimit'),

  btnClearFocus: $('btnClearFocus'),
  metricCounts: $('metricCounts'),
  metricsList: $('metricsList'),

  summaryCard: $('summaryCard'),
  summaryMetaText: $('summaryMetaText'),
  btnCopyReport: $('btnCopyReport'),
  keyMomentsBlock: $('keyMomentsBlock'),
  keyMomentChips: $('keyMomentChips'),
  topFixesBlock: $('topFixesBlock'),
  topFixesList: $('topFixesList'),
  strengthsBlock: $('strengthsBlock'),
  strengthsList: $('strengthsList'),

  btnNewAnalysisFromSessions: $('btnNewAnalysisFromSessions'),
  btnGoAnalyze: $('btnGoAnalyze'),
  sessionsEmptyState: $('sessionsEmptyState'),
  sessionsGrid: $('sessionsGrid'),

  saveSessionModal: $('saveSessionModal'),
  btnCloseSaveModal: $('btnCloseSaveModal'),
  btnCancelSaveModal: $('btnCancelSaveModal'),
  saveSessionForm: $('saveSessionForm'),
  savePreviewMode: $('savePreviewMode'),
  savePreviewScore: $('savePreviewScore'),
  playerNameInput: $('playerNameInput'),
  sessionNoteInput: $('sessionNoteInput'),

  toastHost: $('toastHost'),
};

const demoCanvas = document.createElement('canvas');
demoCanvas.width = 960;
demoCanvas.height = 540;
const demoCtx = demoCanvas.getContext('2d');

const poseEngine = new PoseEngine();
const renderer = new OverlayRenderer(ui.stageCanvas);
const studio3d = ui.studio3dView ? new FrozenTurntableController(ui.studio3dView) : null;
const viewer3D = null;
let userPickedStudioSport = false;
let videoManifest = { action: {}, orbit360: {} };
let videoManifestPromise = null;

function loadVideoManifest() {
  if (videoManifestPromise) return videoManifestPromise;
  videoManifestPromise = fetch('./assets/videos/manifest.json', { cache: 'no-cache' })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && typeof data === 'object') {
        videoManifest = {
          action: data.action || {},
          orbit360: data.orbit360 || {},
        };
      }
      return videoManifest;
    })
    .catch(() => videoManifest);
  return videoManifestPromise;
}
const camera = new CameraManager();
const demo = new DemoPlayer();
const store = new SessionStore();

const state = {
  tab: 'analyze', // 'analyze' | 'live' | 'studio3d' | 'sessions' | 'guides'
  viewMode: '2d', // '2d' | '3d'
  sourceType: 'none', // 'none' | 'video' | 'demo' | 'live'
  sourceTitle: '',
  videoUrl: null,

  sport: 'cricket',
  quality: 'lite',
  mode: 'bowling',
  subMode: 'fast',
  handedness: 'right',
  cameraAngle: 'side',
  aspectFormat: 'auto', // 'auto' | '9:16' | '16:9'

  overlays: {
    showSkeleton: true,
    showDots: true,
    showAngles: true,
    showGuides: true,
    showTrail: true,
    showCameraGuide: false,
    mirror: false,
  },

  playbackRate: 1,
  lastLandmarks: null,
  lastWorldLandmarks: null,
  lastAnalysis: null,
  highlightedMetricId: null,
  history: [],
  scannedFrames: [],
  sessionSummary: null,
  trails: { wrist: [], head: [] },
  openMetricIds: new Set(),

  isScanning: false,
  scanAborted: false,
  recorder: null,
  exportCanvas: null,
  exportRenderer: null,
  recStartMs: 0,
  recTimerId: null,
  clipExportMode: false,

  rafId: null,
  lastUiUpdateMs: 0,
  isScrubbing: false,
};

const drawing = new DrawingController(ui.stageCanvas, renderer, {
  onChange: () => renderCurrentFrame(),
});

/* ---------------- Utilities ---------------- */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00.0';
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${mins}:${String(whole).padStart(2, '0')}.${tenths}`;
}

function formatTimerMMSS(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

let activeToastTimer = null;

function showToast(message, type = 'info') {
  if (activeToastTimer) {
    clearTimeout(activeToastTimer);
    activeToastTimer = null;
  }
  ui.toastHost.innerHTML = '';
  const el = document.createElement('div');
  el.className = `toast${type === 'success' ? ' toast-success' : type === 'error' ? ' toast-error' : ''}`;
  el.textContent = message;
  el.addEventListener('click', () => el.remove());
  ui.toastHost.appendChild(el);
  activeToastTimer = setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.22s ease';
    setTimeout(() => el.remove(), 230);
    activeToastTimer = null;
  }, 2400);
}

function setEngineStatus(kind, text) {
  ui.engineStatusPill.className = `status-pill status-${kind}`;
  ui.engineStatusText.textContent = text;
}

function getActiveSport(sportId = state.sport) {
  if (sportId === 'basketball') return SportRegistry.get('basketball') || BASKETBALL_SPORT;
  if (sportId === 'volleyball') return SportRegistry.get('volleyball') || VOLLEYBALL_SPORT;
  if (sportId === 'soccer') return SportRegistry.get('soccer') || SOCCER_SPORT;
  return SportRegistry.get('cricket') || CRICKET_SPORT;
}

function getSportName(sportId = state.sport) {
  return getActiveSport(sportId).name || (sportId ? sportId.charAt(0).toUpperCase() + sportId.slice(1) : 'Cricket');
}

function getModeLabel(sportId = state.sport, modeId = state.mode) {
  const sport = getActiveSport(sportId);
  const modeObj = sport.modes.find((m) => m.id === modeId);
  if (modeObj) return modeObj.label;
  if (modeId === 'batting') return 'Batting';
  if (modeId === 'bowling') return 'Bowling';
  if (modeId === 'shooting') return 'Shooting';
  if (modeId === 'layup') return 'Layup & Finish';
  return modeId;
}

function getSubModeLabel() {
  const sport = getActiveSport();
  const modeObj = sport.modes.find((m) => m.id === state.mode);
  const subObj = modeObj?.subModes.find((s) => s.id === state.subMode);
  return subObj ? subObj.label : state.subMode;
}

function getSourceDimensions() {
  if (state.sourceType === 'demo') {
    return { width: demoCanvas.width, height: demoCanvas.height };
  }
  if (state.sourceType === 'video' || state.sourceType === 'live') {
    const w = ui.sourceVideo.videoWidth || 960;
    const h = ui.sourceVideo.videoHeight || 540;
    return { width: w, height: h };
  }
  return { width: 960, height: 540 };
}

function getResolvedExportFormat() {
  if (state.aspectFormat === '9:16' || state.aspectFormat === '16:9') {
    return state.aspectFormat;
  }
  if (state.sourceType === 'video' || state.sourceType === 'live') {
    const { width, height } = getSourceDimensions();
    if (height > width) return '9:16';
  }
  return '16:9';
}

function syncStageAspect() {
  const fmt = getResolvedExportFormat();
  ui.stageCard.classList.toggle('aspect-9-16', fmt === '9:16');
  ui.stageCard.classList.toggle('aspect-16-9', fmt !== '9:16');
  if (ui.formatControl) {
    ui.formatControl.querySelectorAll('[data-format]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.format === state.aspectFormat);
    });
  }
  renderCurrentFrame();
}

function getAnalysisOptions(worldLandmarks = state.lastWorldLandmarks) {
  const { width, height } = getSourceDimensions();
  const aspectRatio = width > 0 && height > 0 ? width / height : 16 / 9;
  return {
    sport: state.sport,
    mode: state.mode,
    subMode: state.subMode,
    handedness: state.handedness,
    cameraAngle: state.cameraAngle,
    aspectRatio,
    worldLandmarks: worldLandmarks || null,
    history: state.history,
  };
}

function resetTrailsAndHistory() {
  state.trails = { wrist: [], head: [] };
  state.history = [];
  poseEngine.resetSmoother();
  viewer3D?.resetTrail();
}

function syncOrbitPresetUI(preset, autoOrbit = false) {
  if (!ui.orbitControlsBar) return;
  ui.orbitControlsBar.querySelectorAll('[data-orbit-preset]').forEach((b) => {
    b.classList.toggle('is-active', !autoOrbit && b.dataset.orbitPreset === preset);
  });
  if (ui.btnOrbitSpin) {
    ui.btnOrbitSpin.classList.toggle('is-active', Boolean(autoOrbit));
  }
}

function setViewMode(mode) {
  const next = mode === '3d' && viewer3D ? '3d' : '2d';
  state.viewMode = next;
  if (ui.viewModeControl) {
    ui.viewModeControl.querySelectorAll('[data-view-mode]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.viewMode === next);
    });
  }
  syncWorkspaceVisibility();
  renderCurrentFrame();
}

function syncSubjectLockUI() {
  if (!ui.btnResetSubjectLock) return;
  const locked =
    (state.sourceType === 'video' || state.sourceType === 'live') &&
    typeof poseEngine.isSubjectLocked === 'function' &&
    poseEngine.isSubjectLocked();
  ui.btnResetSubjectLock.hidden = !locked;
}

function pushTrailPoint(landmarks) {
  if (!Array.isArray(landmarks)) return;
  let wristIdx;
  if (state.sport === 'soccer') {
    wristIdx = state.handedness === 'right' ? LANDMARKS.RIGHT_ANKLE : LANDMARKS.LEFT_ANKLE;
  } else if (state.sport === 'basketball' || state.sport === 'volleyball') {
    wristIdx = state.handedness === 'right' ? LANDMARKS.RIGHT_WRIST : LANDMARKS.LEFT_WRIST;
  } else {
    wristIdx =
      state.mode === 'bowling'
        ? state.handedness === 'right'
          ? LANDMARKS.RIGHT_WRIST
          : LANDMARKS.LEFT_WRIST
        : state.handedness === 'right'
        ? LANDMARKS.LEFT_WRIST
        : LANDMARKS.RIGHT_WRIST;
  }
  const wrist = landmarks[wristIdx];
  const nose = landmarks[LANDMARKS.NOSE];
  if (wrist && (wrist.visibility ?? 1) >= 0.35) {
    state.trails.wrist.push({ x: wrist.x, y: wrist.y });
    if (state.trails.wrist.length > TRAIL_MAX_POINTS) state.trails.wrist.shift();
  }
  if (nose && (nose.visibility ?? 1) >= 0.35) {
    state.trails.head.push({ x: nose.x, y: nose.y });
    if (state.trails.head.length > TRAIL_MAX_POINTS) state.trails.head.shift();
  }
}

/* ---------------- Pose Engine Init ---------------- */

async function ensurePoseEngine() {
  if (poseEngine.isReady() && poseEngine.getQuality() === state.quality) {
    setEngineStatus('ready', `Ready (${poseEngine.getDelegate()})`);
    return true;
  }
  setEngineStatus('loading', 'Loading AI…');
  try {
    if (poseEngine.isReady()) {
      await poseEngine.setQuality(state.quality, (msg) => setEngineStatus('loading', msg));
    } else {
      await poseEngine.init({
        quality: state.quality,
        onStatus: (msg) => setEngineStatus('loading', msg),
      });
    }
    setEngineStatus('ready', `Ready (${poseEngine.getDelegate()})`);
    return true;
  } catch (err) {
    console.error('PoseEngine init failed:', err);
    setEngineStatus('error', 'AI Offline (Demo Ready)');
    showToast('Pose AI could not load right now. Demo mode still works offline.', 'error');
    return false;
  }
}

/* ---------------- Rendering & Analysis ---------------- */

function getActiveSource() {
  if (state.sourceType === 'demo') {
    demo.renderFrame(demoCtx, demoCanvas.width, demoCanvas.height);
    return { source: demoCanvas, width: demoCanvas.width, height: demoCanvas.height };
  }
  if (state.sourceType === 'video' || state.sourceType === 'live') {
    return {
      source: ui.sourceVideo,
      width: ui.sourceVideo.videoWidth || 960,
      height: ui.sourceVideo.videoHeight || 540,
    };
  }
  return { source: null, width: 960, height: 540 };
}

function buildHudBanner() {
  if (!state.recorder || !state.lastAnalysis) return null;
  return {
    title: `FormLab · ${getSportName()} ${getModeLabel()} (${getSubModeLabel()})`,
    phase: state.lastAnalysis.phase || '',
    score: state.lastAnalysis.overallScore,
    status: state.lastAnalysis.overallStatus,
  };
}

function getLockedCentroid() {
  if (
    (state.sourceType !== 'video' && state.sourceType !== 'live') ||
    typeof poseEngine.isSubjectLocked !== 'function' ||
    !poseEngine.isSubjectLocked()
  ) {
    return null;
  }
  return poseEngine.getTrackedCentroid ? poseEngine.getTrackedCentroid() : null;
}

function renderCurrentFrame() {
  const { source, width, height } = getActiveSource();
  const fitMode = state.aspectFormat === 'auto' ? 'contain' : 'cover';
  const lockedCentroid = getLockedCentroid();
  const renderPayload = {
    source,
    sourceWidth: width,
    sourceHeight: height,
    landmarks: state.lastLandmarks,
    analysis: state.lastAnalysis,
    trails: state.trails,
    annotations: drawing.getAnnotations(),
    draftAnnotation: drawing.getDraft(),
    options: {
      ...state.overlays,
      sport: state.sport,
      cameraAngle: state.cameraAngle,
      mode: state.mode,
      handedness: state.handedness,
      drawSource: true,
      fitMode,
      highlightMetricId: state.highlightedMetricId,
      subjectLocked: Boolean(lockedCentroid),
      lockedCentroid,
      hudBanner: buildHudBanner(),
    },
  };

  if (state.viewMode === '3d' && viewer3D && state.sourceType !== 'none') {
    const aspectRatio = width > 0 && height > 0 ? width / height : 16 / 9;
    viewer3D.render({
      landmarks: state.lastLandmarks,
      worldLandmarks: state.lastWorldLandmarks,
      analysis: state.lastAnalysis,
      options: { ...renderPayload.options, aspectRatio },
    });
  } else {
    renderer.render(renderPayload);
  }

  // Mirror onto the strict 9:16 or 16:9 offscreen recording canvas when recording
  if (state.recorder && state.exportRenderer) {
    state.exportRenderer.render(renderPayload);
  }
}

function analyzeAndApply(
  landmarks,
  timestampSec = 0,
  { updatePanelNow = false, worldLandmarks = null } = {}
) {
  state.lastLandmarks = landmarks || null;
  state.lastWorldLandmarks = worldLandmarks || null;

  if (landmarks && landmarks.length > 0) {
    pushTrailPoint(landmarks);
    const analysis = getActiveSport().analyzeFrame(
      landmarks,
      getAnalysisOptions(worldLandmarks)
    );
    state.lastAnalysis = analysis;
    state.history.push({ time: timestampSec, landmarks, worldLandmarks, analysis });
    if (state.history.length > 120) state.history.shift();
  } else {
    state.lastAnalysis = null;
  }

  renderCurrentFrame();

  const now = performance.now();
  if (updatePanelNow || now - state.lastUiUpdateMs > 120) {
    state.lastUiUpdateMs = now;
    renderCoachingPanel(state.lastAnalysis);
  }
}

/* ---------------- Coaching Panel UI & Motion Telemetry ---------------- */

function pulseRoll(el, nextText) {
  if (!el) return;
  const text = String(nextText ?? '');
  if (el.textContent === text) return;
  el.textContent = text;
  el.classList.remove('is-rolling');
  void el.offsetWidth;
  el.classList.add('is-rolling');
}

function updateTelemetryStrip(analysis, accentHex) {
  if (!ui.telemetryStrip || !ui.scoreSparklineLine || !ui.scoreSparklineArea || !ui.rhythmBars) return;

  if (ui.scoreSparkline) {
    ui.scoreSparkline.style.color = accentHex;
  }

  const recentScores = state.history
    .slice(-28)
    .map((h) => Math.max(0, Math.min(100, Number(h?.analysis?.overallScore ?? NaN))))
    .filter((v) => Number.isFinite(v));

  if (recentScores.length >= 2) {
    const w = 140;
    const h = 28;
    const padY = 3;
    const stepX = w / (recentScores.length - 1);
    const pts = recentScores.map((s, i) => {
      const x = (i * stepX).toFixed(1);
      const y = (h - padY - (s / 100) * (h - padY * 2)).toFixed(1);
      return `${x},${y}`;
    });
    ui.scoreSparklineLine.setAttribute('points', pts.join(' '));
    ui.scoreSparklineArea.setAttribute('points', `0,${h} ${pts.join(' ')} ${w},${h}`);
  } else {
    ui.scoreSparklineLine.setAttribute('points', '0,22 35,20 70,22 105,19 140,21');
    ui.scoreSparklineArea.setAttribute('points', '0,28 0,22 35,20 70,22 105,19 140,21 140,28');
  }

  const bars = ui.rhythmBars.querySelectorAll('.eq-bar');
  const metrics = Array.isArray(analysis?.metrics) ? analysis.metrics : [];
  const baseScore = Number.isFinite(analysis?.overallScore) ? analysis.overallScore : 24;
  bars.forEach((bar, i) => {
    let pct;
    let color = accentHex;
    if (!analysis) {
      pct = 18 + ((i * 11) % 24);
      bar.style.opacity = '0.35';
    } else if (i < metrics.length) {
      const m = metrics[i];
      pct = m.status === 'good' ? 82 + (i % 2) * 14 : m.status === 'watch' ? 56 + (i % 3) * 8 : 34 + (i % 2) * 10;
      color =
        m.status === 'good'
          ? accentHex
          : m.status === 'watch'
          ? '#F5B942'
          : '#FF5C6C';
      bar.style.opacity = '0.92';
    } else {
      const histIdx = recentScores.length - 1 - (i % Math.max(1, recentScores.length));
      const val = recentScores[histIdx] ?? baseScore;
      pct = Math.max(20, Math.min(96, val));
      bar.style.opacity = '0.68';
    }
    bar.style.height = `${pct}%`;
    bar.style.backgroundColor = color;
  });
}

function renderCoachingPanel(analysis) {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const neutralAccent = isDark ? '#5CE1C6' : '#0F9D8A';

  if (ui.btnClearFocus) {
    ui.btnClearFocus.hidden = !state.highlightedMetricId;
  }

  if (!analysis) {
    pulseRoll(ui.scoreValue, '—');
    ui.scoreRingProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
    ui.scoreRingProgress.style.stroke = neutralAccent;
    ui.formStatusPill.className = 'form-status-pill status-neutral';
    ui.formStatusPill.textContent = state.sourceType === 'none' ? 'Ready' : 'No Player Seen';
    if (ui.measurementModeBadge) ui.measurementModeBadge.hidden = true;
    pulseRoll(ui.phaseBadge, state.sourceType === 'none' ? 'Waiting for clip' : 'Step into frame');
    ui.scoreSummaryLine.textContent =
      state.sourceType === 'none'
        ? 'Load a video, start your camera, or run a demo to see live coaching feedback.'
        : 'Keep full body from head to feet visible in the frame.';
    ui.iccElbowBanner.hidden = true;
    ui.metricCounts.innerHTML = '';
    ui.metricsList.innerHTML =
      '<div class="metrics-placeholder"><p>Joint angles, posture checks, and plain-English coaching drills will appear here as soon as a player is detected.</p></div>';
    updateTelemetryStrip(null, neutralAccent);
    return;
  }

  const score = Math.max(0, Math.min(100, Math.round(analysis.overallScore ?? 0)));
  const status = analysis.overallStatus || (score >= 80 ? 'good' : score >= 60 ? 'watch' : 'fix');
  const ringColor =
    status === 'good'
      ? isDark ? '#5CE1C6' : '#0F9D8A'
      : status === 'watch'
      ? isDark ? '#F5B942' : '#C98A1A'
      : isDark ? '#FF5C6C' : '#E54858';

  pulseRoll(ui.scoreValue, String(score));
  ui.scoreRingProgress.style.stroke = ringColor;
  ui.scoreRingProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - score / 100));

  ui.formStatusPill.className = `form-status-pill status-${status}`;
  ui.formStatusPill.textContent =
    status === 'good' ? 'Good Form' : status === 'watch' ? 'Needs Tweak' : 'Fix Priority';

  if (ui.measurementModeBadge) {
    const mode3D = analysis.measurementMode === '3D';
    ui.measurementModeBadge.hidden = false;
    ui.measurementModeBadge.textContent = mode3D ? '3D Pose' : '2D Scaled';
    ui.measurementModeBadge.classList.toggle('is-3d', mode3D);
    ui.measurementModeBadge.title = mode3D
      ? 'Angles measured from 3D metric world landmarks'
      : 'Angles measured from aspect-ratio-corrected 2D landmarks';
  }

  pulseRoll(ui.phaseBadge, analysis.phase || 'Tracking');
  updateTelemetryStrip(analysis, ringColor);

  const metrics = Array.isArray(analysis.metrics) ? [...analysis.metrics] : [];
  const counts = { fix: 0, watch: 0, good: 0 };
  for (const m of metrics) {
    if (m.status in counts) counts[m.status] += 1;
  }

  if (counts.fix > 0) {
    const topIssue = metrics.find((m) => m.status === 'fix');
    ui.scoreSummaryLine.textContent = topIssue
      ? `Priority focus: ${topIssue.name} (${topIssue.displayValue}). Tap any metric below to spotlight it on video.`
      : `${counts.fix} priority fix spotted.`;
  } else if (counts.watch > 0) {
    const topWatch = metrics.find((m) => m.status === 'watch');
    ui.scoreSummaryLine.textContent = topWatch
      ? `Solid base — fine-tune ${topWatch.name} (${topWatch.displayValue}).`
      : `${counts.watch} minor tweak to polish.`;
  } else {
    ui.scoreSummaryLine.textContent = 'All tracked joints are inside the ideal biomechanics range.';
  }

  // Sport-specific telemetry highlight banner (phase-gated!)
  if (state.sport === 'basketball' && state.mode === 'shooting') {
    const isReleasePhase =
      analysis.phase === 'Release' || analysis.phase === 'Follow-Through';
    const hasSessionPeak =
      typeof state.sessionSummary?.peakReleaseAngleDeg === 'number' &&
      typeof state.sessionSummary?.peakProjectedArcDeg === 'number';
    const rel = isReleasePhase
      ? analysis.telemetry?.releaseAngleDeg ?? metrics.find((m) => m.id === 'release_angle')?.value ?? null
      : hasSessionPeak
      ? state.sessionSummary.peakReleaseAngleDeg
      : null;
    const arc = isReleasePhase
      ? analysis.telemetry?.projectedArcDeg ?? metrics.find((m) => m.id === 'shot_arc')?.value ?? null
      : hasSessionPeak
      ? state.sessionSummary.peakProjectedArcDeg
      : null;

    if (typeof rel === 'number' && Number.isFinite(rel) && typeof arc === 'number' && Number.isFinite(arc)) {
      const arcStatus = arc >= 44 && arc <= 53 ? 'good' : arc >= 40 && arc <= 57 ? 'watch' : 'fix';
      ui.iccElbowBanner.hidden = false;
      ui.iccElbowBanner.className = `icc-elbow-banner is-${arcStatus}`;
      ui.iccElbowTag.textContent = isReleasePhase ? 'Shot Arc Telemetry (Live Release)' : 'Shot Arc Telemetry (Clip Peak)';
      ui.iccElbowTitle.textContent = 'Release → Projected Rim Arc';
      pulseRoll(ui.iccElbowValue, `${Math.round(rel)}° → ${Math.round(arc)}°`);
      ui.iccElbowLimit.textContent =
        arc >= 44 && arc <= 53 ? 'Ideal entry: 44°–53°' : arc < 44 ? 'Flat arc (ideal 44°–53°)' : 'Steep arc (ideal 44°–53°)';
    } else {
      ui.iccElbowBanner.hidden = false;
      ui.iccElbowBanner.className = 'icc-elbow-banner';
      ui.iccElbowTag.textContent = 'Shot Arc Telemetry';
      ui.iccElbowTitle.textContent = 'Measured at Release Phase';
      pulseRoll(ui.iccElbowValue, '—');
      ui.iccElbowLimit.textContent = `Current phase: ${analysis.phase || 'Loading'}`;
    }
  } else if (state.sport === 'volleyball' && state.mode === 'spike') {
    const drawEl = analysis.telemetry?.drawElbowDeg ?? state.sessionSummary?.minDrawElbowDeg ?? null;
    const contEl = analysis.telemetry?.contactExtDeg ?? state.sessionSummary?.peakContactExtDeg ?? null;
    if (drawEl != null || contEl != null) {
      const ok = contEl == null || contEl >= 158;
      ui.iccElbowBanner.hidden = false;
      ui.iccElbowBanner.className = `icc-elbow-banner is-${ok ? 'good' : 'watch'}`;
      ui.iccElbowTag.textContent = 'Spike Arm Telemetry';
      ui.iccElbowTitle.textContent = 'Bow Draw → Contact Extension';
      pulseRoll(ui.iccElbowValue, `${drawEl ?? '—'}° → ${contEl ?? '—'}°`);
      ui.iccElbowLimit.textContent = 'Target: 30°–90° draw · 160°+ contact';
    } else {
      ui.iccElbowBanner.hidden = true;
    }
  } else if (state.sport === 'soccer' && state.mode === 'shooting') {
    const plantKnee = analysis.telemetry?.plantKneeDeg ?? state.sessionSummary?.contactPlantKneeDeg ?? null;
    const lean = analysis.telemetry?.torsoLeanDeg ?? state.sessionSummary?.contactTorsoLeanDeg ?? null;
    if (plantKnee != null && lean != null) {
      const isFin = state.subMode === 'finesse';
      const ok = plantKnee >= 128 && plantKnee <= 156 && (isFin ? Math.abs(lean) <= 12 : lean >= 4 && lean <= 24);
      ui.iccElbowBanner.hidden = false;
      ui.iccElbowBanner.className = `icc-elbow-banner is-${ok ? 'good' : 'watch'}`;
      ui.iccElbowTag.textContent = 'Strike Mechanics';
      ui.iccElbowTitle.textContent = 'Plant Knee · Torso Lean';
      pulseRoll(ui.iccElbowValue, `${plantKnee}° · ${lean >= 0 ? '+' : ''}${lean}°`);
      ui.iccElbowLimit.textContent = isFin ? 'Finesse: open hip (−10° to +10°)' : 'Power: chest over ball (+6° to +22°)';
    } else {
      ui.iccElbowBanner.hidden = true;
    }
  } else if (state.sport === 'cricket' && state.mode === 'bowling') {
    const elbowMetric = metrics.find((m) => m.id === 'bowling_elbow');
    const summaryDelta = state.sessionSummary ? state.sessionSummary.elbowExtensionDeltaDeg : undefined;
    const liveDelta = typeof elbowMetric?.elbowFlexDelta === 'number' ? elbowMetric.elbowFlexDelta : null;
    const deltaDeg = summaryDelta !== undefined ? summaryDelta : liveDelta;

    if (typeof deltaDeg === 'number' && Number.isFinite(deltaDeg)) {
      const iccStatus = deltaDeg <= 15 ? 'good' : deltaDeg <= 20 ? 'watch' : 'fix';
      ui.iccElbowBanner.hidden = false;
      ui.iccElbowBanner.className = `icc-elbow-banner is-${iccStatus}`;
      ui.iccElbowTag.textContent = 'ICC Elbow Rule';
      ui.iccElbowTitle.textContent = 'Arm Straightening (Flex → Release)';
      pulseRoll(ui.iccElbowValue, `${deltaDeg.toFixed(1)}°`);
      ui.iccElbowLimit.textContent = deltaDeg <= 15 ? 'Within 15° ICC limit' : 'Exceeds 15° ICC limit';
    } else if (state.sessionSummary && summaryDelta === null) {
      ui.iccElbowBanner.hidden = false;
      ui.iccElbowBanner.className = 'icc-elbow-banner';
      ui.iccElbowTag.textContent = 'ICC Elbow Rule';
      ui.iccElbowTitle.textContent = 'Arm Straightening (Flex → Release)';
      pulseRoll(ui.iccElbowValue, '—');
      ui.iccElbowLimit.textContent = 'Need ≥3 delivery-arc frames (use 60+ fps side-on)';
    } else {
      ui.iccElbowBanner.hidden = true;
    }
  } else {
    ui.iccElbowBanner.hidden = true;
  }

  // Status chips
  const chipHtml = [];
  if (counts.fix) chipHtml.push(`<span class="count-chip is-fix">${counts.fix} Fix</span>`);
  if (counts.watch) chipHtml.push(`<span class="count-chip is-watch">${counts.watch} Watch</span>`);
  if (counts.good) chipHtml.push(`<span class="count-chip is-good">${counts.good} Good</span>`);
  ui.metricCounts.innerHTML = chipHtml.join('');

  // Keep metrics in STABLE anatomical order (no jumpy re-sorting every 120ms!)
  ui.metricsList.innerHTML = metrics
    .map((m, idx) => {
      const autoOpen = m.status === 'fix' || m.status === 'watch';
      const isOpen = state.openMetricIds.has(m.id) || (autoOpen && !state.openMetricIds.has(`closed:${m.id}`));
      const isFocused = state.highlightedMetricId === m.id;
      return `
        <div class="metric-item status-${escapeHtml(m.status || 'na')}${isOpen ? ' is-open' : ''}${isFocused ? ' is-focused' : ''}" style="--i:${idx}" data-metric-id="${escapeHtml(m.id)}">
          <button type="button" class="metric-header-btn" data-toggle-metric="${escapeHtml(m.id)}" aria-expanded="${isOpen}">
            <div class="metric-left">
              <span class="metric-dot"></span>
              <div class="metric-name-wrap">
                <span class="metric-name">${escapeHtml(m.name)}${isFocused ? ' <span class="metric-focus-chip">Spotlight</span>' : ''}</span>
                <span class="metric-target">Target: ${escapeHtml(m.targetText || '—')}</span>
              </div>
            </div>
            <div class="metric-right">
              <span class="metric-angle">${escapeHtml(m.displayValue || '—')}</span>
              <svg class="metric-chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M5 7.5L10 12.5L15 7.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
          </button>
          <div class="metric-body" ${isOpen ? '' : 'hidden'}>
            ${m.summary ? `<div class="metric-detail-row"><strong>What's happening:</strong> ${escapeHtml(m.summary)}</div>` : ''}
            ${m.fix ? `<div class="metric-detail-row"><strong>How to fix it:</strong> ${escapeHtml(m.fix)}</div>` : ''}
            ${m.drill ? `<div class="metric-drill-box"><strong>Quick Drill:</strong> ${escapeHtml(m.drill)}</div>` : ''}
          </div>
        </div>
      `;
    })
    .join('');
}

function renderSessionSummary(summary) {
  state.sessionSummary = summary;
  if (!summary) {
    ui.summaryCard.hidden = true;
    ui.timelineMarkers.innerHTML = '';
    ui.timelineMarkerLegend.hidden = true;
    return;
  }

  ui.summaryCard.hidden = false;
  ui.summaryMetaText.textContent = `${summary.frameCount || 0} frames analyzed · Avg Score ${Math.round(summary.overallScore ?? 0)}/100`;

  const keyFrames = Array.isArray(summary.keyFrames) ? summary.keyFrames : [];
  if (keyFrames.length > 0) {
    ui.keyMomentsBlock.hidden = false;
    ui.keyMomentChips.innerHTML = keyFrames
      .map(
        (kf) => `
          <button type="button" class="moment-chip${kf.status === 'fix' ? ' is-fix' : ''}" data-jump-time="${kf.time}">
            <span>${escapeHtml(kf.label)}</span>
            <span class="moment-chip-time">${formatTime(kf.time)}</span>
          </button>
        `
      )
      .join('');

    const dur = getCurrentDuration();
    if (dur > 0) {
      ui.timelineMarkerLegend.hidden = false;
      ui.timelineMarkers.innerHTML = keyFrames
        .map((kf) => {
          const pct = Math.max(0, Math.min(100, (kf.time / dur) * 100));
          const cls = kf.status === 'fix' ? 'marker-fix' : kf.status === 'watch' ? 'marker-watch' : 'marker-good';
          return `<button type="button" class="timeline-marker-dot ${cls}" style="left:${pct.toFixed(1)}%" data-jump-time="${kf.time}" title="${escapeHtml(kf.label)} (${formatTime(kf.time)})"></button>`;
        })
        .join('');
    }
  } else {
    ui.keyMomentsBlock.hidden = true;
    ui.timelineMarkers.innerHTML = '';
    ui.timelineMarkerLegend.hidden = true;
  }

  const fixes = Array.isArray(summary.topFixes) ? summary.topFixes : [];
  if (fixes.length > 0) {
    ui.topFixesBlock.hidden = false;
    ui.topFixesList.innerHTML = fixes
      .map(
        (f) => `
          <li data-focus-metric="${escapeHtml(f.id || '')}">
            <span class="summary-item-title">${escapeHtml(f.name)} (${escapeHtml(f.worstValue ?? '')}) · Target ${escapeHtml(f.targetText ?? '')}</span>
            <span class="summary-item-detail">${escapeHtml(f.fix || f.summary || '')}</span>
          </li>
        `
      )
      .join('');
  } else {
    ui.topFixesBlock.hidden = true;
  }

  const strengths = Array.isArray(summary.strengths) ? summary.strengths : [];
  if (strengths.length > 0) {
    ui.strengthsBlock.hidden = false;
    ui.strengthsList.innerHTML = strengths
      .map(
        (s) => `
          <li>
            <span class="summary-item-title">${escapeHtml(s.name)} (${escapeHtml(s.displayValue ?? '')})</span>
            <span class="summary-item-detail">${escapeHtml(s.summary || 'Inside ideal biomechanics corridor.')}</span>
          </li>
        `
      )
      .join('');
  } else {
    ui.strengthsBlock.hidden = true;
  }
}

/* ---------------- Source & Playback Lifecycle ---------------- */

function getCurrentTime() {
  if (state.sourceType === 'demo') return demo.currentTime || 0;
  if (state.sourceType === 'video') return ui.sourceVideo.currentTime || 0;
  return 0;
}

function getCurrentDuration() {
  if (state.sourceType === 'demo') return demo.duration || 0;
  if (state.sourceType === 'video') return Number.isFinite(ui.sourceVideo.duration) ? ui.sourceVideo.duration : 0;
  return 0;
}

function isSourcePaused() {
  if (state.sourceType === 'demo') return demo.paused;
  if (state.sourceType === 'video') return ui.sourceVideo.paused;
  return true;
}

function updatePlayPauseUI() {
  const paused = isSourcePaused();
  ui.iconPlay.hidden = !paused;
  ui.iconPause.hidden = paused;
  ui.playPauseLabel.textContent = paused ? 'Play' : 'Pause';
}

function updateTimelineUI() {
  const t = getCurrentTime();
  const dur = getCurrentDuration();
  ui.timeReadout.textContent = `${formatTime(t)} / ${formatTime(dur)}`;
  if (!state.isScrubbing && dur > 0) {
    ui.timelineScrubber.value = String(Math.round((t / dur) * 1000));
  }
}

function stopLoop() {
  if (state.rafId != null) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
}

function startLoop() {
  stopLoop();
  const tick = (nowMs) => {
    if (state.sourceType === 'none' || state.isScanning) {
      state.rafId = null;
      return;
    }

    if (state.sourceType === 'demo') {
      const prevTime = demo.currentTime;
      const frame = demo.update(nowMs);
      if (frame.time < prevTime) {
        state.trails = { wrist: [], head: [] };
        if (state.clipExportMode && state.recorder) {
          stopActiveRecording();
        }
      }
      analyzeAndApply(frame.landmarks, frame.time, { worldLandmarks: null });
      updateTimelineUI();
    } else if (state.sourceType === 'live') {
      if (camera.isActive() && poseEngine.isReady()) {
        const res = poseEngine.detectVideoFrame(ui.sourceVideo, { smooth: true });
        analyzeAndApply(res.landmarks, nowMs / 1000, { worldLandmarks: res.worldLandmarks });
      } else {
        renderCurrentFrame();
      }
    } else if (state.sourceType === 'video') {
      if (!ui.sourceVideo.paused && !ui.sourceVideo.ended) {
        const t = ui.sourceVideo.currentTime;
        const cached = findCachedScannedFrame(t);
        if (cached) {
          analyzeAndApply(cached.landmarks, t, { worldLandmarks: cached.worldLandmarks || null });
        } else if (poseEngine.isReady()) {
          const res = poseEngine.detectVideoFrame(ui.sourceVideo, { smooth: true });
          analyzeAndApply(res.landmarks, t, { worldLandmarks: res.worldLandmarks });
        } else {
          renderCurrentFrame();
        }
        updateTimelineUI();
      } else if (state.viewMode === '3d' && viewer3D) {
        renderCurrentFrame();
      }
    }

    state.rafId = requestAnimationFrame(tick);
  };
  state.rafId = requestAnimationFrame(tick);
}

function findCachedScannedFrame(timeSec) {
  if (!state.scannedFrames.length) return null;
  let best = null;
  let bestDiff = 0.06;
  for (const rec of state.scannedFrames) {
    const diff = Math.abs(rec.time - timeSec);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = rec;
    }
  }
  return best;
}

function syncWorkspaceVisibility() {
  const isAnalyzeTab = state.tab === 'analyze';
  const isStudio3dTab = state.tab === 'studio3d';
  const isSessionsTab = state.tab === 'sessions';
  const isGuidesTab = state.tab === 'guides';

  ui.workspaceView.hidden = !isAnalyzeTab;
  if (ui.studio3dView) ui.studio3dView.hidden = !isStudio3dTab;
  ui.sessionsView.hidden = !isSessionsTab;
  if (ui.guidesView) ui.guidesView.hidden = !isGuidesTab;

  const hasAnalyzeSource = state.sourceType === 'video' || state.sourceType === 'demo';
  const hasLiveSource = state.sourceType === 'live';
  const hasAnySource = hasAnalyzeSource || hasLiveSource;

  ui.stageCard.classList.toggle('is-idle', state.sourceType === 'none');
  ui.emptyStateOverlay.hidden = !hasAnySource ? false : true;
  if (hasAnySource) ui.emptyStateOverlay.hidden = true;

  if (ui.stageCanvas) ui.stageCanvas.hidden = false;

  ui.stageTopBar.hidden = !hasAnySource;
  ui.sourceBadgeDot.classList.toggle('is-live', hasLiveSource);
  ui.btnReplaceVideo.hidden = state.sourceType !== 'video';
  ui.btnExitSource.hidden = !hasAnySource;
  syncSubjectLockUI();

  ui.liveControlsBar.hidden = !hasLiveSource;
  if (ui.overlayTogglesBar) ui.overlayTogglesBar.hidden = !hasAnySource;
  if (ui.telemetryStrip) ui.telemetryStrip.hidden = !hasAnySource;
  ui.playbackCard.hidden = !hasAnalyzeSource;
  ui.drawingCard.hidden = !hasAnalyzeSource;
  ui.exportCard.hidden = !hasAnalyzeSource;
  ui.btnAutoScan.hidden = state.sourceType !== 'video';

  if (hasLiveSource) {
    ui.sourceTitleText.textContent = `Live Camera (${camera.getFacingMode() === 'user' ? 'Front' : 'Rear'})`;
  } else if (hasAnalyzeSource) {
    ui.sourceTitleText.textContent = state.sourceTitle || 'Loaded Clip';
  }
}

function closeActiveSource({ keepTab = true } = {}) {
  stopLoop();
  if (state.recorder) stopActiveRecording();
  if (camera.isActive()) camera.stop(ui.sourceVideo);
  if (!ui.sourceVideo.paused) ui.sourceVideo.pause();
  ui.sourceVideo.removeAttribute('src');
  ui.sourceVideo.load();
  if (state.videoUrl) {
    URL.revokeObjectURL(state.videoUrl);
    state.videoUrl = null;
  }
  demo.pause();

  state.sourceType = 'none';
  state.sourceTitle = '';
  state.lastLandmarks = null;
  state.lastWorldLandmarks = null;
  state.lastAnalysis = null;
  state.highlightedMetricId = null;
  state.scannedFrames = [];
  if (typeof poseEngine.resetSubjectLock === 'function') {
    poseEngine.resetSubjectLock();
  }
  resetTrailsAndHistory();
  drawing.clear();
  renderSessionSummary(null);
  renderCoachingPanel(null);
  if (poseEngine.isReady()) {
    setEngineStatus('ready', `Ready (${poseEngine.getDelegate()})`);
  }
  syncStageAspect();
  if (keepTab) syncWorkspaceVisibility();
}

/* ---------------- Sport, Theme & Config Sync ---------------- */

function applyTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem('formlab_theme', next);
  } catch (_) {}
  if (ui.themeColorMeta) {
    ui.themeColorMeta.setAttribute('content', next === 'dark' ? '#0C0E11' : '#F2F5F7');
  }
  if (state.lastAnalysis || state.sourceType === 'none') {
    renderCoachingPanel(state.lastAnalysis);
  }
}

function rebuildModeControl() {
  const sport = getActiveSport();
  ui.modeControl.setAttribute('aria-label', `${sport.name} action`);
  ui.modeControl.innerHTML = sport.modes
    .map(
      (m) =>
        `<button type="button" class="seg-btn${m.id === state.mode ? ' is-active' : ''}" data-mode="${escapeHtml(m.id)}">${escapeHtml(m.label)}</button>`
    )
    .join('');
}

function syncSportCopy() {
  const copy = SPORT_UI_COPY[state.sport] || SPORT_UI_COPY.cricket;
  document.documentElement.dataset.sport = state.sport;
  if (ui.brandSubtitle) ui.brandSubtitle.textContent = copy.subtitle;
  if (ui.emptyTitle) ui.emptyTitle.textContent = copy.emptyTitle;
  if (ui.emptyDesc) ui.emptyDesc.textContent = copy.emptyDesc;
  if (ui.playerNameInput) ui.playerNameInput.placeholder = copy.playerPlaceholder;
  if (ui.sessionNoteInput) ui.sessionNoteInput.placeholder = copy.notePlaceholder;

  if (ui.btnDemoPrimary) {
    ui.btnDemoPrimary.dataset.demoId = copy.demoPrimary.id;
    ui.btnDemoPrimary.innerHTML = `${copy.demoPrimary.icon}<span id="demoPrimaryLabel">${escapeHtml(copy.demoPrimary.label)}</span>`;
    ui.demoPrimaryLabel = $('demoPrimaryLabel');
  }
  if (ui.btnDemoSecondary) {
    ui.btnDemoSecondary.dataset.demoId = copy.demoSecondary.id;
    ui.btnDemoSecondary.innerHTML = `${copy.demoSecondary.icon}<span id="demoSecondaryLabel">${escapeHtml(copy.demoSecondary.label)}</span>`;
    ui.demoSecondaryLabel = $('demoSecondaryLabel');
  }

  ui.sportSwitcher.querySelectorAll('[data-sport]').forEach((btn) => {
    const active = btn.dataset.sport === state.sport;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function switchSport(sportId, { closeDemo = true } = {}) {
  const allowed = ['cricket', 'basketball', 'volleyball', 'soccer'];
  const next = allowed.includes(sportId) ? sportId : 'cricket';
  const changed = state.sport !== next;
  const wasStudio3dDemo = closeDemo && changed && state.tab === 'studio3d' && state.sourceType === 'demo';
  if (closeDemo && changed && state.sourceType === 'demo') {
    closeActiveSource({ keepTab: true });
  }
  state.sport = next;
  state.highlightedMetricId = null;
  const sport = getActiveSport(next);
  if (!sport.modes.some((m) => m.id === state.mode)) {
    state.mode = sport.modes[0].id;
    state.subMode = sport.modes[0].subModes[0].id;
  }
  rebuildModeControl();
  syncSportCopy();
  syncConfigButtons();
  if (ui.workspaceView) {
    ui.workspaceView.classList.remove('is-entering');
    void ui.workspaceView.offsetWidth;
    ui.workspaceView.classList.add('is-entering');
  }
  if (wasStudio3dDemo) {
    const copy = SPORT_UI_COPY[next] || SPORT_UI_COPY.cricket;
    loadDemo(copy.demoPrimary.id, { openIn3D: true });
    return;
  }
  reanalyzeCurrentFrame();
}

function updateSubModeOptions() {
  const sport = getActiveSport();
  const modeObj = sport.modes.find((m) => m.id === state.mode) || sport.modes[0];
  ui.subModeSelect.innerHTML = modeObj.subModes
    .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.label)}</option>`)
    .join('');
  if (!modeObj.subModes.some((s) => s.id === state.subMode)) {
    state.subMode = modeObj.subModes[0].id;
  }
  ui.subModeSelect.value = state.subMode;
}

function updateCameraTip() {
  const sport = getActiveSport();
  const angleObj = sport.cameraAngles.find((a) => a.id === state.cameraAngle) || sport.cameraAngles[0];
  ui.cameraTipText.textContent = `${angleObj.label} tip: ${angleObj.tip}`;
}

function updateSetupSummary() {
  if (!ui.setupSummaryText) return;
  const subLabel = getSubModeLabel();
  const handLabel = state.handedness === 'left' ? 'Left' : 'Right';
  const angleLabel = state.cameraAngle === 'front' ? 'Front' : 'Side-On';
  const fmtLabel = state.aspectFormat === 'auto' ? 'Auto' : state.aspectFormat;
  const qualLabel = state.quality === 'full' ? ' · Pro' : '';
  ui.setupSummaryText.textContent = `${subLabel} · ${handLabel} · ${angleLabel} · ${fmtLabel}${qualLabel}`;
}

function updateNavThumb() {
  if (!ui.navTabs || !ui.navThumb) return;
  if (window.innerWidth <= 680) {
    ui.navThumb.style.opacity = '0';
    return;
  }
  const activeTab = ui.navTabs.querySelector('.nav-tab.is-active');
  if (!activeTab) {
    ui.navThumb.style.opacity = '0';
    return;
  }
  const x = activeTab.offsetLeft;
  const w = activeTab.offsetWidth;
  if (w <= 0) {
    ui.navThumb.style.opacity = '0';
    return;
  }
  ui.navThumb.style.width = `${w}px`;
  ui.navThumb.style.transform = `translate3d(${x}px, 0, 0)`;
  ui.navThumb.style.opacity = '1';
}

function initBalanceOrb() {
  const stage = ui.stageCard;
  if (!stage) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const setTilt = (nx, ny) => {
    const wells = stage.querySelectorAll('.balance-orb-well');
    const deg = nx * 13;
    const bx = nx * 15;
    const by = ny * 8;
    const offBalance = Math.abs(deg) > 1.8;
    wells.forEach((well) => {
      well.style.setProperty('--tilt', `${deg.toFixed(1)}deg`);
      well.style.setProperty('--bx', `${bx.toFixed(1)}px`);
      well.style.setProperty('--by', `${by.toFixed(1)}px`);
      well.classList.toggle('is-off-balance', offBalance);
    });
    if (ui.balanceReadout) {
      ui.balanceReadout.textContent =
        Math.abs(deg) < 1.2
          ? '0.0° BALANCED · FORMLAB'
          : `${Math.abs(deg).toFixed(1)}° TILT · FINDING BALANCE`;
    }
  };

  stage.addEventListener('pointermove', (e) => {
    if (state.sourceType !== 'none') return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
    setTilt(nx, ny);
  });

  stage.addEventListener('pointerleave', () => setTilt(0, 0));
}

function syncConfigButtons() {
  rebuildModeControl();
  ui.handednessControl.querySelectorAll('[data-hand]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.hand === state.handedness);
  });
  ui.cameraAngleControl.querySelectorAll('[data-angle]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.angle === state.cameraAngle);
  });
  if (ui.formatControl) {
    ui.formatControl.querySelectorAll('[data-format]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.format === state.aspectFormat);
    });
  }
  updateSubModeOptions();
  updateCameraTip();
  updateSetupSummary();
}

function reanalyzeCurrentFrame() {
  if (state.lastLandmarks) {
    analyzeAndApply(state.lastLandmarks, getCurrentTime(), {
      updatePanelNow: true,
      worldLandmarks: state.lastWorldLandmarks,
    });
    if (state.sourceType === 'demo') {
      buildDemoSummary();
    } else if (state.scannedFrames.length > 0) {
      const sport = getActiveSport();
      const baseOpts = getAnalysisOptions();
      const recalculated = [];
      for (const f of state.scannedFrames) {
        const analysis = sport.analyzeFrame(f.landmarks, {
          ...baseOpts,
          worldLandmarks: f.worldLandmarks || null,
          history: recalculated,
        });
        recalculated.push({
          time: f.time,
          landmarks: f.landmarks,
          worldLandmarks: f.worldLandmarks || null,
          analysis,
        });
      }
      state.scannedFrames = recalculated;
      renderSessionSummary(sport.summarizeSession(recalculated, baseOpts));
    }
  } else {
    renderCurrentFrame();
  }
}

/* ---------------- Demo Mode ---------------- */

function buildDemoSummary() {
  const meta = demo.getMeta();
  const savedTime = demo.currentTime;
  const wasPaused = demo.paused;
  demo.pause();

  const sport = getActiveSport();
  const opts = getAnalysisOptions(null);
  const records = [];
  const step = 1 / 20;
  for (let t = 0; t <= meta.duration; t += step) {
    demo.seek(t);
    const lm = demo.getCurrentLandmarks();
    const analysis = sport.analyzeFrame(lm, { ...opts, history: records });
    records.push({ time: Number(t.toFixed(2)), landmarks: lm, worldLandmarks: null, analysis });
  }

  demo.seek(savedTime);
  if (!wasPaused) demo.play();

  const summary = sport.summarizeSession(records, opts);
  renderSessionSummary(summary);
}

async function loadSampleVideoUrl(url, meta) {
  closeActiveSource({ keepTab: false });
  switchTab('analyze', { keepSource: true });
  if (meta.sport && meta.sport !== state.sport) {
    switchSport(meta.sport, { closeDemo: false });
  }
  state.mode = meta.mode;
  state.subMode = meta.subMode;
  state.handedness = meta.handedness;
  state.cameraAngle = meta.cameraAngle;
  syncConfigButtons();

  ui.sourceVideo.src = url;
  ui.sourceVideo.playbackRate = state.playbackRate;
  ui.sourceVideo.loop = true;
  state.sourceType = 'video';
  state.sourceTitle = `${meta.title} (Real Video)`;
  syncWorkspaceVisibility();

  try {
    await new Promise((resolve, reject) => {
      const onLoaded = () => {
        ui.sourceVideo.removeEventListener('loadeddata', onLoaded);
        ui.sourceVideo.removeEventListener('error', onError);
        resolve();
      };
      const onError = () => {
        ui.sourceVideo.removeEventListener('loadeddata', onLoaded);
        ui.sourceVideo.removeEventListener('error', onError);
        reject(new Error('Could not load sample video.'));
      };
      ui.sourceVideo.addEventListener('loadeddata', onLoaded);
      ui.sourceVideo.addEventListener('error', onError);
      ui.sourceVideo.load();
    });
  } catch (err) {
    showToast(err.message, 'error');
    closeActiveSource();
    return;
  }

  syncStageAspect();
  await ensurePoseEngine();
  await seekVideoTo(0);
  ui.sourceVideo.play().catch(() => {});
  updatePlayPauseUI();
  updateTimelineUI();
  startLoop();
  if (window.scrollY > 120) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  showToast(`Tracking real athlete video: ${meta.title}`, 'success');
}

async function loadDemo(demoId) {
  await loadVideoManifest();
  const realVideoUrl = videoManifest.action?.[demoId];
  if (realVideoUrl) {
    demo.load(demoId);
    const meta = demo.getMeta();
    await loadSampleVideoUrl(realVideoUrl, meta);
    return;
  }
  closeActiveSource({ keepTab: false });
  switchTab('analyze', { keepSource: true });
  setViewMode('2d');

  demo.load(demoId);
  const meta = demo.getMeta();
  if (meta.sport && meta.sport !== state.sport) {
    switchSport(meta.sport, { closeDemo: false });
  }
  state.mode = meta.mode;
  state.subMode = meta.subMode;
  state.handedness = meta.handedness;
  state.cameraAngle = meta.cameraAngle;
  syncConfigButtons();

  state.sourceType = 'demo';
  state.sourceTitle = `${meta.title} (Demo)`;
  setEngineStatus('demo', 'Demo Mode');

  demo.setPlaybackRate(state.playbackRate);
  demo.seek(0);
  syncStageAspect();
  buildDemoSummary();
  demo.play();
  syncWorkspaceVisibility();
  updatePlayPauseUI();
  updateTimelineUI();

  const lm = demo.getCurrentLandmarks();
  analyzeAndApply(lm, 0, { updatePanelNow: true, worldLandmarks: null });
  startLoop();
  if (window.scrollY > 120) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  showToast(`Loaded ${meta.title} — tap any metric to spotlight joints!`, 'success');
}

/* ---------------- Video Upload & Auto-Scan ---------------- */

async function loadVideoFile(file) {
  if (!file) return;
  closeActiveSource({ keepTab: false });
  switchTab('analyze', { keepSource: true });

  state.videoUrl = URL.createObjectURL(file);
  ui.sourceVideo.src = state.videoUrl;
  ui.sourceVideo.playbackRate = state.playbackRate;
  ui.sourceVideo.loop = false;

  state.sourceType = 'video';
  state.sourceTitle = file.name;
  syncWorkspaceVisibility();

  await new Promise((resolve, reject) => {
    const onLoaded = () => {
      ui.sourceVideo.removeEventListener('loadeddata', onLoaded);
      ui.sourceVideo.removeEventListener('error', onError);
      resolve();
    };
    const onError = () => {
      ui.sourceVideo.removeEventListener('loadeddata', onLoaded);
      ui.sourceVideo.removeEventListener('error', onError);
      reject(new Error('Could not decode this video file.'));
    };
    ui.sourceVideo.addEventListener('loadeddata', onLoaded);
    ui.sourceVideo.addEventListener('error', onError);
    ui.sourceVideo.load();
  }).catch((err) => {
    showToast(err.message, 'error');
    closeActiveSource();
  });

  if (state.sourceType !== 'video') return;

  // Auto-adapt stage strictly to 9:16 or 16:9 based on loaded video dimensions
  syncStageAspect();

  await ensurePoseEngine();
  await seekVideoTo(0);
  updatePlayPauseUI();
  updateTimelineUI();
  startLoop();
  const fmt = getResolvedExportFormat();
  showToast(`Video ready (${fmt}) — tap athlete to lock tracking or run Full Auto-Scan.`, 'success');
}

function seekVideoTo(timeSec) {
  return new Promise((resolve) => {
    const dur = getCurrentDuration();
    const clamped = Math.max(0, Math.min(dur || 0, timeSec));

    if (state.sourceType === 'demo') {
      demo.seek(clamped);
      const lm = demo.getCurrentLandmarks();
      analyzeAndApply(lm, clamped, { updatePanelNow: true, worldLandmarks: null });
      updateTimelineUI();
      resolve();
      return;
    }

    if (state.sourceType !== 'video') {
      resolve();
      return;
    }

    const onSeeked = () => {
      ui.sourceVideo.removeEventListener('seeked', onSeeked);
      const cached = findCachedScannedFrame(clamped);
      if (cached) {
        analyzeAndApply(cached.landmarks, clamped, {
          updatePanelNow: true,
          worldLandmarks: cached.worldLandmarks || null,
        });
      } else if (poseEngine.isReady()) {
        const res = poseEngine.detectVideoFrame(ui.sourceVideo, { smooth: false });
        analyzeAndApply(res.landmarks, clamped, {
          updatePanelNow: true,
          worldLandmarks: res.worldLandmarks,
        });
      } else {
        renderCurrentFrame();
      }
      updateTimelineUI();
      resolve();
    };

    if (Math.abs(ui.sourceVideo.currentTime - clamped) < 0.002 && ui.sourceVideo.readyState >= 2) {
      onSeeked();
      return;
    }
    ui.sourceVideo.addEventListener('seeked', onSeeked, { once: true });
    ui.sourceVideo.currentTime = clamped;
  });
}

async function runFullAutoScan() {
  if (state.sourceType !== 'video' || state.isScanning) return;
  const ok = await ensurePoseEngine();
  if (!ok) return;

  const dur = getCurrentDuration();
  if (!dur || dur <= 0) {
    showToast('Video duration unavailable.', 'error');
    return;
  }

  ui.sourceVideo.pause();
  updatePlayPauseUI();
  state.isScanning = true;
  state.scanAborted = false;
  state.scannedFrames = [];
  resetTrailsAndHistory();

  ui.scanOverlay.hidden = false;
  ui.scanFillBar.style.width = '0%';
  ui.scanPctText.textContent = '0%';

  // Sample ~15–20 fps capped at 240 frames so rapid releases & spikes aren't missed
  const maxSamples = 240;
  const step = Math.max(1 / 20, dur / maxSamples);
  const totalSteps = Math.max(1, Math.ceil(dur / step));
  let idx = 0;

  for (let t = 0; t <= dur && !state.scanAborted; t += step) {
    await new Promise((resolve) => {
      const done = () => {
        const res = poseEngine.detectVideoFrame(ui.sourceVideo, { smooth: true });
        if (res.landmarks) {
          const analysis = getActiveSport().analyzeFrame(res.landmarks, {
            ...getAnalysisOptions(res.worldLandmarks),
            history: state.scannedFrames,
          });
          state.scannedFrames.push({
            time: Number(t.toFixed(2)),
            landmarks: res.landmarks,
            worldLandmarks: res.worldLandmarks || null,
            analysis,
          });
          state.lastLandmarks = res.landmarks;
          state.lastWorldLandmarks = res.worldLandmarks || null;
          state.lastAnalysis = analysis;
        }
        renderCurrentFrame();
        resolve();
      };
      if (Math.abs(ui.sourceVideo.currentTime - t) < 0.004 && ui.sourceVideo.readyState >= 2) {
        done();
      } else {
        ui.sourceVideo.addEventListener('seeked', done, { once: true });
        ui.sourceVideo.currentTime = Math.min(t, dur);
      }
    });

    idx += 1;
    const pct = Math.min(100, Math.round((idx / totalSteps) * 100));
    ui.scanFillBar.style.width = `${pct}%`;
    ui.scanPctText.textContent = `${pct}%`;
    ui.scanSubText.textContent = `Analyzed ${state.scannedFrames.length} frames…`;
  }

  ui.scanOverlay.hidden = true;
  state.isScanning = false;

  if (state.scannedFrames.length > 0) {
    const summary = getActiveSport().summarizeSession(state.scannedFrames, getAnalysisOptions());
    renderSessionSummary(summary);
    const jumpTarget = summary.keyFrames?.[0]?.time ?? 0;
    await seekVideoTo(jumpTarget);
    showToast(`Full scan complete (${state.scannedFrames.length} frames analyzed)!`, 'success');
  } else {
    showToast('No player pose was detected in this clip.', 'error');
  }

  startLoop();
}

/* ---------------- Live Camera ---------------- */

async function startLiveCamera(facingMode = 'environment') {
  closeActiveSource({ keepTab: false });
  switchTab('analyze', { keepSource: true });

  const ok = await ensurePoseEngine();
  if (!ok) {
    showToast('Live camera requires AI model access.', 'error');
  }

  try {
    await camera.start(ui.sourceVideo, { facingMode, fps: 60 });
    state.sourceType = 'live';
    state.overlays.mirror = facingMode === 'user';
    syncOverlayButtons();
    syncStageAspect();
    syncWorkspaceVisibility();
    startLoop();
    showToast('Live camera started — step fully into frame.', 'success');
  } catch (err) {
    console.error('Camera start error:', err);
    showToast(err.message || 'Camera permission denied or unavailable.', 'error');
    closeActiveSource();
  }
}

/* ---------------- Recording & Export (Strict 9:16 or 16:9) ---------------- */

function startRecording({ autoStopOnEnd = false } = {}) {
  if (state.recorder) return;
  try {
    const exportFormat = getResolvedExportFormat();
    const { canvas: expCanvas } = ClipExporter.createExportCanvas(exportFormat);
    state.exportCanvas = expCanvas;
    state.exportRenderer = new OverlayRenderer(expCanvas, { isOffscreen: true });

    // Draw initial frame before starting captureStream
    renderCurrentFrame();

    state.recorder = ClipExporter.startCanvasRecording(expCanvas, {
      fps: 30,
      sport: state.sport,
      exportFormat,
    });
    state.clipExportMode = autoStopOnEnd;
    state.recStartMs = Date.now();
    ui.recordingIndicator.hidden = false;
    ui.recordingTimer.textContent = '00:00';

    ui.btnLiveRecord.classList.add('is-recording');
    ui.liveRecordLabel.textContent = 'Stop Recording';
    ui.btnExportClip.classList.add('is-recording');
    ui.exportClipLabel.textContent = 'Stop & Save Clip';

    state.recTimerId = setInterval(() => {
      ui.recordingTimer.textContent = formatTimerMMSS(Date.now() - state.recStartMs);
    }, 250);

    if (autoStopOnEnd) {
      if (state.sourceType === 'demo') {
        demo.seek(0);
        demo.play();
        updatePlayPauseUI();
      } else if (state.sourceType === 'video') {
        ui.sourceVideo.currentTime = 0;
        ui.sourceVideo.play();
        updatePlayPauseUI();
      }
    }
    showToast(`Recording ${exportFormat} annotated clip with stick lines…`);
  } catch (err) {
    state.exportCanvas = null;
    state.exportRenderer = null;
    showToast(err.message || 'Recording is not supported in this browser.', 'error');
  }
}

async function stopActiveRecording() {
  if (!state.recorder) return;
  const active = state.recorder;
  state.recorder = null;
  state.exportCanvas = null;
  state.exportRenderer = null;
  state.clipExportMode = false;

  if (state.recTimerId) {
    clearInterval(state.recTimerId);
    state.recTimerId = null;
  }
  ui.recordingIndicator.hidden = true;
  ui.btnLiveRecord.classList.remove('is-recording');
  ui.liveRecordLabel.textContent = 'Record Live Clip';
  ui.btnExportClip.classList.remove('is-recording');
  ui.exportClipLabel.textContent = 'Record / Export Clip';

  try {
    const { blob, filename } = await active.stop();
    await ClipExporter.shareOrDownload(
      blob,
      filename,
      `FormLab ${getSportName()} Annotated Clip`
    );
    showToast(`Saved ${active.exportFormat} clip (${filename})`, 'success');
  } catch (err) {
    showToast(err.message || 'Could not save recorded clip.', 'error');
  }
}

function handleSaveSnapshot() {
  if (state.sourceType === 'none') {
    showToast('Load a clip, demo, or camera first.', 'error');
    return;
  }
  renderCurrentFrame();
  const exportFormat = getResolvedExportFormat();
  const analysisPayload = state.lastAnalysis
    ? { ...state.lastAnalysis, score: state.lastAnalysis.overallScore }
    : null;
  const activeCanvas = state.viewMode === '3d' && ui.stage3DCanvas ? ui.stage3DCanvas : ui.stageCanvas;
  const result = ClipExporter.exportSnapshotPNG(activeCanvas, analysisPayload, {
    sport: state.sport,
    sportName: getSportName(),
    title: `FormLab ${getSportName()} Biomechanics`,
    mode: state.mode,
    subMode: getSubModeLabel(),
    phase: state.lastAnalysis?.phase || '',
    score: state.lastAnalysis?.overallScore,
    overallStatus: state.lastAnalysis?.overallStatus,
    exportFormat,
    fitMode: state.aspectFormat === 'auto' ? 'contain' : 'cover',
    autoDownload: true,
  });
  showToast(`Saved ${result.format} snapshot (${result.filename})`, 'success');
}

/* ---------------- Saved Sessions ---------------- */

async function refreshSessionsUI() {
  const sessions = await store.list();
  ui.sessionsCountBadge.textContent = String(sessions.length);
  ui.sessionsCountBadge.hidden = sessions.length === 0;
  ui.sessionsEmptyState.hidden = sessions.length > 0;

  if (sessions.length === 0) {
    ui.sessionsGrid.innerHTML = '';
    return;
  }

  ui.sessionsGrid.innerHTML = sessions
    .map((s, idx) => {
      const score = Math.round(s.score ?? 0);
      const status = s.overallStatus || (score >= 80 ? 'good' : score >= 60 ? 'watch' : 'fix');
      const dateStr = s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '';
      const fixes = Array.isArray(s.summary?.topFixes) ? s.summary.topFixes : [];
      return `
        <article class="session-card" style="--i:${idx}" data-session-id="${escapeHtml(s.id)}">
          <div class="session-thumb-wrap">
            ${s.thumbnailDataUrl ? `<img class="session-thumb" src="${s.thumbnailDataUrl}" alt="${escapeHtml(s.title || 'Session snapshot')}">` : ''}
            <span class="session-score-badge status-${escapeHtml(status)}">${score}/100</span>
          </div>
          <div class="session-body">
            <div class="session-title-row">
              <h3 class="session-name">${escapeHtml(s.playerName || s.title || `${getSportName(s.sport || 'cricket')} Session`)}</h3>
              <span class="session-date">${escapeHtml(dateStr)}</span>
            </div>
            <div class="session-tags">
              <span class="session-tag">${escapeHtml(getSportName(s.sport || 'cricket'))}</span>
              <span class="session-tag">${escapeHtml(getModeLabel(s.sport || 'cricket', s.mode))}</span>
              <span class="session-tag">${escapeHtml(s.subMode || '')}</span>
              <span class="session-tag">${escapeHtml(s.handedness === 'left' ? 'Left-Handed' : 'Right-Handed')}</span>
              <span class="session-tag">${escapeHtml(s.cameraAngle === 'front' ? 'Front-On' : 'Side-On')}</span>
            </div>
            ${s.note ? `<p class="session-note">${escapeHtml(s.note)}</p>` : ''}
            ${
              fixes.length > 0
                ? `<details class="session-details">
                    <summary>Priority Fixes (${fixes.length})</summary>
                    <ul class="session-details-list">
                      ${fixes.map((f) => `<li><strong>${escapeHtml(f.name)}:</strong> ${escapeHtml(f.fix || f.summary || '')}</li>`).join('')}
                    </ul>
                  </details>`
                : ''
            }
            <div class="session-card-actions">
              <button type="button" class="mini-text-btn" data-copy-session="${escapeHtml(s.id)}">Copy Report</button>
              <button type="button" class="mini-text-btn" data-delete-session="${escapeHtml(s.id)}">Delete</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function buildTextReport({ playerName = '', sport = state.sport, mode, subMode, handedness, cameraAngle, summary, analysis, note = '' }) {
  const sportLabel = getSportName(sport);
  const modeLabel = getModeLabel(sport, mode);
  const lines = [
    `FormLab ${sportLabel} Biomechanics Report`,
    `Date: ${new Date().toLocaleDateString()}`,
    playerName ? `Player: ${playerName}` : null,
    `Action: ${modeLabel} (${subMode}) · ${handedness === 'left' ? 'Left-Handed' : 'Right-Handed'} · ${cameraAngle === 'front' ? 'Front/Back-On' : 'Side-On'}`,
    `Overall Score: ${Math.round(summary?.overallScore ?? analysis?.overallScore ?? 0)}/100`,
    note ? `Coach Note: ${note}` : null,
    '',
  ].filter((l) => l !== null);

  if (summary?.topFixes?.length) {
    lines.push('TOP PRIORITY FIXES:');
    for (const f of summary.topFixes) {
      lines.push(`- ${f.name} (${f.worstValue ?? ''}, target ${f.targetText ?? ''}): ${f.fix || f.summary}`);
      if (f.drill) lines.push(`  Drill: ${f.drill}`);
    }
    lines.push('');
  } else if (analysis?.metrics?.length) {
    lines.push('MEASURED JOINTS & ANGLES:');
    for (const m of analysis.metrics) {
      lines.push(`- ${m.name}: ${m.displayValue} (Target ${m.targetText}) [${m.status.toUpperCase()}] — ${m.fix || m.summary}`);
    }
    lines.push('');
  }

  if (summary?.strengths?.length) {
    lines.push('STRENGTHS:');
    for (const s of summary.strengths) {
      lines.push(`- ${s.name} (${s.displayValue}): ${s.summary}`);
    }
  }
  return lines.join('\n').trim();
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg, 'success');
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(successMsg, 'success');
  }
}

/* ---------------- Form Guides & Pro Archetypes ---------------- */

let activeGuideSport = 'cricket';
let userPickedGuideSport = false;
let activeGuidePhaseIdx = 0;
let guideSeqTimer = null;

function stopGuideSequence() {
  if (guideSeqTimer) {
    clearInterval(guideSeqTimer);
    guideSeqTimer = null;
  }
  const playBtn = $('btnPlayGuideSequence');
  if (playBtn) {
    playBtn.classList.remove('is-playing');
    const lbl = playBtn.querySelector('.seq-btn-label');
    if (lbl) lbl.textContent = 'Play Sequence';
  }
}

function setActiveGuidePhase(idx) {
  const guide = SPORT_GUIDES[activeGuideSport];
  const phases = Array.isArray(guide?.phases) ? guide.phases : [];
  if (!phases.length || !ui.guidesContent) return;
  activeGuidePhaseIdx = ((idx % phases.length) + phases.length) % phases.length;
  const phase = phases[activeGuidePhaseIdx];

  ui.guidesContent.querySelectorAll('[data-guide-phase]').forEach((el) => {
    const isMatch = Number(el.dataset.guidePhase) === activeGuidePhaseIdx;
    el.classList.toggle('is-active', isMatch);
    if (el.hasAttribute('aria-pressed')) {
      el.setAttribute('aria-pressed', String(isMatch));
    }
  });

  const focusCue = $('phaseFocusCue');
  const focusMistake = $('phaseFocusMistake');
  const focusDrill = $('phaseFocusDrill');
  if (focusCue) focusCue.textContent = phase.cue;
  if (focusMistake) focusMistake.textContent = phase.mistake;
  if (focusDrill) focusDrill.textContent = phase.drill;
}

function toggleGuideSequence() {
  const guide = SPORT_GUIDES[activeGuideSport];
  const phases = Array.isArray(guide?.phases) ? guide.phases : [];
  if (!phases.length) return;

  if (guideSeqTimer) {
    stopGuideSequence();
    return;
  }
  const playBtn = $('btnPlayGuideSequence');
  if (playBtn) {
    playBtn.classList.add('is-playing');
    const lbl = playBtn.querySelector('.seq-btn-label');
    if (lbl) lbl.textContent = 'Pause Sequence';
  }
  setActiveGuidePhase((activeGuidePhaseIdx + 1) % phases.length);
  guideSeqTimer = setInterval(() => {
    setActiveGuidePhase((activeGuidePhaseIdx + 1) % phases.length);
  }, 1900);
}

function renderFormGuides(sportId = activeGuideSport) {
  if (!ui.guidesContent) return;
  const prevSport = activeGuideSport;
  activeGuideSport = SPORT_GUIDES[sportId] ? sportId : 'cricket';
  if (prevSport !== activeGuideSport) {
    stopGuideSequence();
    activeGuidePhaseIdx = 0;
  }
  const guide = SPORT_GUIDES[activeGuideSport];
  const phases = Array.isArray(guide.phases) ? guide.phases : [];
  const faults = Array.isArray(guide.faultComparisons) ? guide.faultComparisons : [];
  if (activeGuidePhaseIdx >= phases.length) activeGuidePhaseIdx = 0;
  const activePhase = phases[activeGuidePhaseIdx] || null;

  if (ui.guidesSportPills) {
    ui.guidesSportPills.querySelectorAll('[data-guide-sport]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.guideSport === activeGuideSport);
    });
  }

  const sequenceHtml = phases.length
    ? `
    <article class="guide-sequence-card">
      <div class="guide-sequence-header">
        <div>
          <span class="guide-kicker">REAL-ATHLETE 4-PHASE SEQUENCE</span>
          <h3 class="guide-headline">${escapeHtml(guide.name)} Form Breakdown</h3>
          <p class="guide-subhead">Tap any phase or press <strong>Play Sequence</strong> to step through how a real athlete loads, coils, strikes, and recovers.</p>
        </div>
        <button type="button" class="guide-seq-play-btn" id="btnPlayGuideSequence">
          <svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M4.2 2.8L13 8L4.2 13.2V2.8Z"/></svg>
          <span class="seq-btn-label">Play Sequence</span>
        </button>
      </div>

      <div class="phase-step-strip" role="group" aria-label="Sequence phases">
        ${phases
          .map(
            (ph, i) => `
            <button type="button" class="phase-strip-pill${i === activeGuidePhaseIdx ? ' is-active' : ''}" data-guide-phase="${i}" aria-pressed="${i === activeGuidePhaseIdx}">
              <span class="phase-pill-num">${escapeHtml(ph.num)}</span>
              <span>${escapeHtml(ph.phaseName)}</span>
            </button>`
          )
          .join('')}
      </div>

      <div class="phase-visual-grid">
        ${phases
          .map(
            (ph, i) => `
            <button type="button" class="phase-visual-card${i === activeGuidePhaseIdx ? ' is-active' : ''}" data-guide-phase="${i}" aria-pressed="${i === activeGuidePhaseIdx}">
              <div class="phase-photo-stage">${ph.mediaHtml || ''}</div>
              <div class="phase-card-meta">
                <span class="phase-badge-num">Phase ${escapeHtml(ph.num)}</span>
                <span class="phase-target-chip">${escapeHtml(ph.target)}</span>
              </div>
              <h4 class="phase-card-title">${escapeHtml(ph.title)}</h4>
              <p class="phase-card-cue">${escapeHtml(ph.cue)}</p>
            </button>`
          )
          .join('')}
      </div>

      ${
        activePhase
          ? `
          <div class="phase-focus-bar" aria-live="polite">
            <div class="phase-focus-item">
              <span class="phase-focus-label">Coaching Cue</span>
              <p class="phase-focus-text" id="phaseFocusCue">${escapeHtml(activePhase.cue)}</p>
            </div>
            <div class="phase-focus-item">
              <span class="phase-focus-label is-fix">Common Fault</span>
              <p class="phase-focus-text" id="phaseFocusMistake">${escapeHtml(activePhase.mistake)}</p>
            </div>
            <div class="phase-focus-item">
              <span class="phase-focus-label">Quick Drill</span>
              <p class="phase-focus-text" id="phaseFocusDrill">${escapeHtml(activePhase.drill)}</p>
            </div>
          </div>`
          : ''
      }
    </article>`
    : '';

  const checkpoints = Array.isArray(guide.checkpoints) ? guide.checkpoints : [];
  const checkpointsHtml = checkpoints.length
    ? `
    <h3 class="guide-section-title">Key Checkpoints: Good Form vs. Common Fault</h3>
    <div class="checkpoints-grid">
      ${checkpoints
        .map(
          (cp) => `
          <article class="checkpoint-card">
            <h4 class="fault-compare-title">${escapeHtml(cp.title)}</h4>
            <div class="checkpoint-row is-good">
              <span class="cp-badge">✓ Good</span>
              <p>${escapeHtml(cp.goodText)}</p>
            </div>
            <div class="checkpoint-row is-fault">
              <span class="cp-badge">✕ Fault</span>
              <p>${escapeHtml(cp.faultText)}</p>
            </div>
            <p class="fault-fix-cue">${escapeHtml(cp.fixCue)}</p>
          </article>`
        )
        .join('')}
    </div>`
    : '';

  const table = guide.comparisonTable;
  const tableHtml =
    table && Array.isArray(table.headers) && Array.isArray(table.rows)
      ? `
    <article class="comparison-table-card">
      <div class="comparison-table-header">
        <h3 class="guide-section-title" style="margin:0;">Measured Athlete Comparison (${escapeHtml(guide.name)})</h3>
        <span class="panel-subtitle">${escapeHtml(table.caption || '')}</span>
      </div>
      <div class="comparison-table-wrap">
        <table class="comparison-table">
          <thead>
            <tr>${table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${table.rows
              .map(
                (row) => `<tr>${row.map((cell, ci) => `<td${ci === 0 ? ' class="is-athlete-name"' : ''}>${escapeHtml(cell)}</td>`).join('')}</tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </article>`
      : '';

  ui.guidesContent.innerHTML = `
    ${sequenceHtml}

    ${checkpointsHtml}

    ${tableHtml}

    <article class="guide-blueprint-card">
      <div>
        <span class="guide-kicker">${escapeHtml(guide.kicker)}</span>
        <h3 class="guide-headline">${escapeHtml(guide.headline)}</h3>
        <p class="guide-subhead">${escapeHtml(guide.subhead)}</p>
      </div>
      <div class="guide-diagram-stage">${guide.diagramSvg}</div>
    </article>

    <h3 class="guide-section-title">Individual Athlete Profiles (${escapeHtml(guide.name)})</h3>
    <div class="archetypes-grid">
      ${guide.archetypes
        .map(
          (p, i) => `
          <article class="archetype-card" style="--i:${i}">
            <div>
              <span class="archetype-tag">${escapeHtml(p.tag)}</span>
              <h4 class="archetype-name">${escapeHtml(p.name)}</h4>
              <span class="archetype-style">${escapeHtml(p.style)}</span>
            </div>
            <div class="archetype-metrics">
              ${p.metrics.map((m) => `<span class="archetype-chip">${escapeHtml(m)}</span>`).join('')}
            </div>
            <p class="archetype-copy">${escapeHtml(p.summary)}</p>
            <p class="archetype-copy"><strong>Best for:</strong> ${escapeHtml(p.bestFor)}</p>
            <p class="archetype-copy"><strong>Coaching cue:</strong> ${escapeHtml(p.cue)}</p>
            <div class="metric-drill-box"><strong>Drill:</strong> ${escapeHtml(p.drill)}</div>
            <button type="button" class="action-btn btn-primary-soft archetype-demo-btn" data-launch-demo="${escapeHtml(p.demoId)}">Watch in Analyze</button>
          </article>`
        )
        .join('')}
    </div>
  `;
}

/* ---------------- Tab & Overlay UI Helpers ---------------- */

function switchTab(tab, { keepSource = false } = {}) {
  const validTab = ['analyze', 'studio3d', 'guides', 'sessions'].includes(tab) ? tab : 'analyze';
  if (validTab !== 'guides') {
    stopGuideSequence();
  }
  if (validTab !== 'studio3d') {
    studio3d?.stopAuto();
  }
  state.tab = validTab;
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const active = btn.dataset.tab === validTab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  updateNavThumb();
  syncWorkspaceVisibility();
  if (validTab === 'sessions') refreshSessionsUI();
  if (validTab === 'guides') renderFormGuides(userPickedGuideSport ? activeGuideSport : state.sport);
  if (validTab === 'studio3d' && studio3d && !userPickedStudioSport) {
    studio3d.setSport(state.sport);
  }
}

function syncOverlayButtons() {
  document.querySelectorAll('[data-overlay]').forEach((btn) => {
    const key = btn.dataset.overlay;
    const on = Boolean(state.overlays[key]);
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

/* ---------------- Event Listeners ---------------- */

function bindEvents() {
  // Sport switcher
  ui.sportSwitcher.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sport]');
    if (!btn) return;
    if (btn.dataset.sport === state.sport) return;
    switchSport(btn.dataset.sport);
    showToast(`Switched to ${getSportName()} Biomechanics`);
  });

  // Theme toggle
  if (ui.btnThemeToggle) {
    ui.btnThemeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  // Primary tabs
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Collapsible Setup Drawer
  if (ui.btnToggleSetup && ui.studioSetupDrawer) {
    ui.btnToggleSetup.addEventListener('click', () => {
      const willOpen = ui.studioSetupDrawer.hidden;
      ui.studioSetupDrawer.hidden = !willOpen;
      ui.btnToggleSetup.setAttribute('aria-expanded', String(willOpen));
    });
  }

  // Form Guides sport filter, phase sequence & live demo launcher
  if (ui.guidesSportPills) {
    ui.guidesSportPills.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-guide-sport]');
      if (!btn) return;
      userPickedGuideSport = true;
      renderFormGuides(btn.dataset.guideSport);
    });
  }
  if (ui.guidesContent) {
    ui.guidesContent.addEventListener('click', (e) => {
      const playSeqBtn = e.target.closest('#btnPlayGuideSequence');
      if (playSeqBtn) {
        toggleGuideSequence();
        return;
      }
      const phaseBtn = e.target.closest('[data-guide-phase]');
      if (phaseBtn) {
        stopGuideSequence();
        setActiveGuidePhase(Number(phaseBtn.dataset.guidePhase));
        return;
      }
      const btn = e.target.closest('[data-launch-demo]');
      if (!btn) return;
      loadDemo(btn.dataset.launchDemo);
    });
  }

  // 2D Video / 3D Orbit view toggle inside stage
  if (ui.viewModeControl) {
    ui.viewModeControl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view-mode]');
      if (!btn) return;
      setViewMode(btn.dataset.viewMode);
      if (btn.dataset.viewMode === '3d') {
        showToast('3D Orbit active — drag anywhere to rotate 360° or tap camera presets');
      }
    });
  }

  // 3D Orbit camera preset pills & Auto-Spin
  if (ui.orbitControlsBar) {
    ui.orbitControlsBar.addEventListener('click', (e) => {
      const spinBtn = e.target.closest('[data-orbit-spin]');
      if (spinBtn && viewer3D) {
        viewer3D.toggleAutoOrbit();
        renderCurrentFrame();
        return;
      }
      const presetBtn = e.target.closest('[data-orbit-preset]');
      if (presetBtn && viewer3D) {
        viewer3D.setPreset(presetBtn.dataset.orbitPreset);
        renderCurrentFrame();
      }
    });
  }

  // Model quality toggle
  document.querySelectorAll('[data-quality]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const q = btn.dataset.quality;
      if (q === state.quality) return;
      state.quality = q;
      document.querySelectorAll('[data-quality]').forEach((b) => b.classList.toggle('is-active', b.dataset.quality === q));
      updateSetupSummary();
      if (state.sourceType !== 'demo') {
        await ensurePoseEngine();
      }
    });
  });

  // Configuration controls
  ui.modeControl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mode]');
    if (!btn) return;
    state.mode = btn.dataset.mode;
    state.highlightedMetricId = null;
    syncConfigButtons();
    reanalyzeCurrentFrame();
  });

  ui.subModeSelect.addEventListener('change', () => {
    state.subMode = ui.subModeSelect.value;
    updateSetupSummary();
    reanalyzeCurrentFrame();
  });

  ui.handednessControl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-hand]');
    if (!btn) return;
    state.handedness = btn.dataset.hand;
    syncConfigButtons();
    reanalyzeCurrentFrame();
  });

  ui.cameraAngleControl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-angle]');
    if (!btn) return;
    state.cameraAngle = btn.dataset.angle;
    syncConfigButtons();
    reanalyzeCurrentFrame();
  });

  // Strict 9:16 / 16:9 / Auto Format control
  if (ui.formatControl) {
    ui.formatControl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-format]');
      if (!btn) return;
      state.aspectFormat = btn.dataset.format;
      syncStageAspect();
      updateSetupSummary();
      const fmt = getResolvedExportFormat();
      showToast(`Stage & export format: ${state.aspectFormat === 'auto' ? `Auto (${fmt})` : fmt}`);
    });
  }

  // Tap on stage canvas when cursor tool is active to lock athlete tracking
  ui.stageCanvas.addEventListener('click', (e) => {
    if (drawing.tool !== 'none') return;
    if (state.sourceType !== 'video' && state.sourceType !== 'live') return;
    if (typeof poseEngine.lockSubjectAt !== 'function') return;

    const pt = renderer.screenToNormalized(e.clientX, e.clientY);
    poseEngine.lockSubjectAt(pt.x, pt.y);
    syncSubjectLockUI();
    renderCurrentFrame();
    showToast('Athlete locked — tracking stays on this player', 'success');
  });

  if (ui.btnResetSubjectLock) {
    ui.btnResetSubjectLock.addEventListener('click', () => {
      if (typeof poseEngine.resetSubjectLock === 'function') {
        poseEngine.resetSubjectLock();
      }
      syncSubjectLockUI();
      renderCurrentFrame();
      showToast('Athlete lock cleared — auto-tracking primary player');
    });
  }

  // Empty state & Live start buttons
  ui.btnUploadVideo.addEventListener('click', () => ui.videoFileInput.click());
  ui.btnReplaceVideo.addEventListener('click', () => ui.videoFileInput.click());
  ui.videoFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) loadVideoFile(file);
    ui.videoFileInput.value = '';
  });

  ui.btnLaunchLive.addEventListener('click', () => startLiveCamera('environment'));
  ui.btnDemoPrimary.addEventListener('click', () => {
    const id = ui.btnDemoPrimary.dataset.demoId || 'bowling-demo';
    loadDemo(id);
  });
  ui.btnDemoSecondary.addEventListener('click', () => {
    const id = ui.btnDemoSecondary.dataset.demoId || 'batting-demo';
    loadDemo(id);
  });
  ui.btnExitSource.addEventListener('click', () => closeActiveSource());

  // Live controls
  ui.btnStopCamera.addEventListener('click', () => closeActiveSource());
  ui.btnFlipCamera.addEventListener('click', async () => {
    try {
      await camera.flip(ui.sourceVideo);
      state.overlays.mirror = camera.getFacingMode() === 'user';
      syncOverlayButtons();
      syncStageAspect();
      syncWorkspaceVisibility();
    } catch (err) {
      showToast('Could not flip camera on this device.', 'error');
    }
  });
  ui.btnLiveRecord.addEventListener('click', () => {
    if (state.recorder) stopActiveRecording();
    else startRecording({ autoStopOnEnd: false });
  });
  ui.btnLiveSnapshot.addEventListener('click', handleSaveSnapshot);

  // Overlay toggles
  document.querySelectorAll('[data-overlay]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.overlay;
      state.overlays[key] = !state.overlays[key];
      syncOverlayButtons();
      renderCurrentFrame();
    });
  });

  // Video playback & timeline
  ui.btnPlayPause.addEventListener('click', () => {
    if (state.sourceType === 'demo') {
      if (demo.paused) demo.play();
      else demo.pause();
      updatePlayPauseUI();
    } else if (state.sourceType === 'video') {
      if (ui.sourceVideo.paused) {
        if (ui.sourceVideo.ended) ui.sourceVideo.currentTime = 0;
        ui.sourceVideo.play();
      } else {
        ui.sourceVideo.pause();
      }
      updatePlayPauseUI();
    }
  });

  ui.sourceVideo.addEventListener('ended', () => {
    updatePlayPauseUI();
    if (state.clipExportMode && state.recorder) {
      stopActiveRecording();
    }
  });

  ui.btnStepBack.addEventListener('click', () => {
    if (state.sourceType === 'demo') {
      demo.pause();
      demo.stepFrame(-1);
      updatePlayPauseUI();
      analyzeAndApply(demo.getCurrentLandmarks(), demo.currentTime, {
        updatePanelNow: true,
        worldLandmarks: null,
      });
      updateTimelineUI();
    } else if (state.sourceType === 'video') {
      ui.sourceVideo.pause();
      updatePlayPauseUI();
      seekVideoTo(ui.sourceVideo.currentTime - FRAME_STEP_SEC);
    }
  });

  ui.btnStepForward.addEventListener('click', () => {
    if (state.sourceType === 'demo') {
      demo.pause();
      demo.stepFrame(1);
      updatePlayPauseUI();
      analyzeAndApply(demo.getCurrentLandmarks(), demo.currentTime, {
        updatePanelNow: true,
        worldLandmarks: null,
      });
      updateTimelineUI();
    } else if (state.sourceType === 'video') {
      ui.sourceVideo.pause();
      updatePlayPauseUI();
      seekVideoTo(ui.sourceVideo.currentTime + FRAME_STEP_SEC);
    }
  });

  ui.speedPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-rate]');
    if (!btn) return;
    state.playbackRate = Number(btn.dataset.rate) || 1;
    ui.speedPills.querySelectorAll('[data-rate]').forEach((b) => b.classList.toggle('is-active', b === btn));
    demo.setPlaybackRate(state.playbackRate);
    ui.sourceVideo.playbackRate = state.playbackRate;
  });

  ui.timelineScrubber.addEventListener('input', () => {
    state.isScrubbing = true;
    const dur = getCurrentDuration();
    const target = (Number(ui.timelineScrubber.value) / 1000) * dur;
    if (state.sourceType === 'demo') demo.pause();
    else if (state.sourceType === 'video') ui.sourceVideo.pause();
    updatePlayPauseUI();
    seekVideoTo(target);
  });

  ui.timelineScrubber.addEventListener('change', () => {
    state.isScrubbing = false;
  });

  // Jump to key moments (both timeline markers and summary chips)
  document.addEventListener('click', (e) => {
    const jumpBtn = e.target.closest('[data-jump-time]');
    if (!jumpBtn) return;
    const t = Number(jumpBtn.dataset.jumpTime);
    if (!Number.isFinite(t)) return;
    if (state.sourceType === 'demo') demo.pause();
    else if (state.sourceType === 'video') ui.sourceVideo.pause();
    updatePlayPauseUI();
    seekVideoTo(t);
  });

  ui.btnAutoScan.addEventListener('click', runFullAutoScan);
  ui.btnCancelScan.addEventListener('click', () => {
    state.scanAborted = true;
  });

  // Drawing tools
  ui.drawingTools.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tool]');
    if (!btn) return;
    const tool = btn.dataset.tool;
    drawing.setTool(tool);
    ui.drawingTools.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('is-active', b === btn));
    ui.stageCanvas.classList.toggle('tool-active', tool !== 'none');
    ui.drawingHint.hidden = tool !== 'angle';
  });

  ui.colorSwatches.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-color]');
    if (!btn) return;
    drawing.setColor(btn.dataset.color);
    ui.colorSwatches.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('is-active', b === btn));
  });

  ui.btnDrawUndo.addEventListener('click', () => {
    drawing.undo();
    renderCurrentFrame();
  });
  ui.btnDrawClear.addEventListener('click', () => {
    drawing.clear();
    renderCurrentFrame();
  });

  // Export & Save Session
  ui.btnSaveSnapshot.addEventListener('click', handleSaveSnapshot);
  ui.btnExportClip.addEventListener('click', () => {
    if (state.recorder) stopActiveRecording();
    else startRecording({ autoStopOnEnd: true });
  });

  ui.btnOpenSaveSession.addEventListener('click', () => {
    ui.savePreviewMode.textContent = `${getSportName()} · ${getModeLabel()} (${getSubModeLabel()})`;
    const sc = state.sessionSummary?.overallScore ?? state.lastAnalysis?.overallScore;
    ui.savePreviewScore.textContent = sc != null ? `Score: ${Math.round(sc)}/100` : 'Score: —';
    ui.saveSessionModal.hidden = false;
    ui.playerNameInput.focus();
  });

  const closeModal = () => {
    ui.saveSessionModal.hidden = true;
  };
  ui.btnCloseSaveModal.addEventListener('click', closeModal);
  ui.btnCancelSaveModal.addEventListener('click', closeModal);
  ui.saveSessionModal.addEventListener('click', (e) => {
    if (e.target === ui.saveSessionModal) closeModal();
  });

  ui.saveSessionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    renderCurrentFrame();
    const thumb = ui.stageCanvas.toDataURL('image/jpeg', 0.72);
    const score = state.sessionSummary?.overallScore ?? state.lastAnalysis?.overallScore ?? 0;
    const status =
      state.sessionSummary?.overallStatus ??
      state.lastAnalysis?.overallStatus ??
      (score >= 80 ? 'good' : score >= 60 ? 'watch' : 'fix');

    await store.save({
      title: state.sourceTitle || `${getSportName()} ${getModeLabel()} Analysis`,
      playerName: ui.playerNameInput.value.trim(),
      note: ui.sessionNoteInput.value.trim(),
      sport: state.sport,
      mode: state.mode,
      subMode: getSubModeLabel(),
      handedness: state.handedness,
      cameraAngle: state.cameraAngle,
      score: Math.round(score),
      overallStatus: status,
      thumbnailDataUrl: thumb,
      summary: state.sessionSummary || {
        overallScore: Math.round(score),
        overallStatus: status,
        topFixes: (state.lastAnalysis?.metrics || [])
          .filter((m) => m.status === 'fix' || m.status === 'watch')
          .map((m) => ({
            name: m.name,
            worstValue: m.displayValue,
            targetText: m.targetText,
            fix: m.fix,
            summary: m.summary,
            drill: m.drill,
          })),
      },
    });

    ui.playerNameInput.value = '';
    ui.sessionNoteInput.value = '';
    closeModal();
    await refreshSessionsUI();
    showToast('Session saved privately to this device!', 'success');
  });

  // Expand/collapse metric cards AND toggle Spotlight/Focus Fix mode
  ui.metricsList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-toggle-metric]');
    if (!btn) return;
    const id = btn.dataset.toggleMetric;
    const item = btn.closest('.metric-item');
    const body = item?.querySelector('.metric-body');
    if (!item || !body) return;
    const willOpen = body.hidden;
    body.hidden = !willOpen;
    item.classList.toggle('is-open', willOpen);
    btn.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      state.openMetricIds.add(id);
      state.openMetricIds.delete(`closed:${id}`);
    } else {
      state.openMetricIds.delete(id);
      state.openMetricIds.add(`closed:${id}`);
    }

    // Toggle Spotlight focus on skeleton
    state.highlightedMetricId = state.highlightedMetricId === id ? null : id;
    renderCoachingPanel(state.lastAnalysis);
    renderCurrentFrame();
  });

  if (ui.btnClearFocus) {
    ui.btnClearFocus.addEventListener('click', () => {
      state.highlightedMetricId = null;
      renderCoachingPanel(state.lastAnalysis);
      renderCurrentFrame();
    });
  }

  // Click on Top Priority Fixes item to spotlight that metric
  if (ui.topFixesList) {
    ui.topFixesList.addEventListener('click', (e) => {
      const li = e.target.closest('[data-focus-metric]');
      const id = li?.dataset.focusMetric;
      if (!id) return;
      state.highlightedMetricId = state.highlightedMetricId === id ? null : id;
      renderCoachingPanel(state.lastAnalysis);
      renderCurrentFrame();
    });
  }

  // Copy full report
  ui.btnCopyReport.addEventListener('click', () => {
    const text = buildTextReport({
      sport: state.sport,
      mode: state.mode,
      subMode: getSubModeLabel(),
      handedness: state.handedness,
      cameraAngle: state.cameraAngle,
      summary: state.sessionSummary,
      analysis: state.lastAnalysis,
    });
    copyText(text, 'Coaching report copied to clipboard!');
  });

  // Saved Sessions actions
  ui.btnNewAnalysisFromSessions.addEventListener('click', () => switchTab('analyze'));
  ui.btnGoAnalyze.addEventListener('click', () => switchTab('analyze'));
  ui.sessionsGrid.addEventListener('click', async (e) => {
    const delBtn = e.target.closest('[data-delete-session]');
    if (delBtn) {
      await store.remove(delBtn.dataset.deleteSession);
      await refreshSessionsUI();
      showToast('Session deleted.');
      return;
    }
    const copyBtn = e.target.closest('[data-copy-session]');
    if (copyBtn) {
      const sessions = await store.list();
      const s = sessions.find((item) => item.id === copyBtn.dataset.copySession);
      if (s) {
        const text = buildTextReport({
          playerName: s.playerName,
          sport: s.sport || 'cricket',
          mode: s.mode,
          subMode: s.subMode,
          handedness: s.handedness,
          cameraAngle: s.cameraAngle,
          summary: s.summary,
          note: s.note,
        });
        copyText(text, 'Session report copied!');
      }
    }
  });

  // Desktop keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (state.sourceType !== 'video' && state.sourceType !== 'demo') return;
    if (e.code === 'Space') {
      e.preventDefault();
      ui.btnPlayPause.click();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      ui.btnStepBack.click();
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      ui.btnStepForward.click();
    }
  });

  window.addEventListener('resize', () => {
    renderCurrentFrame();
    updateNavThumb();
  });
}

/* ---------------- Boot ---------------- */

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

async function init() {
  drawing.setColor('#5CE1C6');
  syncSportCopy();
  syncConfigButtons();
  syncOverlayButtons();
  syncStageAspect();
  syncWorkspaceVisibility();
  bindEvents();
  initBalanceOrb();
  loadVideoManifest();
  requestAnimationFrame(() => updateNavThumb());
  registerServiceWorker();
  renderCurrentFrame();
  await refreshSessionsUI();

  // Warm up MediaPipe Pose in background so Live & Video modes start instantly
  ensurePoseEngine();
}

init();
