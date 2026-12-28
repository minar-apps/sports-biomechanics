/**
 * FormLab v4.2 — Real-Athlete Form Studio (Frame-by-Frame Action Scrubber)
 * Honest, real-video action study for Cricket, Basketball, Volleyball & Soccer.
 * Drag horizontally across the video, slide the timeline, step frame-by-frame,
 * or tap phase markers to jump directly to exact biomechanical moments.
 * Zero fake 360° orbits and zero stick/mannequin models.
 */

export const FORM_STUDIO_CLIPS = {
  cricket: {
    id: 'cricket',
    sport: 'Cricket',
    title: 'Fast Bowling Action — Frame-by-Frame Study',
    subtitle:
      'Scrub smoothly through the real slow-motion bowling delivery or tap a phase marker to inspect gather, back-foot contact, braced release, and follow-through.',
    videoUrl: './assets/videos/cricket-bowling-action.mp4',
    poster: './assets/guides/cricket-p3-release.jpg',
    phases: [
      {
        num: '1',
        label: 'Gather',
        time: 1.0,
        target: 'Eyes locked · Side-on',
        cue: 'Coil smoothly side-on with shoulders rotated, back toe grounded, and bowling hand tucked close under your chin.',
        mistake: 'Dropping the front arm early opens the chest too soon and drains pace.',
        drill: '10 slow walk-in gathers pausing with front elbow pointing down the pitch.',
      },
      {
        num: '2',
        label: 'Back-Foot',
        time: 2.5,
        target: 'Hip-shoulder separation',
        cue: 'Front arm leads forward toward target as hips drive into the crease while shoulders stay coiled back.',
        mistake: 'Rotating hips and shoulders together ("mixed action") leaks speed and strains the lower back.',
        drill: 'Pause-at-BFF walk-throughs keeping your back shoulder pointing down the pitch.',
      },
      {
        num: '3',
        label: 'Release',
        time: 4.0,
        target: '158°–180° front brace',
        cue: 'Plant a straight, braced front leg and release tall at 12 o’clock past your ear within the 15° ICC flex limit.',
        mistake: 'Collapsing the front knee sinks hips down and drops pace & bounce.',
        drill: '3-step stiff-leg release drills brushing bicep lightly against the ear.',
      },
      {
        num: '4',
        label: 'Follow-Through',
        time: 6.0,
        target: 'Sweep across front hip',
        cue: 'Let your bowling arm decelerate cleanly down across your front hip while carrying momentum straight down the pitch.',
        mistake: 'Stopping the follow-through short puts braking stress on the shoulder.',
        drill: 'Run-through finishes striding 3 relaxed steps past the pop crease.',
      },
    ],
  },

  basketball: {
    id: 'basketball',
    sport: 'Basketball',
    title: 'Jump Shot Mechanics — Frame-by-Frame Study',
    subtitle:
      'Scrub smoothly through the real jump shot or tap a phase marker to inspect knee load, stacked 90° elbow set point, high release, and gooseneck follow-through.',
    videoUrl: './assets/videos/basketball-jumpshot-action.mp4',
    poster: './assets/guides/basketball-p3-release.jpg',
    phases: [
      {
        num: '1',
        label: 'Load',
        time: 0.5,
        target: '115°–142° knee dip',
        cue: 'Balanced shoulder-width stance with hips dropped athletic and ball resting calmly in the shooting pocket.',
        mistake: 'Standing stiff-legged forces arms to heave the ball and breaks deep range.',
        drill: 'Catch-and-dip holds: freeze the loaded pocket for 1 second on 15 reps.',
      },
      {
        num: '2',
        label: 'Set Point',
        time: 2.0,
        target: '90° stacked elbow',
        cue: 'Rise smoothly onto toes as the ball climbs past your eye with the shooting elbow stacked directly under the ball.',
        mistake: 'Flaring the elbow outward causes misses to drift left and right.',
        drill: 'Wall-plane lifts keeping wrist, elbow, and eyebrow lined straight.',
      },
      {
        num: '3',
        label: 'Release',
        time: 3.5,
        target: '48°–57° launch arc',
        cue: 'Extend vertically at peak jump with full elbow extension launching the ball upward on a soft rainbow arc.',
        mistake: 'Pushing flat from the chest shrinks the effective rim opening.',
        drill: 'High-arc form shooting launching over an imaginary tall pole in front of you.',
      },
      {
        num: '4',
        label: 'Gooseneck',
        time: 4.0,
        target: 'Hold 1–2s · Balanced land',
        cue: 'Freeze your snapped wrist ("hand in cookie jar") while landing softly on both feet in balance.',
        mistake: 'Dropping the shooting arm early kills backspin and leaves shots short.',
        drill: 'Cookie-jar holds on 20 straight free throws.',
      },
    ],
  },

  volleyball: {
    id: 'volleyball',
    sport: 'Volleyball',
    title: 'Spike Sequence — Frame-by-Frame Study',
    subtitle:
      'Scrub smoothly through the real volleyball spike or jump directly to penultimate stance, bow-and-arrow draw, peak overhead contact, and balanced two-foot landing.',
    videoUrl: './assets/videos/volleyball-spike-action.mp4',
    poster: './assets/guides/volleyball-p3-spike.jpg',
    phases: [
      {
        num: '1',
        label: 'Stance',
        time: 4.0,
        target: '105°–135° plant load',
        cue: 'Deep penultimate knee bend with both arms swept sharply back behind hips to convert approach speed into vertical lift.',
        mistake: 'Jumping flat-footed steals 3–5 inches from your attack height.',
        drill: '3×6 penultimate block jumps driving both hands high overhead.',
      },
      {
        num: '2',
        label: 'The Bow',
        time: 4.5,
        target: '30°–90° high bow draw',
        cue: 'Open chest in mid-air, point your guide arm up toward the ball, and pull your hitting elbow high behind your ear.',
        mistake: 'Dropping the elbow below shoulder height kills torque and strains the shoulder.',
        drill: '20 wall bow draws pulling elbow high behind ear while pointing guide hand tall.',
      },
      {
        num: '3',
        label: 'Peak Spike',
        time: 5.0,
        target: '160°+ overhead reach',
        cue: 'Pull the guide arm into your ribs to fire your hitting shoulder overhead, contacting high and in front with a wrist snap.',
        mistake: 'Swinging late behind your head arches the lower back and cuts downward angle.',
        drill: 'High-reach self-toss snaps over a raised rope.',
      },
      {
        num: '4',
        label: 'Landing',
        time: 6.0,
        target: 'Soft 2-foot land',
        cue: 'Decelerate your hitting arm cleanly and absorb landing softly on both bent knees well clear of the net.',
        mistake: 'Stiff single-leg landings multiply knee stress and slow rally recovery.',
        drill: 'Stick-landing spikes freezing silently on two bent feet for 2 seconds.',
      },
    ],
  },

  soccer: {
    id: 'soccer',
    sport: 'Soccer',
    title: 'Instep Power Strike — Frame-by-Frame Study',
    subtitle:
      'Scrub smoothly through the real instep strike or jump to plant foot, backswing coil, locked-laces contact, and power follow-through.',
    videoUrl: './assets/videos/soccer-instep-action.mp4',
    poster: './assets/guides/soccer-p3-contact.jpg',
    phases: [
      {
        num: '1',
        label: 'Plant',
        time: 3.0,
        target: '130°–152° support knee',
        cue: 'Approach on a slight angle and plant your support foot firmly beside the ball pointing at your target.',
        mistake: 'Planting too far behind the ball forces you to lean back and sky the shot.',
        drill: 'Freeze-plant 3-step run-ups checking plant toes aim dead straight.',
      },
      {
        num: '2',
        label: 'Coil',
        time: 3.5,
        target: '≤98° heel-to-glute coil',
        cue: 'Coil your kicking heel sharply back behind your hip while opening your balance arm wide to stabilize torque.',
        mistake: 'Swinging a stiff straight leg kills lower-leg whip velocity.',
        drill: 'Hip-snap shadow swings pausing briefly at peak heel coil.',
      },
      {
        num: '3',
        label: 'Contact',
        time: 4.0,
        target: '+6° to +22° chest lean',
        cue: 'Stack your chest right over the ball and strike through the center with ankle locked toes-down on the laces.',
        mistake: 'Floppy ankle or leaning backward sends power drives over the crossbar.',
        drill: 'Low-bar driven targets keeping 15 crisp strikes below waist height.',
      },
      {
        num: '4',
        label: 'Follow-Through',
        time: 4.5,
        target: 'Swing toward target',
        cue: 'Drive your kicking leg cleanly forward and upward toward the target as the ball launches cleanly off your laces.',
        mistake: 'Cutting off the swing at contact robs both distance and accuracy.',
        drill: 'Strike-and-hop reps landing smoothly 1 step forward on the striking foot.',
      },
    ],
  },
};

