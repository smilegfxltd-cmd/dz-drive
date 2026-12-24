import type { CityId } from '../game/types';

export interface CityCardDef {
  id: CityId | string;
  playable: boolean;
  name: { ar: string; fr: string; en: string };
  image?: string;
  gradient: string;
  landmarksTotal: number;
  difficulty: { ar: string; fr: string; en: string };
}

export const CITY_CARDS: CityCardDef[] = [
  {
    id: 'algiers',
    playable: true,
    name: { ar: 'الجزائر العاصمة', fr: 'Alger', en: 'Algiers' },
    image: './assets/loading-algiers.jpg',
    gradient: 'linear-gradient(135deg,#1d4e6e,#d98d59)',
    landmarksTotal: 8,
    difficulty: { ar: 'ساحلي • سهل', fr: 'Côtier • Facile', en: 'Coast • Easy' },
  },
  {
    id: 'constantine',
    playable: false,
    name: { ar: 'قسنطينة', fr: 'Constantine', en: 'Constantine' },
    image: './assets/city-constantine.jpg',
    gradient: 'linear-gradient(135deg,#5a4632,#c9965c)',
    landmarksTotal: 7,
    difficulty: { ar: 'جسور ومرتفعات', fr: 'Ponts • Collines', en: 'Bridges • Hills' },
  },
  {
    id: 'oran',
    playable: false,
    name: { ar: 'وهران', fr: 'Oran', en: 'Oran' },
    gradient: 'linear-gradient(135deg,#0f4c6e,#e88d55)',
    landmarksTotal: 7,
    difficulty: { ar: 'كورنيش وجبل', fr: 'Corniche • Mont', en: 'Corniche • Hill' },
  },
  {
    id: 'annaba',
    playable: false,
    name: { ar: 'عنابة', fr: 'Annaba', en: 'Annaba' },
    image: './assets/city-annaba.jpg',
    gradient: 'linear-gradient(135deg,#1b5f4a,#2a7fa3)',
    landmarksTotal: 6,
    difficulty: { ar: 'ساحلي أخضر', fr: 'Côte verte', en: 'Green coast' },
  },
  {
    id: 'ghardaia',
    playable: false,
    name: { ar: 'غرداية', fr: 'Ghardaïa', en: 'Ghardaia' },
    image: './assets/city-ghardaia.jpg',
    gradient: 'linear-gradient(135deg,#a35327,#e8a65a)',
    landmarksTotal: 6,
    difficulty: { ar: 'صحراء • هادئ', fr: 'Désert • Calme', en: 'Desert • Calm' },
  },
  {
    id: 'bejaia',
    playable: false,
    name: { ar: 'بجاية', fr: 'Béjaïa', en: 'Béjaïa' },
    gradient: 'linear-gradient(135deg,#19403e,#3d736e)',
    landmarksTotal: 4,
    difficulty: { ar: 'قريباً', fr: 'Bientôt', en: 'Later map' },
  },
  {
    id: 'tlemcen',
    playable: false,
    name: { ar: 'تلمسان', fr: 'Tlemcen', en: 'Tlemcen' },
    gradient: 'linear-gradient(135deg,#3d2f28,#7a5c44)',
    landmarksTotal: 4,
    difficulty: { ar: 'قريباً', fr: 'Bientôt', en: 'Later map' },
  },
  {
    id: 'djanet',
    playable: false,
    name: { ar: 'جانت', fr: 'Djanet', en: 'Djanet' },
    gradient: 'linear-gradient(135deg,#5a2c1c,#b86335)',
    landmarksTotal: 4,
    difficulty: { ar: 'قريباً', fr: 'Bientôt', en: 'Later map' },
  },
  {
    id: 'bba',
    playable: false,
    name: { ar: 'برج بوعريريج', fr: 'Bordj Bou Arreridj', en: 'Bordj Bou Arreridj' },
    gradient: 'linear-gradient(135deg,#1d4e3a,#8a724a)',
    landmarksTotal: 3,
    difficulty: { ar: 'ولايتك • لاحقاً', fr: 'Ta wilaya • Plus tard', en: 'Hometown • Later' },
  },
];
