import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/900.css';
import './ui/styles.css';

import { AudioManager } from './audio/AudioManager';
import { CAR_COLORS } from './cars/colors';
import { CAR_CATALOG } from './cars/factory';
import {
  createDriveScene,
  type CameraMode,
  type DriveSceneController,
  type HudTelemetry,
} from './game/driveScene';
import { createGarageScene, type GarageSceneController } from './game/garageScene';
import { getLanguage, setLanguage, t } from './game/i18n';
import { resolveQualityProfile } from './game/quality';
import { loadSave, persistSave } from './game/storage';
import type { CarId, Language, QualityTier, SaveData } from './game/types';
import { CITY_CARDS } from './ui/citiesData';
import { createLogoSvg } from './ui/logo';
import { createShellScene, type ShellSceneController } from './world/shellScene';

const APP_VERSION = 'v0.3.0-m2';

let save: SaveData = loadSave();
setLanguage(save.settings.language);

const audio = new AudioManager();
audio.setVolumes(
  save.settings.volumeMaster,
  save.settings.volumeUi,
  save.settings.muted,
  save.settings.volumeEngine,
  save.settings.volumeAmbience,
);

let shellScene: ShellSceneController | null = null;
let driveScene: DriveSceneController | null = null;
let garageScene: GarageSceneController | null = null;
let toastTimer: number | null = null;
let currentFps = 0;
let isDriving = false;
let isPaused = false;
let activeScreen: 'loading-screen' | 'lang-screen' | 'menu-screen' | 'garage-screen' | 'cities-screen' | 'hud-layer' = 'loading-screen';

const touchInput = { left: false, right: false, gas: false, brake: false, handbrake: false };
const keyInput = { left: false, right: false, gas: false, brake: false, handbrake: false };

const uiRoot = document.getElementById('ui-root')!;
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

window.addEventListener('pointerdown', () => audio.unlock(), { once: true, passive: true });

function getSelectedCarEntry() {
  return CAR_CATALOG.find((c) => c.id === save.selectedCar) ?? CAR_CATALOG[0];
}

function syncControls(): void {
  if (!driveScene) return;
  const left = touchInput.left || keyInput.left;
  const right = touchInput.right || keyInput.right;
  const steer = (right ? 1 : 0) - (left ? 1 : 0);
  driveScene.setInput({
    steer,
    throttle: touchInput.gas || keyInput.gas ? 1 : 0,
    brake: touchInput.brake || keyInput.brake ? 1 : 0,
    handbrake: touchInput.handbrake || keyInput.handbrake,
  });
}

function disposeAllScenes(): void {
  shellScene?.dispose();
  shellScene = null;
  driveScene?.dispose();
  driveScene = null;
  garageScene?.dispose();
  garageScene = null;
}

function showError(message?: string): void {
  const dict = t();
  uiRoot.innerHTML = `
    <section class="screen error-screen">
      ${createLogoSvg('md')}
      <div class="error-card">
        <h2>${dict.error.title}</h2>
        <p>${message ?? dict.error.message}</p>
        <button class="menu-btn menu-btn--primary" id="retry-btn">${dict.error.retry}</button>
      </div>
    </section>
  `;
  document.getElementById('retry-btn')?.addEventListener('click', () => {
    window.location.reload();
  });
}

function showToast(text: string): void {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('hidden');
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.classList.add('hidden');
  }, 3000);
}

function updateFpsBadge(drawCalls?: number): void {
  const el = document.getElementById('fps-badge');
  if (!el) return;
  el.classList.toggle('hidden', !save.settings.showFps);
  const profile = resolveQualityProfile(save.settings.quality, save.settings.renderScaleOverride);
  el.textContent =
    drawCalls !== undefined
      ? `${currentFps} FPS • ${drawCalls} DC • ${profile.tier.toUpperCase()}`
      : `${currentFps} FPS • ${profile.tier.toUpperCase()}`;
}

