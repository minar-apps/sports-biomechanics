/**
 * FormLab v4.1 — Real-Person Frozen 360° Studio
 * Zero stick/mannequin models.
 * - When a real frozen 360° bullet-time MP4 is present in assets/videos/manifest.json
 *   (orbit360.<sport>), dragging left/right smoothly scrubs 0°–360° around the real frozen athlete.
 * - Otherwise displays verified real-athlete angle photographs (Front / 3/4 / Side)
 *   with toggleable biomechanics alignment overlays and angle-specific coaching cues.
 */

export const STUDIO_3D_POSES = {
  basketball: {
    id: 'basketball',
    sport: 'Basketball',
    title: 'Jump Shot Release (Frozen Apex)',
    subtitle:
      'Real shooter frozen at peak release — inspect verified front, 3/4, and side angles (full smooth 360° orbit activates automatically once the frozen orbit MP4 is added).',
    athleteTag: 'Peak Jump Shot Release Reference',
    angles: [
      {
        deg: 0,
        label: 'Front (0°)',
        shortLabel: 'Front',
        src: './assets/studio3d/basketball-0.jpg',
        focus: 'Elbow Stack & Squareness',
        cue: 'Check that the shooting wrist, elbow, and hip sit in one clean vertical plane directly beneath the ball.',
        metrics: ['≤10° Elbow Flare', 'Shoulders Level', 'Feet Shoulder-Width'],
        overlaySvg: `
          <line x1="336" y1="68" x2="336" y2="420" stroke="#5CE1C6" stroke-width="2" stroke-dasharray="6 5" opacity="0.82"/>
          <circle cx="336" cy="144" r="10" fill="none" stroke="#F5B942" stroke-width="2.2"/>
          <rect x="358" y="128" rx="7" width="146" height="30" fill="rgba(8,12,16,0.82)" stroke="rgba(92,225,198,0.45)" stroke-width="1"/>
          <text x="369" y="147" fill="#7AF0D8" font-size="11.5" font-weight="700" font-family="system-ui,-apple-system,sans-serif">Stacked elbow plane</text>
        `,
      },
      {
        deg: 60,
        label: '3/4 Front (60°)',
        shortLabel: '3/4 R',
        src: './assets/studio3d/basketball-60.jpg',
        focus: 'Ball-to-Rim Sightline',
        cue: 'Verify eyes stay locked on the rim past the shooting forearm — the ball sits above the brow without blocking vision.',
        metrics: ['Eyebrow+ Set Point', 'Straight Lift Path', 'No Head Tilt'],
        overlaySvg: `
          <line x1="255" y1="128" x2="508" y2="96" stroke="#F5B942" stroke-width="2" stroke-dasharray="6 5" opacity="0.82"/>
          <rect x="434" y="64" rx="7" width="140" height="30" fill="rgba(8,12,16,0.82)" stroke="rgba(245,185,66,0.45)" stroke-width="1"/>
          <text x="445" y="83" fill="#FCD27A" font-size="11.5" font-weight="700" font-family="system-ui,-apple-system,sans-serif">Clear rim sightline</text>
        `,
      },
      {
        deg: 120,
        label: 'Side-On (120°)',
        shortLabel: 'Side',
        src: './assets/studio3d/basketball-120.jpg',
        focus: 'Launch Arc & Upright Torso',
        cue: 'Measure the upward rainbow launch path (48°–57°) and notice the calm upright spine without falling backward.',
        metrics: ['48°–57° Launch Arc', '44°–53° Entry Angle', 'Soft Knee Extension'],
        overlaySvg: `
          <line x1="285" y1="145" x2="495" y2="145" stroke="rgba(255,255,255,0.42)" stroke-width="1.6" stroke-dasharray="5 5"/>
          <line x1="285" y1="145" x2="445" y2="30" stroke="#5CE1C6" stroke-width="2.4" stroke-dasharray="6 4"/>
          <path d="M350 145A65 65 0 0 0 334 109" fill="none" stroke="#F5B942" stroke-width="2.2"/>
          <rect x="364" y="102" rx="7" width="128" height="30" fill="rgba(8,12,16,0.84)" stroke="rgba(245,185,66,0.5)" stroke-width="1"/>
          <text x="375" y="121" fill="#FCD27A" font-size="11.5" font-weight="700" font-family="system-ui,-apple-system,sans-serif">52° rainbow arc</text>
        `,
      },
    ],
  },

  volleyball: {
    id: 'volleyball',
    sport: 'Volleyball',
    title: 'Airborne Bow-and-Arrow Load',
    subtitle:
      'Real outside hitter frozen mid-air in the bow-and-arrow load — inspect front & side angles (full smooth 360° orbit activates automatically once the frozen orbit MP4 is added).',
    athleteTag: 'High-Elbow Bow Torque Reference',
    angles: [
      {
        deg: 0,
        label: 'Front (0°)',
        shortLabel: 'Front',
        src: './assets/studio3d/volleyball-0.jpg',
        focus: 'Chest Openness & Shoulder Tilt',
        cue: 'Check that shoulders tilt naturally with the guide arm tracking higher than the hitting shoulder to load core torque.',
        metrics: ['Guide Arm Elevated', 'Shoulders Separated', 'Eyes Locked on Ball'],
        overlaySvg: `
          <line x1="245" y1="154" x2="395" y2="128" stroke="#5CE1C6" stroke-width="2" stroke-dasharray="6 4"/>
          <rect x="408" y="114" rx="7" width="142" height="30" fill="rgba(8,12,16,0.82)" stroke="rgba(92,225,198,0.45)" stroke-width="1"/>
          <text x="419" y="133" fill="#7AF0D8" font-size="11.5" font-weight="700" font-family="system-ui,-apple-system,sans-serif">Loaded shoulder tilt</text>
        `,
      },
      {
        deg: 90,
        label: 'Side-On (90°)',
        shortLabel: 'Side',
        src: './assets/studio3d/volleyball-90.jpg',
        focus: 'High Bow Elbow Draw',
        cue: 'The hitting elbow sits high behind the ear (30°–90° flexion) above shoulder height — never dropped near the ribs.',
        metrics: ['30°–90° Bow Elbow', '≥90° Shoulder Lift', 'Mid-Air Arch Control'],
        overlaySvg: `
          <circle cx="268" cy="144" r="18" fill="none" stroke="#F5B942" stroke-width="2.2"/>
          <rect x="78" y="128" rx="7" width="154" height="30" fill="rgba(8,12,16,0.84)" stroke="rgba(245,185,66,0.5)" stroke-width="1"/>
          <text x="90" y="147" fill="#FCD27A" font-size="11.5" font-weight="700" font-family="system-ui,-apple-system,sans-serif">High bow-and-arrow</text>
        `,
      },
    ],
  },

  cricket: {
    id: 'cricket',
    sport: 'Cricket',
    title: 'Fast Bowling Delivery Release',
    subtitle:
      'Real fast bowler frozen at peak 12 o’clock release — inspect front & side-on views (full smooth 360° orbit activates automatically once the frozen orbit MP4 is added).',
    athleteTag: 'Side-On Braced Release Reference',
    angles: [
      {
        deg: 0,
        label: 'Front (0°)',
        shortLabel: 'Front',
        src: './assets/studio3d/cricket-0.jpg',
        focus: 'Vertical 12 o’Clock Release',
        cue: 'From the batter’s view, check that the bowling arm brushes close to the ear with eyes level and zero fall-away.',
        metrics: ['Close-to-Ear Release', '≤15° ICC Flex Delta', 'Head Steady'],
        overlaySvg: `
          <line x1="320" y1="36" x2="320" y2="416" stroke="#5CE1C6" stroke-width="2" stroke-dasharray="6 5"/>
          <rect x="342" y="64" rx="7" width="148" height="30" fill="rgba(8,12,16,0.82)" stroke="rgba(92,225,198,0.45)" stroke-width="1"/>
          <text x="354" y="83" fill="#7AF0D8" font-size="11.5" font-weight="700" font-family="system-ui,-apple-system,sans-serif">Vertical release axis</text>
        `,
      },
      {
        deg: 90,
        label: 'Side-On (90°)',
        shortLabel: 'Side',
        src: './assets/studio3d/cricket-90.jpg',
        focus: 'Braced Front Knee Block',
        cue: 'Verify the straight front leg (158°–180°) slamming firmly on the heel to whip trunk speed up into the bowling hand.',
        metrics: ['158°–180° Front Knee', 'Tall Release Height', 'Full Hip-Shoulder Whip'],
        overlaySvg: `
          <circle cx="354" cy="306" r="22" fill="none" stroke="#F5B942" stroke-width="2.2"/>
          <rect x="388" y="290" rx="7" width="146" height="30" fill="rgba(8,12,16,0.84)" stroke="rgba(245,185,66,0.5)" stroke-width="1"/>
          <text x="400" y="309" fill="#FCD27A" font-size="11.5" font-weight="700" font-family="system-ui,-apple-system,sans-serif">170° braced knee</text>
        `,
      },
    ],
  },

  soccer: {
    id: 'soccer',
    sport: 'Soccer',
    title: 'Instep Power Strike Contact',
    subtitle:
      'Real striker frozen at locked-laces contact — inspect front & side views (full smooth 360° orbit activates automatically once the frozen orbit MP4 is added).',
    athleteTag: 'Driven Instep Strike Reference',
    angles: [
      {
        deg: 0,
        label: 'Front (0°)',
        shortLabel: 'Front',
        src: './assets/studio3d/soccer-0.jpg',
        focus: 'Plant Foot & Balance Arm',
        cue: 'Verify the plant foot sits cleanly beside the ball while the opposite balance arm opens wide to stabilize torso torque.',
        metrics: ['5–10 cm Beside Ball', 'Wide Balance Arm', 'Eyes Locked on Ball'],
        overlaySvg: `
          <line x1="250" y1="365" x2="395" y2="365" stroke="#5CE1C6" stroke-width="2" stroke-dasharray="5 4"/>
          <rect x="410" y="350" rx="7" width="138" height="30" fill="rgba(8,12,16,0.82)" stroke="rgba(92,225,198,0.45)" stroke-width="1"/>
          <text x="422" y="369" fill="#7AF0D8" font-size="11.5" font-weight="700" font-family="system-ui,-apple-system,sans-serif">Level plant spacing</text>
        `,
      },
      {
        deg: 90,
        label: 'Side-On (90°)',
        shortLabel: 'Side',
        src: './assets/studio3d/soccer-90.jpg',
        focus: 'Chest Over Ball Lean',
        cue: 'The torso leans forward (+6° to +22°) directly over the ball while the kicking ankle locks toes-down on the laces.',
        metrics: ['+6° to +22° Forward Lean', 'Locked Toes-Down', 'Low Driven Trajectory'],
        overlaySvg: `
          <line x1="358" y1="90" x2="358" y2="390" stroke="rgba(255,255,255,0.35)" stroke-dasharray="5 5"/>
          <rect x="380" y="138" rx="7" width="144" height="30" fill="rgba(8,12,16,0.84)" stroke="rgba(245,185,66,0.5)" stroke-width="1"/>
          <text x="392" y="157" fill="#FCD27A" font-size="11.5" font-weight="700" font-family="system-ui,-apple-system,sans-serif">Chest over the ball</text>
        `,
      },
    ],
  },
};

