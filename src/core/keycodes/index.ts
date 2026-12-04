import type { CustomKeycode } from '../definition/types';
import { BASIC_BY_CODE, BASIC_BY_NAME, BASIC_KEYS } from './basic';
import type { BasicGroup } from './basic';
import { tr } from '../../i18n';
import { SHORTCUTS } from '../presets/shortcuts';

/** QMK 0.19 and newer keycode ranges (VIA protocol 12). */
export const Q = {
  MODS: 0x0100,
  MOD_TAP: 0x2000,
  LAYER_TAP: 0x4000,
  TO: 0x5200,
  MOMENTARY: 0x5220,
  DEF_LAYER: 0x5240,
  TOGGLE_LAYER: 0x5260,
  ONE_SHOT_LAYER: 0x5280,
  ONE_SHOT_MOD: 0x52a0,
  LAYER_TAP_TOGGLE: 0x52c0,
  MACRO: 0x7700,
  /** The factory keymap drives its lights with these, the underglow codes of QMK. */
  LIGHTS: 0x7820,
  BOOT_FIRST: 0x7c00,
  BOOT_LAST: 0x7c03,
  GRAVE_ESC: 0x7c16,
  KB: 0x7e00,
  USER: 0x7e40,
} as const;

export const KB_BASE_PROTOCOL_12 = Q.KB;
export const KB_BASE_LEGACY = 0x5f80;

export interface KeycodeContext {
  customKeycodes: readonly CustomKeycode[];
  customBase: number;
}

export type KeycodeKind =
  | 'basic'
  | 'mods'
  | 'mod-tap'
  | 'layer-tap'
  | 'layer'
  | 'macro'
  | 'rgb'
  | 'custom'
  | 'unknown';

export interface KeycodeDescription {
  label: string;
  title: string;
  kind: KeycodeKind;
}

export const hex4 = (n: number): string => `0x${n.toString(16).toUpperCase().padStart(4, '0')}`;

const rgbKey = (code: number, name: string, label: string, en: string, id: string): { code: number; name: string; label: string; title: string } => ({
  code,
  name,
  label,
  // read when shown, so it follows the chosen language
  get title() {
    return tr(en, id);
  },
});

const RGB_KEYS = [
  rgbKey(0x7820, 'UG_TOGG', 'RGB Tog', 'Turn the lights on or off', 'Nyalakan atau matikan lampu'),
  rgbKey(0x7821, 'UG_NEXT', 'RGB Next', 'Next effect', 'Efek berikutnya'),
  rgbKey(0x7822, 'UG_PREV', 'RGB Prev', 'Previous effect', 'Efek sebelumnya'),
  rgbKey(0x7823, 'UG_HUEU', 'Hue+', 'Next color', 'Warna berikutnya'),
  rgbKey(0x7824, 'UG_HUED', 'Hue-', 'Previous color', 'Warna sebelumnya'),
  rgbKey(0x7825, 'UG_SATU', 'Sat+', 'Stronger color', 'Warna lebih pekat'),
  rgbKey(0x7826, 'UG_SATD', 'Sat-', 'Paler color', 'Warna lebih pucat'),
  rgbKey(0x7827, 'UG_VALU', 'Light+', 'Brighter lights', 'Lampu lebih terang'),
  rgbKey(0x7828, 'UG_VALD', 'Light-', 'Dimmer lights', 'Lampu lebih redup'),
  rgbKey(0x7829, 'UG_SPDU', 'Spd+', 'Faster effect', 'Efek lebih cepat'),
  rgbKey(0x782a, 'UG_SPDD', 'Spd-', 'Slower effect', 'Efek lebih pelan'),
];

/** Esc that gives ` or ~ while Shift or Win is held. The factory keymap has it on the Esc key. */
const graveEscape = (): { label: string; title: string } => ({
  label: 'Esc `',
  title: tr('Esc, or ` and ~ while Shift or Win is held', 'Esc, atau ` dan ~ saat Shift atau Win ditahan'),
});

