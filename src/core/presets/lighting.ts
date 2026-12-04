import type { MenuControl } from '../definition/types';
import type { LightingValue, LightingValues } from '../session';
import { tr } from '../../i18n';
import type { Hs } from './colors';

export const LIGHT = {
  brightness: 'id_qmk_rgb_matrix_brightness',
  effect: 'id_qmk_rgb_matrix_effect',
  speed: 'id_qmk_rgb_matrix_effect_speed',
  color: 'id_qmk_rgb_matrix_color',
} as const;

export type EffectGroup = 'still' | 'moving' | 'typing' | 'sparkle' | 'off';

export const effectGroups = (): [EffectGroup, string][] => [
  ['still', tr('Still', 'Diam')],
  ['moving', tr('Moving', 'Bergerak')],
  ['typing', tr('Reacts to typing', 'Menanggapi ketikan')],
  ['sparkle', tr('Sparkle', 'Kerlip')],
  ['off', tr('Off', 'Mati')],
];

/** Plain names for the effect names used in the device definition. */
const EFFECTS: Record<string, [EffectGroup, string, string]> = {
  none: ['off', 'Lights off', 'Lampu mati'],
  solid_color: ['still', 'One color', 'Satu warna'],
  alphas_mods: ['still', 'Letters and modifiers', 'Huruf dan modifier'],
  gradient_up_down: ['still', 'Gradient, top to bottom', 'Gradasi atas ke bawah'],
  gradient_left_right: ['still', 'Gradient, left to right', 'Gradasi kiri ke kanan'],
  breathing: ['moving', 'Breathing', 'Bernapas'],
  band_sat: ['moving', 'Fading band', 'Pita memudar'],
  band_val: ['moving', 'Light band', 'Pita cahaya'],
  band_pinwheel_sat: ['moving', 'Pinwheel fade', 'Kincir memudar'],
  band_pinwheel_val: ['moving', 'Pinwheel light', 'Kincir cahaya'],
  band_spiral_sat: ['moving', 'Spiral fade', 'Spiral memudar'],
  band_spiral_val: ['moving', 'Spiral light', 'Spiral cahaya'],
  cycle_all: ['moving', 'Color cycle', 'Ganti warna serentak'],
  cycle_left_right: ['moving', 'Rainbow wave, sideways', 'Gelombang pelangi menyamping'],
  cycle_up_down: ['moving', 'Rainbow wave, up and down', 'Gelombang pelangi naik turun'],
  cycle_out_in: ['moving', 'Rainbow from the edges', 'Pelangi dari tepi'],
  cycle_out_in_dual: ['moving', 'Rainbow from two sides', 'Pelangi dari dua sisi'],
  rainbow_moving_chevron: ['moving', 'Rainbow arrows', 'Panah pelangi'],
  cycle_pinwheel: ['moving', 'Rainbow pinwheel', 'Kincir pelangi'],
  cycle_spiral: ['moving', 'Rainbow spiral', 'Spiral pelangi'],
  dual_beacon: ['moving', 'Two color beacon', 'Suar dua warna'],
  rainbow_beacon: ['moving', 'Rainbow beacon', 'Suar pelangi'],
  rainbow_pinwheels: ['moving', 'Twin pinwheels', 'Kincir kembar'],
  flower_blooming: ['moving', 'Blooming flower', 'Bunga mekar'],
  raindrops: ['sparkle', 'Raindrops', 'Tetesan hujan'],
  jellybean_raindrops: ['sparkle', 'Candy raindrops', 'Hujan permen'],
  hue_breathing: ['moving', 'Hue breathing', 'Napas warna'],
  hue_pendulum: ['moving', 'Hue pendulum', 'Bandul warna'],
  hue_wave: ['moving', 'Hue wave', 'Gelombang warna'],
  pixel_flow: ['sparkle', 'Pixel flow', 'Aliran piksel'],
  digital_rain: ['sparkle', 'Digital rain', 'Hujan digital'],
  solid_reactive: ['typing', 'Pressed keys light up', 'Tombol ditekan menyala'],
  solid_reactive_wide: ['typing', 'Wide glow', 'Pendar lebar'],
  solid_reactive_multiwide: ['typing', 'Wide glows', 'Pendar lebar berlapis'],
  solid_reactive_cross: ['typing', 'Cross', 'Silang'],
  solid_reactive_multicross: ['typing', 'Crosses', 'Silang berlapis'],
  solid_reactive_nexus: ['typing', 'Rays', 'Sinar'],
  solid_reactive_multinexus: ['typing', 'Many rays', 'Sinar berlapis'],
  splash: ['typing', 'Rainbow splash', 'Cipratan pelangi'],
  multisplash: ['typing', 'Rainbow splashes', 'Cipratan pelangi berlapis'],
  solid_splash: ['typing', 'One color splash', 'Cipratan satu warna'],
  solid_multisplash: ['typing', 'One color splashes', 'Cipratan satu warna berlapis'],
  starlight: ['sparkle', 'Starlight', 'Cahaya bintang'],
  starlight_dual_hue: ['sparkle', 'Starlight, two hues', 'Bintang dua warna'],
  starlight_dual_sat: ['sparkle', 'Starlight, two shades', 'Bintang dua nada'],
  riverflow: ['moving', 'River flow', 'Aliran sungai'],
};

