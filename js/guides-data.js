/**
 * FormLab v3.1 — Real-Athlete Visual Biomechanics Blueprint Guides & Pro Form Archetypes
 * Combines real athlete action photography with layered kinetic-chain SVG callout pins.
 * Zero external dependencies.
 */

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
        <rect x="${alignRight ? textX - 154 : textX - 6}" y="${c.badgeY - 21}" width="160" height="40" rx="8" fill="#0A0E12" fill-opacity="0.82" stroke="${color}" stroke-opacity="0.35" stroke-width="1" />
        <text x="${textX}" y="${c.badgeY - 4}" text-anchor="${anchor}" fill="#F7F9FB" font-size="11" font-weight="800" font-family="system-ui, -apple-system, sans-serif">${c.title}</text>
        <text x="${textX}" y="${c.badgeY + 12}" text-anchor="${anchor}" fill="${color}" font-size="10" font-weight="600" font-family="system-ui, -apple-system, sans-serif">${c.target}</text>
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
