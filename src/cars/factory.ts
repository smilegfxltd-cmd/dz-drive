import type { CarId } from '../game/types';
import { buildAccent2010 } from './accent2010';
import type { CarRig } from './carRig';
import { buildLogan2011 } from './logan2011';
import { buildMaruti2008 } from './maruti2008';
import { buildQQ2012 } from './qq2012';

export interface CarCatalogEntry {
  id: CarId;
  name: string;
  year: number;
  engine: string;
  bootLiters: number;
  weightKg: number;
  topSpeedKmh: number;
  defaultColor: string;
  stats: {
    speed: number; // 0..100 honest bars
    accel: number;
    handling: number;
    braking: number;
  };
  tagline: { ar: string; fr: string; en: string };
}

export const CAR_CATALOG: CarCatalogEntry[] = [
  {
    id: 'qq2012',
    name: 'Chery QQ',
    year: 2012,
    engine: '1.1L • 68 hp • 90 Nm',
    bootLiters: 190,
    weightKg: 890,
    topSpeedKmh: 140,
    defaultColor: '#C8102E',
    stats: { speed: 52, accel: 58, handling: 68, braking: 56 },
    tagline: {
      ar: 'صغيرة ومحبوبة — مثالية لشوارع القصبة',
      fr: 'Petite et attachante — reine de la ville',
      en: 'Light, nimble, and loved on every Algerian street',
    },
  },
  {
    id: 'logan2011',
    name: 'Dacia Logan',
    year: 2011,
    engine: '1.6L • 95 hp • 140 Nm',
    bootLiters: 510,
    weightKg: 1055,
    topSpeedKmh: 165,
    defaultColor: '#F2F2F0',
    stats: { speed: 74, accel: 66, handling: 58, braking: 70 },
    tagline: {
      ar: 'سيارة العائلة بصندوق عملاق 510 لتر',
      fr: 'La familiale au coffre géant de 510 L',
      en: 'The family favourite with a huge 510 L boot',
    },
  },
  {
    id: 'accent2010',
    name: 'Hyundai Accent',
    year: 2010,
    engine: '1.6L • 112 hp • 148 Nm',
    bootLiters: 390,
    weightKg: 1208,
    topSpeedKmh: 175,
    defaultColor: '#C0C4C8',
    stats: { speed: 88, accel: 86, handling: 82, braking: 86 },
    tagline: {
      ar: 'الأسرع والأكثر ثباتاً بين الأربع سيارات',
      fr: 'La plus rapide et ferme des quatre',
      en: 'Quickest, firmest, and sharpest brakes',
    },
  },
  {
    id: 'maruti2008',
    name: 'Suzuki Maruti 800',
    year: 2008,
    engine: '0.8L • 42 hp • 62 Nm',
    bootLiters: 180,
    weightKg: 640,
    topSpeedKmh: 125,
    defaultColor: '#1D4E9E',
    stats: { speed: 34, accel: 36, handling: 62, braking: 40 },
    tagline: {
      ar: 'خفيفة، بسيطة ومليئة بالذكريات الجميلة',
      fr: 'Légère, simple et pleine de charme',
      en: 'Tiny, honest, joyful charm',
    },
  },
];

export function buildCar(id: CarId, colorHex: string): CarRig {
  switch (id) {
    case 'qq2012':
      return buildQQ2012(colorHex);
    case 'logan2011':
      return buildLogan2011(colorHex);
    case 'accent2010':
      return buildAccent2010(colorHex);
    case 'maruti2008':
      return buildMaruti2008(colorHex);
  }
}
