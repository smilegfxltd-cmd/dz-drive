import type { EffectiveQuality, QualityProfile, QualityTier } from './types';

export const QUALITY_PROFILES: Record<EffectiveQuality, QualityProfile> = {
  low: {
    tier: 'low',
    renderScale: 0.65,
    antialias: false,
    shadowMapSize: 512,
    shadowsEnabled: false,
    drawDistance: 350,
    trafficCount: 6,
    pedestrianCount: 0,
  },
  medium: {
    tier: 'medium',
    renderScale: 0.8,
    antialias: false,
    shadowMapSize: 1024,
    shadowsEnabled: true,
    drawDistance: 550,
    trafficCount: 12,
    pedestrianCount: 20,
  },
  high: {
    tier: 'high',
    renderScale: 1.0,
    antialias: true,
    shadowMapSize: 2048,
    shadowsEnabled: true,
    drawDistance: 800,
    trafficCount: 20,
    pedestrianCount: 45,
  },
  ultra: {
    tier: 'ultra',
    renderScale: 1.0,
    antialias: true,
    shadowMapSize: 2048,
    shadowsEnabled: true,
    drawDistance: 1100,
    trafficCount: 28,
    pedestrianCount: 70,
  },
};

export function detectHardwareTier(): EffectiveQuality {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = navigator.hardwareConcurrency || 4;
  const mem = nav.deviceMemory ?? 4;
  const isMobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent);

  if (!isMobile && cores >= 8 && mem >= 8) return 'high';
  if (cores >= 8 && mem >= 6) return 'high';
  if (cores >= 4 && mem >= 4) return 'medium';
  return 'low';
}

export function resolveQualityProfile(
  setting: QualityTier,
  renderScaleOverride: number | null,
): QualityProfile {
  const tier: EffectiveQuality = setting === 'auto' ? detectHardwareTier() : setting;
  const base = QUALITY_PROFILES[tier];
  if (renderScaleOverride !== null) {
    return {
      ...base,
      renderScale: Math.min(1.0, Math.max(0.65, renderScaleOverride)),
    };
  }
  return { ...base };
}