function renderMinimap(data: HudTelemetry): void {
  const mc = document.getElementById('minimap-canvas') as HTMLCanvasElement | null;
  if (!mc) return;
  const ctx = mc.getContext('2d');
  if (!ctx) return;

  const w = mc.width;
  const h = mc.height;
  const cx = w * 0.5;
  const cy = h * 0.5;
  const scale = 0.24;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0e2838';
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-data.heading);

  const toMapX = (wx: number) => (wx - data.x) * scale;
  const toMapY = (wz: number) => (wz - data.z) * scale;

  ctx.fillStyle = '#252c33';
  ctx.fillRect(toMapX(-18), -320, 260, 640);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  data.roadLoop.forEach(([rx, rz], i) => {
    if (i === 0) ctx.moveTo(toMapX(rx), toMapY(rz));
    else ctx.lineTo(toMapX(rx), toMapY(rz));
  });
  ctx.stroke();

  for (const lm of data.landmarks) {
    const mx = toMapX(lm.x);
    const my = toMapY(lm.z);
    const dist = Math.hypot(mx, my);
    const clampR = 44;
    const px = dist > clampR ? (mx / dist) * clampR : mx;
    const py = dist > clampR ? (my / dist) * clampR : my;
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = lm.color;
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#12b76a';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(6, 7);
  ctx.lineTo(0, 4);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx + Math.sin(data.heading) * 46, cy - Math.cos(data.heading) * 46 + 3);
}

function updateHud(data: HudTelemetry): void {
  const speedEl = document.getElementById('hud-speed-num');
  if (speedEl) speedEl.textContent = String(Math.round(data.speedKmh));

  const gearEl = document.getElementById('hud-gear-pill');
  if (gearEl) {
    gearEl.textContent = data.gear === -1 ? 'R' : data.gear === 0 ? 'N' : String(data.gear);
  }

  const arcEl = document.getElementById('hud-speed-arc');
  if (arcEl) {
    arcEl.setAttribute('stroke-dashoffset', String(235 * (1 - Math.min(1, data.speedKmh / 175))));
  }

  const rpmArcEl = document.getElementById('hud-rpm-arc');
  if (rpmArcEl) {
    rpmArcEl.setAttribute('stroke-dashoffset', String(210 * (1 - data.rpmNorm)));
  }

  currentFps = data.fps;
  updateFpsBadge(data.drawCalls);
  renderMinimap(data);
}

function updateGarageInfoDom(): void {
  const car = getSelectedCarEntry();
  const lang = getLanguage();
  const title = document.getElementById('g-car-title');
  const meta = document.getElementById('g-car-meta');
  const tag = document.getElementById('g-car-tag');
  if (title) title.textContent = `${car.name} ${car.year}`;
  if (meta) meta.textContent = `${car.engine} • ${car.weightKg} kg • ${car.bootLiters} L`;
  if (tag) tag.textContent = car.tagline[lang];

  const sSpeed = document.getElementById('stat-speed');
  const sAccel = document.getElementById('stat-accel');
  const sHand = document.getElementById('stat-hand');
  const sBrake = document.getElementById('stat-brake');
  if (sSpeed) sSpeed.style.width = `${car.stats.speed}%`;
  if (sAccel) sAccel.style.width = `${car.stats.accel}%`;
  if (sHand) sHand.style.width = `${car.stats.handling}%`;
  if (sBrake) sBrake.style.width = `${car.stats.braking}%`;

  document.querySelectorAll('#garage-screen .color-swatch').forEach((s) => {
    s.classList.toggle('active', (s as HTMLElement).dataset.gcolor?.toLowerCase() === save.selectedColor.toLowerCase());
  });
}

