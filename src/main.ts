import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/900.css';
import './ui/styles.css';

import { AudioManager } from './audio/AudioManager';
import { CAR_COLORS } from './cars/colors';
import {
  createDriveScene,
  type CameraMode,
  type DriveSceneController,
  type HudTelemetry,
} from './game/driveScene';
import { getLanguage, setLanguage, t } from './game/i18n';
import { resolveQualityProfile } from './game/quality';
import { loadSave, persistSave } from './game/storage';
import type { Language, QualityTier, SaveData } from './game/types';
import { createLogoSvg } from './ui/logo';
import { createShellScene, type ShellSceneController } from './world/shellScene';

const APP_VERSION = 'v0.2.0-m1';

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
let toastTimer: number | null = null;
let currentFps = 0;
let isDriving = false;
let isPaused = false;

const touchInput = { left: false, right: false, gas: false, brake: false, handbrake: false };
const keyInput = { left: false, right: false, gas: false, brake: false, handbrake: false };

const uiRoot = document.getElementById('ui-root')!;
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

window.addEventListener('pointerdown', () => audio.unlock(), { once: true, passive: true });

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
  // Subtle bay background (water on left of road, city on right)
  ctx.fillStyle = '#0e2838';
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-data.heading); // North-relative to car heading? Actually rotate map so up = forward!

  const toMapX = (wx: number) => (wx - data.x) * scale;
  const toMapY = (wz: number) => (wz - data.z) * scale;

  // Sea/city land band hint
  ctx.fillStyle = '#252c33';
  ctx.fillRect(toMapX(-18), -320, 260, 640);

  // Road loop
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  data.roadLoop.forEach(([rx, rz], i) => {
    if (i === 0) ctx.moveTo(toMapX(rx), toMapY(rz));
    else ctx.lineTo(toMapX(rx), toMapY(rz));
  });
  ctx.stroke();

  // Landmark gold/blue pins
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

  // Player arrow in centre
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

  // Small North indicator
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  const nx = cx + Math.sin(data.heading) * 46;
  const ny = cy - Math.cos(data.heading) * 46;
  ctx.fillText('N', nx, ny + 3);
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
    const maxLen = 235;
    const pct = Math.min(1, data.speedKmh / 150);
    arcEl.setAttribute('stroke-dashoffset', String(maxLen * (1 - pct)));
  }

  const rpmArcEl = document.getElementById('hud-rpm-arc');
  if (rpmArcEl) {
    const maxLen = 210;
    rpmArcEl.setAttribute('stroke-dashoffset', String(maxLen * (1 - data.rpmNorm)));
  }

  currentFps = data.fps;
  updateFpsBadge(data.drawCalls);
  renderMinimap(data);
}

