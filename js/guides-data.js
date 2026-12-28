/**
 * FormLab v4.0 — Real-Athlete Visual Biomechanics Guides
 * - Zero stick people: real athlete photography across every 4-phase breakdown.
 * - Single-athlete archetypes paired with real quantitative comparison tables.
 * - No 3D Guide buttons (dedicated frozen 360° 3D Studio lives in its own tab).
 */

function buildRealPhasePhoto({ src, alt, badge, angleTag }) {
  return `
    <div class="phase-photo-wrap">
      <img class="phase-photo-img" src="${src}" alt="${alt}" loading="lazy" />
      <div class="phase-photo-vignette" aria-hidden="true"></div>
      <span class="phase-photo-badge">${badge}</span>
      ${angleTag ? `<span class="phase-photo-angle">${angleTag}</span>` : ''}
    </div>
  `;
}

function buildPendingPhaseTile({ badge, angleTag, focusLabel }) {
  return `
    <div class="phase-pending-stage">
      <span class="phase-photo-badge">${badge}</span>
      <div class="phase-pending-center">
        <span class="phase-pending-focus">${focusLabel}</span>
        <span class="phase-pending-note">Real frame ready once action clip is added</span>
      </div>
      ${angleTag ? `<span class="phase-photo-angle">${angleTag}</span>` : ''}
    </div>
  `;
}

function buildPhotoBlueprint({ src, alt, footer, callouts }) {
  const pinMarkup = callouts
    .map((c) => {
      const color = c.color || '#5CE1C6';
      const alignRight = c.align === 'right';
      const textX = alignRight ? c.badgeX - 20 : c.badgeX + 20;
      const anchor = alignRight ? 'end' : 'start';
      return `
      <g>
        <line x1="${c.pinX}" y1="${c.pinY}" x2="${c.badgeX}" y2="${c.badgeY}" stroke="${color}" stroke-width="2" stroke-dasharray="4 3" />
        <circle cx="${c.pinX}" cy="${c.pinY}" r="5.5" fill="${color}" stroke="#090D12" stroke-width="2" />
        <circle cx="${c.badgeX}" cy="${c.badgeY}" r="13" fill="#0B1014" fill-opacity="0.92" stroke="${color}" stroke-width="2" />
        <text x="${c.badgeX}" y="${c.badgeY + 4}" text-anchor="middle" fill="${color}" font-size="11.5" font-weight="800" font-family="system-ui, -apple-system, sans-serif">${c.num}</text>
        <rect x="${alignRight ? textX - 168 : textX - 6}" y="${c.badgeY - 23}" width="174" height="44" rx="9" fill="#0A0E12" fill-opacity="0.88" stroke="${color}" stroke-opacity="0.42" stroke-width="1.15" />
        <text x="${textX}" y="${c.badgeY - 5}" text-anchor="${anchor}" fill="#F7F9FB" font-size="12" font-weight="800" font-family="system-ui, -apple-system, sans-serif">${c.title}</text>
        <text x="${textX}" y="${c.badgeY + 13}" text-anchor="${anchor}" fill="${color}" font-size="10.8" font-weight="700" font-family="system-ui, -apple-system, sans-serif">${c.target}</text>
      </g>
    `;
    })
    .join('');

  return `
    <div class="guide-photo-blueprint">
      <img class="guide-photo-img" src="${src}" alt="${alt}" loading="lazy" />
      <svg class="guide-photo-overlay" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}">
        <defs>
          <linearGradient id="bpShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#090D12" stop-opacity="0.22" />
            <stop offset="68%" stop-color="#090D12" stop-opacity="0.10" />
            <stop offset="100%" stop-color="#090D12" stop-opacity="0.84" />
          </linearGradient>
        </defs>
        <rect width="640" height="360" fill="url(#bpShade)" />
        ${pinMarkup}
        <text x="320" y="344" text-anchor="middle" fill="#D5DDE5" font-size="10.5" font-weight="700" letter-spacing="1.2" font-family="system-ui, -apple-system, sans-serif">${footer}</text>
      </svg>
    </div>
  `;
}

