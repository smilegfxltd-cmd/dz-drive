# DZ DRIVE — Project State

Last updated: 2026-12-24 (Milestone 1 pushed; Milestone 0 live & APK built!)

## Owner
Cherif Tighi (phone-only, Android). Report in simple, clear English. Never ask technical questions. Continue milestone by milestone automatically unless blocked by login/authorization/install.

## Live Links
- **Playable web link:** https://smilegfxltd-cmd.github.io/dz-drive/
- **Latest APK release:** https://github.com/smilegfxltd-cmd/dz-drive/releases/latest
- **GitHub repo:** https://github.com/smilegfxltd-cmd/dz-drive

## Milestone Status
- **Milestone 0 — Done & Live!**
  - Repo `smilegfxltd-cmd/dz-drive` created, GitHub Pages live (`deploy-web` green), APK built (`build-apk` green, `dz-drive-debug.apk` = 22.7 MB on Releases `build-2`).
- **Milestone 1 — Done (pushing now to deploy live & build M1 APK)!**
  - Algiers Front de Mer boulevard loop (sea, animated water + foam, port cranes & breakwater, white arcaded buildings with Arabic/French shop signs, Algerian flags, lush 12-frond palm trees, street lamps, speed bumps, hillside Casbah houses, Maqam Echahid crowning the hill ahead from spawn).
  - Chery QQ 2012 (QQ3) full 3D model per Chapter 5 exact dimensions (`3550 × 1495 × 1485 mm`, `2340 mm` wheelbase, `155/65 R13` wheels): tall-egg lofted body shell, friendly-eyes headlights, thin smiling grille + Chery badge, honeycomb intake + fog lamps, Algerian plate (`12345 112 16`), vertical oval tail lights, exhaust pipe, rear wiper, antenna, full interior with moving steering wheel, live white-faced speedometer/tachometer needles, round vents, centre stack, gear lever, handbrake, rear-view mirror.
  - Custom arcade-realistic FWD physics (`src/cars/physics.ts`), WebAudio engine/wind/screech/horn/thud synth (`src/audio/AudioManager.ts`).
  - Touch controls (left/right steering, gas, brake/reverse, handbrake, horn) + keyboard fallback.
  - Chase & cockpit cameras, lights, hazard blinkers, reset car, circular minimap, circular speedometer, Pause menu with **live 12-colour QQ paint picker** saved to localStorage.
  - Verified in headless Chromium (915x412) with 0 console/page errors and silhouette screenshots checked (front 3/4, side, rear 3/4, cockpit, chase, pause colours).

## Next
- **Milestone 2:** Garage showroom (dark studio with spotlights, rotate car by dragging, 12 colour circles, specs/stats bars) + all 4 cars (`qq2012`, `logan2011`, `accent2010`, `maruti2008`) + City Select UI (Algiers playable, others "Coming soon" cards).

## Decisions Logged
1. Pinned `@capacitor/*` to `8.7.2` for Node 22 compatibility.
2. Removed `android-actions/setup-android@v3` from `build-apk.yml` because `ubuntu-latest` already has Android SDK preinstalled (fixed deprecated `tools` package error).
3. Replaced heavy `transmission` shader on car glass with lightweight clearcoat `FrontSide`/`DoubleSide` glass to keep mobile FPS high and cockpit views 100% clear.
4. Bundled `@fontsource/cairo` (SIL OFL 1.1) offline for Arabic RTL & Latin UI.
5. Kept real car names for private prototype as ordered; will warn before any public release to license/de-badge.

## Known Bugs / Limitations
- Still placeholder for M2+: Garage showroom, Logan/Accent/Maruti models, City Select, remaining Algiers landmarks/album/photo mode (M3), traffic/pedestrians/day-night/rain (M4).
- Real phone FPS will be measured by Cherif on Android device (headless Chromium software WebGL is not representative of phone GPU).
