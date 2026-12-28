/**
 * FormLab v3.3 — Real-Athlete Visual Biomechanics Blueprint Guides,
 * 4-Phase Step-by-Step Sequences & DO/DON'T Fault Diagrams
 * Zero external dependencies.
 */

function buildPhaseSvg({ label = '', figureSvg = '', badge = '', floorY = 148 }) {
  return `<svg viewBox="0 0 240 170" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">
    <defs>
      <radialGradient id="pgGlow" cx="50%" cy="48%" r="58%">
        <stop offset="0%" stop-color="#5CE1C6" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#0A0E12" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="240" height="170" fill="#0A0E12"/>
    <rect width="240" height="170" fill="url(#pgGlow)"/>
    <line x1="16" y1="${floorY}" x2="224" y2="${floorY}" stroke="rgba(255,255,255,0.14)" stroke-width="1.2"/>
    <line x1="120" y1="18" x2="120" y2="${floorY}" stroke="rgba(255,255,255,0.06)" stroke-width="1" stroke-dasharray="3 4"/>
    ${figureSvg}
    ${
      badge
        ? `<rect x="10" y="10" rx="6" width="${Math.max(58, badge.length * 6.4 + 14)}" height="18" fill="rgba(12,18,22,0.86)" stroke="rgba(92,225,198,0.34)" stroke-width="0.9"/>
           <text x="17" y="22.5" fill="#7AF0D8" font-size="9" font-weight="700" font-family="system-ui,-apple-system,sans-serif">${badge}</text>`
        : ''
    }
  </svg>`;
}

function buildFaultSvg({ isGood = true, figureSvg = '', note = '' }) {
  const stroke = isGood ? '#5CE1C6' : '#FF5C6C';
  return `<svg viewBox="0 0 180 132" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${note}">
    <rect width="180" height="132" fill="#0A0E12"/>
    <circle cx="90" cy="64" r="54" fill="${stroke}" fill-opacity="0.06"/>
    <line x1="14" y1="114" x2="166" y2="114" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
    ${figureSvg}
    ${
      note
        ? `<text x="90" y="126" text-anchor="middle" fill="${isGood ? '#7AF0D8' : '#FF9BA5'}" font-size="8.8" font-weight="700" font-family="system-ui,-apple-system,sans-serif">${note}</text>`
        : ''
    }
  </svg>`;
}