/** How many keycodes a keyboard may define for itself (QK_KB_0 to QK_KB_63). */
const KB_COUNT = 0x40;

const RGB_BY_CODE = new Map(RGB_KEYS.map((k) => [k.code, k]));

const MOD_LABELS: [number, string][] = [
  [0x01, 'Ctrl'],
  [0x02, 'Shift'],
  [0x04, 'Alt'],
  [0x08, 'Win'],
];

function modsLabel(bits: number): string {
  const right = (bits & 0x10) !== 0;
  const parts = MOD_LABELS.filter(([b]) => (bits & b) !== 0).map(([, l]) => (right ? `R${l}` : l));
  return parts.length ? parts.join('+') : 'none';
}

function basicLabel(code: number): string {
  return BASIC_BY_CODE.get(code)?.label ?? hex4(code);
}

const LAYER_FUNCTIONS: { base: number; name: string; title: () => string }[] = [
  { base: Q.TO, name: 'TO', title: () => tr('switch to layer', 'pindah ke layer') },
  { base: Q.MOMENTARY, name: 'MO', title: () => tr('layer while held', 'layer sementara selama ditahan') },
  { base: Q.DEF_LAYER, name: 'DF', title: () => tr('make it the base layer', 'jadikan layer dasar') },
  { base: Q.TOGGLE_LAYER, name: 'TG', title: () => tr('toggle layer', 'hidup/matikan layer') },
  { base: Q.ONE_SHOT_LAYER, name: 'OSL', title: () => tr('layer for one key press', 'layer untuk satu ketukan') },
  { base: Q.LAYER_TAP_TOGGLE, name: 'TT', title: () => tr('hold = MO, repeated taps = TG', 'tahan = MO, ketuk berulang = TG') },
];

export function describeKeycode(code: number, ctx: KeycodeContext): KeycodeDescription {
  if (code <= 0xff) {
    const k = BASIC_BY_CODE.get(code);
    return k
      ? { label: k.label, title: k.title, kind: 'basic' }
      : { label: hex4(code), title: `${tr('unknown basic keycode', 'keycode dasar tidak dikenal')} ${hex4(code)}`, kind: 'unknown' };
  }
  if (code < Q.MOD_TAP) {
    const bits = (code >> 8) & 0x1f;
    return {
      label: `${modsLabel(bits)}+${basicLabel(code & 0xff)}`,
      title: `${modsLabel(bits)} ${tr('with', 'bersama')} ${basicLabel(code & 0xff)}`,
      kind: 'mods',
    };
  }
  if (code < Q.LAYER_TAP) {
    const bits = (code >> 8) & 0x1f;
    return {
      label: `MT(${modsLabel(bits)},${basicLabel(code & 0xff)})`,
      title: `${tr('Tap', 'Ketuk')} = ${basicLabel(code & 0xff)}, ${tr('hold', 'tahan')} = ${modsLabel(bits)}`,
      kind: 'mod-tap',
    };
  }
  if (code < 0x5000) {
    const layer = (code >> 8) & 0x0f;
    return {
      label: `LT(${layer},${basicLabel(code & 0xff)})`,
      title: `${tr('Tap', 'Ketuk')} = ${basicLabel(code & 0xff)}, ${tr('hold', 'tahan')} = layer ${layer}`,
      kind: 'layer-tap',
    };
  }
  for (const f of LAYER_FUNCTIONS) {
    if (code >= f.base && code < f.base + 0x20) {
      const layer = code & 0x1f;
      return { label: `${f.name}(${layer})`, title: `${f.name}(${layer}): ${f.title()} ${layer}`, kind: 'layer' };
    }
  }
  if (code >= Q.ONE_SHOT_MOD && code < Q.ONE_SHOT_MOD + 0x20) {
    return { label: `OSM(${modsLabel(code & 0x1f)})`, title: tr('modifier for one key press', 'modifier untuk satu ketukan'), kind: 'layer' };
  }
  if (code >= Q.MACRO && code < Q.MACRO + 0x80) {
    return { label: `M${code - Q.MACRO}`, title: `${tr('Macro', 'Makro')} ${code - Q.MACRO}`, kind: 'macro' };
  }
  const rgb = RGB_BY_CODE.get(code);
  if (rgb) return { label: rgb.label, title: `${rgb.name}: ${rgb.title}`, kind: 'rgb' };
  if (code === Q.GRAVE_ESC) return { ...graveEscape(), kind: 'basic' };
  const ci = code - ctx.customBase;
  if (ci >= 0 && ci < ctx.customKeycodes.length) {
    const c = ctx.customKeycodes[ci] as CustomKeycode;
    return { label: c.name, title: c.title, kind: 'custom' };
  }
  if (ci >= 0 && ci < KB_COUNT) {
    return {
      label: `KB ${ci}`,
      title: tr(`A function built into the keyboard (QK_KB_${ci}). Its definition does not say what it does.`, `Fungsi bawaan keyboard (QK_KB_${ci}). Definisinya tidak menjelaskan kegunaannya.`),
      kind: 'custom',
    };
  }
  return { label: hex4(code), title: `${tr('unknown keycode', 'keycode tidak dikenal')} ${hex4(code)}`, kind: 'unknown' };
}