export interface EffectChoice {
  value: number;
  /** Name used in the device definition. */
  key: string;
  group: EffectGroup;
  name: string;
}

const dropdownOf = (controls: readonly MenuControl[]) => {
  const c = controls.find((x) => x.ref.id === LIGHT.effect);
  return c?.kind === 'dropdown' ? c : undefined;
};

/** The effects of this device with plain names, in the order of the definition. */
export function effectChoices(controls: readonly MenuControl[]): EffectChoice[] {
  return (dropdownOf(controls)?.options ?? []).map((o) => {
    const known = EFFECTS[o.label];
    return {
      value: o.value,
      key: o.label,
      group: known?.[0] ?? 'moving',
      name: known ? tr(known[1], known[2]) : o.label.replace(/_/g, ' '),
    };
  });
}

/** True for effects that run through colors on their own, so one chosen color barely shows. */
export function picksOwnColors(effectKey: string): boolean {
  return /^(cycle|rainbow|hue|jellybean|raindrops|digital|pixel|splash|multisplash)/.test(effectKey);
}

export interface LightingTheme {
  id: string;
  readonly name: string;
  effect: string;
  color?: Hs;
  /** Share of the maximum brightness, 0-1. */
  brightness?: number;
  speed?: number;
  /** Colors painted on the preview tile, left to right. */
  tile: string[];
}

type ThemeSpec = Omit<LightingTheme, 'name'>;

const theme = (en: string, idn: string, spec: ThemeSpec): LightingTheme => ({
  ...spec,
  get name() {
    return tr(en, idn);
  },
});

const RAINBOW = ['#ff2a2a', '#ffb300', '#52e04a', '#21c4ff', '#7a5cff', '#ff4fd0'];

