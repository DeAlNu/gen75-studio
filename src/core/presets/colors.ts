import { tr } from '../../i18n';

/** Hue and saturation as the keyboard stores them, both 0-255. */
export type Hs = [number, number];

export interface ColorPreset {
  id: string;
  hs: Hs;
  readonly name: string;
}

const color = (id: string, hs: Hs, en: string, idn: string): ColorPreset => ({
  id,
  hs,
  // read when shown, so it follows the chosen language
  get name() {
    return tr(en, idn);
  },
});

export const COLOR_PRESETS: readonly ColorPreset[] = [
  color('white', [0, 0], 'White', 'Putih'),
  color('warm-white', [21, 130], 'Warm white', 'Putih hangat'),
  color('ice', [140, 80], 'Ice blue', 'Biru es'),
  color('red', [0, 255], 'Red', 'Merah'),
  color('coral', [9, 200], 'Coral', 'Koral'),
  color('orange', [18, 255], 'Orange', 'Jingga'),
  color('amber', [30, 255], 'Amber', 'Kuning sawo'),
  color('yellow', [43, 255], 'Yellow', 'Kuning'),
  color('lime', [64, 255], 'Lime', 'Hijau muda'),
  color('green', [85, 255], 'Green', 'Hijau'),
  color('mint', [106, 190], 'Mint', 'Mint'),
  color('teal', [117, 255], 'Teal', 'Hijau toska'),
  color('cyan', [128, 255], 'Cyan', 'Sian'),
  color('sky', [142, 220], 'Sky blue', 'Biru langit'),
  color('blue', [170, 255], 'Blue', 'Biru'),
  color('indigo', [184, 255], 'Indigo', 'Nila'),
  color('violet', [194, 220], 'Violet', 'Lembayung'),
  color('lavender', [188, 100], 'Lavender', 'Lavender'),
  color('purple', [205, 255], 'Purple', 'Ungu'),
  color('magenta', [216, 255], 'Magenta', 'Magenta'),
  color('pink', [234, 160], 'Pink', 'Merah muda'),
  color('rose', [244, 230], 'Rose', 'Merah mawar'),
  color('peach', [14, 140], 'Peach', 'Persik'),
  color('gold', [34, 190], 'Gold', 'Emas'),
];

/** The preset with exactly this value, if any. */
export function presetOf(hs: Hs): ColorPreset | undefined {
  return COLOR_PRESETS.find((p) => p.hs[0] === hs[0] && p.hs[1] === hs[1]);
}

/** A name for any value: the preset itself, or "close to" the nearest one. */
export function colorName(hs: Hs): string {
  const exact = presetOf(hs);
  if (exact) return exact.name;
  const distance = (p: ColorPreset): number => {
    const around = Math.abs(p.hs[0] - hs[0]);
    // hue matters less the paler the color is
    const hue = Math.min(around, 256 - around) * (Math.min(p.hs[1], hs[1]) / 255);
    return hue * 2 + Math.abs(p.hs[1] - hs[1]);
  };
  const nearest = COLOR_PRESETS.reduce((best, p) => (distance(p) < distance(best) ? p : best));
  return tr(`Close to ${nearest.name.toLowerCase()}`, `Mendekati ${nearest.name.toLowerCase()}`);
}
