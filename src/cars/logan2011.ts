import type { CarRig } from './carRig';
import { buildGenericCar } from './loftCar';
import { CAR_SPECS } from './specs';

/**
 * Dacia Logan 2011 (sedan) — honest boxy 4-door family sedan, high roof, short boot,
 * 4290 × 1740 × 1525 mm, wheelbase 2630 mm, 15-inch steel hubcaps, 510 L boot.
 */
export function buildLogan2011(initialColor = '#F2F2F0'): CarRig {
  const spec = CAR_SPECS.logan2011;
  return buildGenericCar({
    spec,
    initialColor,
    superX: 0.26,
    superY: 0.30,
    doorRubStrips: true,
    spokeCount: 8,
    badgeText: 'DACIA',
    plateText: '24680 111 16',
    stations: [
      [-2.145, 0.23, 0.56, 0.68, 0.90, 0.50],
      [-2.04, 0.18, 0.78, 0.82, 0.92, 0.56],
      [-1.75, 0.16, 0.88, 0.865, 0.90, 0.58],
      [-1.30, 0.16, 0.94, 0.87, 0.90, 0.60],
      [-1.02, 0.16, 0.99, 0.87, 0.88, 0.60], // windscreen base
      [-0.62, 0.16, 1.32, 0.87, 0.83, 0.56], // windscreen slope
      [-0.36, 0.16, 1.515, 0.87, 0.80, 0.54],// roof front
      [0.25, 0.16, 1.525, 0.87, 0.80, 0.54], // high flat roof
      [0.78, 0.16, 1.51, 0.87, 0.80, 0.54],  // roof rear
      [1.18, 0.16, 1.24, 0.865, 0.84, 0.56], // rear glass base
      [1.36, 0.17, 1.05, 0.855, 0.89, 0.58], // high short boot lid
      [1.92, 0.18, 1.02, 0.84, 0.91, 0.58],  // boot end
      [2.08, 0.21, 0.78, 0.78, 0.92, 0.54],  // rear bumper
      [2.145, 0.26, 0.54, 0.68, 0.90, 0.50],
    ],
    wsPos: [0, 1.24, -0.76],
    wsSize: [1.30, 0.66],
    wsPitch: 0.78,
    rearGlassPos: [0, 1.28, 1.18],
    rearGlassSize: [1.22, 0.46],
    rearGlassPitch: -0.74,
    sideWindows: [
      { pos: [0.78, 1.19, -0.10], size: [0.76, 0.36], slope: 0.22 },
      { pos: [0.77, 1.19, 0.70], size: [0.68, 0.34], slope: 0.22 },
    ],
    bPillarZ: 0.32,
    headlightY: 0.70,
    headlightZ: -2.06,
    headlightSize: [0.34, 0.16],
    headlightWrap: 0.12,
    tailLightY: 0.84,
    tailLightZ: 2.04,
    tailLightSize: [0.16, 0.34],
    cockpitAnchor: [-0.38, 1.20, 0.20],
    dashColor: 0x3b4046,
    wheelPositions: [-1.30, 1.33],
  });
}
