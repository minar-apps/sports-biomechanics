# FormLab — Build Status Checkpoint

**Project Path:** `/Users/mustjabqasim/sports-biomechanics/`
**GitHub Repo:** `https://github.com/minar-apps/sports-biomechanics`
**Live App (GitHub Pages):** `https://minar-apps.github.io/sports-biomechanics/`
**Last Updated:** 2026-12-28 (v2.0.0)

## Completed Steps
- [x] Verified MediaPipe Pose Landmarker ESM/WASM/GCS model URLs and vendored `@mediapipe/tasks-vision@0.10.18` runtime locally (`vendor/mediapipe/`) with `unpkg.com` fallback
- [x] Created PWA shell (`manifest.json`, `sw.js`, `icons/icon-192.svg`, `icons/icon-512.svg`, `README.md`)
- [x] Built core & cricket biomechanics engine (`js/biomechanics-core.js`, `js/sports/cricket.js`, `js/demo-generator.js`)
- [x] Built vision, canvas renderer, and video/export/storage tools (`js/pose-engine.js`, `js/renderer.js`, `js/video-tools.js`)
- [x] Upgraded to **v2.0.0**:
  - **Pavilion Luxury Light & Dark Theme** (`css/styles.css`, `index.html`, `icons/*.svg`, `manifest.json`): warm ivory/deep emerald/gold light mode + obsidian pine/emerald/gold dark mode with FOUC-free theme persistence (`#btnThemeToggle`)
  - **Basketball Biomechanics Engine** (`js/sports/basketball.js`): Shooting (Jump Shot, Free Throw, Three-Pointer) & Layup/Finish modes, release angle, projected shot arc telemetry banner, elbow pocket/tuck alignment, knee load, gooseneck follow-through, balance, and jump elevation
  - **Interactive Basketball Demos** (`js/demo-generator.js`): court/hoop backdrop with Jump Shot and Free Throw animated demos
  - **Multi-Sport Controller & Renderer** (`js/app.js`, `js/renderer.js`): dynamic sport switcher (`#sportSwitcher`), sport-specific framing guides (hoop vs stumps), sport-aware saved sessions & text reports, `sw.js` bumped to `formlab-v2.0.0`
- [x] Verified JS syntax across all modules (`node --check` passed)
- [x] Completed automated live Chrome QA for v2.0:
  - Zero console errors, zero uncaught exceptions; MediaPipe reached `Ready (GPU)`
  - Light & dark theme toggle verified
  - Cricket Bowling & Batting demos verified (including ICC Elbow Rule banner & clip summaries)
  - Basketball Jump Shot & Free Throw demos verified (court/hoop, Shot Arc Telemetry `52° → 48°` & `54° → 51°`, zero NaNs)
  - Basketball session save & delete verified in IndexedDB Saved Sessions
  - Fixed mobile 390px idle stage clipping, moved desktop toast to bottom-right to avoid tab overlap, and removed duplicate custom chevron from `.ios-select`
- [x] Public repo `minar-apps/sports-biomechanics` with neutral commit author and GitHub Pages (`main` / `/`, HTTPS enforced)
