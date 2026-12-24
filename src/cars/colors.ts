export interface CarColorDef {
  id: string;
  hex: string;
  name: { ar: string; fr: string; en: string };
}

// Exact 12 colours from Chapter 4.2
export const CAR_COLORS: CarColorDef[] = [
  { id: 'white', hex: '#F2F2F0', name: { ar: 'أبيض', fr: 'Blanc', en: 'White' } },
  { id: 'black', hex: '#14161A', name: { ar: 'أسود', fr: 'Noir', en: 'Black' } },
  { id: 'silver', hex: '#C0C4C8', name: { ar: 'فضي', fr: 'Argent', en: 'Silver' } },
  { id: 'grey', hex: '#6E7478', name: { ar: 'رمادي', fr: 'Gris', en: 'Grey' } },
  { id: 'red', hex: '#C8102E', name: { ar: 'أحمر', fr: 'Rouge', en: 'Red' } },
  { id: 'blue', hex: '#1D4E9E', name: { ar: 'أزرق', fr: 'Bleu', en: 'Blue' } },
  { id: 'sky', hex: '#5B9BD5', name: { ar: 'سماوي', fr: 'Ciel', en: 'Sky' } },
  { id: 'green', hex: '#1E7A46', name: { ar: 'أخضر', fr: 'Vert', en: 'Green' } },
  { id: 'yellow', hex: '#F2C230', name: { ar: 'أصفر', fr: 'Jaune', en: 'Yellow' } },
  { id: 'orange', hex: '#E8762B', name: { ar: 'برتقالي', fr: 'Orange', en: 'Orange' } },
  { id: 'beige', hex: '#D8C39A', name: { ar: 'بيج', fr: 'Beige', en: 'Beige' } },
  { id: 'burgundy', hex: '#6E1423', name: { ar: 'عنابي', fr: 'Bordeaux', en: 'Burgundy' } },
];

export const DEFAULT_CAR_COLOR = '#C8102E';
