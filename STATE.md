# DZ DRIVE — Project State

Last updated: 2026-12-24 (Milestone 2 complete & pushed!)

## Owner
Cherif Tighi (phone-only, Android). Report in simple, clear English. Never ask technical questions. Continue milestone by milestone automatically unless blocked by login/authorization/install.

## Live Links
- **Playable web link:** https://smilegfxltd-cmd.github.io/dz-drive/
- **Latest APK release:** https://github.com/smilegfxltd-cmd/dz-drive/releases/latest
- **GitHub repo:** https://github.com/smilegfxltd-cmd/dz-drive

## Milestone Status
- **Milestone 0 — Done & Live!** Repo, GitHub Pages (`deploy-web`), APK workflow (`build-apk`, 22.7 MB `dz-drive-debug.apk`).
- **Milestone 1 — Done & Live!** Algiers Front de Mer boulevard loop + full Chery QQ 2012 + physics + WebAudio + Chase/Cockpit + HUD + Pause live 12-colour picker. Both `deploy-web` and `build-apk` green on GitHub!
- **Milestone 2 — Done & Pushing!**
  - Dark premium **Garage** showroom (`src/game/garageScene.ts`) matching Visual target 2: turntable plinth, green ring, spotlights, drag-to-orbit, Prev/Next car arrows, live 12-colour picker, exact specs/boot litres (`510 L` for Logan!), honest Speed/Accel/Handling/Braking bars, Play button.
  - All 4 verified cars drivable in Algiers (`qq2012.ts`, `logan2011.ts`, `accent2010.ts`, `maruti2008.ts`).
  - **City Select** horizontal cards with new postcard artwork for **Constantine**, **Annaba**, and **Ghardaia**, Algiers playable, plus future city teasers (including Bordj Bou Arreridj).
  - Persistent localStorage save of car, colour, city, language, quality, volume.
  - Verified in headless Chromium (915x412) with 0 console/page errors.

## Next
- **Milestone 3:** Algiers hero pass (Grande Poste, Ketchaoua Mosque, Casbah hillside edge, Notre-Dame d'Afrique, Djamaa el Djazaïr tall minaret, Jardin d'Essai, Palais des Rais, Port of Algiers) + Discovery cards + Album screen + Scenic tour + Photo mode!

## Decisions Logged
1. Pinned `@capacitor/*` to `8.7.2` for Node 22 compatibility.
2. GitHub Actions uses preinstalled Android SDK (`ubuntu-latest`) — `deploy-web` (~45s) and `build-apk` (~2m) both green.
3. Car glass uses `FrontSide` dark glossy material for crystal-clear unobstructed cockpit views and high mobile FPS.
4. Oran city card currently uses a clean golden coastal gradient until image generation quota resets (no broken image placeholder); will generate Oran postcard in Milestone 6.
5. Kept real car names for private prototype as ordered; will warn before any public release to license/de-badge.

## Known Bugs / Limitations
- Still placeholder for M3+: remaining Algiers landmarks, discovery cards, Album screen, Photo mode (M3), traffic/pedestrians/day-night/rain (M4), Constantine/Oran/Annaba/Ghardaia playable maps (M5–M8).
- Real phone FPS will be measured on Cherif's Android phone.
