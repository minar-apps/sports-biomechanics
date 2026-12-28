# FormLab — 4-Sport AI Biomechanics

A fast, private, offline-capable web app (PWA) for live and slow-motion **Cricket, Basketball, Volleyball & Soccer** biomechanics analysis — with a **dark tactile instrument UI**, live motion telemetry, kinetic-chain blueprint guides, and pro form archetypes.

## Features
- **Dark Tactile UI & Motion System:** Matte obsidian charcoal surfaces (`#0C0E11`) with subtle top-rim lighting, recessed circular wells, luminous mint-cyan (`#5CE1C6`) glow pills, a morphing AI orb inside a rotating radial-tick ring, segmented radial-tick score dial, live **Form Trend** sparkline & 8-bar **Live Rhythm** equalizer, rolling digit transitions, and staggered spring animations (plus a clean porcelain light-mode toggle and reduced-motion support).
- **4-Sport Switcher & 8 Built-In Demos:**
  - **Cricket:** Bowling (Fast/Medium & Spin, ICC 15° elbow flex-to-release rule) & Batting (Drive, Stance, Pull/Cut). Demos: *Bowling* & *Batting*.
  - **Basketball:** Shooting (Jump Shot, Free Throw, Three-Pointer, **Shot Arc Telemetry**) & Layup/Finish. Demos: *Jump Shot* & *Free Throw*.
  - **Volleyball:** Attack & Serve (Spike, Jump Serve, Float Serve, **Spike Arm Telemetry**) & Pass & Set (Forearm Pass / Bump, Overhead Set). Demos: *Spike* & *Forearm Pass*.
  - **Soccer:** Shooting & Free Kick (Instep Power Drive, Curled / Finesse Shot, Free Kick, **Strike Mechanics**) & Passing & First Touch. Demos: *Instep Drive* & *Finesse Curl*.
- **Form Guides & Pro Archetypes Tab:** Annotated dark-blueprint 1-2-3 kinetic-chain SVG diagrams for all 4 sports plus pro form comparisons (**Stephen Curry vs Ray Allen vs Kevin Durant**, **Cristiano Ronaldo vs Lionel Messi vs De Bruyne/Beckham**, **Glenn McGrath/Wasim Akram vs Jasprit Bumrah/Shoaib Akhtar**, **Williamson vs Kohli**, and **Volleyball Bow-and-Arrow vs Snap-Whip vs Frozen-Platform Libero**) — each linking straight into a matching live demo.
- **Social Share Thumbnail:** Custom `1200×630` Open Graph & Twitter card preview (`icons/og-thumbnail.png`).
- **Live Camera Mode:** Real-time 33-point stick-skeleton overlay, joint dots, live angle arcs, sport-aware framing guide (stumps / hoop), camera flip (front/back), and one-tap live clip recording.
- **Slow-Motion Video Analysis:** Load any video (including iPhone 60–240fps slow-mo), scrub frame-by-frame (`-1` / `+1` frame), slow playback (`0.1×`–`1×`), and run **Full Auto-Scan** to jump straight to key moments.
- **Coach Drawing Tools:** Freehand pen, straight reference line, highlight circle, and a 3-tap **Custom Angle Protractor** directly over paused frames.
- **Shareable Feedback & Local Sessions:** Export annotated PNG snapshots, record/export annotated video clips, copy sport-specific text coaching reports, and save sessions locally on-device (IndexedDB — no cloud uploads).

## Privacy
All AI pose tracking (Google MediaPipe Pose Landmarker) runs **100% locally in your browser**. No videos or player data are ever uploaded to a server.