/** Basic codes QMK defines. The table of names covers only the common ones. */
const BASIC_RANGES: [number, number][] = [
  [0x00, 0x01],
  [0x04, 0xc2],
  [0xcd, 0xdf],
  [0xe0, 0xe7],
];

const KNOWN_RANGES: [number, number][] = [
  [0x0100, 0x1fff],
  [0x2000, 0x3fff],
  [0x4000, 0x4fff],
  [0x5200, 0x52ff],
  [0x5900, 0x59ff],
  [0x7000, 0x70ff],
  [0x7700, 0x77ff],
  [0x7800, 0x78ff],
  // from 0x7C04: bootloader, reboot, debug and EEPROM clear are never written
  [0x7c04, 0x7dff],
  [0x7e00, 0x7fff],
];

/** Only ranges the protocol knows may be written to the device. */
export function isKnownRange(code: number): boolean {
  if (!Number.isInteger(code) || code < 0 || code > 0xffff) return false;
  return (code <= 0xff ? BASIC_RANGES : KNOWN_RANGES).some(([a, b]) => code >= a && code <= b);
}

export interface Danger {
  reason: string;
}

/** Keycodes that need an explicit confirmation before they are written. */
export function dangerOf(code: number, ctx: KeycodeContext): Danger | null {
  if (code >= Q.BOOT_FIRST && code <= Q.BOOT_LAST) {
    return { reason: tr('This keycode resets the keyboard, enters the bootloader or erases the EEPROM.', 'Keycode ini me-reset keyboard, masuk ke bootloader, atau menghapus EEPROM.') };
  }
  const ci = code - ctx.customBase;
  const custom = ci >= 0 ? ctx.customKeycodes[ci] : undefined;
  if (custom && custom.name === 'U_EE_CLR') {
    return { reason: tr('This keycode probably erases the keyboard settings (EEPROM).', 'Keycode ini kemungkinan menghapus pengaturan keyboard (EEPROM).') };
  }
  return null;
}

export const layerKeycode = (fn: 'TO' | 'MO' | 'DF' | 'TG' | 'OSL' | 'TT', layer: number): number => {
  const base = LAYER_FUNCTIONS.find((f) => f.name === fn)?.base ?? Q.MOMENTARY;
  return base | (layer & 0x1f);
};

export const layerTapKeycode = (layer: number, key: number): number => Q.LAYER_TAP | ((layer & 0x0f) << 8) | (key & 0xff);

export interface PaletteItem {
  code: number;
  label: string;
  title: string;
  verified: boolean;
}

export interface PaletteCategory {
  id: string;
  label: string;
  items: PaletteItem[];
}

