import type { SaveData, GameSettings } from './types';

const STORAGE_KEY = 'dz_drive_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'ar',
  languageSelected: false,
  quality: 'auto',
  renderScaleOverride: null,
  steeringType: 'buttons',
  steeringSensitivity: 1.0,
  buttonOpacity: 0.78,
  buttonScale: 1.0,
  volumeMaster: 0.8,
  volumeEngine: 0.75,
  volumeAmbience: 0.55,
  volumeMusic: 0.35,
  volumeUi: 0.6,
  muted: false,
  cameraFov: 62,
  showMinimap: true,
  showCompass: true,
  vibrationOnCollision: true,
  showFps: false,
  callToPrayerAmbience: false,
};

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    selectedCar: 'qq2012',
    selectedColor: '#C8102E',
    selectedCity: 'algiers',
    discoveredLandmarks: {},
    completedTours: [],
    challengeRecords: {},
    unlockedColors: [],
    tutorialSeen: false,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    return {
      ...defaults,
      ...parsed,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore quota errors gracefully on low-storage devices.
  }
}

export function resetSave(): SaveData {
  const fresh = createDefaultSave();
  persistSave(fresh);
  return fresh;
}
