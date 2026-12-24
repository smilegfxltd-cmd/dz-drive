export type Language = 'ar' | 'fr' | 'en';

export type QualityTier = 'auto' | 'low' | 'medium' | 'high' | 'ultra';
export type EffectiveQuality = 'low' | 'medium' | 'high' | 'ultra';

export type SteeringType = 'buttons' | 'wheel' | 'tilt';

export type CarId = 'qq2012' | 'logan2011' | 'accent2010' | 'maruti2008';

export type CityId = 'algiers' | 'constantine' | 'oran' | 'annaba' | 'ghardaia';

export type WeatherPreset =
  | 'morning'
  | 'golden_hour'
  | 'midday'
  | 'sunset'
  | 'night'
  | 'rain'
  | 'fog'
  | 'dust';

export interface GameSettings {
  language: Language;
  languageSelected: boolean;
  quality: QualityTier;
  renderScaleOverride: number | null;
  steeringType: SteeringType;
  steeringSensitivity: number;
  buttonOpacity: number;
  buttonScale: number;
  volumeMaster: number;
  volumeEngine: number;
  volumeAmbience: number;
  volumeMusic: number;
  volumeUi: number;
  muted: boolean;
  cameraFov: number;
  showMinimap: boolean;
  showCompass: boolean;
  vibrationOnCollision: boolean;
  showFps: boolean;
  callToPrayerAmbience: boolean;
}

export interface SaveData {
  version: number;
  selectedCar: CarId;
  selectedColor: string;
  selectedCity: CityId;
  discoveredLandmarks: Record<string, string[]>;
  completedTours: string[];
  challengeRecords: Record<string, number>;
  unlockedColors: string[];
  tutorialSeen: boolean;
  settings: GameSettings;
}

export interface QualityProfile {
  tier: EffectiveQuality;
  renderScale: number;
  antialias: boolean;
  shadowMapSize: number;
  shadowsEnabled: boolean;
  drawDistance: number;
  trafficCount: number;
  pedestrianCount: number;
}
