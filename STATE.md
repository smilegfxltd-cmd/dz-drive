# DZ DRIVE — Project State

Last updated: 2026-12-24 (Milestone 0)

## Owner
Cherif Tighi (phone-only, Android). Report in simple, clear English. Never ask technical questions. Continue milestone by milestone automatically unless blocked by login/authorization/install.

## Current Milestone
- **Milestone 0 — Repo + pipeline + STATE.md + shell scene**: **Code, web build, Android Capacitor shell, CI workflows, and UI screenshots complete & verified locally. Blocked on GitHub connection for push, GitHub Pages link, and cloud APK build/release.**

## Done
- [x] Read full 24-page PDF order (`DZ_DRIVE_—_Order_to_Antigravity-0khy6v.pdf`).
- [x] Created `dz-drive` project structure (`src/game`, `src/cars`, `src/cities/*`, `src/world`, `src/traffic`, `src/ui`, `src/audio`, `src/locales`, `public/assets`).
- [x] Installed Three.js, Vite, TypeScript, Capacitor 8.7.2, `@fontsource/cairo` (SIL OFL 1.1).
- [x] Generated original app icon art (`public/assets/icon-art.jpg`), branded icon (`public/assets/app-icon.png`), and Algiers loading backdrop (`public/assets/loading-algiers.jpg`).
- [x] Built Milestone 0 shell:
  - Loading screen with DZ DRIVE SVG wordmark, Algiers golden-hour backdrop, progress bar, rotating Algeria facts, version badge.
  - First-launch language selector (Arabic RTL default, French, English).
  - Live 3D golden-hour Mediterranean horizon scene (custom sky dome shader + animated shimmering sea shader + distant bay headland silhouette + gentle camera drift).
  - Main menu shell (Play, Garage, Cities, Album, Settings, Credits), working Settings modal (language, quality tier, render scale slider, volume, FPS badge), working Credits modal (Cherif Tighi, OSM ODbL attribution, licenses), error screen with Retry.
  - LocalStorage save system (`dz_drive_save_v1`) + WebAudio UI click synth.
- [x] Added Capacitor Android project (`com.cherif.dzdrive`), landscape locked (`sensorLandscape`), fullscreen immersive sticky mode, display cutout support, keep screen awake, custom adaptive launcher icons & splashes with bold "DZ DRIVE" text.
- [x] Added `.github/workflows/deploy-web.yml` and `.github/workflows/build-apk.yml`.
- [x] Verified `npm run build` (TypeScript + Vite) and `npx cap sync android` succeed cleanly.
- [x] Verified all 5 screens in headless Chromium (915x412 phone landscape) with **0 console/page errors**; fixed modal pointer-events, SVG RTL alignment, and compact landscape modal padding.

## Doing / Blocked
- Waiting for **GitHub plugin connection** to:
  1. Create public GitHub repo `dz-drive` and push `main`.
  2. Enable GitHub Pages (live playable URL).
  3. Run `build-apk` GitHub Action to produce `dz-drive-debug.apk` on GitHub Releases (local VM Gradle hit Maven Central HTTP 429 rate-limit; GitHub Actions will build cleanly).

## Next
- Immediately after GitHub connection: push M0, enable Pages, verify live playable link + release APK, report exact M0 status, and proceed straight to **Milestone 1** (Algiers Front de Mer drivable boulevard + full Chery QQ 2012 model per Chapter 5 + touch controls + chase & cockpit cameras + speedometer + minimap + pause).

## Decisions Logged
1. Pinned `@capacitor/core`, `@capacitor/android`, `@capacitor/cli` to `8.7.2` because `9.x` requires Node >= 24 and VM/standard CI uses Node 22.
2. Bundled `@fontsource/cairo` (SIL OFL 1.1) offline so Arabic script (RTL) works 100% offline inside the APK without external font CDNs.
3. Used `vite` `base: './'` and relative `./assets/...` paths so the exact same `dist/` works on GitHub Pages subpath and Android Capacitor.
4. Generated original artwork for icon, splash, and Algiers loading backdrop instead of cropping PDF concept screenshots (legal-safe).
5. Kept real car names for private prototype as ordered; will warn before any public release to license/de-badge.

## Known Bugs / Limitations
- Play / Garage / Cities / Album buttons intentionally show Milestone 1–3 notices in M0.
- Local VM Gradle APK build hit Maven Central HTTP 429 rate limiting; cloud GitHub Actions build will produce `dz-drive-debug.apk` once GitHub is connected.
- Real phone FPS will be measured once installed on Android.
