# Changelog — DZ DRIVE

## v0.3.0-m2 (2026-12-24) — Milestone 2
- Added dark premium **Garage** showroom (`garageScene.ts`) with turntable plinth, spotlights, drag-to-orbit camera, specs/boot litres (510 L for Logan!), honest stats bars, and live 12-colour picker.
- Added **Dacia Logan 2011**, **Hyundai Accent 2010**, and **Suzuki Maruti 800 2008** alongside **Chery QQ 2012** at exact verified dimensions and wheel sizes (`R12`/`R13`/`R14`/`R15`).
- Added **City Select** horizontal cards with new postcard artwork for **Constantine**, **Annaba**, and **Ghardaia**, plus Algiers playable and future city teasers (including Bordj Bou Arreridj).
- Saved selected car, colour, and city persistently in localStorage.

## v0.2.0-m1 (2026-12-24) — Milestone 1
- Added Algiers Front de Mer drivable boulevard loop with animated Mediterranean sea, port cranes, white arcaded buildings, Arabic/French shop signs, Algerian flags, 12-frond palm trees, lamps, speed bumps, hillside Casbah, and Maqam Echahid.
- Added full Chery QQ 2012 (QQ3) 3D model at true dimensions (`3550 × 1495 × 1485 mm`, 13-inch wheels) with exterior anatomy and working cockpit interior (moving wheel, live speedo/tach needles, round vents, mirrors).
- Added custom FWD car physics (drift, slope, suspension bounce, surface grip, collision push-out) and WebAudio synth (engine, horn, wind, screech, indicator click, collision thud).
- Added Chase & Cockpit cameras, touch controls + keyboard fallback, circular minimap, circular speedometer, headlights, hazard blinkers, reset button, and Pause menu with live 12-colour paint picker.

## v0.1.0-m0 (2026-12-24) — Milestone 0
- Created repository structure (`com.cherif.dzdrive`), Vite + TypeScript + Three.js + Capacitor 8 setup.
- Added loading screen with DZ DRIVE wordmark, Algiers backdrop, progress bar, and rotating Algeria facts.
- Added Arabic (RTL default), French, and English localization with first-launch language picker.
- Added golden-hour Mediterranean 3D shell scene (sky dome + animated sea + distant headland silhouette).
- Added main menu shell, working Settings modal, Credits modal (with OpenStreetMap attribution), local save system, and error/retry screen.
- Added Android Capacitor wrapper (landscape, fullscreen immersive, keep screen awake), launcher icon & splash screen.
- Added GitHub Actions workflows for GitHub Pages deploy and APK release build.
