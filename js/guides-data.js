/**
 * FormLab v3.0 — Visual Biomechanics Blueprint Guides & Pro Form Archetypes
 * Inspired by kinetic-chain callout posters (1-2-3 sequencing + rotational axes).
 * Zero external dependencies.
 */

export const SPORT_GUIDES = {
  cricket: {
    id: 'cricket',
    name: 'Cricket',
    kicker: 'KINETIC CHAIN BLUEPRINT',
    headline: 'HIPS FIRST · TRUNK FOLLOWS · SPEED FLOWS',
    subhead:
      'High-speed bowling and balanced batting both start from the ground up. Anchor your base, separate hips from shoulders, then let the upper body whip through a stable head.',
    diagramSvg: `
      <svg viewBox="0 0 640 310" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cricket fast bowling kinetic chain diagram">
        <defs>
          <radialGradient id="crBg" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stop-color="#14322B" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#0A0E12" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="640" height="310" rx="18" fill="#0B1014"/>
        <circle cx="320" cy="162" r="126" fill="url(#crBg)" stroke="#5CE1C6" stroke-opacity="0.22" stroke-width="1.5"/>
        <circle cx="320" cy="162" r="82" stroke="#5CE1C6" stroke-opacity="0.18" stroke-dasharray="4 6" stroke-width="1.2"/>
        <line x1="110" y1="268" x2="530" y2="268" stroke="#5CE1C6" stroke-opacity="0.32" stroke-width="1.5"/>
        <line x1="320" y1="28" x2="320" y2="274" stroke="#5CE1C6" stroke-opacity="0.28" stroke-dasharray="4 5" stroke-width="1.2"/>
        <path d="M276 150C298 140 342 140 364 150" stroke="#5CE1C6" stroke-width="2" stroke-dasharray="4 3"/>
        <path d="M294 186C312 195 336 195 352 184" stroke="#F5B942" stroke-width="2" stroke-dasharray="4 3"/>
        <!-- Stick athlete: delivery stride -->
        <circle cx="294" cy="96" r="13" fill="#18222B" stroke="#F7F9FB" stroke-width="2.5"/>
        <path d="M300 109L286 184" stroke="#F7F9FB" stroke-width="5" stroke-linecap="round"/>
        <!-- Bowling arm high -->
        <path d="M300 118L348 74L332 42" stroke="#5CE1C6" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="332" cy="42" r="7" fill="#FF5C6C"/>
        <!-- Front pull arm -->
        <path d="M300 118L248 144L224 176" stroke="#F5B942" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Back & front legs -->
        <path d="M286 184L268 228L252 266" stroke="#CBD5E1" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M286 184L344 216L378 266" stroke="#5CE1C6" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Angle arc on front knee -->
        <path d="M328 208A22 22 0 0 1 354 232" stroke="#5CE1C6" stroke-width="2"/>
        <text x="364" y="218" fill="#5CE1C6" font-size="11" font-weight="700" font-family="system-ui">160°–178°</text>
        <!-- Callout 1: Hips -->
        <line x1="286" y1="184" x2="178" y2="196" stroke="#5CE1C6" stroke-width="1.5"/>
        <circle cx="164" cy="196" r="14" fill="#0B1014" stroke="#5CE1C6" stroke-width="2"/>
        <text x="164" y="200" text-anchor="middle" fill="#5CE1C6" font-size="12" font-weight="800" font-family="system-ui">1</text>
        <text x="36" y="191" fill="#F7F9FB" font-size="12" font-weight="700" font-family="system-ui">HIPS ROTATE FIRST</text>
        <text x="36" y="207" fill="#8A939E" font-size="10.5" font-family="system-ui">Hip-shoulder separation</text>
        <!-- Callout 2: Trunk -->
        <line x1="306" y1="114" x2="438" y2="96" stroke="#F5B942" stroke-width="1.5"/>
        <circle cx="452" cy="96" r="14" fill="#0B1014" stroke="#F5B942" stroke-width="2"/>
        <text x="452" y="100" text-anchor="middle" fill="#F5B942" font-size="12" font-weight="800" font-family="system-ui">2</text>
        <text x="476" y="91" fill="#F7F9FB" font-size="12" font-weight="700" font-family="system-ui">TRUNK FOLLOWS</text>
        <text x="476" y="107" fill="#8A939E" font-size="10.5" font-family="system-ui">Stable head &amp; coil</text>
        <!-- Callout 3: Speed flows -->
        <line x1="340" y1="54" x2="438" y2="48" stroke="#5CE1C6" stroke-width="1.5"/>
        <circle cx="452" cy="48" r="14" fill="#0B1014" stroke="#5CE1C6" stroke-width="2"/>
        <text x="452" y="52" text-anchor="middle" fill="#5CE1C6" font-size="12" font-weight="800" font-family="system-ui">3</text>
        <text x="476" y="44" fill="#F7F9FB" font-size="12" font-weight="700" font-family="system-ui">ARM WHIPS HIGH</text>
        <text x="476" y="60" fill="#8A939E" font-size="10.5" font-family="system-ui">&le;15° ICC flex limit</text>
        <!-- Top view inset -->
        <text x="320" y="294" text-anchor="middle" fill="#8A939E" font-size="10.5" font-weight="600" letter-spacing="1.2" font-family="system-ui">ALLOW NATURAL HIP-TO-SHOULDER ROTATION · BRACED FRONT LEG</text>
      </svg>
    `,
    steps: [
      {
        num: '1',
        title: 'Hips Rotate First',
        target: '80%–105% height stride',
        why: 'At back-foot contact, let your pelvis begin turning toward the target while your shoulders stay coiled back (hip-shoulder separation).',
        mistake: 'Rotating chest and hips together ("mixed action") drains pace and increases lower-back stress.',
        drill: 'Walk-Through Separation Drills: pause at gather with hips slightly open and back shoulder still pointing down the pitch.',
      },
      {
        num: '2',
        title: 'Trunk Follows & Head Stays Quiet',
        target: '160°–178° braced front knee',
        why: 'A braced front knee turns horizontal run-up momentum into forward whip speed like slamming on the brakes of a catapult.',
        mistake: 'Collapsing the front knee or falling away to the leg side leaks ball speed and ruins line accuracy.',
        drill: 'Stiff-Leg Medicine Ball Slams off a 3-step run-up focusing on landing on a locked front heel.',
      },
      {
        num: '3',
        title: 'Speed Flows Through Release',
        target: '≤ 15° elbow flex delta (ICC)',
        why: 'The bowling arm accelerates last from stored shoulder torque, releasing tall past your ear with a clean seam.',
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
    diagramSvg: `
      <svg viewBox="0 0 640 310" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Basketball jump shot biomechanics diagram">
        <rect width="640" height="310" rx="18" fill="#0B1014"/>
        <circle cx="240" cy="166" r="118" stroke="#5CE1C6" stroke-opacity="0.18" stroke-width="1.4"/>
        <line x1="60" y1="268" x2="580" y2="268" stroke="#5CE1C6" stroke-opacity="0.30" stroke-width="1.5"/>
        <!-- Rim & backboard -->
        <line x1="548" y1="64" x2="548" y2="122" stroke="#F7F9FB" stroke-width="4" stroke-linecap="round"/>
        <line x1="518" y1="98" x2="548" y2="98" stroke="#FF5C6C" stroke-width="3.5" stroke-linecap="round"/>
        <!-- Parabolic rainbow arc -->
        <path d="M276 80Q410 4 532 95" stroke="#5CE1C6" stroke-width="2.5" stroke-dasharray="6 4"/>
        <text x="415" y="34" text-anchor="middle" fill="#5CE1C6" font-size="11.5" font-weight="700" font-family="system-ui">48°–55° RAINBOW ARC</text>
        <!-- Stick shooter -->
        <circle cx="236" cy="108" r="13" fill="#18222B" stroke="#F7F9FB" stroke-width="2.5"/>
        <path d="M236 121L234 190" stroke="#F7F9FB" stroke-width="5" stroke-linecap="round"/>
        <!-- Shooting arm high release -->
        <path d="M238 130L258 92L274 78" stroke="#5CE1C6" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="278" cy="70" r="8" fill="#EA7C35" stroke="#F7F9FB" stroke-width="1.2"/>
        <!-- Legs slight spring -->
        <path d="M234 190L248 226L238 264" stroke="#F5B942" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M234 190L216 226L208 264" stroke="#CBD5E1" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Angle arc at elbow -->
        <line x1="258" y1="92" x2="310" y2="92" stroke="#F5B942" stroke-opacity="0.6" stroke-dasharray="3 3"/>
        <text x="316" y="96" fill="#F5B942" font-size="11" font-weight="700" font-family="system-ui">52° launch</text>
        <!-- Callout 1: Legs -->
        <line x1="234" y1="226" x2="148" y2="226" stroke="#F5B942" stroke-width="1.5"/>
        <circle cx="134" cy="226" r="14" fill="#0B1014" stroke="#F5B942" stroke-width="2"/>
        <text x="134" y="230" text-anchor="middle" fill="#F5B942" font-size="12" font-weight="800" font-family="system-ui">1</text>
        <text x="20" y="220" fill="#F7F9FB" font-size="11.5" font-weight="700" font-family="system-ui">DIP &amp; LOAD</text>
        <text x="20" y="236" fill="#8A939E" font-size="10.5" font-family="system-ui">110°–135° knees</text>
        <!-- Callout 2: Elbow -->
        <line x1="254" y1="112" x2="148" y2="112" stroke="#5CE1C6" stroke-width="1.5"/>
        <circle cx="134" cy="112" r="14" fill="#0B1014" stroke="#5CE1C6" stroke-width="2"/>
        <text x="134" y="116" text-anchor="middle" fill="#5CE1C6" font-size="12" font-weight="800" font-family="system-ui">2</text>
        <text x="20" y="106" fill="#F7F9FB" font-size="11.5" font-weight="700" font-family="system-ui">ELBOW STACK</text>
        <text x="20" y="122" fill="#8A939E" font-size="10.5" font-family="system-ui">90° pocket, &le;10° flare</text>
        <!-- Callout 3: Follow-through -->
        <line x1="286" y1="68" x2="364" y2="68" stroke="#5CE1C6" stroke-width="1.5"/>
        <circle cx="378" cy="68" r="14" fill="#0B1014" stroke="#5CE1C6" stroke-width="2"/>
        <text x="378" y="72" text-anchor="middle" fill="#5CE1C6" font-size="12" font-weight="800" font-family="system-ui">3</text>
        <text x="400" y="64" fill="#F7F9FB" font-size="11.5" font-weight="700" font-family="system-ui">HIGH GOOSENECK</text>
        <text x="400" y="80" fill="#8A939E" font-size="10.5" font-family="system-ui">Hold until net swish</text>
        <text x="320" y="294" text-anchor="middle" fill="#8A939E" font-size="10.5" font-weight="600" letter-spacing="1.2" font-family="system-ui">ONE-MOTION (CURRY) VS TWO-MOTION APEX (ALLEN / KD)</text>
      </svg>
    `,
    steps: [
      {
        num: '1',
        title: 'Legs Load Into One Smooth Rhythm',
        target: '110°–135° knee dip',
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
    diagramSvg: `
      <svg viewBox="0 0 640 310" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Volleyball spike biomechanics diagram">
        <rect width="640" height="310" rx="18" fill="#0B1014"/>
        <circle cx="300" cy="148" r="118" stroke="#5CE1C6" stroke-opacity="0.18" stroke-width="1.4"/>
        <line x1="60" y1="268" x2="580" y2="268" stroke="#5CE1C6" stroke-opacity="0.30" stroke-width="1.5"/>
        <!-- Net -->
        <line x1="468" y1="74" x2="468" y2="268" stroke="#94A3B8" stroke-width="4"/>
        <line x1="468" y1="74" x2="486" y2="66" stroke="#5CE1C6" stroke-width="4"/>
        <!-- Ball path downward -->
        <path d="M358 58L546 154" stroke="#F5B942" stroke-width="2.2" stroke-dasharray="6 4"/>
        <circle cx="348" cy="54" r="10" fill="#F7F9FB" stroke="#1E3A8A" stroke-width="2"/>
        <!-- Stick hitter airborne -->
        <circle cx="298" cy="112" r="13" fill="#18222B" stroke="#F7F9FB" stroke-width="2.5"/>
        <path d="M298 125L290 186" stroke="#F7F9FB" stroke-width="5" stroke-linecap="round"/>
        <!-- Hitting arm cocked -> contact -->
        <path d="M298 134L322 86L342 62" stroke="#5CE1C6" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Guide arm pulling down -->
        <path d="M298 134L266 152L252 178" stroke="#F5B942" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Airborne bent legs -->
        <path d="M290 186L278 220L256 242" stroke="#CBD5E1" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M290 186L312 222L298 250" stroke="#5CE1C6" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Callout 1: Plant -->
        <line x1="278" y1="220" x2="152" y2="220" stroke="#F5B942" stroke-width="1.5"/>
        <circle cx="138" cy="220" r="14" fill="#0B1014" stroke="#F5B942" stroke-width="2"/>
        <text x="138" y="224" text-anchor="middle" fill="#F5B942" font-size="12" font-weight="800" font-family="system-ui">1</text>
        <text x="20" y="214" fill="#F7F9FB" font-size="11.5" font-weight="700" font-family="system-ui">PENULTIMATE LOAD</text>
        <text x="20" y="230" fill="#8A939E" font-size="10.5" font-family="system-ui">105°–135° knee plant</text>
        <!-- Callout 2: Bow draw -->
        <line x1="272" y1="146" x2="152" y2="128" stroke="#5CE1C6" stroke-width="1.5"/>
        <circle cx="138" cy="128" r="14" fill="#0B1014" stroke="#5CE1C6" stroke-width="2"/>
        <text x="138" y="132" text-anchor="middle" fill="#5CE1C6" font-size="12" font-weight="800" font-family="system-ui">2</text>
        <text x="20" y="122" fill="#F7F9FB" font-size="11.5" font-weight="700" font-family="system-ui">BOW &amp; ARROW</text>
        <text x="20" y="138" fill="#8A939E" font-size="10.5" font-family="system-ui">30°–90° high draw</text>
        <!-- Callout 3: Contact -->
        <line x1="358" y1="54" x2="424" y2="42" stroke="#5CE1C6" stroke-width="1.5"/>
        <circle cx="438" cy="42" r="14" fill="#0B1014" stroke="#5CE1C6" stroke-width="2"/>
        <text x="438" y="46" text-anchor="middle" fill="#5CE1C6" font-size="12" font-weight="800" font-family="system-ui">3</text>
        <text x="462" y="38" fill="#F7F9FB" font-size="11.5" font-weight="700" font-family="system-ui">HIGH CONTACT</text>
        <text x="462" y="54" fill="#8A939E" font-size="10.5" font-family="system-ui">160°+ full extension</text>
        <text x="320" y="294" text-anchor="middle" fill="#8A939E" font-size="10.5" font-weight="600" letter-spacing="1.2" font-family="system-ui">SPIKE REACH &ge;122% BODY HEIGHT · FROZEN PASS PLATFORM</text>
      </svg>
    `,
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
    diagramSvg: `
      <svg viewBox="0 0 640 310" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Soccer instep kick biomechanics diagram">
        <rect width="640" height="310" rx="18" fill="#0B1014"/>
        <circle cx="304" cy="166" r="118" stroke="#5CE1C6" stroke-opacity="0.18" stroke-width="1.4"/>
        <line x1="60" y1="268" x2="580" y2="268" stroke="#5CE1C6" stroke-opacity="0.30" stroke-width="1.5"/>
        <!-- Goal post on right -->
        <path d="M548 268V132H582" stroke="#F7F9FB" stroke-opacity="0.72" stroke-width="4"/>
        <!-- Ball flight -->
        <path d="M358 258Q452 178 552 192" stroke="#5CE1C6" stroke-width="2.4" stroke-dasharray="6 4"/>
        <circle cx="352" cy="256" r="11" fill="#F7F9FB" stroke="#0F172A" stroke-width="2"/>
        <!-- Stick striker -->
        <circle cx="302" cy="108" r="13" fill="#18222B" stroke="#F7F9FB" stroke-width="2.5"/>
        <path d="M300 121L282 186" stroke="#F7F9FB" stroke-width="5" stroke-linecap="round"/>
        <!-- Balance arm wide -->
        <path d="M298 128L252 150L226 168" stroke="#F5B942" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M298 128L332 156L348 184" stroke="#CBD5E1" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Plant leg braced beside ball -->
        <path d="M282 186L304 224L296 266" stroke="#5CE1C6" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Kicking leg coiled -> striking -->
        <path d="M282 186L242 214L204 198" stroke="#F5B942" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Callout 1: Plant foot -->
        <line x1="304" y1="224" x2="438" y2="232" stroke="#5CE1C6" stroke-width="1.5"/>
        <circle cx="452" cy="232" r="14" fill="#0B1014" stroke="#5CE1C6" stroke-width="2"/>
        <text x="452" y="236" text-anchor="middle" fill="#5CE1C6" font-size="12" font-weight="800" font-family="system-ui">1</text>
        <text x="474" y="226" fill="#F7F9FB" font-size="11.5" font-weight="700" font-family="system-ui">PLANT KNEE</text>
        <text x="474" y="242" fill="#8A939E" font-size="10.5" font-family="system-ui">130°–152° braced</text>
        <!-- Callout 2: Backswing whip -->
        <line x1="230" y1="212" x2="152" y2="212" stroke="#F5B942" stroke-width="1.5"/>
        <circle cx="138" cy="212" r="14" fill="#0B1014" stroke="#F5B942" stroke-width="2"/>
        <text x="138" y="216" text-anchor="middle" fill="#F5B942" font-size="12" font-weight="800" font-family="system-ui">2</text>
        <text x="20" y="206" fill="#F7F9FB" font-size="11.5" font-weight="700" font-family="system-ui">BACKSWING COIL</text>
        <text x="20" y="222" fill="#8A939E" font-size="10.5" font-family="system-ui">&le;98° heel-to-glute</text>
        <!-- Callout 3: Chest lean -->
        <line x1="306" y1="116" x2="438" y2="92" stroke="#5CE1C6" stroke-width="1.5"/>
        <circle cx="452" cy="92" r="14" fill="#0B1014" stroke="#5CE1C6" stroke-width="2"/>
        <text x="452" y="96" text-anchor="middle" fill="#5CE1C6" font-size="12" font-weight="800" font-family="system-ui">3</text>
        <text x="474" y="88" fill="#F7F9FB" font-size="11.5" font-weight="700" font-family="system-ui">TORSO CONTROL</text>
        <text x="474" y="104" fill="#8A939E" font-size="10.5" font-family="system-ui">+15° low · open = curl</text>
        <text x="320" y="294" text-anchor="middle" fill="#8A939E" font-size="10.5" font-weight="600" letter-spacing="1.2" font-family="system-ui">POWER DRIVE (RONALDO) VS CURLED FINESSE (MESSI)</text>
      </svg>
    `,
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