function fromGroups(groups: BasicGroup[]): PaletteItem[] {
  return BASIC_KEYS.filter((k) => groups.includes(k.group)).map((k) => ({
    code: k.code,
    label: k.label,
    title: k.title,
    verified: true,
  }));
}

const graveEscapeItem = (): PaletteItem => ({ code: Q.GRAVE_ESC, ...graveEscape(), verified: true });

export function paletteCategories(ctx: KeycodeContext, layerCount: number, macroCount = 0): PaletteCategory[] {
  const layerItems: PaletteItem[] = fromGroups(['special']);
  for (let l = 0; l < layerCount; l += 1) {
    for (const f of LAYER_FUNCTIONS) {
      const code = f.base | l;
      layerItems.push({ code, label: `${f.name}(${l})`, title: `${f.name}(${l}): ${f.title()} ${l}`, verified: true });
    }
  }
  return [
    { id: 'basic', label: tr('Basic', 'Dasar'), items: [...fromGroups(['letters', 'numbers', 'control', 'punct']), graveEscapeItem()] },
    { id: 'nav', label: tr('Navigation', 'Navigasi'), items: fromGroups(['nav']) },
    { id: 'fkeys', label: 'F1-F24', items: fromGroups(['fkeys']) },
    { id: 'mods', label: 'Modifier', items: fromGroups(['mods']) },
    { id: 'keypad', label: 'Keypad', items: fromGroups(['keypad']) },
    { id: 'media', label: 'Media', items: fromGroups(['media']) },
    { id: 'layer', label: 'Layer', items: layerItems },
    ...(macroCount > 0
      ? [
          {
            id: 'macro',
            label: tr('Macro', 'Makro'),
            items: Array.from({ length: macroCount }, (_, i) => ({
              code: Q.MACRO + i,
              label: `M${i}`,
              title: `${tr('Macro', 'Makro')} ${i}`,
              verified: true,
            })),
          },
        ]
      : []),
    {
      id: 'device',
      label: 'Gen 75',
      items: ctx.customKeycodes.map((c, i) => ({ code: ctx.customBase + i, label: c.name, title: c.title, verified: true })),
    },
    {
      id: 'light',
      label: tr('Lights', 'Lampu'),
      items: RGB_KEYS.map((k) => ({ code: k.code, label: k.label, title: `${k.name}: ${k.title}`, verified: false })),
    },
  ];
}

/** Fewer, plainer categories for the easy mode: the same keycodes plus ready shortcuts. */
export function easyCategories(ctx: KeycodeContext, layerCount: number, macroCount = 0): PaletteCategory[] {
  const full = paletteCategories(ctx, layerCount, macroCount);
  const items = (id: string): PaletteItem[] => full.find((c) => c.id === id)?.items ?? [];
  const holdLayer: PaletteItem[] = [];
  for (let l = 1; l < layerCount; l += 1) {
    holdLayer.push({
      code: layerKeycode('MO', l),
      label: tr(`Hold for layer ${l}`, `Tahan: layer ${l}`),
      title: tr(`Layer ${l} applies while this key is held`, `Layer ${l} berlaku selama tombol ini ditahan`),
      verified: true,
    });
  }
  const categories: PaletteCategory[] = [
    { id: 'basic', label: tr('Letters and numbers', 'Huruf dan angka'), items: [...fromGroups(['letters', 'numbers', 'punct', 'control']), graveEscapeItem()] },
    { id: 'move', label: tr('Arrows, F keys, Ctrl', 'Panah, tombol F, Ctrl'), items: [...fromGroups(['nav']), ...fromGroups(['mods']), ...fromGroups(['fkeys']).slice(0, 12)] },
    {
      id: 'shortcuts',
      label: tr('Shortcuts', 'Pintasan'),
      items: SHORTCUTS.map((s) => ({ code: s.code, label: s.name, title: describeKeycode(s.code, ctx).label, verified: true })),
    },
    { id: 'media', label: 'Media', items: items('media') },
    {
      id: 'board',
      label: 'Keyboard',
      items: [...items('device').filter((i) => dangerOf(i.code, ctx) === null), ...items('light'), ...holdLayer],
    },
    { id: 'macro', label: tr('Macros', 'Makro'), items: items('macro') },
    {
      id: 'off',
      label: tr('Disable', 'Nonaktifkan'),
      items: [
        { code: 0x00, label: tr('Do nothing', 'Tanpa fungsi'), title: tr('The key does nothing', 'Tombol tidak melakukan apa-apa'), verified: true },
        { code: 0x01, label: tr('Same as layer below', 'Ikut layer di bawah'), title: tr('Uses the key on the layer below', 'Memakai tombol pada layer di bawahnya'), verified: true },
      ],
    },
  ];
  return categories.filter((c) => c.items.length > 0);
}

