import type { CarRig } from './carRig';
import { buildGenericCar } from './loftCar';
import { CAR_SPECS } from './specs';

/**
 * Suzuki Maruti 800 2008 — tiny upright 5-door hatchback, flat panels,
 * black bumpers, rectangular headlights, tiny 12-inch wheels,
 * 3335 × 1440 × 1405 mm, wheelbase 2175 mm. Charm through honesty!
 */
export function buildMaruti2008(initialColor = '#1D4E9E'): CarRig {
  const spec = CAR_SPECS.maruti2008;
  return buildGenericCar({
    spec,
    initialColor,
    superX: 0.22,
    superY: 0.26,
    blackBumpers: true,
    spokeCount: 5,
    badgeText: 'MARUTI 800',
    plateText: '08004 108 23',
    stations: [
      [-1.667, 0.22, 0.56, 0.64, 0.94, 0.50],
      [-1.58, 0.18, 0.78, 0.70, 0.94, 0.56],
      [-1.30, 0.17, 0.84, 0.72, 0.92, 0.58],
      [-0.98, 0.17, 0.88, 0.72, 0.92, 0.58],
      [-0.78, 0.17, 0.91, 0.72, 0.90, 0.58],
      [-0.50, 0.17, 1.24, 0.72, 0.86, 0.54],
      [-0.30, 0.17, 1.395, 0.72, 0.84, 0.54],
      [0.32, 0.17, 1.405, 0.72, 0.84, 0.54],
      [1.06, 0.17, 1.395, 0.72, 0.84, 0.54],
      [1.40, 0.17, 1.34, 0.715, 0.86, 0.54],
      [1.56, 0.18, 0.92, 0.705, 0.92, 0.56],
      [1.64, 0.20, 0.74, 0.68, 0.94, 0.54],
      [1.667, 0.24, 0.54, 0.62, 0.94, 0.50],
    ],
    wsPos: [0, 1.14, -0.60],
    wsSize: [1.14, 0.56],
    wsPitch: 0.68,
    rearGlassPos: [0, 1.14, 1.49],
    rearGlassSize: [1.06, 0.40],
    rearGlassPitch: -0.28,
    sideWindows: [
      { pos: [0.675, 1.11, -0.08], size: [0.66, 0.34], slope: 0.15 },
      { pos: [0.675, 1.11, 0.68], size: [0.62, 0.34], slope: 0.15 },
    ],
    bPillarZ: 0.32,
    headlightY: 0.66,
    headlightZ: -1.59,
    headlightSize: [0.24, 0.13],
    headlightWrap: 0.04,
    tailLightY: 0.70,
    tailLightZ: 1.62,
    tailLightSize: [0.22, 0.14],
    cockpitAnchor: [-0.32, 1.10, 0.14],
    dashColor: 0x33373c,
    wheelPositions: [-1.08, 1.09],
  });
}
