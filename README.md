# DZ DRIVE — Algeria Open World

> **Drive Algeria. Discover your country.**  
> قُد في الجزائر. اكتشف بلادك.

Playable Link: https://smilegfxltd-cmd.github.io/dz-drive/  
Latest APK: https://github.com/smilegfxltd-cmd/dz-drive/releases/latest  
GitHub Repo: https://github.com/smilegfxltd-cmd/dz-drive

## What this game is
An open-world 3D driving exploration game for Android (phone-first, landscape, fullscreen) built for **Cherif Tighi**.
Drive iconic cars from Algerian streets — **Chery QQ 2012**, **Dacia Logan 2011**, **Hyundai Accent 2010**, and **Suzuki Maruti 800 2008** — across curated real-feeling districts of **Algiers**, **Constantine**, **Oran**, **Annaba**, and **Ghardaia**.

## Tech stack
- **Three.js + Vite + TypeScript** (custom lightweight arcade-realistic physics, procedural PBR textures & audio)
- **Capacitor 8** Android wrapper (`com.cherif.dzdrive`, landscape, fullscreen immersive, keep screen awake)
- **GitHub Pages** for playable web link
- **GitHub Actions** for cloud APK builds and releases (`dz-drive-debug.apk`)
- **Offline Arabic/Latin font**: Cairo (`@fontsource/cairo`, SIL OFL 1.1)

## How to run locally (developers / CI)
```bash
npm install
npm run dev       # Dev server
npm run build     # Typecheck + production build into dist/
npx cap sync android
```

## Build APK
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```
Output: `android/app/build/outputs/apk/debug/app-debug.apk`

## Legal & attribution
- Road & building layout data for upcoming city milestones: **OpenStreetMap contributors (ODbL)**.
- Asset licenses logged in [ASSET_LICENSES.md](ASSET_LICENSES.md).
- Car names/badges are kept for this private prototype only; before any public Play Store release, cars must be licensed or de-badged.