export type ParsedKeycode = { ok: true; code: number } | { ok: false; error: string };

const LAYER_FN = /^(MO|TG|TO|TT|DF|OSL)\(\s*(\d+)\s*\)$/i;
const LT_FN = /^LT\(\s*(\d+)\s*,\s*([^)]+?)\s*\)$/i;

/** Accepts hex (0x7E01), QMK names (KC_A), Gen 75 keycode names (BLE1), MO(1), TG(2), LT(1,KC_A). */
export function parseKeycodeInput(text: string, ctx: KeycodeContext, layerCount: number): ParsedKeycode {
  const t = text.trim();
  if (!t) return { ok: false, error: tr('Enter a keycode first.', 'Isi keycode dulu.') };

  if (/^0x[0-9a-f]{1,4}$/i.test(t)) {
    const code = Number.parseInt(t, 16);
    return isKnownRange(code) ? { ok: true, code } : { ok: false, error: tr(`${hex4(code)} is outside the known ranges.`, `${hex4(code)} di luar rentang yang dikenal.`) };
  }

  const key = BASIC_BY_NAME.get(t.toUpperCase());
  if (key) return { ok: true, code: key.code };

  const custom = ctx.customKeycodes.findIndex((c) => c.name.toUpperCase() === t.toUpperCase());
  if (custom >= 0) return { ok: true, code: ctx.customBase + custom };

  if (['QK_GESC', 'KC_GESC'].includes(t.toUpperCase())) return { ok: true, code: Q.GRAVE_ESC };

  const rgb = RGB_KEYS.find((k) => k.name === t.toUpperCase());
  if (rgb) return { ok: true, code: rgb.code };

  const lf = LAYER_FN.exec(t);
  if (lf) {
    const layer = Number(lf[2]);
    if (layer >= layerCount) return { ok: false, error: tr(`Layer ${layer} does not exist (layer count ${layerCount}).`, `Layer ${layer} tidak ada (jumlah layer ${layerCount}).`) };
    return { ok: true, code: layerKeycode(lf[1]!.toUpperCase() as 'MO', layer) };
  }

  const lt = LT_FN.exec(t);
  if (lt) {
    const layer = Number(lt[1]);
    if (layer >= layerCount || layer > 15) return { ok: false, error: tr(`Layer ${layer} is not valid for LT().`, `Layer ${layer} tidak valid untuk LT().`) };
    const inner = BASIC_BY_NAME.get(lt[2]!.toUpperCase());
    if (!inner) return { ok: false, error: tr(`Unknown key "${lt[2]}".`, `Tombol "${lt[2]}" tidak dikenal.`) };
    return { ok: true, code: layerTapKeycode(layer, inner.code) };
  }

  const help = tr('Use hex (0x7E01), a QMK name (KC_A), or MO(1), LT(1,KC_A).', 'Pakai hex (0x7E01), nama QMK (KC_A), atau MO(1), LT(1,KC_A).');
  return { ok: false, error: `${tr(`"${t}" is not recognised.`, `"${t}" tidak dikenali.`)} ${help}` };
}