function renderAppUi(): void {
  const dict = t();
  const lang = getLanguage();
  const tipIndex = Math.floor(Date.now() / 6000) % dict.tips.length;
  const profile = resolveQualityProfile(save.settings.quality, save.settings.renderScaleOverride);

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
            <span class="menu-btn-tag">Algiers • QQ</span>
          </button>
          <button class="menu-btn" id="btn-garage">
            <span>${dict.menu.garage}</span>
            <span class="menu-btn-tag">M2</span>
          </button>
          <button class="menu-btn" id="btn-cities">
            <span>${dict.menu.cities}</span>
            <span class="menu-btn-tag">M2</span>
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

    <!-- DRIVING HUD -->
    <div class="hud-layer hidden" id="hud-layer">
      <div class="hud-top-left">
        <span class="hud-loc-badge">Algiers • Front de Mer</span>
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

    <!-- PAUSE MODAL (with live 12-colour paint picker!) -->
    <div class="modal-backdrop hidden" id="pause-modal" role="dialog" aria-modal="true">
      <div class="modal-panel">
        <div class="modal-header">
          <h2>${dict.hud.pause} — Chery QQ 2012</h2>
          <button class="icon-btn" id="btn-resume">${dict.hud.resume}</button>
        </div>

        <div>
          <label style="font-size:0.9rem;font-weight:700;color:var(--text-muted);display:block;margin-bottom:6px">
            ${dict.hud.carColor}
          </label>
          <div class="swatch-row">
            ${CAR_COLORS.map(
              (c) =>
                `<button
                  class="color-swatch ${save.selectedColor.toLowerCase() === c.hex.toLowerCase() ? 'active' : ''}"
                  data-color="${c.hex}"
                  title="${c.name[lang]}"
                  style="background:${c.hex};"
                  aria-label="${c.name[lang]}"
                ></button>`,
            ).join('')}
          </div>
        </div>

        <div class="pause-actions">
          <button class="menu-btn menu-btn--primary" id="pause-resume">${dict.hud.resume}</button>
          <button class="menu-btn" id="pause-restart">${dict.hud.restart}</button>
          <button class="menu-btn" id="pause-settings">${dict.menu.settings}</button>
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

function showScreen(id: 'loading-screen' | 'lang-screen' | 'menu-screen' | 'hud-layer'): void {
  ['loading-screen', 'lang-screen', 'menu-screen', 'hud-layer'].forEach((sid) => {
    document.getElementById(sid)?.classList.toggle('hidden', sid !== id);
  });
}

function startDriving(initialView: CameraMode = 'chase'): void {
  audio.unlock();
  audio.playClick();
  shellScene?.dispose();
  shellScene = null;

  const profile = resolveQualityProfile(save.settings.quality, save.settings.renderScaleOverride);
  driveScene?.dispose();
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
  showScreen('hud-layer');
}

function quitToMenu(): void {
  driveScene?.dispose();
  driveScene = null;
  isDriving = false;
  isPaused = false;
  document.getElementById('pause-modal')?.classList.add('hidden');

  const profile = resolveQualityProfile(save.settings.quality, save.settings.renderScaleOverride);
  shellScene = createShellScene(canvas, profile);
  shellScene.setFpsCallback((fps) => {
    currentFps = fps;
    updateFpsBadge();
  });
  showScreen('menu-screen');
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
  document.getElementById('btn-garage')?.addEventListener('click', () => {
    audio.playClick();
    showToast(dict.placeholder.garageSoon);
  });
  document.getElementById('btn-cities')?.addEventListener('click', () => {
    audio.playClick();
    showToast(dict.placeholder.citiesSoon);
  });
  document.getElementById('btn-album')?.addEventListener('click', () => {
    audio.playClick();
    showToast(dict.placeholder.albumSoon);
  });

  document.getElementById('btn-settings')?.addEventListener('click', () => {
    audio.playClick();
    document.getElementById('settings-modal')?.classList.remove('hidden');
  });
  document.getElementById('close-settings')?.addEventListener('click', () => {
    audio.playClick();
    document.getElementById('settings-modal')?.classList.add('hidden');
    if (isDriving && isPaused) {
      document.getElementById('pause-modal')?.classList.remove('hidden');
    }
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
    const on = driveScene?.toggleHeadlights() ?? false;
    (e.currentTarget as HTMLElement).classList.toggle('active', on);
  });

  document.getElementById('hud-hazard')?.addEventListener('click', (e) => {
    audio.playClick();
    const on = driveScene?.toggleHazard() ?? false;
    (e.currentTarget as HTMLElement).classList.toggle('active', on);
  });

  document.getElementById('hud-reset')?.addEventListener('click', () => {
    audio.playClick();
    driveScene?.resetCar();
  });

  document.getElementById('hud-pause')?.addEventListener('click', () => {
    audio.playClick();
    setPaused(true);
  });

  // Pause modal actions
  document.getElementById('btn-resume')?.addEventListener('click', () => {
    audio.playClick();
    setPaused(false);
  });
  document.getElementById('pause-resume')?.addEventListener('click', () => {
    audio.playClick();
    setPaused(false);
  });
  document.getElementById('pause-restart')?.addEventListener('click', () => {
    audio.playClick();
    driveScene?.resetCar();
    setPaused(false);
  });
  document.getElementById('pause-settings')?.addEventListener('click', () => {
    audio.playClick();
    document.getElementById('pause-modal')?.classList.add('hidden');
    document.getElementById('settings-modal')?.classList.remove('hidden');
  });
  document.getElementById('pause-quit')?.addEventListener('click', () => {
    audio.playClick();
    quitToMenu();
  });

  // Live 12-colour swatches
  document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      const hex = btn.dataset.color!;
      save.selectedColor = hex;
      persistSave(save);
      driveScene?.setCarColor(hex);
      document.querySelectorAll('.color-swatch').forEach((s) => s.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Settings actions
  const rerenderSettings = () => {
    renderAppUi();
    showScreen(isDriving ? 'hud-layer' : 'menu-screen');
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

// Keyboard controls for desktop & automated testing
window.addEventListener('keydown', (e) => {
  if (!isDriving) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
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
  renderAppUi();
  const params = new URLSearchParams(window.location.search);
  const directDrive = params.get('drive') === '1';
  const viewParam = (params.get('view') as CameraMode | null) ?? 'chase';

  if (directDrive) {
    startDriving(viewParam);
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
    await new Promise((r) => window.setTimeout(r, 380));

    setProgress(100, t().loadingReady);
    await new Promise((r) => window.setTimeout(r, 240));

    showScreen(save.settings.languageSelected ? 'menu-screen' : 'lang-screen');
  } catch (err) {
    console.error(err);
    showError();
  }
}

void boot();