function renderAppUi(): void {
  const dict = t();
  const lang = getLanguage();
  const car = getSelectedCarEntry();
  const tipIndex = Math.floor(Date.now() / 6000) % dict.tips.length;
  const profile = resolveQualityProfile(save.settings.quality, save.settings.renderScaleOverride);

  const statLabels =
    lang === 'ar'
      ? { spd: 'السرعة', acc: 'التسارع', hnd: 'التحكم', brk: 'الفرامل', play: 'انطلق', soon: 'قريباً', live: 'متاح' }
      : lang === 'fr'
        ? { spd: 'Vitesse', acc: 'Accél.', hnd: 'Tenue', brk: 'Freinage', play: 'Jouer', soon: 'Bientôt', live: 'Jouable' }
        : { spd: 'Speed', acc: 'Accel', hnd: 'Handling', brk: 'Braking', play: 'Play', soon: 'Coming soon', live: 'Playable' };

  uiRoot.innerHTML = `
    <section
      class="screen loading-screen"
      id="loading-screen"
      style="background-image: linear-gradient(180deg, rgba(8,14,20,0.40) 0%, rgba(8,14,20,0.85) 100%), url('./assets/loading-algiers.jpg');"
    >
      <div class="loading-top">
        ${createLogoSvg('lg')}
        <span class="version-badge">${APP_VERSION}</span>
      </div>
      <div class="loading-bottom">
        <p class="loading-tip" id="loading-tip">${dict.tips[tipIndex]}</p>
        <div class="loading-bar-track">
          <div class="loading-bar-fill" id="loading-bar-fill"></div>
        </div>
        <div class="loading-meta">
          <span id="loading-status">${dict.loading}</span>
          <span id="loading-pct">0%</span>
        </div>
      </div>
    </section>

    <section class="screen lang-screen hidden" id="lang-screen">
      ${createLogoSvg('lg')}
      <div class="lang-card">
        <h1 class="lang-title">${dict.chooseLanguage}</h1>
        <div class="lang-buttons">
          <button class="lang-btn ${lang === 'ar' ? 'active' : ''}" data-lang="ar" id="lang-ar">
            العربية
            <small>Arabic</small>
          </button>
          <button class="lang-btn ${lang === 'fr' ? 'active' : ''}" data-lang="fr" id="lang-fr">
            Français
            <small>French</small>
          </button>
          <button class="lang-btn ${lang === 'en' ? 'active' : ''}" data-lang="en" id="lang-en">
            English
            <small>الإنجليزية</small>
          </button>
        </div>
        <small style="color: var(--text-muted)">${dict.languageHint}</small>
      </div>
    </section>

    <section class="screen menu-screen hidden" id="menu-screen">
      <div class="menu-layout">
        <div class="menu-brand">
          ${createLogoSvg('lg')}
          <p class="menu-subtitle">${dict.tagline}</p>
        </div>
        <nav class="menu-actions" aria-label="Main Menu">
          <button class="menu-btn menu-btn--primary" id="btn-play">
            <span>${dict.menu.play}</span>
            <span class="menu-btn-tag">${car.name}</span>
          </button>
          <button class="menu-btn" id="btn-garage">
            <span>${dict.menu.garage}</span>
            <span class="menu-btn-tag">4 Cars</span>
          </button>
          <button class="menu-btn" id="btn-cities">
            <span>${dict.menu.cities}</span>
            <span class="menu-btn-tag">5 Cities</span>
          </button>
          <button class="menu-btn" id="btn-album">
            <span>${dict.menu.album}</span>
            <span class="menu-btn-tag">M3</span>
          </button>
          <button class="menu-btn" id="btn-settings">
            <span>${dict.menu.settings}</span>
          </button>
          <button class="menu-btn" id="btn-credits">
            <span>${dict.menu.credits}</span>
          </button>
        </nav>
      </div>
      <footer class="menu-footer">
        <span>${dict.madeInAlgeria}</span>
        <span dir="ltr">${APP_VERSION} • ${dict.appSubtitle}</span>
      </footer>
    </section>

    <!-- GARAGE SHOWROOM (Visual target 2) -->
    <section class="screen garage-screen hidden" id="garage-screen">
      <div class="garage-top">
        <button class="icon-btn" id="garage-back">← ${dict.settings.back}</button>
        <div class="garage-info-card">
          <div class="garage-car-title" id="g-car-title">${car.name} ${car.year}</div>
          <div class="garage-car-meta" id="g-car-meta">${car.engine} • ${car.weightKg} kg • ${car.bootLiters} L</div>
          <div class="garage-car-tag" id="g-car-tag">${car.tagline[lang]}</div>
          <div class="stat-row"><span>${statLabels.spd}</span><div class="stat-track"><div class="stat-fill" id="stat-speed" style="width:${car.stats.speed}%"></div></div></div>
          <div class="stat-row"><span>${statLabels.acc}</span><div class="stat-track"><div class="stat-fill" id="stat-accel" style="width:${car.stats.accel}%"></div></div></div>
          <div class="stat-row"><span>${statLabels.hnd}</span><div class="stat-track"><div class="stat-fill" id="stat-hand" style="width:${car.stats.handling}%"></div></div></div>
          <div class="stat-row"><span>${statLabels.brk}</span><div class="stat-track"><div class="stat-fill" id="stat-brake" style="width:${car.stats.braking}%"></div></div></div>
        </div>
      </div>

      <div class="garage-bottom">
        <div class="garage-car-switcher">
          <button class="icon-btn" id="garage-prev" aria-label="Previous car">◀</button>
          <button class="icon-btn" id="garage-next" aria-label="Next car">▶</button>
        </div>
        <div class="garage-colors">
          ${CAR_COLORS.map(
            (c) =>
              `<button class="color-swatch ${save.selectedColor.toLowerCase() === c.hex.toLowerCase() ? 'active' : ''}" data-gcolor="${c.hex}" title="${c.name[lang]}" style="background:${c.hex};"></button>`,
          ).join('')}
        </div>
        <button class="garage-play-btn" id="garage-play">${statLabels.play}</button>
      </div>
    </section>

    <!-- CITY SELECT -->
    <section class="screen cities-screen hidden" id="cities-screen">
      <div class="cities-header">
        <button class="icon-btn" id="cities-back">← ${dict.settings.back}</button>
        <h2 style="font-size:1.35rem;font-weight:900">${dict.menu.cities}</h2>
        <span class="version-badge">DZ DRIVE</span>
      </div>
      <div class="cities-strip">
        ${CITY_CARDS.map(
          (city) => `
          <div class="city-card ${city.playable ? 'playable' : 'locked'}" data-city="${city.id}" data-playable="${city.playable}">
            <div class="city-card-bg" style="background-image:${city.image ? `url('${city.image}'), ` : ''}${city.gradient};"></div>
            <span class="city-badge ${city.playable ? 'city-badge--live' : ''}">${city.playable ? statLabels.live : statLabels.soon}</span>
            <div class="city-card-overlay">
              <div class="city-name">${city.name[lang]}</div>
              <div class="city-meta">${city.difficulty[lang]} • 0/${city.landmarksTotal}</div>
            </div>
          </div>
        `,
        ).join('')}
      </div>
    </section>

    <!-- DRIVING HUD -->
    <div class="hud-layer hidden" id="hud-layer">
      <div class="hud-top-left">
        <span class="hud-loc-badge">Algiers • ${car.name}</span>
      </div>
      <div class="hud-top-right">
        <button class="hud-chip-btn" id="hud-lights">${dict.hud.lights}</button>
        <button class="hud-chip-btn" id="hud-hazard">▲</button>
        <button class="hud-chip-btn" id="hud-camera">${dict.hud.camera}</button>
        <button class="hud-chip-btn" id="hud-reset">${dict.hud.reset}</button>
        <button class="hud-chip-btn" id="hud-pause">❚❚</button>
      </div>

      <div class="hud-steer-group">
        <button class="drive-btn" id="ctrl-left" aria-label="Steer Left">◀</button>
        <button class="drive-btn" id="ctrl-right" aria-label="Steer Right">▶</button>
      </div>

      <div class="hud-minimap-wrap" title="Minimap">
        <canvas id="minimap-canvas" width="112" height="112"></canvas>
      </div>

      <div class="hud-pedal-group">
        <button class="aux-btn" id="ctrl-horn" aria-label="Horn">${dict.hud.horn}</button>
        <button class="aux-btn" id="ctrl-hb" aria-label="Handbrake">${dict.hud.handbrake}</button>
        <button class="pedal-btn pedal-btn--brake" id="ctrl-brake">${dict.hud.brake}</button>
        <button class="pedal-btn pedal-btn--gas" id="ctrl-gas">${dict.hud.gas}</button>
      </div>

      <div class="hud-speedo-wrap">
        <svg viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="6" stroke-dasharray="235 314" stroke-linecap="round"/>
          <circle id="hud-speed-arc" cx="60" cy="60" r="50" fill="none" stroke="#12b76a" stroke-width="6" stroke-dasharray="235 314" stroke-dashoffset="235" stroke-linecap="round"/>
          <circle id="hud-rpm-arc" cx="60" cy="60" r="42" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-dasharray="210 264" stroke-dashoffset="210" stroke-linecap="round"/>
        </svg>
        <span class="hud-speed-num" id="hud-speed-num">0</span>
        <span class="hud-speed-unit">${dict.hud.kmh}</span>
        <span class="hud-gear-pill" id="hud-gear-pill">1</span>
      </div>
    </div>

    <!-- PAUSE MODAL -->
    <div class="modal-backdrop hidden" id="pause-modal" role="dialog" aria-modal="true">
      <div class="modal-panel">
        <div class="modal-header">
          <h2>${dict.hud.pause} — ${car.name} ${car.year}</h2>
          <button class="icon-btn" id="btn-resume">${dict.hud.resume}</button>
        </div>

        <div>
          <label style="font-size:0.9rem;font-weight:700;color:var(--text-muted);display:block;margin-bottom:6px">
            ${dict.hud.carColor}
          </label>
          <div class="swatch-row">
            ${CAR_COLORS.map(
              (c) =>
                `<button class="color-swatch ${save.selectedColor.toLowerCase() === c.hex.toLowerCase() ? 'active' : ''}" data-color="${c.hex}" title="${c.name[lang]}" style="background:${c.hex};"></button>`,
            ).join('')}
          </div>
        </div>

        <div class="pause-actions">
          <button class="menu-btn menu-btn--primary" id="pause-resume">${dict.hud.resume}</button>
          <button class="menu-btn" id="pause-restart">${dict.hud.restart}</button>
          <button class="menu-btn" id="pause-garage">${dict.menu.garage}</button>
          <button class="menu-btn" id="pause-quit">${dict.hud.quit}</button>
        </div>
      </div>
    </div>

    <!-- SETTINGS MODAL -->
    <div class="modal-backdrop hidden" id="settings-modal" role="dialog" aria-modal="true">
      <div class="modal-panel">
        <div class="modal-header">
          <h2>${dict.settings.title}</h2>
          <button class="icon-btn" id="close-settings">${dict.settings.close}</button>
        </div>

        <div class="setting-row">
          <label>${dict.settings.language}</label>
          <div class="segmented">
            ${(['ar', 'fr', 'en'] as Language[])
              .map(
                (l) =>
                  `<button class="seg-btn ${lang === l ? 'active' : ''}" data-set-lang="${l}">${
                    l === 'ar' ? 'العربية' : l === 'fr' ? 'FR' : 'EN'
                  }</button>`,
              )
              .join('')}
          </div>
        </div>

        <div class="setting-row">
          <label>${dict.settings.quality}</label>
          <div class="segmented">
            ${(['auto', 'low', 'medium', 'high', 'ultra'] as QualityTier[])
              .map((q) => {
                const label =
                  q === 'auto'
                    ? dict.settings.qualityAuto
                    : q === 'low'
                      ? dict.settings.qualityLow
                      : q === 'medium'
                        ? dict.settings.qualityMedium
                        : q === 'high'
                          ? dict.settings.qualityHigh
                          : dict.settings.qualityUltra;
                return `<button class="seg-btn ${save.settings.quality === q ? 'active' : ''}" data-set-quality="${q}">${label}</button>`;
              })
              .join('')}
          </div>
        </div>

        <div class="setting-row">
          <label>${dict.settings.renderScale} (<span dir="ltr">${Math.round(profile.renderScale * 100)}%</span>)</label>
          <input id="range-scale" type="range" min="0.65" max="1" step="0.05" value="${profile.renderScale}" />
        </div>

        <div class="setting-row">
          <label>${dict.settings.soundMaster} (<span dir="ltr">${Math.round(save.settings.volumeMaster * 100)}%</span>)</label>
          <input id="range-volume" type="range" min="0" max="1" step="0.05" value="${save.settings.volumeMaster}" />
        </div>

        <div class="setting-row">
          <label>${dict.settings.fpsCounter}</label>
          <button class="seg-btn ${save.settings.showFps ? 'active' : ''}" id="toggle-fps">
            ${save.settings.showFps ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>

    <!-- CREDITS MODAL -->
    <div class="modal-backdrop hidden" id="credits-modal" role="dialog" aria-modal="true">
      <div class="modal-panel">
        <div class="modal-header">
          <h2>${dict.credits.title}</h2>
          <button class="icon-btn" id="close-credits">${dict.settings.close}</button>
        </div>
        <div class="credits-copy">
          <p><strong>${dict.credits.tagline}</strong></p>
          <p>${dict.credits.owner}</p>
          <p>${dict.credits.osm}</p>
          <p>${dict.credits.assets}</p>
          <p>${dict.credits.legal}</p>
        </div>
      </div>
    </div>

    <div class="toast hidden" id="toast" role="status"></div>
    <div class="fps-badge ${save.settings.showFps ? '' : 'hidden'}" id="fps-badge">0 FPS</div>
  `;

  bindEvents();
  updateFpsBadge();
}

