import type { CarRig } from './carRig';
import { buildGenericCar } from './loftCar';
import { CAR_SPECS } from './specs';

/**
 * Hyundai Accent 2010 (sedan) — smoother aerodynamic sedan, swept-back headlights,
 * lower roofline, 4280 × 1695 × 1470 mm, wheelbase 2500 mm, 14-inch wheels.
 */
export function buildAccent2010(initialColor = '#C0C4C8'): CarRig {
  const spec = CAR_SPECS.accent2010;
  return buildGenericCar({
    spec,
    initialColor,
    superX: 0.34,
    superY: 0.36,
    spokeCount: 6,
    badgeText: 'HYUNDAI',
    plateText: '33519 110 31',
    stations: [
      [-2.14, 0.21, 0.52, 0.64, 0.88, 0.50],
      [-2.02, 0.17, 0.72, 0.78, 0.90, 0.54],
      [-1.72, 0.155, 0.82, 0.84, 0.88, 0.56],
      [-1.24, 0.155, 0.88, 0.848, 0.88, 0.58],
      [-0.96, 0.155, 0.93, 0.848, 0.86, 0.58],
      [-0.54, 0.155, 1.24, 0.848, 0.80, 0.54],
      [-0.24, 0.155, 1.445, 0.848, 0.76, 0.52],
      [0.24, 0.155, 1.47, 0.848, 0.76, 0.52],
      [0.68, 0.155, 1.44, 0.845, 0.77, 0.52],
      [1.16, 0.16, 1.15, 0.835, 0.83, 0.55],
      [1.42, 0.17, 0.98, 0.825, 0.88, 0.58],
      [1.92, 0.18, 0.94, 0.81, 0.90, 0.56],
      [2.08, 0.20, 0.72, 0.75, 0.90, 0.54],
      [2.14, 0.24, 0.50, 0.64, 0.88, 0.50],
    ],
    wsPos: [0, 1.18, -0.68],
    wsSize: [1.22, 0.68],
    wsPitch: 0.90,
    rearGlassPos: [0, 1.20, 1.20],
    rearGlassSize: [1.16, 0.50],
    rearGlassPitch: -0.92,
    sideWindows: [
      { pos: [0.745, 1.13, -0.06], size: [0.74, 0.32], slope: 0.25 },
      { pos: [0.735, 1.14, 0.68], size: [0.64, 0.30], slope: 0.25 },
    ],
    bPillarZ: 0.34,
    headlightY: 0.64,
    headlightZ: -2.02,
    headlightSize: [0.36, 0.13],
    headlightWrap: 0.28,
    tailLightY: 0.79,
    tailLightZ: 2.02,
    tailLightSize: [0.30, 0.18],
    cockpitAnchor: [-0.36, 1.15, 0.22],
    dashColor: 0x62605b, // two-tone grey/beige vibe
    wheelPositions: [-1.24, 1.26],
  });
}
