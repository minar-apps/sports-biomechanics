# FormLab — Cricket & Sports Biomechanics

A fast, private, offline-capable web app (PWA) for live and slow-motion cricket biomechanics analysis—built to expand to more sports over time.

## Features
- **Live Camera Mode:** Real-time 33-point stick-skeleton overlay, joint dots, live angle arcs, camera flip (front/back), and one-tap live clip recording.
- **Slow-Motion Video Analysis:** Load any video (including iPhone 60–240fps slow-mo), scrub frame-by-frame (`-1` / `+1` frame), slow playback (`0.1×`–`1×`), and run **Full Auto-Scan** to jump straight to key moments (Front-Foot Contact, Release, or Biggest Issue).
- **Cricket Biomechanics Engine (Bowling & Batting):**
  - **Bowling (Fast/Medium & Spin):** Front-knee brace angle, bowling-arm elbow extension (with ICC 15° flex-to-release check), torso lean / falling away, head stability, front-arm pull, and stride length ratio.
  - **Batting (Front-Foot Drive, Stance & Setup, Pull/Cut):** Eye level & head tilt, head-over-front-knee balance, front-knee flex, top-hand elbow height/angle, stance/stride width, and back-leg support.
  - Supports **Right-Handed / Left-Handed** players and **Side-On / Front-On** camera angles.
  - Color-coded visual coaching cues (**Green** = good, **Amber** = watch, **Red** = fix) with plain-English **What's happening**, **How to fix it**, and **Drill** recommendations.
- **Coach Drawing Tools:** Freehand pen, straight reference line, highlight circle, and a 3-tap **Custom Angle Protractor** directly over paused frames.
- **Shareable Feedback & Local Sessions:** Export annotated PNG snapshots with an embedded coaching card, record/export annotated video clips, copy a text coaching report, and save sessions locally on-device (IndexedDB—no cloud uploads).
- **Instant Built-In Demo:** Try both Bowling and Batting sample analyses right out of the box without needing a camera or video file.

## Privacy
All AI pose tracking (Google MediaPipe Pose Landmarker) runs **100% locally in your browser**. No videos or player data are ever uploaded to a server.