function showScreen(id: typeof activeScreen): void {
  activeScreen = id;
  ['loading-screen', 'lang-screen', 'menu-screen', 'garage-screen', 'cities-screen', 'hud-layer'].forEach((sid) => {
    document.getElementById(sid)?.classList.toggle('hidden', sid !== id);
  });
}

function openMenu(): void {
  disposeAllScenes();
  isDriving = false;
  isPaused = false;
  const profile = resolveQualityProfile(save.settings.quality, save.settings.renderScaleOverride);
  shellScene = createShellScene(canvas, profile);
  shellScene.setFpsCallback((fps) => {
    currentFps = fps;
    updateFpsBadge();
  });
  renderAppUi();
  showScreen('menu-screen');
}

function openGarage(): void {
  audio.playClick();
  disposeAllScenes();
  isDriving = false;
  isPaused = false;
  garageScene = createGarageScene(canvas, save.selectedCar, save.selectedColor);
  renderAppUi();
  showScreen('garage-screen');
}

function openCities(): void {
  audio.playClick();
  renderAppUi();
  showScreen('cities-screen');
}

function startDriving(initialView: CameraMode = 'chase'): void {
  audio.unlock();
  audio.playClick();
  disposeAllScenes();

  const profile = resolveQualityProfile(save.settings.quality, save.settings.renderScaleOverride);
  driveScene = createDriveScene(
    canvas,
    audio,
    profile,
    save.selectedColor,
    save.selectedCar,
    save.settings.steeringSensitivity,
    save.settings.cameraFov,
    initialView,
  );
  driveScene.setTelemetryCallback(updateHud);
  isDriving = true;
  isPaused = false;
  renderAppUi();
  showScreen('hud-layer');
}