export const SPORT_GUIDES = {
  cricket: {
    id: 'cricket',
    name: 'Cricket',
    kicker: 'KINETIC CHAIN BLUEPRINT',
    headline: 'HIPS FIRST · TRUNK FOLLOWS · SPEED FLOWS',
    subhead:
      'High-speed bowling starts from the ground up. Anchor your back foot, separate hips from shoulders, lock your front knee, and let the bowling arm whip through past your ear.',
    diagramSvg: buildPhotoBlueprint({
      src: './assets/guides/cricket-form.jpg',
      alt: 'Real cricket fast bowler in side-on delivery stride with kinetic-chain callouts',
      footer: 'BRACED FRONT LEG · HIP-TO-SHOULDER SEPARATION · ≤15° ICC ARM EXTENSION',
      callouts: [
        { num: '1', pinX: 355, pinY: 262, badgeX: 438, badgeY: 260, align: 'left', color: '#5CE1C6', title: 'BRACED FRONT KNEE', target: '158°–180° block' },
        { num: '2', pinX: 340, pinY: 155, badgeX: 204, badgeY: 162, align: 'right', color: '#F5B942', title: 'TRUNK & FRONT ARM', target: 'Strong pull into ribs' },
        { num: '3', pinX: 360, pinY: 36, badgeX: 438, badgeY: 54, align: 'left', color: '#5CE1C6', title: 'HIGH RELEASE ARC', target: '≤15° ICC flex delta' },
      ],
    }),
    phases: [
      {
        num: '1',
        phaseName: 'Gather',
        title: 'Side-On Gather & Coil',
        target: 'Eyes locked',
        cue: 'Coil smoothly side-on with your front arm high pointing toward target and bowling hand tucked close under your chin.',
        mistake: 'Dropping your front arm early opens the chest too soon and drains pace.',
        drill: '10 slow walk-in gathers pausing with front elbow pointing down the pitch.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/cricket-p1-gather.jpg',
          alt: 'Real cricket fast bowler in side-on gather position',
          badge: '1 · GATHER',
          angleTag: 'Side-On Coil',
        }),
      },
      {
        num: '2',
        phaseName: 'Back-Foot',
        title: 'Back-Foot Contact & Hip Lead',
        target: 'Coil & separate',
        cue: 'Land your back foot parallel to the crease while hips begin turning forward and shoulders stay coiled back.',
        mistake: 'Rotating hips and shoulders together ("mixed action") drains power and stresses the lower back.',
        drill: 'Pause-at-BFF walk-throughs keeping your back shoulder pointing down the pitch.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/cricket-p2-backfoot.jpg',
          alt: 'Real cricket fast bowler at back-foot contact and front-foot stride',
          badge: '2 · BACK-FOOT',
          angleTag: 'Hip-Shoulder Sep.',
        }),
      },
      {
        num: '3',
        phaseName: 'Release',
        title: 'Braced Front Knee & High Release',
        target: '158°–180° brace',
        cue: 'Lock your front leg to whip the trunk forward, pull your front arm into your ribs, and release tall past your ear.',
        mistake: 'Collapsing the front knee or straightening a bent elbow past the 15° ICC limit.',
        drill: '3-step stiff-leg release drills brushing bicep lightly against the ear.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/cricket-p3-release.jpg',
          alt: 'Real cricket fast bowler at peak braced delivery release',
          badge: '3 · RELEASE',
          angleTag: '170° Brace',
        }),
      },
      {
        num: '4',
        phaseName: 'Follow-Through',
        title: 'Balanced Full Follow-Through',
        target: 'Finish straight',
        cue: 'Let your bowling arm sweep naturally across your front hip and stride straight toward the batter.',
        mistake: 'Cutting off the follow-through short strains the shoulder and drops consistency.',
        drill: 'Run-through finishes: carry momentum cleanly 3 steps past the pop crease.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/cricket-p4-followthrough.jpg',
          alt: 'Real cricket fast bowler in balanced follow-through',
          badge: '4 · FOLLOW-THROUGH',
          angleTag: 'Across Front Hip',
        }),
      },
    ],
    checkpoints: [
      {
        title: 'Front Knee Block at Release',
        goodText: '158°–180° braced front knee slams down on the heel to whip momentum up into release.',
        faultText: 'Collapsed knee (<145°) sinks hips down and leaks ball speed & bounce.',
        fixCue: 'Cue: "Land tall on a stiff front heel, never sit down into the crease."',
      },
      {
        title: 'Spine Alignment & ICC Elbow Rule',
        goodText: 'Upright spine with ≤15° elbow straightening delta from upper arm horizontal to release.',
        faultText: 'Falling away (>20° lateral tilt) or snapping a bent elbow straight.',
        fixCue: 'Cue: "Keep your eyes level over the front hip and brush your ear at release."',
      },
    ],
    comparisonTable: {
      caption: 'Measured Biomechanical Differences (Typical Published Fast-Bowling Ranges)',
      headers: ['Bowler', 'Action Alignment', 'Front-Knee Brace', 'Typical Pace', 'Release Style'],
      rows: [
        ['Glenn McGrath', 'Classical side-on (<20° counter-rot.)', 'Braced ~168°–176°', '130–136 km/h', 'High upright 12 o’clock'],
        ['Jasprit Bumrah', 'Front-on / open chest', 'Firm ~160°–172°', '140–146 km/h', 'Hyperextended late whip'],
        ['Shoaib Akhtar', 'Semi-open explosive', 'Strong ~162°–170°', '148–157 km/h', 'Fast round-to-high sling'],
      ],
    },
    archetypes: [
      {
        name: 'Glenn McGrath',
        style: 'Classical Side-On Seam',
        tag: 'Bowling · Control & Bounce',
        bestFor: 'Relentless line/length accuracy, seam movement, and low lower-back injury load.',
        metrics: ['Side-On (<20° twist)', '168°–176° Brace', 'High 12 o’clock Arm'],
        summary:
          'Maintains a textbook side-on gather with minimal hip-shoulder counter-rotation, repeating the exact same high release point delivery after delivery.',
        cue: 'Show your front hip pocket to the batter at gather and pull your front elbow sharply into your ribs.',
        drill: 'Channel Target Bowling: hit a 1-meter top-of-off rectangle for 12 balls straight.',
        demoId: 'bowling-demo',
      },
      {
        name: 'Jasprit Bumrah',
        style: 'Front-On Short-Run Whip',
        tag: 'Bowling · Pace & Deception',
        bestFor: 'High late release speed off a compact run-up with natural inward angle.',
        metrics: ['Open-Chest Gather', 'Short Run-Up', 'Late Wrist Whip'],
        summary:
          'Pairs a calm, compact stuttering run-up with an ultra-fast braced front leg and natural elbow hyperextension that accelerates the ball late.',
        cue: 'Stay tall over your front leg and accelerate your bowling hand late — never rush the start.',
        drill: '6-step max-effort target balls focusing purely on late arm speed.',
        demoId: 'bowling-demo',
      },
      {
        name: 'Kane Williamson',
        style: 'Still-Head Classical Batting',
        tag: 'Batting · Timing & Balance',
        bestFor: 'Playing the ball late under the eyes on seaming or turning tracks.',
        metrics: ['Quiet Head Over Ball', 'Level Eyes', 'Compact High Elbow'],
        summary:
          'Transfers weight decisively onto a balanced base while keeping his head extraordinarily still through contact, maximizing swing consistency.',
        cue: 'Freeze your nose directly over the ball on impact and hold the finish for 2 seconds.',
        drill: 'Drop-feed cover drives focusing on stillness through impact.',
        demoId: 'batting-demo',
      },
    ],
  },

  basketball: {
    id: 'basketball',
    name: 'Basketball',
    kicker: 'SHOOTING MECHANICS BLUEPRINT',
    headline: 'LEGS LOAD · ELBOW STACKS · ARC FLOWS',
    subhead:
      'Great shooters transfer lower-body rhythm smoothly into an aligned shooting pocket and high rainbow release. Study each phase on a real shooter below.',
    diagramSvg: buildPhotoBlueprint({
      src: './assets/guides/basketball-form.jpg',
      alt: 'Real basketball player executing a textbook right-handed jump shot release with biomechanical callouts',
      footer: 'ONE-MOTION (CURRY) VS TWO-MOTION APEX (ALLEN) · 48°–57° RELEASE',
      callouts: [
        { num: '1', pinX: 280, pinY: 245, badgeX: 204, badgeY: 248, align: 'right', color: '#F5B942', title: 'VERTICAL LEG DRIVE', target: '115°–142° load → rise' },
        { num: '2', pinX: 298, pinY: 68, badgeX: 204, badgeY: 96, align: 'right', color: '#5CE1C6', title: 'STACKED ELBOW', target: '90° set · ≤10° flare' },
        { num: '3', pinX: 303, pinY: 35, badgeX: 438, badgeY: 54, align: 'left', color: '#5CE1C6', title: 'HIGH GOOSENECK', target: '48°–57° launch arc' },
      ],
    }),
    phases: [
      {
        num: '1',
        phaseName: 'Stance & Load',
        title: 'Balanced Base & Shot Pocket',
        target: '115°–142° dip',
        cue: 'Feet shoulder-width, hips dropped athletic, knees bent, and ball tucked calmly in your shooting pocket.',
        mistake: 'Standing stiff-legged forces your arms to heave the ball and breaks range.',
        drill: 'Catch-and-Dip holds: freeze the loaded pocket for 1 full second on 15 reps.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/basketball-p1-stance.jpg',
          alt: 'Real basketball shooter in athletic stance and shot pocket load',
          badge: '1 · LOAD',
          angleTag: '115°–142° Dip',
        }),
      },
      {
        num: '2',
        phaseName: 'Set Point',
        title: 'Rise & Stacked 90° Elbow',
        target: '85°–105° elbow',
        cue: 'Drive up smoothly as the ball climbs past your eye; stack your shooting elbow directly under the ball.',
        mistake: 'Flaring the elbow outward causes misses to spray left and right.',
        drill: 'Wall-plane lifts: shoot close-up keeping elbow, wrist, and eyebrow lined straight.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/basketball-p2-setpoint.jpg',
          alt: 'Real basketball shooter rising into stacked 90 degree elbow set point',
          badge: '2 · SET POINT',
          angleTag: '90° Stacked',
        }),
      },
      {
        num: '3',
        phaseName: 'Release',
        title: 'High Launch & Rainbow Arc',
        target: '48°–57° arc',
        cue: 'Extend vertically up through your toes, shoulders, and elbow so the ball leaves cleanly on a high rainbow path.',
        mistake: 'Pushing flat from the chest shrinks the effective rim opening.',
        drill: 'High-arc form shooting: launch cleanly over an imaginary tall pole in front of you.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/basketball-p3-release.jpg',
          alt: 'Real basketball shooter at peak jump shot release',
          badge: '3 · RELEASE',
          angleTag: '48°–57° Arc',
        }),
      },
      {
        num: '4',
        phaseName: 'Follow-Through',
        title: 'Frozen Gooseneck & Soft Land',
        target: 'Hold 1–2s',
        cue: 'Snap your fingers softly downward into the rim and hold your gooseneck until the ball lands, staying balanced.',
        mistake: 'Dropping your shooting arm early ruins backspin and leaves shots short.',
        drill: 'Cookie-jar holds: freeze your follow-through on 20 straight free throws.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/basketball-p4-followthrough.jpg',
          alt: 'Real basketball shooter holding gooseneck follow-through on balanced landing',
          badge: '4 · GOOSENECK',
          angleTag: 'Hold 1–2s',
        }),
      },
    ],
    checkpoints: [
      {
        title: 'Elbow Alignment Plane (Front View)',
        goodText: 'Shooting wrist, elbow, and hip stacked vertically (≤10° elbow flare).',
        faultText: '"Chicken-wing" elbow flare (>18°) pushes the shot off-axis.',
        fixCue: 'Cue: "Tuck your shooting elbow directly under the basketball."',
      },
      {
        title: 'Launch Arc Trajectory (Side View)',
        goodText: '48°–57° upward release creating a soft 44°–53° rim entry angle.',
        faultText: 'Flat chest push (<42°) shrinks the rim target zone dramatically.',
        fixCue: 'Cue: "Finish your fingers above eyebrow height toward the ceiling."',
      },
    ],
    comparisonTable: {
      caption: 'Measured Shooting Differences (Typical Optical-Tracking Reference Data)',
      headers: ['Shooter', 'Motion Type', 'Release Time', 'Launch Arc', 'Release Point'],
      rows: [
        ['Stephen Curry', 'One-motion (on ascent)', '~0.38–0.42 s', '~50°–55° entry', 'Eye / forehead level'],
        ['Ray Allen', 'Two-motion (at apex)', '~0.50–0.58 s', '~45°–49° entry', 'Above eyebrow'],
        ['Kevin Durant', 'High-point hybrid lever', '~0.46–0.52 s', '~46°–51° entry', 'High overhead (~9 ft+)'],
      ],
    },
    archetypes: [
      {
        name: 'Stephen Curry',
        style: 'Pure One-Motion Quick Release',
        tag: 'Guard · Deep Range & Speed',
        bestFor: 'Effortless 3-point range, pull-ups off the dribble, and lightning <0.42s release.',
        metrics: ['Eye-Level Set', '~0.40s Release', 'High 50°–55° Arc'],
        summary:
          'Zero pause between dip and release. Lower-body energy flows continuously through the wrist snap, creating huge range with minimal jump height.',
        cue: 'Keep the ball rising smoothly past your eyebrow and finish high off your index/middle fingers.',
        drill: 'Rapid catch-and-dip 3s releasing slightly before peak jump height.',
        demoId: 'basketball-jumpshot',
      },
      {
        name: 'Ray Allen',
        style: 'Classic Two-Motion Apex Shot',
        tag: 'Wing · Textbook Repeatability',
        bestFor: 'Balanced catch-and-shoot mid-range and tightly contested jump shots.',
        metrics: ['Above-Brow Set', '90° Tucked Elbow', 'Released at Apex'],
        summary:
          'Elevates to a crisp high set point above the eyebrow with a brief micro-pause before snapping the wrist firmly at the very top of his jump.',
        cue: 'Jump straight up, stack your elbow at 90°, pause a heartbeat, and snap cleanly down.',
        drill: 'Stop-and-pop 2-motion mid-range freezing the apex pose cleanly before every snap.',
        demoId: 'basketball-freethrow',
      },
      {
        name: 'Kevin Durant',
        style: 'High-Point Lever Release',
        tag: 'Forward · Unblockable Height',
        bestFor: 'Tall wings/forwards creating uncontested mid-range and fadeaway shots.',
        metrics: ['Overhead Release', 'Long Lever Arm', 'Smooth High Arc'],
        summary:
          'Uses pure elevation and an ultra-high release window directly above his head to shoot smoothly over outstretched contests.',
        cue: 'Elevate tall first, keep your hand centered beneath the ball, and release softly.',
        drill: 'Over-a-pad pull-ups shooting comfortably over a raised coach target.',
        demoId: 'basketball-jumpshot',
      },
    ],
  },

  volleyball: {
    id: 'volleyball',
    name: 'Volleyball',
    kicker: 'ATTACK & PLATFORM BLUEPRINT',
    headline: 'STANCE LOADS · BOW DRAWS · SPIKE WHIPS',
    subhead:
      'Every explosive spike flows through 4 clear body positions: loaded penultimate stance, airborne bow-and-arrow draw, high-reach contact whip, and soft two-foot landing.',
    diagramSvg: buildPhotoBlueprint({
      src: './assets/guides/volleyball-form.jpg',
      alt: 'Real volleyball outside hitter airborne spiking above the net with biomechanical callouts',
      footer: 'PENULTIMATE BLOCK JUMP · BOW-AND-ARROW TORQUE · ≥122% CONTACT REACH',
      callouts: [
        { num: '1', pinX: 255, pinY: 222, badgeX: 196, badgeY: 242, align: 'right', color: '#F5B942', title: 'EXPLOSIVE LIFT', target: '105°–135° plant load' },
        { num: '2', pinX: 262, pinY: 95, badgeX: 196, badgeY: 120, align: 'right', color: '#5CE1C6', title: 'CORE & GUIDE PULL', target: '30°–90° bow torque' },
        { num: '3', pinX: 286, pinY: 32, badgeX: 432, badgeY: 54, align: 'left', color: '#5CE1C6', title: 'PEAK CONTACT REACH', target: '160°+ above net' },
      ],
    }),
    phases: [
      {
        num: '1',
        phaseName: 'Stance & Plant',
        title: 'Approach Stance & Penultimate Load',
        target: '105°–135° load',
        cue: 'Take a long heel-to-toe penultimate step, drop hips low, and sweep both arms straight back before punching up.',
        mistake: 'Stopping flat-footed steals 3–5 inches from your vertical jump.',
        drill: '3×6 penultimate block jumps driving both hands high above your head.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/volleyball-p1-stance.jpg',
          alt: 'Real volleyball hitter in low penultimate approach stance with arms back',
          badge: '1 · STANCE',
          angleTag: '105°–135° Load',
        }),
      },
      {
        num: '2',
        phaseName: 'The Bow',
        title: 'Airborne Bow-and-Arrow Draw',
        target: '30°–90° elbow',
        cue: 'Open your chest to the setter in mid-air, point your guide arm up at the ball, and draw your hitting elbow high behind your ear.',
        mistake: 'Dropping your elbow below shoulder height kills whip power and strains your shoulder.',
        drill: 'Wall bow draws: 20 reps pulling elbow high behind ear while pointing guide hand tall.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/volleyball-p2-bow.jpg',
          alt: 'Real volleyball hitter airborne in bow-and-arrow draw shape',
          badge: '2 · THE BOW',
          angleTag: 'High Elbow Draw',
        }),
      },
      {
        num: '3',
        phaseName: 'The Spike',
        title: 'Peak Contact & Overhead Whip',
        target: '160°+ reach',
        cue: 'Pull your guide arm down into your ribs to fire your hitting shoulder overhead, contacting the ball high and in front with a wrist snap.',
        mistake: 'Swinging late behind your head arches the lower back and removes downward angle.',
        drill: 'High-reach self-toss snaps over a raised rope aiming for the back 3 meters.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/volleyball-p3-spike.jpg',
          alt: 'Real volleyball hitter at peak overhead spike contact above the net',
          badge: '3 · SPIKE',
          angleTag: '160°+ Contact',
        }),
      },
      {
        num: '4',
        phaseName: 'Follow-Through',
        title: 'Decelerate & Soft Two-Foot Land',
        target: 'Both feet · 135°',
        cue: 'Sweep your hitting arm cleanly across your body and absorb the landing softly on both bent knees well clear of the net.',
        mistake: 'Landing stiffly on one leg multiplies knee ACL stress and risks touching the net.',
        drill: 'Stick-landing spikes: land on two bent feet and freeze silently for 2 seconds.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/volleyball-p4-landing.jpg',
          alt: 'Real volleyball hitter completing spike follow-through and two-foot landing',
          badge: '4 · LANDING',
          angleTag: 'Soft 2-Foot Land',
        }),
      },
    ],
    checkpoints: [
      {
        title: 'Bow-and-Arrow Elbow Height',
        goodText: 'Drawing elbow pulled high above shoulder line (≥90° shoulder lift) stores safe chest torque.',
        faultText: 'Dropped elbow near ribs forces rotator-cuff strain and hits into the net.',
        fixCue: 'Cue: "Point your guide arm tall and pull your hitting elbow back above your ear."',
      },
      {
        title: 'Landing Mechanics After Spike',
        goodText: 'Even two-foot landing with soft 130°–145° bent knees absorbs impact safely.',
        faultText: 'Stiff single-leg landing spikes knee load and slows transition speed.',
        fixCue: 'Cue: "Land quietly on both balls of your feet, then sink into your knees."',
      },
    ],
    comparisonTable: {
      caption: 'Measured Volleyball Swing & Passing Differences (Biomechanical Standards)',
      headers: ['Position / Style', 'Elbow Draw', 'Contact Extension', 'Ideal Tempo', 'Primary Goal'],
      rows: [
        ['High-Ball Bow & Arrow', '30°–90° high draw', '160°–178° reach', 'High / out-of-system', 'Steep angle & shoulder health'],
        ['Circular Fast Whip', 'Compact low-to-high', '155°–172° whip', 'Quick / tempo sets', 'Max hand speed vs blocks'],
        ['Frozen-Platform Libero', '165°–180° locked', 'Zero arm swing', 'Serve receive', 'Soft rebound accuracy'],
      ],
    },
    archetypes: [
      {
        name: 'Outside Hitter — Bow & Arrow',
        style: 'High Linear Draw (Classic)',
        tag: 'Attack · Shoulder Safety & Angle',
        bestFor: 'High-ball attacking, heavy jump serves, and long-term rotator cuff health.',
        metrics: ['High Back Elbow', 'Open Chest Load', 'Steep Wrist Snap'],
        summary:
          'Draws the hitting elbow directly back above shoulder height like a bowstring, maximizing torque transfer and steep downward angles.',
        cue: 'Show your chest to the setter in mid-air, tuck your guide arm down, and reach tall.',
        drill: 'Target line & cross-court spikes focusing on identical high contact points.',
        demoId: 'volleyball-spike',
      },
      {
        name: 'Opposite — Circular Fast Whip',
        style: 'Fluid Fast-Swing (Modern)',
        tag: 'Attack · Quick Tempo Velocity',
        bestFor: 'Fast-tempo sets and deceptive wrist redirection around double blocks.',
        metrics: ['Compact Fast Draw', '2,500°/s+ Whip', 'Explosive Core Crunch'],
        summary:
          'Keeps the arm loose in a fluid circular arc so torso rotation and forearm whip violently through contact with minimal wind-up.',
        cue: 'Stay relaxed through the draw — let your core snap trigger hand speed.',
        drill: 'Down-ball tempo reps against a wall focusing on wrist snap speed.',
        demoId: 'volleyball-spike',
      },
      {
        name: 'Libero — Frozen Platform',
        style: 'Zero-Swing Rebound Passing',
        tag: 'Serve Receive · Precision',
        bestFor: 'Neutralizing heavy jump serves and delivering pinpoint out-of-system passes.',
        metrics: ['165°–180° Elbows', '28°–50° Angle', 'Knee Cushion'],
        summary:
          'Locks both elbows straight and absorbs speed smoothly with knee flexion rather than swinging the arms upward.',
        cue: 'Angle early, shrug shoulders forward, and freeze your platform until the ball leaves.',
        drill: 'Silent wall target passes: 25 reps with zero elbow bend.',
        demoId: 'volleyball-pass',
      },
    ],
  },

  soccer: {
    id: 'soccer',
    name: 'Soccer',
    kicker: 'STRIKING MECHANICS BLUEPRINT',
    headline: 'PLANT LOCKS · HIPS WHIP · CHEST CONTROLS',
    subhead:
      'Power comes from a braced plant foot and hip-to-knee whip acceleration — while trajectory (low laser vs curling dip) is controlled directly by torso lean.',
    diagramSvg: buildPhotoBlueprint({
      src: './assets/guides/soccer-form.jpg',
      alt: 'Real soccer striker executing an instep power drive with biomechanical callouts',
      footer: 'POWER DRIVE (RONALDO) VS CURLED FINESSE (MESSI) · BRACED PLANT KNEE',
      callouts: [
        { num: '1', pinX: 305, pinY: 235, badgeX: 204, badgeY: 252, align: 'right', color: '#5CE1C6', title: 'BRACED PLANT KNEE', target: '130°–152° support' },
        { num: '2', pinX: 415, pinY: 258, badgeX: 454, badgeY: 256, align: 'left', color: '#F5B942', title: 'LOCKED-LACES CONTACT', target: '≤98° coil → instep whip' },
        { num: '3', pinX: 295, pinY: 105, badgeX: 454, badgeY: 104, align: 'left', color: '#5CE1C6', title: 'CHEST OVER BALL', target: '+6° to +22° low drive' },
      ],
    }),
    phases: [
      {
        num: '1',
        phaseName: 'Plant',
        title: 'Angled Approach & Plant Foot',
        target: '130°–152° knee',
        cue: 'Approach at 30°–45° and plant your non-kicking foot beside the ball pointing at your target with a firm flexed knee.',
        mistake: 'Planting behind the ball forces you to lean back and sky the shot.',
        drill: 'Freeze-plant 3-step run-ups checking toes aim dead straight at target.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/soccer-p1-plant.jpg',
          alt: 'Real soccer striker planting non-kicking foot beside ball',
          badge: '1 · PLANT',
          angleTag: '130°–152° Knee',
        }),
      },
      {
        num: '2',
        phaseName: 'Backswing',
        title: 'Heel-to-Glute Coil & Wide Arm',
        target: '≤98° coil',
        cue: 'Coil your kicking heel high toward your glute while your opposite arm opens wide to stabilize rotational torque.',
        mistake: 'Keeping the kicking leg straight kills whip speed through the ball.',
        drill: 'Hip-snap shadow swings pausing briefly at peak heel coil.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/soccer-p2-coil.jpg',
          alt: 'Real soccer striker in kicking leg backswing coil',
          badge: '2 · COIL',
          angleTag: '≤98° Coil',
        }),
      },
      {
        num: '3',
        phaseName: 'Contact',
        title: 'Chest Over Ball & Locked Laces',
        target: '+6° to +22° lean',
        cue: 'Keep your chest and eyes stacked right over the ball and strike with your ankle locked toes-down on the laces.',
        mistake: 'Floppy ankle or leaning back loses velocity and sends the shot high.',
        drill: 'Low-bar driven targets: keep 15 crisp instep drives below waist height.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/soccer-p3-contact.jpg',
          alt: 'Real soccer striker at locked-laces instep contact',
          badge: '3 · CONTACT',
          angleTag: 'Locked Laces',
        }),
      },
      {
        num: '4',
        phaseName: 'Follow-Through',
        title: 'Target Follow-Through & Hop Land',
        target: 'Land on strike foot',
        cue: 'Drive your kicking leg cleanly toward the target and allow your momentum to hop gently onto your striking foot.',
        mistake: 'Stopping the swing at the ball robs distance and accuracy.',
        drill: 'Strike-and-hop reps: land softly 1 step forward on your kicking foot.',
        mediaHtml: buildRealPhasePhoto({
          src: './assets/guides/soccer-p4-followthrough.jpg',
          alt: 'Real soccer striker in full power follow-through',
          badge: '4 · FOLLOW',
          angleTag: 'Swing Through',
        }),
      },
    ],
    checkpoints: [
      {
        title: 'Torso Lean on Power Drives',
        goodText: 'Chest stacked forward (+6° to +22°) keeps full-power shots low and dipping.',
        faultText: 'Leaning backward skies the ball over the crossbar.',
        fixCue: 'Cue: "Keep your nose directly above the ball until after contact."',
      },
      {
        title: 'Plant Foot Spacing',
        goodText: 'Planted 5–10 cm beside the ball with toes aimed straight at target.',
        faultText: 'Planted too far behind forces reaching and ruins lace contact.',
        fixCue: 'Cue: "Step firmly right alongside the ball, never behind it."',
      },
    ],
    comparisonTable: {
      caption: 'Measured Striking Differences (Typical Match-Biomechanics Profiles)',
      headers: ['Player', 'Strike Type', 'Approach Angle', 'Torso Lean', 'Ball Flight'],
      rows: [
        ['Cristiano Ronaldo', 'Power instep / knuckle', '~35°–45° wide', '+10° to +22° forward', 'Low laser / late dip'],
        ['Lionel Messi', 'Curled side-foot finesse', '~20°–30° compact', '−4° to +4° open hip', 'High side-spin bend'],
        ['Kevin De Bruyne', 'Whipped driven cross', '~30°–40° dynamic', 'Lateral balance tilt', 'Flat dipping whip'],
      ],
    },
    archetypes: [
      {
        name: 'Cristiano Ronaldo',
        style: 'Power Instep & Dipping Knuckle',
        tag: 'Striker · Velocity & Dip',
        bestFor: 'Long-range driven lasers, dipping free kicks, and ruthless box finishes.',
        metrics: ['35°–45° Approach', 'Chest Over Ball', 'Locked Instep Whip'],
        summary:
          'Drives aggressively onto the balls of the feet, plants firmly beside the ball, and stacks his chest forward through a violent lower-leg whip.',
        cue: 'Keep your chin over the ball, lock toes down, and hop forward onto your striking foot.',
        drill: 'Low-bar driven targets: keep 15 full-power strikes strictly below waist height.',
        demoId: 'soccer-instep',
      },
      {
        name: 'Lionel Messi',
        style: 'Precision Curl & Finesse',
        tag: 'Playmaker · Spin & Placement',
        bestFor: 'Far-post side-netting finishes and curling free kicks over defensive walls.',
        metrics: ['Compact Approach', 'Open-Hip Lean', 'High Side-Spin'],
        summary:
          'Uses a compact backswing paired with lateral torso tilt so his instep wraps effortlessly across the ball for sudden late curve.',
        cue: 'Open your hip early, lean slightly away from the ball, and brush smoothly toward the far post.',
        drill: 'Dummy-gate far-post curl: bend 15 strikes around a mannequin inside the back post.',
        demoId: 'soccer-finesse',
      },
      {
        name: 'Kevin De Bruyne',
        style: 'Whipped Dead-Ball & Driven Cross',
        tag: 'Midfielder · Accuracy & Curve',
        bestFor: 'Early whipped crosses, switched balls, and bending dead-ball deliveries.',
        metrics: ['Wide Balance Arm', 'Lateral Sweep', 'High Follow-Through'],
        summary:
          'Balances hip-shoulder counter-rotation with a wide non-kicking arm to whip flat, bending deliveries into tight corridors.',
        cue: 'Reach your non-kicking arm wide as your leg cocks, then pull it tight on contact.',
        drill: 'Zone-switch whipped balls: land 12 bending passes inside a 3m target box.',
        demoId: 'soccer-finesse',
      },
    ],
  },
};