export class FrozenTurntableController {
  constructor(rootEl) {
    this.root = rootEl;
    this.sportId = 'basketball';
    this.orbitVideos = {};
    this.isVideoOrbit = false;
    this.orbitDeg = 0;
    this.angleIndex = 0;
    this.showOverlay = true;
    this.autoTimer = null;
    this.dragStartX = null;
    this.dragAccum = 0;
    this.preloaded = new Set();

    if (this.root) {
      this._renderShell();
      this._bindEvents();
      this.setSport('basketball');
    }
  }

  setOrbitManifest(orbitMap = {}) {
    this.orbitVideos = orbitMap || {};
    this.setSport(this.sportId);
  }

  _preload(pose) {
    for (const a of pose.angles) {
      if (this.preloaded.has(a.src)) continue;
      this.preloaded.add(a.src);
      const img = new Image();
      img.src = a.src;
    }
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="turntable-header">
        <div>
          <span class="telemetry-micro-label">FROZEN REAL-ATHLETE STUDIO · NO STICK FIGURES</span>
          <h2 class="sessions-title" id="ttTitle">Jump Shot Release</h2>
          <p class="sessions-subtitle" id="ttSubtitle"></p>
        </div>
        <div class="guides-sport-pills" id="ttSportPills" role="group" aria-label="Select frozen athlete pose">
          <button type="button" class="sport-pill is-active" data-tt-sport="basketball">Basketball</button>
          <button type="button" class="sport-pill" data-tt-sport="volleyball">Volleyball</button>
          <button type="button" class="sport-pill" data-tt-sport="cricket">Cricket</button>
          <button type="button" class="sport-pill" data-tt-sport="soccer">Soccer</button>
        </div>
      </div>

      <div class="turntable-grid">
        <div class="turntable-stage-card">
          <div class="turntable-viewport" id="ttViewport" role="region" aria-label="Frozen real-athlete view — drag left or right to orbit">
            <img id="ttImage" class="turntable-img" alt="" draggable="false" />
            <video id="ttVideo" class="turntable-video" playsinline muted loop preload="auto" hidden></video>
            <svg id="ttOverlay" class="turntable-overlay-svg" viewBox="0 0 640 480" fill="none" aria-hidden="true"></svg>

            <div class="turntable-hud-top">
              <span class="tt-compass-pill" id="ttCompassPill">0° · Front</span>
              <span class="tt-drag-hint" id="ttDragHint">Real Athlete · Drag or Tap Angles</span>
            </div>

            <div class="turntable-hud-bottom">
              <div class="tt-angle-pills" id="ttAnglePills" role="group" aria-label="Jump to camera angle"></div>
              <div class="tt-util-btns">
                <button type="button" class="orbit-pill is-active" id="ttBtnLines" aria-pressed="true">Lines</button>
                <button type="button" class="orbit-pill" id="ttBtnAuto" aria-pressed="false">Auto-Cycle</button>
              </div>
            </div>
          </div>
        </div>

        <aside class="panel-card turntable-info-card">
          <span class="guide-kicker" id="ttAthleteTag"></span>
          <h3 class="turntable-focus-title" id="ttFocusTitle"></h3>
          <p class="turntable-focus-cue" id="ttFocusCue"></p>
          <div class="archetype-metrics" id="ttMetrics"></div>
          <div class="tt-scrubber-box">
            <div class="tt-scrubber-label">
              <span id="ttScrubLabel">Verified Angle</span>
              <strong id="ttScrubDeg">0°</strong>
            </div>
            <input type="range" id="ttRange" class="timeline-scrubber" min="0" max="2" step="1" value="0" aria-label="Orbit angle slider" />
          </div>
          <p class="tt-note" id="ttNote">Drop a frozen 360° orbit MP4 into <code>assets/videos/</code> to unlock continuous 0°–360° scrubbing around the real athlete.</p>
        </aside>
      </div>
    `;

    this.els = {
      title: this.root.querySelector('#ttTitle'),
      subtitle: this.root.querySelector('#ttSubtitle'),
      sportPills: this.root.querySelector('#ttSportPills'),
      viewport: this.root.querySelector('#ttViewport'),
      image: this.root.querySelector('#ttImage'),
      video: this.root.querySelector('#ttVideo'),
      overlay: this.root.querySelector('#ttOverlay'),
      compass: this.root.querySelector('#ttCompassPill'),
      dragHint: this.root.querySelector('#ttDragHint'),
      anglePills: this.root.querySelector('#ttAnglePills'),
      btnLines: this.root.querySelector('#ttBtnLines'),
      btnAuto: this.root.querySelector('#ttBtnAuto'),
      athleteTag: this.root.querySelector('#ttAthleteTag'),
      focusTitle: this.root.querySelector('#ttFocusTitle'),
      focusCue: this.root.querySelector('#ttFocusCue'),
      metrics: this.root.querySelector('#ttMetrics'),
      scrubLabel: this.root.querySelector('#ttScrubLabel'),
      scrubDeg: this.root.querySelector('#ttScrubDeg'),
      range: this.root.querySelector('#ttRange'),
      note: this.root.querySelector('#ttNote'),
    };
  }

  _bindEvents() {
    this.els.sportPills.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tt-sport]');
      if (!btn) return;
      this.setSport(btn.dataset.ttSport);
    });

    this.els.anglePills.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tt-idx]');
      if (btn) {
        this.stopAuto();
        this.setAngleIndex(Number(btn.dataset.ttIdx));
        return;
      }
      const degBtn = e.target.closest('[data-tt-deg]');
      if (degBtn && this.isVideoOrbit) {
        this.stopAuto();
        this.setVideoOrbitDeg(Number(degBtn.dataset.ttDeg));
      }
    });

    this.els.range.addEventListener('input', () => {
      this.stopAuto();
      if (this.isVideoOrbit) {
        this.setVideoOrbitDeg(Number(this.els.range.value));
      } else {
        this.setAngleIndex(Number(this.els.range.value));
      }
    });

    this.els.btnLines.addEventListener('click', () => {
      this.showOverlay = !this.showOverlay;
      this.els.btnLines.classList.toggle('is-active', this.showOverlay);
      this.els.btnLines.setAttribute('aria-pressed', String(this.showOverlay));
      this.els.overlay.style.opacity = this.showOverlay ? '1' : '0';
    });

    this.els.btnAuto.addEventListener('click', () => {
      if (this.autoTimer) this.stopAuto();
      else this.startAuto();
    });

    // Pointer drag horizontally to scrub 360° video OR switch real-athlete angle photos
    const vp = this.els.viewport;
    vp.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      this.stopAuto();
      this.dragStartX = e.clientX;
      this.dragAccum = 0;
      vp.classList.add('is-dragging');
      vp.setPointerCapture?.(e.pointerId);
    });

    vp.addEventListener('pointermove', (e) => {
      if (this.dragStartX == null) return;
      const dx = e.clientX - this.dragStartX;
      this.dragStartX = e.clientX;
      if (this.isVideoOrbit) {
        this.setVideoOrbitDeg(this.orbitDeg + dx * 0.65);
        return;
      }
      this.dragAccum += dx;
      const stepPx = 64;
      if (Math.abs(this.dragAccum) >= stepPx) {
        const delta = this.dragAccum > 0 ? 1 : -1;
        this.dragAccum -= delta * stepPx;
        this.setAngleIndex(this.angleIndex + delta);
      }
    });

    const endDrag = () => {
      this.dragStartX = null;
      this.dragAccum = 0;
      vp.classList.remove('is-dragging');
    };
    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);
  }

  setSport(sportId) {
    this.stopAuto();
    this.sportId = STUDIO_3D_POSES[sportId] ? sportId : 'basketball';
    const pose = STUDIO_3D_POSES[this.sportId];
    this._preload(pose);

    this.els.sportPills.querySelectorAll('[data-tt-sport]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.ttSport === this.sportId);
    });

    this.els.title.textContent = pose.title;
    this.els.subtitle.textContent = pose.subtitle;
    this.els.athleteTag.textContent = `${pose.sport} · ${pose.athleteTag}`;

    const orbitSrc = this.orbitVideos?.[this.sportId];
    this.isVideoOrbit = Boolean(orbitSrc);

    if (this.isVideoOrbit) {
      this.els.image.hidden = true;
      this.els.video.hidden = false;
      this.els.video.src = orbitSrc;
      this.els.video.pause();
      this.els.video.load();
      this.els.dragHint.textContent = 'Drag Left / Right to Orbit 360°';
      this.els.scrubLabel.textContent = '360° Orbit Angle';
      this.els.range.min = '0';
      this.els.range.max = '359';
      this.els.range.step = '1';
      this.els.btnAuto.textContent = 'Auto-Orbit';
      this.els.note.textContent = 'Real-athlete frozen 360° clip active — drag horizontally or use angle pills to inspect every angle.';
      this.els.anglePills.innerHTML = [
        { deg: 0, label: 'Front' },
        { deg: 90, label: 'Side' },
        { deg: 180, label: 'Back' },
        { deg: 270, label: 'Left' },
      ]
        .map((p, i) => `<button type="button" class="orbit-pill${i === 0 ? ' is-active' : ''}" data-tt-deg="${p.deg}">${p.label}</button>`)
        .join('');
      this.setVideoOrbitDeg(0);
    } else {
      this.els.video.pause();
      this.els.video.removeAttribute('src');
      this.els.video.hidden = true;
      this.els.image.hidden = false;
      this.els.dragHint.textContent = 'Real Athlete · Drag or Tap Angles';
      this.els.scrubLabel.textContent = 'Verified Angle';
      this.els.range.min = '0';
      this.els.range.max = String(Math.max(0, pose.angles.length - 1));
      this.els.range.step = '1';
      this.els.btnAuto.textContent = 'Auto-Cycle';
      this.els.note.innerHTML =
        'Showing verified real-athlete reference angles. Drop a frozen 360° orbit MP4 into <code>assets/videos/</code> to unlock full 0°–360° smooth scrubbing.';
      this.els.anglePills.innerHTML = pose.angles
        .map(
          (a, i) =>
            `<button type="button" class="orbit-pill${i === 0 ? ' is-active' : ''}" data-tt-idx="${i}">${a.shortLabel}</button>`
        )
        .join('');
      this.setAngleIndex(0);
    }
  }

  setVideoOrbitDeg(deg) {
    const pose = STUDIO_3D_POSES[this.sportId];
    this.orbitDeg = ((Math.round(deg) % 360) + 360) % 360;
    const vid = this.els.video;
    if (vid && Number.isFinite(vid.duration) && vid.duration > 0) {
      vid.currentTime = (this.orbitDeg / 360) * vid.duration;
    }
    const label =
      this.orbitDeg < 45 || this.orbitDeg >= 315
        ? 'Front'
        : this.orbitDeg < 135
        ? 'Side'
        : this.orbitDeg < 225
        ? 'Back'
        : 'Left';
    this.els.compass.textContent = `${this.orbitDeg}° · ${label}`;
    this.els.scrubDeg.textContent = `${this.orbitDeg}° (${label})`;
    this.els.range.value = String(this.orbitDeg);

    // Match closest coaching note from pose.angles
    const nearest = pose.angles.reduce((best, cur) =>
      Math.abs(cur.deg - this.orbitDeg) < Math.abs(best.deg - this.orbitDeg) ? cur : best
    );
    this.els.focusTitle.textContent = nearest.focus;
    this.els.focusCue.textContent = nearest.cue;
    this.els.metrics.innerHTML = (nearest.metrics || [])
      .map((m) => `<span class="archetype-chip">${m}</span>`)
      .join('');
    this.els.overlay.innerHTML = nearest.overlaySvg || '';
    this.els.overlay.style.opacity = this.showOverlay ? '1' : '0';

    this.els.anglePills.querySelectorAll('[data-tt-deg]').forEach((b) => {
      const d = Number(b.dataset.ttDeg);
      const diff = Math.min(Math.abs(d - this.orbitDeg), 360 - Math.abs(d - this.orbitDeg));
      b.classList.toggle('is-active', diff <= 45);
    });
  }

  setAngleIndex(idx) {
    const pose = STUDIO_3D_POSES[this.sportId];
    if (!pose) return;
    const len = pose.angles.length;
    this.angleIndex = ((idx % len) + len) % len;
    const angle = pose.angles[this.angleIndex];

    this.els.image.src = angle.src;
    this.els.image.alt = `${pose.sport} ${pose.title} — ${angle.label} view`;
    this.els.overlay.innerHTML = angle.overlaySvg || '';
    this.els.overlay.style.opacity = this.showOverlay ? '1' : '0';

    this.els.compass.textContent = `${angle.deg}° · ${angle.shortLabel}`;
    this.els.scrubDeg.textContent = `${angle.deg}° (${angle.shortLabel})`;
    this.els.range.value = String(this.angleIndex);
    this.els.focusTitle.textContent = angle.focus;
    this.els.focusCue.textContent = angle.cue;
    this.els.metrics.innerHTML = (angle.metrics || [])
      .map((m) => `<span class="archetype-chip">${m}</span>`)
      .join('');

    this.els.anglePills.querySelectorAll('[data-tt-idx]').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.ttIdx) === this.angleIndex);
    });
  }

  startAuto() {
    this.stopAuto();
    this.els.btnAuto.classList.add('is-active');
    this.els.btnAuto.setAttribute('aria-pressed', 'true');
    if (this.isVideoOrbit) {
      this.autoTimer = setInterval(() => {
        this.setVideoOrbitDeg(this.orbitDeg + 3);
      }, 40);
    } else {
      this.autoTimer = setInterval(() => {
        this.setAngleIndex(this.angleIndex + 1);
      }, 1450);
    }
  }

  stopAuto() {
    if (this.autoTimer) {
      clearInterval(this.autoTimer);
      this.autoTimer = null;
    }
    if (this.els?.btnAuto) {
      this.els.btnAuto.classList.remove('is-active');
      this.els.btnAuto.setAttribute('aria-pressed', 'false');
    }
  }
}