function buildPhotoBlueprint({ src, alt, footer, callouts }) {
  const pinMarkup = callouts.map((c) => {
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
  }).join('');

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
      'High-speed bowling and balanced batting both start from the ground up. Anchor your base, separate hips from shoulders, then let the upper body whip through a stable head.',
    diagramSvg: buildPhotoBlueprint({
      src: './assets/guides/cricket-form.jpg',
      alt: 'Real cricket fast bowler in side-on delivery stride with kinetic-chain callouts',
      footer: 'BRACED FRONT LEG · HIP-TO-SHOULDER SEPARATION · ≤15° ICC ARM EXTENSION',
      callouts: [
        { num: '1', pinX: 356, pinY: 256, badgeX: 438, badgeY: 256, align: 'left', color: '#5CE1C6', title: 'BRACED FRONT KNEE', target: '158°–180° block' },
        { num: '2', pinX: 300, pinY: 162, badgeX: 204, badgeY: 174, align: 'right', color: '#F5B942', title: 'TRUNK & FRONT ARM', target: 'Strong pull into ribs' },
        { num: '3', pinX: 334, pinY: 74, badgeX: 438, badgeY: 72, align: 'left', color: '#5CE1C6', title: 'HIGH RELEASE ARC', target: '≤15° ICC flex delta' },
      ],
    }),
    steps: [
      {
        num: '1',
        title: 'Hips Rotate First',
        target: '1.4x–2.0x torso stride',
        why: 'At back-foot contact, let your pelvis begin turning toward the target while your shoulders stay coiled back (hip-shoulder separation).',
        mistake: 'Rotating chest and hips together ("mixed action") drains pace and increases lower-back stress.',
        drill: 'Walk-Through Separation Drills: pause at gather with hips slightly open and back shoulder still pointing down the pitch.',
      },
      {
        num: '2',
        title: 'Trunk Follows & Head Stays Quiet',
        target: '158°–180° braced front knee',
        why: 'A braced front knee turns horizontal run-up momentum into forward whip speed like slamming on the brakes of a catapult.',
        mistake: 'Collapsing the front knee or falling away to the leg side leaks ball speed and ruins line accuracy.',
        drill: 'Stiff-Leg Medicine Ball Slams off a 3-step run-up focusing on landing on a locked front heel.',
      },
      {
        num: '3',
        title: 'Speed Flows Through Release',
        target: '≤ 15° elbow flex delta (ICC)',
        why: 'The bowling arm accelerates last from stored shoulder torque, releasing tall past your ear with a clean seam and sweeping through across the front hip.',
        mistake: 'Forcing the elbow bent then snapping straight wastes whip speed and risks an illegal extension.',
        drill: 'Mirror High-Release Walk-Ins: 15 slow reps brushing your ear with your bicep at peak release.',
      },
    ],
    phases: [
      {
        num: '1',
        phaseName: 'Gather',
        title: 'Side-On Gather & Coil',
        target: 'Eyes locked',
        cue: 'Coil smoothly side-on with your front arm high and bowling hand tucked close under your chin.',
        mistake: 'Dropping your front arm early opens the chest too soon and kills pace.',
        drill: '10 slow walk-in gathers pausing with front elbow pointing down the pitch.',
        svg: buildPhaseSvg({
          label: 'Cricket phase 1: Side-on gather and coil',
          badge: '1 · GATHER',
          figureSvg: `
            <circle cx="116" cy="40" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M114 49L112 88" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M113 56L138 42L148 30" stroke="#5CE1C6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M113 56L98 66L106 54" stroke="#F5B942" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="106" cy="54" r="3.6" fill="#FF5C6C"/>
            <path d="M112 88L98 118L94 146" stroke="#F7F9FB" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M112 88L130 108L118 128" stroke="#5CE1C6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M148 30L164 26" stroke="#5CE1C6" stroke-width="1.4" stroke-dasharray="3 3" marker-end=""/>
            <text x="166" y="30" fill="#5CE1C6" font-size="8.5" font-weight="700">Front arm high</text>
          `,
        }),
      },
      {
        num: '2',
        phaseName: 'Back-Foot',
        title: 'Back-Foot Contact & Hip Lead',
        target: 'Coil & separate',
        cue: 'Land your back foot parallel to the crease while hips begin turning forward and shoulders stay coiled back.',
        mistake: 'Rotating hips and shoulders together ("mixed action") drains power and stresses the lower back.',
        drill: 'Pause-at-BFF walk-throughs keeping your back shoulder pointing at the target.',
        svg: buildPhaseSvg({
          label: 'Cricket phase 2: Back-foot contact and hip separation',
          badge: '2 · BACK-FOOT',
          figureSvg: `
            <circle cx="110" cy="48" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M108 57L100 94" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M107 63L136 52L152 38" stroke="#5CE1C6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M107 63L78 72L64 88" stroke="#F5B942" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="64" cy="88" r="3.6" fill="#FF5C6C"/>
            <path d="M100 94L92 122L90 146" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M100 94L130 110L148 130" stroke="#F7F9FB" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M88 94A16 16 0 0 0 116 94" stroke="#F5B942" stroke-width="1.8" stroke-dasharray="3 2"/>
            <text x="148" y="96" fill="#F5B942" font-size="8.5" font-weight="700">Hip-shoulder</text>
            <text x="148" y="106" fill="#F5B942" font-size="8.5" font-weight="700">coil</text>
          `,
        }),
      },
      {
        num: '3',
        phaseName: 'Release',
        title: 'Braced Front Knee & High Release',
        target: '158°–180° brace',
        cue: 'Lock your front leg to whip the trunk forward, pull your front arm into your ribs, and release tall past your ear.',
        mistake: 'Collapsing the front knee or straightening a bent elbow (≥15° ICC limit).',
        drill: '3-step stiff-leg release drills brushing bicep lightly against the ear.',
        svg: buildPhaseSvg({
          label: 'Cricket phase 3: Braced front leg and high release',
          badge: '3 · RELEASE',
          figureSvg: `
            <path d="M188 148V122M194 148V122M200 148V122" stroke="#F5B942" stroke-width="1.6" stroke-linecap="round" opacity="0.6"/>
            <circle cx="122" cy="52" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M120 60L106 94" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M119 64L126 30L132 16" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="136" cy="14" r="4" fill="#FF5C6C"/>
            <path d="M119 64L104 82L116 90" stroke="#F5B942" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M106 94L134 120L142 146" stroke="#5CE1C6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M106 94L78 118L60 140" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M136 14Q176 26 212 58" stroke="#F5B942" stroke-width="1.6" stroke-dasharray="4 3"/>
            <text x="148" y="138" fill="#5CE1C6" font-size="8.5" font-weight="700">172°</text>
            <text x="52" y="48" fill="#7AF0D8" font-size="8.4" font-weight="700">≤15° flex</text>
          `,
        }),
      },
      {
        num: '4',
        phaseName: 'Follow-Through',
        title: 'Balanced Full Follow-Through',
        target: 'Finish straight',
        cue: 'Let your bowling arm sweep naturally across your front hip and stride straight toward the batter.',
        mistake: 'Cutting off the follow-through short strains the shoulder and drops consistency.',
        drill: 'Run-through finishes: bowl and smoothly carry momentum 3 steps past the pop crease.',
        svg: buildPhaseSvg({
          label: 'Cricket phase 4: Follow-through across front hip',
          badge: '4 · FOLLOW-THROUGH',
          figureSvg: `
            <circle cx="132" cy="58" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M128 66L106 96" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M124 72L138 96L120 112" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M124 72L102 80L88 68" stroke="#F7F9FB" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M106 96L134 120L148 146" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M106 96L82 112L68 128" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M144 48C162 72 152 104 122 112" stroke="#F5B942" stroke-width="1.6" stroke-dasharray="4 3"/>
            <text x="150" y="96" fill="#F5B942" font-size="8.5" font-weight="700">Across hip</text>
          `,
        }),
      },
    ],
    faultComparisons: [
      {
        title: 'Front Knee Block at Release',
        fixCue: 'Slam your front heel down firmly so energy whips up into the ball instead of sinking into a bent knee.',
        doSvg: buildFaultSvg({
          isGood: true,
          note: '170° Braced Block',
          figureSvg: `
            <circle cx="96" cy="28" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M94 35L82 66" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M94 38L102 14" stroke="#5CE1C6" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M82 66L108 90L116 112" stroke="#5CE1C6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M82 66L58 88L46 112" stroke="#F7F9FB" stroke-width="2.2" stroke-linecap="round"/>
          `,
        }),
        dontSvg: buildFaultSvg({
          isGood: false,
          note: 'Collapsed Knee (<145°)',
          figureSvg: `
            <circle cx="96" cy="40" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M94 47L82 74" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M94 50L106 26" stroke="#F5B942" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M82 74L118 86L106 112" stroke="#FF5C6C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M82 74L58 92L46 112" stroke="#F7F9FB" stroke-width="2.2" stroke-linecap="round"/>
          `,
        }),
      },
      {
        title: 'Spine Alignment at Delivery',
        fixCue: 'Stay tall over your front hip with your eyes level — avoid leaning away to the leg side.',
        doSvg: buildFaultSvg({
          isGood: true,
          note: 'Tall Upright Spine',
          figureSvg: `
            <line x1="90" y1="16" x2="90" y2="112" stroke="rgba(92,225,198,0.28)" stroke-dasharray="3 3"/>
            <circle cx="90" cy="30" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M90 37V72M74 46H106M90 72L78 112M90 72L102 112" stroke="#5CE1C6" stroke-width="2.6" stroke-linecap="round"/>
          `,
        }),
        dontSvg: buildFaultSvg({
          isGood: false,
          note: 'Falling Away (>20°)',
          figureSvg: `
            <line x1="90" y1="16" x2="90" y2="112" stroke="rgba(255,92,108,0.26)" stroke-dasharray="3 3"/>
            <circle cx="64" cy="34" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M68 40L88 74M54 54L82 40M88 74L76 112M88 74L104 112" stroke="#FF5C6C" stroke-width="2.6" stroke-linecap="round"/>
          `,
        }),
      },
    ],
    archetypes: [
      {
        name: 'Glenn McGrath & Wasim Akram',
        style: 'Classical Side-On Seam',
        tag: 'Bowling · Control & Swing',
        bestFor: 'Consistent line/length, outswing, and low injury risk.',
        metrics: ['Aligned Hips/Shoulders', 'Tall 170°+ Brace', 'High 12 o’clock Arm'],
        summary: 'Side-on back foot with minimal counter-rotation keeps the spine safely aligned and repeats the exact same release point ball after ball.',
        cue: 'Show your front hip pocket to the batter at gather and pull your front elbow sharply into your ribs.',
        drill: 'Target-Zone Channel Bowling: hit a 1-meter top-of-off rectangle for 12 balls straight.',
        demoId: 'bowling-demo',
      },
      {
        name: 'Jasprit Bumrah & Shoaib Akhtar',
        style: 'Front-On Whip & Hyperextension',
        tag: 'Bowling · Pace & Deception',
        bestFor: 'Explosive short-run pace and deceptive release angle.',
        metrics: ['Open Chest Gather', 'Rapid Braced Block', 'Late Whip Acceleration'],
        summary: 'Uses natural open-chest alignment plus a violently braced front leg so the entire kinetic chain fires rapidly toward the target.',
        cue: 'Stay tall over the front knee and snap your bowling hand late — never muscle the ball early.',
        drill: 'Short-Run Max-Effort Target Balls (6 steps) focusing purely on late arm speed.',
        demoId: 'bowling-demo',
      },
      {
        name: 'Kane Williamson vs Virat Kohli',
        style: 'Still-Head Classical vs Dynamic Power',
        tag: 'Batting · Timing & Balance',
        bestFor: 'Late contact under the eyes vs aggressive gap-piercing drives.',
        metrics: ['Head Over Front Knee', 'Level Eyes', 'High Top-Hand Elbow'],
        summary: 'Both keep their head remarkably still at ball impact; Williamson plays even later under his eyes while Kohli adds a higher backlift whip.',
        cue: 'Keep your nose over the ball on impact and let your top elbow lead cleanly down the target line.',
        drill: 'Drop-Feed Cover Drives focusing on freezing the head and holding the finish for 2 seconds.',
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
      'Great shooters transfer lower-body rhythm smoothly into an aligned shooting pocket and high rainbow release. Compare the 3 elite NBA shooting blueprints below.',
    diagramSvg: buildPhotoBlueprint({
      src: './assets/guides/basketball-form.jpg',
      alt: 'Real basketball player executing a textbook right-handed jump shot release with biomechanical callouts',
      footer: 'ONE-MOTION (CURRY) VS TWO-MOTION APEX (ALLEN / KD) · 48°–57° RELEASE',
      callouts: [
        { num: '1', pinX: 308, pinY: 238, badgeX: 204, badgeY: 248, align: 'right', color: '#F5B942', title: 'VERTICAL LEG DRIVE', target: '115°–142° load → rise' },
        { num: '2', pinX: 336, pinY: 112, badgeX: 204, badgeY: 122, align: 'right', color: '#5CE1C6', title: 'STACKED ELBOW', target: '90° set · ≤10° flare' },
        { num: '3', pinX: 376, pinY: 56, badgeX: 468, badgeY: 64, align: 'left', color: '#5CE1C6', title: 'HIGH GOOSENECK', target: '48°–57° launch arc' },
      ],
    }),
    steps: [
      {
        num: '1',
        title: 'Legs Load Into One Smooth Rhythm',
        target: '115°–142° knee dip',
        why: 'Power for deep shots comes from hips rising in sync with your ball lift — shooting arms should aim, not heave.',
        mistake: 'Separating legs and arms too early makes you lose effortless range from 3-point distance.',
        drill: 'Ball-Hip Sync Drill: catch, dip knees and ball together, and release in one fluid upward wave.',
      },
      {
        num: '2',
        title: 'Stack the Elbow Under the Ball',
        target: '85°–105° set · ≤ 10° flare',
        why: 'When elbow, hip, and rim sit in one vertical plane, misses stay straight instead of drifting left or right.',
        mistake: '"Chicken wing" elbow flare forces the guide hand to push the ball off-axis.',
        drill: 'One-Hand Form Shooting (3 ft): 20 swishes focusing purely on a clean elbow-to-rim line.',
      },
      {
        num: '3',
        title: 'Launch High & Freeze the Gooseneck',
        target: '48°–57° launch · 44°–53° entry',
        why: 'Higher entry arcs widen the effective target area of the hoop dramatically, rewarding soft shooter’s bounces.',
        mistake: 'Pushing flat off the chest shrinks the rim opening and forces perfect distance every time.',
        drill: 'Rainbow Over-the-Hand Drill: hold your gooseneck frozen until the ball bounces twice.',
      },
    ],
    phases: [
      {
        num: '1',
        phaseName: 'Stance & Load',
        title: 'Balanced Base & Shot Pocket',
        target: '115°–142° dip',
        cue: 'Feet shoulder-width, hips dropped athletic, knees bent, and ball tucked calmly in your shooting pocket.',
        mistake: 'Standing stiff-legged forces your arms to heave the ball and breaks range.',
        drill: 'Catch-and-Dip holds: freeze the loaded athletic pocket for 1 full second on 15 reps.',
        svg: buildPhaseSvg({
          label: 'Basketball phase 1: Athletic stance and shot pocket load',
          badge: '1 · LOAD',
          figureSvg: `
            <circle cx="104" cy="54" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M102 62L92 98" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M100 68L116 84L130 78" stroke="#5CE1C6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="134" cy="76" r="6.5" stroke="#F5B942" stroke-width="1.8" fill="rgba(245,185,66,0.22)"/>
            <path d="M92 98L112 122L98 146" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M92 98L104 124L90 146" stroke="#F7F9FB" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M105 114A12 12 0 0 1 108 130" stroke="#F5B942" stroke-width="1.8"/>
            <text x="122" y="126" fill="#F5B942" font-size="8.5" font-weight="700">128°</text>
          `,
        }),
      },
      {
        num: '2',
        phaseName: 'Set Point',
        title: 'Rise & Stacked 90° Elbow',
        target: '85°–105° elbow',
        cue: 'Drive up smoothly as the ball climbs past your eye; stack your shooting elbow directly under the ball.',
        mistake: 'Flaring the elbow outward causes misses to spray left and right.',
        drill: 'Wall-Plane Lifts: shoot close-up keeping elbow, wrist, and eyebrow lined straight.',
        svg: buildPhaseSvg({
          label: 'Basketball phase 2: Stacked 90 degree elbow set point',
          badge: '2 · SET POINT',
          figureSvg: `
            <circle cx="106" cy="48" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M104 56L102 92" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M104 62L126 62L126 38" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="126" cy="30" r="6.8" stroke="#F5B942" stroke-width="1.8" fill="rgba(245,185,66,0.22)"/>
            <line x1="126" y1="30" x2="126" y2="146" stroke="rgba(92,225,198,0.22)" stroke-dasharray="3 3"/>
            <path d="M102 92L108 120L100 146" stroke="#F7F9FB" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <rect x="119" y="55" width="7" height="7" stroke="#F5B942" stroke-width="1.4" fill="none"/>
            <text x="134" y="64" fill="#F5B942" font-size="8.5" font-weight="700">90° stack</text>
          `,
        }),
      },
      {
        num: '3',
        phaseName: 'Release',
        title: 'High Launch & Rainbow Arc',
        target: '48°–57° arc',
        cue: 'Extend vertically up through your toes, shoulders, and elbow so the ball leaves cleanly on a high rainbow path.',
        mistake: 'Pushing flat from the chest shrinks the rim target area.',
        drill: 'High-Arc Form Shooting: shoot over an imaginary tall pole straight in front of you.',
        svg: buildPhaseSvg({
          label: 'Basketball phase 3: High release and 52 degree rainbow arc',
          badge: '3 · RELEASE',
          figureSvg: `
            <path d="M196 42H214M208 42V56" stroke="#F5B942" stroke-width="1.8" stroke-linecap="round"/>
            <circle cx="96" cy="52" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M96 60L98 96" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M96 64L114 40L128 24" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M98 96L102 124L96 142" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M132 22Q166 -4 198 40" stroke="#F5B942" stroke-width="1.8" stroke-dasharray="4 3"/>
            <circle cx="152" cy="14" r="6" stroke="#F5B942" stroke-width="1.6" fill="rgba(245,185,66,0.22)"/>
            <line x1="128" y1="24" x2="174" y2="24" stroke="rgba(255,255,255,0.18)" stroke-dasharray="2 3"/>
            <text x="138" y="38" fill="#F5B942" font-size="8.5" font-weight="700">52° arc</text>
          `,
        }),
      },
      {
        num: '4',
        phaseName: 'Follow-Through',
        title: 'Frozen Gooseneck & Soft Land',
        target: 'Hold 1–2s',
        cue: 'Snap your fingers softly downward into the rim and hold your gooseneck until the ball lands, staying balanced.',
        mistake: 'Dropping your shooting arm early ruins backspin and short-arms shots.',
        drill: 'Cookie-Jar Holds: freeze your follow-through on 20 straight free throws.',
        svg: buildPhaseSvg({
          label: 'Basketball phase 4: Gooseneck follow-through and balanced landing',
          badge: '4 · GOOSENECK',
          figureSvg: `
            <circle cx="102" cy="50" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M102 58L100 94" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M102 62L122 36L134 26L142 36" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M100 94L112 120L106 146" stroke="#5CE1C6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M100 94L90 120L92 146" stroke="#F7F9FB" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="138" cy="30" r="10" stroke="#F5B942" stroke-width="1.3" stroke-dasharray="3 2"/>
            <text x="148" y="48" fill="#7AF0D8" font-size="8.5" font-weight="700">Hold gooseneck</text>
          `,
        }),
      },
    ],
    faultComparisons: [
      {
        title: 'Shooting Elbow Alignment (Front View)',
        fixCue: 'Tuck your shooting elbow directly under the ball so wrist, elbow, and hip form one clean vertical plane.',
        doSvg: buildFaultSvg({
          isGood: true,
          note: 'Stacked Plane (≤10°)',
          figureSvg: `
            <line x1="104" y1="14" x2="104" y2="112" stroke="rgba(92,225,198,0.32)" stroke-dasharray="3 3"/>
            <circle cx="90" cy="30" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M90 37V72M90 72L80 112M90 72L100 112" stroke="#F7F9FB" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M74 44L104 44L104 24" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="104" cy="18" r="5.5" fill="rgba(245,185,66,0.3)" stroke="#F5B942" stroke-width="1.5"/>
          `,
        }),
        dontSvg: buildFaultSvg({
          isGood: false,
          note: 'Elbow Flare (>18°)',
          figureSvg: `
            <circle cx="90" cy="30" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M90 37V72M90 72L80 112M90 72L100 112" stroke="#F7F9FB" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M76 44L126 54L104 26" stroke="#FF5C6C" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="104" cy="18" r="5.5" fill="rgba(245,185,66,0.3)" stroke="#F5B942" stroke-width="1.5"/>
          `,
        }),
      },
      {
        title: 'Shot Arc Trajectory',
        fixCue: 'Finish your fingers high above your eyebrow to create a soft rainbow entry angle into the rim.',
        doSvg: buildFaultSvg({
          isGood: true,
          note: 'High Rainbow (50°)',
          figureSvg: `
            <path d="M138 48H156M152 48V62" stroke="#F5B942" stroke-width="1.6"/>
            <circle cx="42" cy="70" r="6" fill="rgba(92,225,198,0.28)" stroke="#5CE1C6" stroke-width="1.6"/>
            <path d="M46 66Q96 2 146 46" stroke="#5CE1C6" stroke-width="2.4" stroke-dasharray="4 3"/>
          `,
        }),
        dontSvg: buildFaultSvg({
          isGood: false,
          note: 'Flat Line Drive (34°)',
          figureSvg: `
            <path d="M138 48H156M152 48V62" stroke="#F5B942" stroke-width="1.6"/>
            <circle cx="42" cy="70" r="6" fill="rgba(255,92,108,0.28)" stroke="#FF5C6C" stroke-width="1.6"/>
            <path d="M46 68Q96 42 144 48" stroke="#FF5C6C" stroke-width="2.4" stroke-dasharray="4 3"/>
          `,
        }),
      },
    ],
    archetypes: [
      {
        name: 'Stephen Curry',
        style: 'Pure One-Motion Quick Release',
        tag: 'Guard · Deep Range & Speed',
        bestFor: 'Effortless 3-point range, pull-ups off the dribble, and lightning <0.4s release.',
        metrics: ['Eye-Level Set Point', '55°–58° High Arc', 'Released on Ascent'],
        summary: 'Zero pause between dip and release. Lower-body momentum flows continuously through the wrist snap, generating huge range with minimal jump.',
        cue: 'Keep the ball rising continuously past your eyebrow and finish high off your index/middle fingers.',
        drill: 'Rapid Catch-and-Dip 3s: shoot 10 quick-trigger shots releasing slightly before peak jump height.',
        demoId: 'basketball-jumpshot',
      },
      {
        name: 'Ray Allen',
        style: 'Classic Two-Motion Apex Shot',
        tag: 'Wing · Textbook Repeatability',
        bestFor: 'Balanced catch-and-shoot mid-range and tight defender contests.',
        metrics: ['Above-Brow Set Point', '90° Tucked Elbow', 'Released at Apex'],
        summary: 'Brings the ball to a crisp high set point above the eyebrow with a micro-pause before snapping the wrist aggressively at the peak of the jump.',
        cue: 'Jump straight up, lock your elbow cleanly at 90°, pause a heartbeat, and snap down hard.',
        drill: 'Stop-and-Pop 2-Motion Mid-Range: freeze the apex pose cleanly before every snap.',
        demoId: 'basketball-freethrow',
      },
      {
        name: 'Kevin Durant',
        style: 'High-Point Lever Release (Hybrid)',
        tag: 'Forward · Unblockable Elevation',
        bestFor: 'Tall wings/forwards creating uncontested mid-range and fadeaway shots.',
        metrics: ['Ultra-High Set Point', '9 ft+ Release Plane', 'Smooth Leverage'],
        summary: 'Releases extremely high above the head with slight elbow tuck compensation, using pure length and leverage to shoot comfortably over contests.',
        cue: 'Elevate tall first, keep the hand directly centered beneath the ball, and let the wrist finish softly.',
        drill: 'Over-a-Stick Pull-Ups: shoot over a coach holding a pad high overhead to groove a tall release.',
        demoId: 'basketball-jumpshot',
      },
    ],
  },

  volleyball: {
    id: 'volleyball',
    name: 'Volleyball',
    kicker: 'ATTACK & PLATFORM BLUEPRINT',
    headline: 'PLANT ANCHORS · BOW DRAWS · WHIP FIRES',
    subhead:
      'Explosive spikes use a bow-and-arrow shoulder load exceeding 2,500°/s of internal rotation, while great passing freezes a flat rebound platform with zero arm swing.',
    diagramSvg: buildPhotoBlueprint({
      src: './assets/guides/volleyball-form.jpg',
      alt: 'Real volleyball outside hitter airborne spiking above the net with biomechanical callouts',
      footer: 'PENULTIMATE BLOCK JUMP · BOW-AND-ARROW TORQUE · ≥122% CONTACT REACH',
      callouts: [
        { num: '1', pinX: 312, pinY: 274, badgeX: 204, badgeY: 278, align: 'right', color: '#F5B942', title: 'EXPLOSIVE LIFT', target: '105°–135° plant load' },
        { num: '2', pinX: 344, pinY: 158, badgeX: 204, badgeY: 166, align: 'right', color: '#5CE1C6', title: 'CORE & GUIDE PULL', target: '30°–90° bow torque' },
        { num: '3', pinX: 374, pinY: 36, badgeX: 204, badgeY: 56, align: 'right', color: '#5CE1C6', title: 'PEAK CONTACT REACH', target: '160°+ above net' },
      ],
    }),
    steps: [
      {
        num: '1',
        title: 'Penultimate Plant & Two-Arm Swing',
        target: '105°–135° knee load',
        why: 'A longer heel-to-toe second-to-last step brakes horizontal speed and converts it into explosive vertical lift.',
        mistake: 'Jumping off a flat, narrow step steals 3–5 inches from your attack height.',
        drill: 'Penultimate Block Jumps: 3×6 explosive 2-step jumps driving both arms high.',
      },
      {
        num: '2',
        title: 'Bow-and-Arrow Elbow Draw',
        target: '30°–90° elbow · ≥90° shoulder',
        why: 'Pulling the elbow high behind your ear shortens arm inertia while storing huge elastic torque across the chest.',
        mistake: 'Dropping the elbow below the shoulder ("low draw") strains the rotator cuff and hits into the net.',
        drill: 'High-Elbow Band External Rotations + Wall Bow Draws (20 slow-to-fast reps).',
      },
      {
        num: '3',
        title: 'Whip High & Snap Through',
        target: '160°+ contact · ≥122% reach',
        why: 'Pulling your guide arm down into your ribs whips your hitting shoulder overhead to contact the ball high and in front.',
        mistake: 'Swinging late or under the ball arches the lower back and cuts downward angle.',
        drill: 'Self-Toss High Contact Snap: strike over a raised rope aiming for the back 3 meters.',
      },
    ],
    phases: [
      {
        num: '1',
        phaseName: 'Stance & Plant',
        title: 'Approach Stance & Penultimate Load',
        target: '105°–135° load',
        cue: 'Take a long heel-to-toe penultimate step, drop hips low, and sweep both arms straight back before punching up.',
        mistake: 'Stopping flat-footed steals 3–5 inches from your vertical jump.',
        drill: '3×6 penultimate block jumps driving both hands high above your head.',
        svg: buildPhaseSvg({
          label: 'Volleyball phase 1: Stance and penultimate plant load',
          badge: '1 · STANCE',
          figureSvg: `
            <circle cx="114" cy="58" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M110 66L90 96" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M106 72L68 62" stroke="#F5B942" stroke-width="2.8" stroke-linecap="round"/>
            <path d="M106 72L76 80" stroke="#F5B942" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>
            <path d="M90 96L122 118L108 146" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M90 96L108 124L84 146" stroke="#F7F9FB" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M62 60C58 76 66 94 94 102" stroke="#F5B942" stroke-width="1.5" stroke-dasharray="3 3"/>
            <text x="128" y="122" fill="#5CE1C6" font-size="8.5" font-weight="700">118° load</text>
            <text x="40" y="54" fill="#F5B942" font-size="8.2" font-weight="700">Arms back</text>
          `,
        }),
      },
      {
        num: '2',
        phaseName: 'The Bow',
        title: 'Airborne Bow-and-Arrow Draw',
        target: '30°–90° elbow',
        cue: 'Open your chest to the setter in mid-air, point your guide arm up at the ball, and draw your hitting elbow high behind your ear.',
        mistake: 'Dropping your elbow below shoulder height kills whip power and strains your shoulder.',
        drill: 'Wall Bow Draws: 20 reps drawing elbow high behind ear while pointing guide hand tall.',
        svg: buildPhaseSvg({
          label: 'Volleyball phase 2: Making the bow in mid-air',
          badge: '2 · THE BOW',
          figureSvg: `
            <line x1="186" y1="48" x2="186" y2="148" stroke="rgba(255,255,255,0.22)" stroke-width="2" stroke-dasharray="4 3"/>
            <circle cx="174" cy="28" r="6.5" stroke="#F5B942" stroke-width="1.7" fill="rgba(245,185,66,0.22)"/>
            <circle cx="116" cy="48" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M114 56L106 90" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M113 62L144 42L160 28" stroke="#5CE1C6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M113 62L80 58L70 38" stroke="#F5B942" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M106 90L88 110L74 128" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M106 90L116 112L102 132" stroke="#F7F9FB" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M74 34A22 22 0 0 1 116 32" stroke="#F5B942" stroke-width="1.4" stroke-dasharray="2 2"/>
            <text x="20" y="38" fill="#F5B942" font-size="8.2" font-weight="700">High bow</text>
            <text x="136" y="70" fill="#7AF0D8" font-size="8" font-weight="700">Guide arm</text>
          `,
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
        svg: buildPhaseSvg({
          label: 'Volleyball phase 3: Peak contact spike above the net',
          badge: '3 · SPIKE',
          figureSvg: `
            <line x1="176" y1="62" x2="176" y2="148" stroke="rgba(255,255,255,0.28)" stroke-width="2.2" stroke-dasharray="4 3"/>
            <circle cx="144" cy="18" r="6.8" stroke="#F5B942" stroke-width="1.8" fill="rgba(245,185,66,0.26)"/>
            <circle cx="114" cy="54" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M114 62L108 94" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M114 64L128 38L140 22" stroke="#5CE1C6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M114 64L96 80L106 88" stroke="#F5B942" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M108 94L118 116L108 134" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M108 94L92 114L84 132" stroke="#F7F9FB" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M150 22L210 82" stroke="#F5B942" stroke-width="1.8" stroke-dasharray="4 3"/>
            <text x="160" y="34" fill="#7AF0D8" font-size="8.2" font-weight="700">168° snap</text>
          `,
        }),
      },
      {
        num: '4',
        phaseName: 'Follow-Through',
        title: 'Decelerate & Soft Two-Foot Land',
        target: 'Both feet · 135°',
        cue: 'Sweep your hitting arm cleanly across your body and absorb the landing softly on both knees well clear of the net.',
        mistake: 'Landing stiffly on one leg multiplies knee ACL stress and risks touching the net.',
        drill: 'Stick-Landing Spikes: land on two bent feet and freeze silently for 2 seconds.',
        svg: buildPhaseSvg({
          label: 'Volleyball phase 4: Follow-through and balanced two-foot landing',
          badge: '4 · LANDING',
          figureSvg: `
            <line x1="186" y1="54" x2="186" y2="148" stroke="rgba(255,255,255,0.2)" stroke-width="2" stroke-dasharray="4 3"/>
            <circle cx="114" cy="58" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M112 66L102 96" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M110 70L132 92L116 108" stroke="#5CE1C6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M110 70L92 84L84 74" stroke="#F7F9FB" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M102 96L122 120L110 146" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M102 96L86 120L80 146" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M132 48C148 70 142 96 118 106" stroke="#F5B942" stroke-width="1.5" stroke-dasharray="3 3"/>
            <text x="128" y="138" fill="#7AF0D8" font-size="8.2" font-weight="700">2-foot soft land</text>
          `,
        }),
      },
    ],
    faultComparisons: [
      {
        title: 'Bow-and-Arrow Elbow Height',
        fixCue: 'Keep your drawing elbow above shoulder height like pulling a bowstring — never drop it down near your ribs.',
        doSvg: buildFaultSvg({
          isGood: true,
          note: 'High Elbow Draw',
          figureSvg: `
            <circle cx="94" cy="34" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M92 41L86 74M86 74L74 106M86 74L98 106" stroke="#F7F9FB" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M92 46L122 28L134 18" stroke="#5CE1C6" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M92 46L60 40L52 24" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          `,
        }),
        dontSvg: buildFaultSvg({
          isGood: false,
          note: 'Low Dropped Elbow',
          figureSvg: `
            <circle cx="94" cy="34" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M92 41L86 74M86 74L74 106M86 74L98 106" stroke="#F7F9FB" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M92 46L122 28L134 18" stroke="#F5B942" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M92 46L60 68L50 56" stroke="#FF5C6C" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          `,
        }),
      },
      {
        title: 'Landing Mechanics After Spike',
        fixCue: 'Land evenly on both feet with soft bent knees to protect joints and reset fast for the next rally.',
        doSvg: buildFaultSvg({
          isGood: true,
          note: 'Soft 2-Foot Land',
          figureSvg: `
            <circle cx="90" cy="34" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M90 41V68" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M90 68L70 90L76 112" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M90 68L110 90L104 112" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          `,
        }),
        dontSvg: buildFaultSvg({
          isGood: false,
          note: 'Stiff 1-Leg Land',
          figureSvg: `
            <circle cx="90" cy="30" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M90 37V66" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M90 66L90 112" stroke="#FF5C6C" stroke-width="3" stroke-linecap="round"/>
            <path d="M90 66L114 82L122 98" stroke="#F5B942" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          `,
        }),
      },
    ],
    archetypes: [
      {
        name: 'Bow-and-Arrow Power Hitter',
        style: 'High Linear Draw (Classic)',
        tag: 'Outside Hitter · Shoulder Safety',
        bestFor: 'High-ball attacking, heavy jump serves, and long-term shoulder health.',
        metrics: ['High Back Elbow', 'Chest Open to Setter', 'Steep Wrist Snap'],
        summary: 'Draws the elbow directly back above shoulder height like a bowstring, maximizing torque transfer and steep downward attack angles.',
        cue: 'Show your chest to the setter in mid-air, tuck your guide arm down, and reach tall.',
        drill: 'Target Line & Cross-Court Spikes focusing on identical high contact points.',
        demoId: 'volleyball-spike',
      },
      {
        name: 'Circular Snap-Whip Attacker',
        style: 'Fluid Fast-Swing (Modern)',
        tag: 'Quick Middle / Opposite · Velocity',
        bestFor: 'Fast-tempo sets and deceptive wrist redirection around double blocks.',
        metrics: ['Compact Fast Draw', '2,500°/s+ Whip', 'Explosive Core Crunch'],
        summary: 'Keeps the arm relaxed in a low-to-high circular arc so the entire torso and forearm whip violently through impact.',
        cue: 'Stay loose through the draw — let the core snap trigger the hand speed.',
        drill: 'Down-Ball Tempo Reps against a wall concentrating on pure wrist snap speed.',
        demoId: 'volleyball-spike',
      },
      {
        name: 'Frozen-Platform Libero',
        style: 'Zero-Swing Rebound Passing',
        tag: 'Serve Receive · Precision',
        bestFor: 'Neutralizing 100+ km/h jump serves and pinpoint out-of-system passes.',
        metrics: ['165°–180° Elbows', '28°–50° Rebound Angle', 'Knee Cushion'],
        summary: 'Locks both elbows completely flat and lets lower-body knee flexion absorb speed instead of swinging the arms upward.',
        cue: 'Angle early, shrug shoulders forward, and freeze your platform until the ball leaves.',
        drill: 'Silent Wall Target Passes: 25 reps with zero elbow bend or upward arm swing.',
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
      'Power comes from a braced plant foot and hip-to-knee whip acceleration — while trajectory (low laser vs curling dip) is controlled entirely by torso lean.',
    diagramSvg: buildPhotoBlueprint({
      src: './assets/guides/soccer-form.jpg',
      alt: 'Real soccer striker executing an instep power drive with biomechanical callouts',
      footer: 'POWER DRIVE (RONALDO) VS CURLED FINESSE (MESSI) · BRACED PLANT KNEE',
      callouts: [
        { num: '1', pinX: 330, pinY: 254, badgeX: 444, badgeY: 258, align: 'left', color: '#5CE1C6', title: 'BRACED PLANT KNEE', target: '130°–152° support' },
        { num: '2', pinX: 266, pinY: 238, badgeX: 204, badgeY: 244, align: 'right', color: '#F5B942', title: 'KICKING-LEG WHIP', target: '≤98° coil → locked laces' },
        { num: '3', pinX: 318, pinY: 126, badgeX: 444, badgeY: 108, align: 'left', color: '#5CE1C6', title: 'CHEST OVER BALL', target: '+6° to +22° low drive' },
      ],
    }),
    steps: [
      {
        num: '1',
        title: 'Plant Foot Anchors the Chain',
        target: '130°–152° support knee',
        why: 'Planting 5–10 cm beside the ball with a flexed knee absorbs 2–3× body weight and lets the pelvis pivot dynamically.',
        mistake: 'Planting too far behind balloons the ball high; planting too close jams your kicking hip.',
        drill: 'Freeze-Plant Approach: 3-step run-up and freeze on the plant leg for 2 full seconds.',
      },
      {
        num: '2',
        title: 'Coil & Whip the Kicking Leg',
        target: '≤98° backswing · 130°–150° impact',
        why: 'The thigh fires forward first, then brakes so the lower leg whips through past 1,800°/s with a locked ankle.',
        mistake: 'Swinging a stiff, straight leg from the hip loses explosive lace-strike velocity.',
        drill: 'Hip-Snap Wall Drives: hit 15 crisp instep strikes focusing on a tight heel-to-glute coil.',
      },
      {
        num: '3',
        title: 'Chest Angle Controls Height & Spin',
        target: '+6° to +22° low · open = curl',
        why: 'Chest over the ball drives flat lasers under the crossbar; leaning slightly away opens the hip for wicked side-spin curl.',
        mistake: 'Leaning backward on power shots sends the ball soaring into the stands.',
        drill: 'Alternate 5 low waist-high power drives with 5 curled far-post finesse shots.',
      },
    ],
    phases: [
      {
        num: '1',
        phaseName: 'Plant',
        title: 'Angled Approach & Plant Foot',
        target: '130°–152° knee',
        cue: 'Approach at 30°–45° and plant your non-kicking foot beside the ball pointing at your target with a firm flexed knee.',
        mistake: 'Planting behind the ball forces you to lean back and sky the shot.',
        drill: 'Freeze-plant 3-step run-ups checking toes aim dead straight at target.',
        svg: buildPhaseSvg({
          label: 'Soccer phase 1: Angled approach and plant foot beside ball',
          badge: '1 · PLANT',
          figureSvg: `
            <circle cx="152" cy="142" r="6" stroke="#F5B942" stroke-width="1.8" fill="rgba(245,185,66,0.25)"/>
            <circle cx="116" cy="52" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M114 60L106 94" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M112 66L138 78" stroke="#F5B942" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M106 94L126 120L132 146" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M106 94L84 116L68 134" stroke="#F7F9FB" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <text x="142" y="128" fill="#5CE1C6" font-size="8.2" font-weight="700">Beside ball</text>
          `,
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
        svg: buildPhaseSvg({
          label: 'Soccer phase 2: Kicking leg backswing coil and balance arm',
          badge: '2 · COIL',
          figureSvg: `
            <circle cx="154" cy="142" r="6" stroke="#F5B942" stroke-width="1.8" fill="rgba(245,185,66,0.25)"/>
            <circle cx="118" cy="52" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M116 60L108 94" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M114 66L146 60" stroke="#5CE1C6" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M108 94L124 120L128 146" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M108 94L82 114L60 98" stroke="#F5B942" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M74 108A16 16 0 0 0 92 104" stroke="#F5B942" stroke-width="1.4"/>
            <text x="40" y="90" fill="#F5B942" font-size="8.2" font-weight="700">≤98° coil</text>
          `,
        }),
      },
      {
        num: '3',
        phaseName: 'Contact',
        title: 'Chest Over Ball & Locked Laces',
        target: '+6° to +22° lean',
        cue: 'Keep your chest and eyes stacked right over the ball and strike with your ankle locked toes-down on the laces.',
        mistake: 'Floppy ankle or leaning back loses velocity and sends the shot high.',
        drill: 'Low-Bar Driven Targets: keep 15 crisp instep drives below waist height.',
        svg: buildPhaseSvg({
          label: 'Soccer phase 3: Locked laces contact with chest over ball',
          badge: '3 · CONTACT',
          figureSvg: `
            <circle cx="144" cy="140" r="6.5" stroke="#F5B942" stroke-width="1.8" fill="rgba(245,185,66,0.28)"/>
            <line x1="144" y1="30" x2="144" y2="148" stroke="rgba(92,225,198,0.22)" stroke-dasharray="3 3"/>
            <circle cx="132" cy="54" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M128 62L112 94" stroke="#5CE1C6" stroke-width="3" stroke-linecap="round"/>
            <path d="M124 68L150 76" stroke="#F7F9FB" stroke-width="2.3" stroke-linecap="round"/>
            <path d="M112 94L126 120L124 146" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M112 94L126 122L138 140" stroke="#5CE1C6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M150 138L212 118" stroke="#F5B942" stroke-width="1.8" stroke-dasharray="4 3"/>
            <text x="154" y="54" fill="#7AF0D8" font-size="8.2" font-weight="700">Chest over ball</text>
          `,
        }),
      },
      {
        num: '4',
        phaseName: 'Follow-Through',
        title: 'Target Follow-Through & Hop Land',
        target: 'Land on strike foot',
        cue: 'Drive your kicking leg cleanly toward the target and allow your momentum to hop gently onto your striking foot.',
        mistake: 'Stopping the swing at the ball robs distance and accuracy.',
        drill: 'Strike-and-Hop reps: land softly 1 step forward on your kicking foot.',
        svg: buildPhaseSvg({
          label: 'Soccer phase 4: Follow-through toward target and hop landing',
          badge: '4 · FOLLOW',
          figureSvg: `
            <circle cx="128" cy="54" r="8.5" stroke="#F7F9FB" stroke-width="2.2" fill="#18222B"/>
            <path d="M124 62L108 94" stroke="#F7F9FB" stroke-width="3" stroke-linecap="round"/>
            <path d="M120 68L92 84" stroke="#F7F9FB" stroke-width="2.3" stroke-linecap="round"/>
            <path d="M108 94L142 104L172 90" stroke="#5CE1C6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M108 94L102 120L98 140" stroke="#F7F9FB" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M174 88Q198 76 218 68" stroke="#F5B942" stroke-width="1.6" stroke-dasharray="4 3"/>
            <text x="152" y="122" fill="#7AF0D8" font-size="8.2" font-weight="700">Swing through</text>
          `,
        }),
      },
    ],
    faultComparisons: [
      {
        title: 'Torso Lean on Power Drives',
        fixCue: 'Keep your chest stacked over the ball to keep driven strikes flat and hard under the crossbar.',
        doSvg: buildFaultSvg({
          isGood: true,
          note: 'Chest Over Ball',
          figureSvg: `
            <circle cx="106" cy="34" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M102 41L86 72" stroke="#5CE1C6" stroke-width="2.8" stroke-linecap="round"/>
            <path d="M86 72L98 112M86 72L116 104" stroke="#F7F9FB" stroke-width="2.4" stroke-linecap="round"/>
            <circle cx="122" cy="108" r="5" stroke="#F5B942" stroke-width="1.5" fill="rgba(245,185,66,0.28)"/>
            <path d="M128 106L164 88" stroke="#5CE1C6" stroke-width="2" stroke-dasharray="3 2"/>
          `,
        }),
        dontSvg: buildFaultSvg({
          isGood: false,
          note: 'Leaning Back (Skied)',
          figureSvg: `
            <circle cx="64" cy="36" r="7" stroke="#F7F9FB" stroke-width="2"/>
            <path d="M68 42L88 74" stroke="#FF5C6C" stroke-width="2.8" stroke-linecap="round"/>
            <path d="M88 74L98 112M88 74L116 104" stroke="#F7F9FB" stroke-width="2.4" stroke-linecap="round"/>
            <circle cx="122" cy="108" r="5" stroke="#F5B942" stroke-width="1.5" fill="rgba(245,185,66,0.28)"/>
            <path d="M126 102L152 24" stroke="#FF5C6C" stroke-width="2" stroke-dasharray="3 2"/>
          `,
        }),
      },
      {
        title: 'Plant Foot Distance',
        fixCue: 'Step firmly right beside the ball (5–10 cm away) — never reach forward from behind it.',
        doSvg: buildFaultSvg({
          isGood: true,
          note: 'Beside Ball (5–10 cm)',
          figureSvg: `
            <line x1="88" y1="30" x2="88" y2="112" stroke="rgba(92,225,198,0.3)" stroke-dasharray="3 3"/>
            <path d="M74 112H92" stroke="#5CE1C6" stroke-width="4" stroke-linecap="round"/>
            <circle cx="110" cy="106" r="6.5" stroke="#F5B942" stroke-width="1.7" fill="rgba(245,185,66,0.3)"/>
          `,
        }),
        dontSvg: buildFaultSvg({
          isGood: false,
          note: 'Too Far Behind',
          figureSvg: `
            <path d="M36 112H54" stroke="#FF5C6C" stroke-width="4" stroke-linecap="round"/>
            <path d="M56 108H100" stroke="#FF5C6C" stroke-width="1.4" stroke-dasharray="3 2"/>
            <circle cx="120" cy="106" r="6.5" stroke="#F5B942" stroke-width="1.7" fill="rgba(245,185,66,0.3)"/>
          `,
        }),
      },
    ],
    archetypes: [
      {
        name: 'Cristiano Ronaldo',
        style: 'Power Instep & Dipping Knuckle',
        tag: 'Striker · Velocity & Dip',
        bestFor: 'Long-range driven lasers, dipping free kicks, and ruthless box finishes.',
        metrics: ['45° Approach Angle', 'Chest Over Ball (+16°)', 'Locked Instep Whip'],
        summary: 'Runs aggressively onto the balls of the feet, slams the plant foot firm, and drives his chest forward through a violent lower-leg whip.',
        cue: 'Keep your chin over the ball, lock toes down, and hop forward onto your striking foot.',
        drill: 'Low-Bar Driven Targets: keep 15 full-power strikes strictly below waist height.',
        demoId: 'soccer-instep',
      },
      {
        name: 'Lionel Messi',
        style: 'Precision Curl & Finesse',
        tag: 'Playmaker · Spin & Placement',
        bestFor: 'Far-post side-netting finishes and curling free kicks over defensive walls.',
        metrics: ['Compact Approach', 'Open-Hip Tilt (−4°)', 'High Back/Side Spin'],
        summary: 'Uses a shorter, compact backswing paired with elite lateral trunk tilt so his instep wraps effortlessly across the ball for sudden late dip.',
        cue: 'Open your hip early, lean slightly away from the ball, and brush smoothly toward the far post.',
        drill: 'Dummy-Gate Far-Post Curl: bend 15 strikes around a mannequin inside the back post.',
        demoId: 'soccer-finesse',
      },
      {
        name: 'Kevin De Bruyne & David Beckham',
        style: 'Whipped Dead-Ball & Driven Cross',
        tag: 'Midfielder · Accuracy & Curve',
        bestFor: 'Early whipped crosses, switched passes, and high-consistency set pieces.',
        metrics: ['Wide Balance Arm', '40° Lateral Sweep', 'High Follow-Through'],
        summary: 'Balances massive hip-shoulder counter-rotation with a wide non-kicking arm to whip flat, bending deliveries into tight corridors.',
        cue: 'Reach your non-kicking arm wide as your leg cocks, then pull it tight on contact.',
        drill: 'Zone-Switch Whipped Balls: strike 12 bending passes landing inside a 3m target box.',
        demoId: 'soccer-finesse',
      },
    ],
  },
};