export const LIGHTING_THEMES: readonly LightingTheme[] = [
  theme('Clean white', 'Putih bersih', { id: 'white', effect: 'solid_color', color: [0, 0], brightness: 0.75, tile: ['#ffffff', '#e9edf5'] }),
  theme('Warm lamp', 'Lampu hangat', { id: 'warm', effect: 'solid_color', color: [21, 130], brightness: 0.6, tile: ['#ffbe7d', '#ffaf62'] }),
  theme('Dim amber for night', 'Kuning redup untuk malam', { id: 'night', effect: 'solid_color', color: [20, 235], brightness: 0.2, tile: ['#8a4a10', '#6d3808'] }),
  theme('Gaming red', 'Merah gaming', { id: 'red', effect: 'solid_color', color: [0, 255], brightness: 1, tile: ['#ff1f1f', '#c80000'] }),
  theme('Ocean breathing', 'Napas samudra', { id: 'ocean', effect: 'breathing', color: [142, 255], brightness: 0.75, speed: 80, tile: ['#0a3a66', '#1aa7ff', '#0a3a66'] }),
  theme('Calm mint', 'Mint tenang', { id: 'mint', effect: 'breathing', color: [106, 190], brightness: 0.55, speed: 55, tile: ['#0f5c46', '#5cffc4', '#0f5c46'] }),
  theme('Sunset', 'Senja', { id: 'sunset', effect: 'gradient_left_right', color: [6, 255], brightness: 0.75, speed: 60, tile: ['#ff2d55', '#ff6a1f', '#ffc23d'] }),
  theme('Rainbow wave', 'Gelombang pelangi', { id: 'rainbow', effect: 'cycle_left_right', speed: 100, tile: RAINBOW }),
  theme('Rainbow spiral', 'Spiral pelangi', { id: 'spiral', effect: 'cycle_spiral', speed: 90, tile: ['#7a5cff', '#21c4ff', '#52e04a', '#ffb300', '#ff2a2a', '#7a5cff'] }),
  theme('Rainbow arrows', 'Panah pelangi', { id: 'arrows', effect: 'rainbow_moving_chevron', speed: 90, tile: ['#21c4ff', '#7a5cff', '#ff4fd0', '#ff2a2a', '#ffb300'] }),
  theme('Glow where you type', 'Menyala saat mengetik', { id: 'press', effect: 'solid_reactive_multinexus', color: [128, 255], brightness: 0.9, speed: 110, tile: ['#0b1d22', '#2ff3ff', '#0b1d22', '#0b1d22'] }),
  theme('Splash on press', 'Cipratan saat ditekan', { id: 'splash', effect: 'multisplash', speed: 100, tile: ['#14161c', '#ff4fd0', '#14161c', '#52e04a', '#14161c'] }),
  theme('Starry night', 'Malam berbintang', { id: 'stars', effect: 'starlight', color: [160, 90], speed: 90, tile: ['#0c1030', '#c9d4ff', '#0c1030', '#8ea4ff', '#0c1030'] }),
  theme('Raindrops', 'Tetesan hujan', { id: 'rain', effect: 'raindrops', speed: 90, tile: ['#2a6cff', '#0d1633', '#27d3c3', '#0d1633', '#8b5cff'] }),
  theme('Digital rain', 'Hujan digital', { id: 'digital', effect: 'digital_rain', speed: 100, tile: ['#021a08', '#2bff6a', '#021a08', '#0f8a35', '#021a08'] }),
  theme('Lights off', 'Lampu mati', { id: 'off', effect: 'none', tile: ['#262a35', '#262a35'] }),
];

const controlRange = (controls: readonly MenuControl[], id: string): number => {
  const c = controls.find((x) => x.ref.id === id);
  return c?.kind === 'range' ? c.max : 255;
};

const single = (v: LightingValue | undefined): number => (Array.isArray(v) ? (v[0] ?? 0) : (v ?? 0));

/**
 * The writes that put a theme on the keyboard, or null when this device lacks the effect.
 * A keyboard turned fully dark gets some brightness back, otherwise nothing would show.
 */
export function themeWrites(t: LightingTheme, controls: readonly MenuControl[], current: LightingValues): [string, LightingValue][] | null {
  const effect = effectChoices(controls).find((e) => e.key === t.effect);
  if (!effect) return null;
  const out: [string, LightingValue][] = [[LIGHT.effect, effect.value]];
  const has = (id: string): boolean => controls.some((c) => c.ref.id === id);
  if (t.color && has(LIGHT.color)) out.push([LIGHT.color, [...t.color]]);
  const max = controlRange(controls, LIGHT.brightness);
  const dark = single(current[LIGHT.brightness]) === 0;
  const share = t.brightness ?? (dark && t.effect !== 'none' ? 0.75 : undefined);
  if (share !== undefined && has(LIGHT.brightness)) out.push([LIGHT.brightness, Math.round(share * max)]);
  if (t.speed !== undefined && has(LIGHT.speed)) out.push([LIGHT.speed, t.speed]);
  return out;
}

/** Whether the keyboard currently shows this theme. Brightness is left to the user. */
export function themeActive(t: LightingTheme, controls: readonly MenuControl[], current: LightingValues): boolean {
  const effect = effectChoices(controls).find((e) => e.key === t.effect);
  if (!effect || single(current[LIGHT.effect]) !== effect.value) return false;
  const color = current[LIGHT.color];
  if (t.color && (!Array.isArray(color) || color[0] !== t.color[0] || color[1] !== t.color[1])) return false;
  return t.speed === undefined || single(current[LIGHT.speed]) === t.speed;
}