function setPaused(paused: boolean): void {
  isPaused = paused;
  driveScene?.setPaused(paused);
  document.getElementById('pause-modal')?.classList.toggle('hidden', !paused);
}

function bindHoldButton(id: string, key: keyof typeof touchInput): void {
  const btn = document.getElementById(id);
  if (!btn) return;
  const down = (e: Event) => {
    e.preventDefault();
    audio.unlock();
    touchInput[key] = true;
    btn.classList.add('pressed');
    syncControls();
  };
  const up = (e: Event) => {
    e.preventDefault();
    touchInput[key] = false;
    btn.classList.remove('pressed');
    syncControls();
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('pointerleave', up);
}

function cycleGarageCar(delta: number): void {
  audio.playClick();
  const idx = CAR_CATALOG.findIndex((c) => c.id === save.selectedCar);
  const nextIdx = (idx + delta + CAR_CATALOG.length) % CAR_CATALOG.length;
  const nextCar = CAR_CATALOG[nextIdx];
  save.selectedCar = nextCar.id;
  save.selectedColor = nextCar.defaultColor;
  persistSave(save);
  garageScene?.setCar(nextCar.id, nextCar.defaultColor);
  updateGarageInfoDom();
}

function bindEvents(): void {
  const dict = t();

  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playClick();
      const lang = btn.dataset.lang as Language;
      save.settings.language = lang;
      save.settings.languageSelected = true;
      persistSave(save);
      setLanguage(lang);
      renderAppUi();
      showScreen('menu-screen');
    });
  });

  document.getElementById('btn-play')?.addEventListener('click', () => startDriving('chase'));
  document.getElementById('btn-garage')?.addEventListener('click', openGarage);
  document.getElementById('btn-cities')?.addEventListener('click', openCities);
  document.getElementById('btn-album')?.addEventListener('click', () => {
    audio.playClick();
    showToast(dict.placeholder.albumSoon);
  });

  // Garage
  document.getElementById('garage-back')?.addEventListener('click', () => {
    audio.playClick();
    openMenu();
  });
  document.getElementById('garage-prev')?.addEventListener('click', () => cycleGarageCar(-1));
  document.getElementById('garage-next')?.addEventListener('click', () => cycleGarageCar(1));
  document.getElementById('garage-play')?.addEventListener('click', () => startDriving('chase'));
  document.querySelectorAll<HTMLButtonElement>('[data-gcolor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      const hex = btn.dataset.gcolor!;
      save.selectedColor = hex;
      persistSave(save);
      garageScene?.setColor(hex);
      updateGarageInfoDom();
    });
  });

  // Cities
  document.getElementById('cities-back')?.addEventListener('click', () => {
    audio.playClick();
    showScreen('menu-screen');
  });
  document.querySelectorAll<HTMLElement>('.city-card').forEach((card) => {
    card.addEventListener('click', () => {
      if (card.dataset.playable === 'true') {
        startDriving('chase');
      } else {
        audio.playClick();
        showToast(dict.placeholder.citiesSoon);
      }
    });
  });

  document.getElementById('btn-settings')?.addEventListener('click', () => {
    audio.playClick();
    document.getElementById('settings-modal')?.classList.remove('hidden');
  });
  document.getElementById('close-settings')?.addEventListener('click', () => {
    audio.playClick();
    document.getElementById('settings-modal')?.classList.add('hidden');
  });

  document.getElementById('btn-credits')?.addEventListener('click', () => {
    audio.playClick();
    document.getElementById('credits-modal')?.classList.remove('hidden');
  });
  document.getElementById('close-credits')?.addEventListener('click', () => {
    audio.playClick();
    document.getElementById('credits-modal')?.classList.add('hidden');
  });

  // HUD controls
  bindHoldButton('ctrl-left', 'left');
  bindHoldButton('ctrl-right', 'right');
  bindHoldButton('ctrl-gas', 'gas');
  bindHoldButton('ctrl-brake', 'brake');
  bindHoldButton('ctrl-hb', 'handbrake');

  const hornBtn = document.getElementById('ctrl-horn');
  if (hornBtn) {
    const startHorn = (e: Event) => {
      e.preventDefault();
      audio.unlock();
      hornBtn.classList.add('pressed');
      driveScene?.setHorn(true);
    };
    const stopHorn = (e: Event) => {
      e.preventDefault();
      hornBtn.classList.remove('pressed');
      driveScene?.setHorn(false);
    };
    hornBtn.addEventListener('pointerdown', startHorn);
    hornBtn.addEventListener('pointerup', stopHorn);
    hornBtn.addEventListener('pointercancel', stopHorn);
    hornBtn.addEventListener('pointerleave', stopHorn);
  }

  document.getElementById('hud-camera')?.addEventListener('click', () => {
    audio.playClick();
    const mode = driveScene?.toggleCamera();
    const btn = document.getElementById('hud-camera');
    if (btn && mode) btn.textContent = mode === 'cockpit' ? dict.hud.chase : dict.hud.cockpit;
  });
  document.getElementById('hud-lights')?.addEventListener('click', (e) => {
    audio.playClick();
    (e.currentTarget as HTMLElement).classList.toggle('active', driveScene?.toggleHeadlights() ?? false);
  });
  document.getElementById('hud-hazard')?.addEventListener('click', (e) => {
    audio.playClick();
    (e.currentTarget as HTMLElement).classList.toggle('active', driveScene?.toggleHazard() ?? false);
  });
  document.getElementById('hud-reset')?.addEventListener('click', () => {
    audio.playClick();
    driveScene?.resetCar();
  });
  document.getElementById('hud-pause')?.addEventListener('click', () => {
    audio.playClick();
    setPaused(true);
  });

  // Pause modal
  document.getElementById('btn-resume')?.addEventListener('click', () => { audio.playClick(); setPaused(false); });
  document.getElementById('pause-resume')?.addEventListener('click', () => { audio.playClick(); setPaused(false); });
  document.getElementById('pause-restart')?.addEventListener('click', () => { audio.playClick(); driveScene?.resetCar(); setPaused(false); });
  document.getElementById('pause-garage')?.addEventListener('click', openGarage);
  document.getElementById('pause-quit')?.addEventListener('click', () => { audio.playClick(); openMenu(); });

  document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      const hex = btn.dataset.color!;
      save.selectedColor = hex;
      persistSave(save);
      driveScene?.setCarColor(hex);
      document.querySelectorAll('#pause-modal .color-swatch').forEach((s) => s.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Settings
  const rerenderSettings = () => {
    renderAppUi();
    showScreen(activeScreen);
    document.getElementById('settings-modal')?.classList.remove('hidden');
  };

  document.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      const lang = btn.dataset.setLang as Language;
      save.settings.language = lang;
      save.settings.languageSelected = true;
      persistSave(save);
      setLanguage(lang);
      rerenderSettings();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-set-quality]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      save.settings.quality = btn.dataset.setQuality as QualityTier;
      save.settings.renderScaleOverride = null;
      persistSave(save);
      const profile = resolveQualityProfile(save.settings.quality, null);
      shellScene?.setQuality(profile);
      driveScene?.setQuality(profile);
      rerenderSettings();
    });
  });

  document.getElementById('range-scale')?.addEventListener('change', (e) => {
    const val = Number((e.target as HTMLInputElement).value);
    save.settings.renderScaleOverride = val;
    persistSave(save);
    const profile = resolveQualityProfile(save.settings.quality, val);
    shellScene?.setQuality(profile);
    driveScene?.setQuality(profile);
    rerenderSettings();
  });

  document.getElementById('range-volume')?.addEventListener('change', (e) => {
    const val = Number((e.target as HTMLInputElement).value);
    save.settings.volumeMaster = val;
    persistSave(save);
    audio.setVolumes(val, save.settings.volumeUi, save.settings.muted, save.settings.volumeEngine, save.settings.volumeAmbience);
    rerenderSettings();
  });

  document.getElementById('toggle-fps')?.addEventListener('click', () => {
    audio.playClick();
    save.settings.showFps = !save.settings.showFps;
    persistSave(save);
    rerenderSettings();
  });
}

