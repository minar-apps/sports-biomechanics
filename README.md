# FormLab — Cricket & Basketball Biomechanics

A fast, private, offline-capable web app (PWA) for live and slow-motion **cricket** and **basketball** biomechanics analysis — built with a **dark tactile instrument UI** and live motion telemetry.

## Features
- **Dark Tactile UI & Motion System:** Matte obsidian charcoal surfaces (`#0C0E11`) with subtle top-rim lighting, recessed circular wells, luminous mint-cyan (`#5CE1C6`) glow pills, a morphing AI orb inside a rotating radial-tick ring, segmented radial-tick score dial, live **Form Trend** sparkline & 8-bar **Live Rhythm** equalizer, rolling digit transitions, and staggered spring animations (plus a clean porcelain light-mode toggle and reduced-motion support).
- **Multi-Sport Switcher (Cricket & Basketball):**
  - **Cricket (Bowling & Batting):** Front-knee brace angle, bowling-arm elbow extension (with ICC 15° flex-to-release check), torso lean, head stability, front-arm pull, stride ratio, eye level, top-hand elbow, and back-leg support. Built-in **Bowling** and **Batting** demos.
  - **Basketball (Shooting & Layup/Finish):** Release angle, **Projected Shot Arc** telemetry (entry angle at the rim), shooting elbow pocket & front-view tuck alignment, knee bend load, follow-through gooseneck hold, balance & posture, and jump lift. Built-in **Jump Shot** and **Free Throw** demos.
  - Supports **Right-Handed / Left-Handed** players and **Side-On / Front-On** camera angles.
  - Color-coded visual coaching cues (**Green** = good, **Amber** = watch, **Red** = fix) with plain-English **What's happening**, **How to fix it**, and **Drill** recommendations.
- **Live Camera Mode:** Real-time 33-point stick-skeleton overlay, joint dots, live angle arcs, sport-aware framing guide (stumps / hoop), camera flip (front/back), and one-tap live clip recording.
- **Slow-Motion Video Analysis:** Load any video (including iPhone 60–240fps slow-mo), scrub frame-by-frame (`-1` / `+1` frame), slow playback (`0.1×`–`1×`), and run **Full Auto-Scan** to jump straight to key moments.
- **Coach Drawing Tools:** Freehand pen, straight reference line, highlight circle, and a 3-tap **Custom Angle Protractor** directly over paused frames.
- **Shareable Feedback & Local Sessions:** Export annotated PNG snapshots, record/export annotated video clips, copy sport-specific text coaching reports, and save sessions locally on-device (IndexedDB — no cloud uploads).

## Privacy
All AI pose tracking (Google MediaPipe Pose Landmarker) runs **100% locally in your browser**. No videos or player data are ever uploaded to a server.
