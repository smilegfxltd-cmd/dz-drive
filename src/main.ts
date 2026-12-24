import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/900.css';
import './ui/styles.css';

import { AudioManager } from './audio/AudioManager';
import { getLanguage, setLanguage, t } from './game/i18n';
import { resolveQualityProfile } from './game/quality';
import { loadSave, persistSave } from './game/storage';
import type { Language, QualityTier, SaveData } from './game/types';
import { createLogoSvg } from './ui/logo';
import { createShellScene, type ShellSceneController } from './world/shellScene';

const APP_VERSION = 'v0.1.0-m0';

let save: SaveData = loadSave();
setLanguage(save.settings.language);

const audio = new AudioManager();
audio.setVolumes(save.settings.volumeMaster, save.settings.volumeUi, save.settings.muted);

let shellScene: ShellSceneController | null = null;
let toastTimer: number | null = null;
let currentFps = 0;

const uiRoot = document.getElementById('ui-root')!;
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

function unlockAudioOnce(): void {
  audio.unlock();
}
window.addEventListener('pointerdown', unlockAudioOnce, { once: true, passive: true });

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
  }, 3200);
}

function updateFpsBadge(): void {
  const el = document.getElementById('fps-badge');
  if (!el) return;
  el.classList.toggle('hidden', !save.settings.showFps);
  const profile = resolveQualityProfile(save.settings.quality, save.settings.renderScaleOverride);
  el.textContent = `${currentFps} FPS • ${profile.tier.toUpperCase()}`;
}

function renderShellUi(): void {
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
            <span class="menu-btn-tag">M1</span>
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
      renderShellUi();
      showScreen('menu-screen');
    });
  });

  document.getElementById('btn-play')?.addEventListener('click', () => {
    audio.playClick();
    showToast(dict.placeholder.milestoneNotice);
  });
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
  });

  document.getElementById('btn-credits')?.addEventListener('click', () => {
    audio.playClick();
    document.getElementById('credits-modal')?.classList.remove('hidden');
  });
  document.getElementById('close-credits')?.addEventListener('click', () => {
    audio.playClick();
    document.getElementById('credits-modal')?.classList.add('hidden');
  });

  document.querySelectorAll<HTMLButtonElement>('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      const lang = btn.dataset.setLang as Language;
      save.settings.language = lang;
      save.settings.languageSelected = true;
      persistSave(save);
      setLanguage(lang);
      renderShellUi();
      showScreen('menu-screen');
      document.getElementById('settings-modal')?.classList.remove('hidden');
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
      renderShellUi();
      showScreen('menu-screen');
      document.getElementById('settings-modal')?.classList.remove('hidden');
    });
  });

  document.getElementById('range-scale')?.addEventListener('change', (e) => {
    const val = Number((e.target as HTMLInputElement).value);
    save.settings.renderScaleOverride = val;
    persistSave(save);
    shellScene?.setQuality(resolveQualityProfile(save.settings.quality, val));
    renderShellUi();
    showScreen('menu-screen');
    document.getElementById('settings-modal')?.classList.remove('hidden');
  });

  document.getElementById('range-volume')?.addEventListener('change', (e) => {
    const val = Number((e.target as HTMLInputElement).value);
    save.settings.volumeMaster = val;
    persistSave(save);
    audio.setVolumes(val, save.settings.volumeUi, save.settings.muted);
    renderShellUi();
    showScreen('menu-screen');
    document.getElementById('settings-modal')?.classList.remove('hidden');
  });

  document.getElementById('toggle-fps')?.addEventListener('click', () => {
    audio.playClick();
    save.settings.showFps = !save.settings.showFps;
    persistSave(save);
    renderShellUi();
    showScreen('menu-screen');
    document.getElementById('settings-modal')?.classList.remove('hidden');
  });
}

function showScreen(id: 'loading-screen' | 'lang-screen' | 'menu-screen'): void {
  ['loading-screen', 'lang-screen', 'menu-screen'].forEach((sid) => {
    document.getElementById(sid)?.classList.toggle('hidden', sid !== id);
  });
}

async function boot(): Promise<void> {
  renderShellUi();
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
    setProgress(25);
    const profile = resolveQualityProfile(save.settings.quality, save.settings.renderScaleOverride);
    shellScene = createShellScene(canvas, profile);
    shellScene.setFpsCallback((fps) => {
      currentFps = fps;
      updateFpsBadge();
    });

    setProgress(65);
    await new Promise((r) => window.setTimeout(r, 420));

    setProgress(100, t().loadingReady);
    await new Promise((r) => window.setTimeout(r, 280));

    if (save.settings.languageSelected) {
      showScreen('menu-screen');
    } else {
      showScreen('lang-screen');
    }
  } catch (err) {
    console.error(err);
    showError();
  }
}

void boot();