// Keyboard controls
window.addEventListener('keydown', (e) => {
  if (!isDriving) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyInput.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keyInput.right = true;
  if (e.code === 'ArrowUp' || e.code === 'KeyW') keyInput.gas = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keyInput.brake = true;
  if (e.code === 'Space') keyInput.handbrake = true;
  if (e.code === 'KeyH') driveScene?.setHorn(true);
  if (e.code === 'KeyC') driveScene?.toggleCamera();
  if (e.code === 'KeyL') driveScene?.toggleHeadlights();
  if (e.code === 'KeyR') driveScene?.resetCar();
  if (e.code === 'Escape') setPaused(!isPaused);
  syncControls();
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyInput.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keyInput.right = false;
  if (e.code === 'ArrowUp' || e.code === 'KeyW') keyInput.gas = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keyInput.brake = false;
  if (e.code === 'Space') keyInput.handbrake = false;
  if (e.code === 'KeyH') driveScene?.setHorn(false);
  syncControls();
});

async function boot(): Promise<void> {
  const params = new URLSearchParams(window.location.search);
  const carParam = params.get('car') as CarId | null;
  if (carParam && CAR_CATALOG.some((c) => c.id === carParam)) {
    save.selectedCar = carParam;
    save.selectedColor = CAR_CATALOG.find((c) => c.id === carParam)!.defaultColor;
  }

  renderAppUi();

  if (params.get('garage') === '1') {
    openGarage();
    return;
  }
  if (params.get('cities') === '1') {
    openCities();
    return;
  }
  if (params.get('drive') === '1') {
    startDriving((params.get('view') as CameraMode | null) ?? 'chase');
    return;
  }

  showScreen('loading-screen');
  const bar = document.getElementById('loading-bar-fill');
  const pct = document.getElementById('loading-pct');
  const status = document.getElementById('loading-status');
  const setProgress = (value: number, label?: string): void => {
    if (bar) bar.style.width = `${value}%`;
    if (pct) pct.textContent = `${value}%`;
    if (label && status) status.textContent = label;
  };

  try {
    setProgress(30);
    const profile = resolveQualityProfile(save.settings.quality, save.settings.renderScaleOverride);
    shellScene = createShellScene(canvas, profile);
    shellScene.setFpsCallback((fps) => {
      currentFps = fps;
      updateFpsBadge();
    });
    setProgress(70);
    await new Promise((r) => window.setTimeout(r, 360));
    setProgress(100, t().loadingReady);
    await new Promise((r) => window.setTimeout(r, 220));
    showScreen(save.settings.languageSelected ? 'menu-screen' : 'lang-screen');
  } catch (err) {
    console.error(err);
    showError();
  }
}

void boot();