const FRAME_STEP = 1 / 30;

function fmtSec(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0.00s';
  return `${sec.toFixed(2)}s`;
}

export class FrozenTurntableController {
  constructor(rootEl) {
    this.root = rootEl;
    this.sportId = 'cricket';
    this.playbackRate = 0.5;
    this.dragStartX = null;
    this.dragStartTime = 0;
    this.activePhaseIdx = 0;

    if (this.root) {
      this._renderShell();
      this._bindEvents();
      this.setSport('cricket');
    }
  }

  setOrbitManifest() {
    // No fake orbit manifest needed — Form Studio scrubs the real action videos directly.
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="turntable-header">
        <div>
          <span class="telemetry-micro-label">REAL-ATHLETE ACTION SCRUBBER · FRAME BY FRAME</span>
          <h2 class="sessions-title" id="fsTitle">Form Studio</h2>
          <p class="sessions-subtitle" id="fsSubtitle"></p>
        </div>
        <div class="guides-sport-pills" id="fsSportPills" role="group" aria-label="Select sport action clip">
          <button type="button" class="sport-pill is-active" data-fs-sport="cricket">Cricket</button>
          <button type="button" class="sport-pill" data-fs-sport="basketball">Basketball</button>
          <button type="button" class="sport-pill" data-fs-sport="volleyball">Volleyball</button>
          <button type="button" class="sport-pill" data-fs-sport="soccer">Soccer</button>
        </div>
      </div>

      <div class="turntable-grid">
        <div class="turntable-stage-card">
          <div class="turntable-viewport form-studio-viewport" id="fsViewport" role="region" aria-label="Real-athlete action scrubber — drag left or right to scrub frames">
            <video id="fsVideo" class="turntable-video form-studio-video" playsinline muted loop preload="auto"></video>

            <div class="turntable-hud-top">
              <span class="tt-compass-pill" id="fsTimePill">0.00s / 8.00s</span>
              <span class="tt-drag-hint">Drag Left / Right to Scrub Action</span>
            </div>

            <div class="turntable-hud-bottom">
              <div class="tt-angle-pills" id="fsPhasePills" role="group" aria-label="Jump to biomechanical phase"></div>
              <div class="tt-util-btns">
                <button type="button" class="orbit-pill" id="fsBtnPlay">Play</button>
                <button type="button" class="orbit-pill" id="fsBtnBack">−1f</button>
                <button type="button" class="orbit-pill" id="fsBtnFwd">+1f</button>
                <button type="button" class="orbit-pill is-active" id="fsBtnSpeed">0.5×</button>
              </div>
            </div>
          </div>
        </div>

        <aside class="panel-card turntable-info-card">
          <span class="guide-kicker" id="fsPhaseTag">PHASE 1</span>
          <h3 class="turntable-focus-title" id="fsPhaseTitle"></h3>
          <div class="archetype-metrics" id="fsPhaseTarget"></div>
          <p class="turntable-focus-cue" id="fsPhaseCue"></p>
          <div class="checkpoint-row is-fault">
            <span class="cp-badge">✕ Fault</span>
            <p id="fsPhaseMistake"></p>
          </div>
          <div class="metric-drill-box"><strong>Quick Drill:</strong> <span id="fsPhaseDrill"></span></div>

          <div class="tt-scrubber-box">
            <div class="tt-scrubber-label">
              <span>Scrub Timeline</span>
              <strong id="fsScrubTime">0.00s</strong>
            </div>
            <input type="range" id="fsRange" class="timeline-scrubber" min="0" max="800" step="1" value="0" aria-label="Scrub action timeline" />
          </div>
        </aside>
      </div>
    `;

    this.els = {
      title: this.root.querySelector('#fsTitle'),
      subtitle: this.root.querySelector('#fsSubtitle'),
      sportPills: this.root.querySelector('#fsSportPills'),
      viewport: this.root.querySelector('#fsViewport'),
      video: this.root.querySelector('#fsVideo'),
      timePill: this.root.querySelector('#fsTimePill'),
      phasePills: this.root.querySelector('#fsPhasePills'),
      btnPlay: this.root.querySelector('#fsBtnPlay'),
      btnBack: this.root.querySelector('#fsBtnBack'),
      btnFwd: this.root.querySelector('#fsBtnFwd'),
      btnSpeed: this.root.querySelector('#fsBtnSpeed'),
      phaseTag: this.root.querySelector('#fsPhaseTag'),
      phaseTitle: this.root.querySelector('#fsPhaseTitle'),
      phaseTarget: this.root.querySelector('#fsPhaseTarget'),
      phaseCue: this.root.querySelector('#fsPhaseCue'),
      phaseMistake: this.root.querySelector('#fsPhaseMistake'),
      phaseDrill: this.root.querySelector('#fsPhaseDrill'),
      scrubTime: this.root.querySelector('#fsScrubTime'),
      range: this.root.querySelector('#fsRange'),
    };
  }

  _bindEvents() {
    this.els.sportPills.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-fs-sport]');
      if (!btn) return;
      this.setSport(btn.dataset.fsSport);
    });

    this.els.phasePills.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-fs-phase]');
      if (!btn) return;
      this.jumpToPhase(Number(btn.dataset.fsPhase));
    });

    this.els.btnPlay.addEventListener('click', () => {
      const v = this.els.video;
      if (v.paused) {
        v.playbackRate = this.playbackRate;
        v.play().catch(() => {});
      } else {
        v.pause();
      }
      this._syncPlayBtn();
    });

    this.els.btnBack.addEventListener('click', () => {
      this.els.video.pause();
      this._syncPlayBtn();
      this._seekTo((this.els.video.currentTime || 0) - FRAME_STEP);
    });

    this.els.btnFwd.addEventListener('click', () => {
      this.els.video.pause();
      this._syncPlayBtn();
      this._seekTo((this.els.video.currentTime || 0) + FRAME_STEP);
    });

    this.els.btnSpeed.addEventListener('click', () => {
      const rates = [0.25, 0.5, 1];
      const nextIdx = (rates.indexOf(this.playbackRate) + 1) % rates.length;
      this.playbackRate = rates[nextIdx];
      this.els.video.playbackRate = this.playbackRate;
      this.els.btnSpeed.textContent = `${this.playbackRate}×`;
    });

    this.els.range.addEventListener('input', () => {
      this.els.video.pause();
      this._syncPlayBtn();
      const dur = this._duration();
      const t = (Number(this.els.range.value) / 800) * dur;
      this._seekTo(t);
    });

    this.els.video.addEventListener('timeupdate', () => this._syncTimeUI());
    this.els.video.addEventListener('loadedmetadata', () => {
      const clip = FORM_STUDIO_CLIPS[this.sportId];
      const startT = clip?.phases?.[0]?.time ?? 0;
      this._seekTo(startT);
      this._syncTimeUI();
    });
    this.els.video.addEventListener('play', () => this._syncPlayBtn());
    this.els.video.addEventListener('pause', () => this._syncPlayBtn());

    // Drag horizontally on the video to scrub frame-by-frame
    const vp = this.els.viewport;
    vp.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      this.els.video.pause();
      this._syncPlayBtn();
      this.dragStartX = e.clientX;
      this.dragStartTime = this.els.video.currentTime || 0;
      vp.classList.add('is-dragging');
      vp.setPointerCapture?.(e.pointerId);
    });

    vp.addEventListener('pointermove', (e) => {
      if (this.dragStartX == null) return;
      const rect = vp.getBoundingClientRect();
      const dx = e.clientX - this.dragStartX;
      const dur = this._duration();
      const nextT = this.dragStartTime + (dx / Math.max(240, rect.width)) * dur;
      this._seekTo(nextT);
    });

    const endDrag = () => {
      this.dragStartX = null;
      vp.classList.remove('is-dragging');
    };
    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);
  }

  _duration() {
    const d = this.els.video?.duration;
    return Number.isFinite(d) && d > 0 ? d : 8;
  }

  _seekTo(sec) {
    const dur = this._duration();
    const clamped = Math.max(0, Math.min(dur - 0.02, sec));
    if (this.els.video) {
      this.els.video.currentTime = clamped;
    }
    this._syncTimeUI(clamped);
  }

  _syncPlayBtn() {
    if (!this.els.btnPlay || !this.els.video) return;
    const playing = !this.els.video.paused;
    this.els.btnPlay.textContent = playing ? 'Pause' : 'Play';
    this.els.btnPlay.classList.toggle('is-active', playing);
  }

  _syncTimeUI(explicitTime = null) {
    const clip = FORM_STUDIO_CLIPS[this.sportId];
    if (!clip) return;
    const dur = this._duration();
    const t = explicitTime != null ? explicitTime : this.els.video.currentTime || 0;
    this.els.timePill.textContent = `${fmtSec(t)} / ${fmtSec(dur)}`;
    this.els.scrubTime.textContent = fmtSec(t);
    this.els.range.value = String(Math.round((t / dur) * 800));

    // Highlight nearest phase
    let bestIdx = 0;
    let bestDiff = Infinity;
    clip.phases.forEach((p, idx) => {
      const diff = Math.abs(p.time - t);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = idx;
      }
    });
    if (bestIdx !== this.activePhaseIdx) {
      this._renderPhaseInfo(bestIdx);
    }
  }

  _renderPhaseInfo(idx) {
    const clip = FORM_STUDIO_CLIPS[this.sportId];
    const phase = clip?.phases?.[idx];
    if (!phase) return;
    this.activePhaseIdx = idx;
    this.els.phaseTag.textContent = `${clip.sport.toUpperCase()} · PHASE ${phase.num} OF ${clip.phases.length}`;
    this.els.phaseTitle.textContent = `${phase.label} (${fmtSec(phase.time)})`;
    this.els.phaseTarget.innerHTML = `<span class="archetype-chip">${phase.target}</span>`;
    this.els.phaseCue.textContent = phase.cue;
    this.els.phaseMistake.textContent = phase.mistake;
    this.els.phaseDrill.textContent = phase.drill;
    this.els.phasePills.querySelectorAll('[data-fs-phase]').forEach((b) => {
      b.classList.toggle('is-active', Number(b.dataset.fsPhase) === idx);
    });
  }

  jumpToPhase(idx) {
    const clip = FORM_STUDIO_CLIPS[this.sportId];
    const phase = clip?.phases?.[idx];
    if (!phase) return;
    this.els.video.pause();
    this._syncPlayBtn();
    this._seekTo(phase.time);
    this._renderPhaseInfo(idx);
  }

  setSport(sportId) {
    this.stopAuto();
    this.sportId = FORM_STUDIO_CLIPS[sportId] ? sportId : 'cricket';
    const clip = FORM_STUDIO_CLIPS[this.sportId];

    this.els.sportPills.querySelectorAll('[data-fs-sport]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.fsSport === this.sportId);
    });

    this.els.title.textContent = clip.title;
    this.els.subtitle.textContent = clip.subtitle;

    this.els.phasePills.innerHTML = clip.phases
      .map(
        (p, i) =>
          `<button type="button" class="orbit-pill${i === 0 ? ' is-active' : ''}" data-fs-phase="${i}">${p.num} · ${p.label}</button>`
      )
      .join('');

    this.els.video.pause();
    this.els.video.poster = clip.poster;
    this.els.video.src = clip.videoUrl;
    this.els.video.playbackRate = this.playbackRate;
    this.els.video.load();
    this._syncPlayBtn();
    this._renderPhaseInfo(0);
  }

  stopAuto() {
    if (this.els?.video && !this.els.video.paused) {
      this.els.video.pause();
      this._syncPlayBtn();
    }
  }
}
