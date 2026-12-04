import { describe, expect, it } from 'vitest';
import { gen75 } from '../src/core/definition';
import {
  dangerOf,
  describeKeycode,
  hex4,
  isKnownRange,
  layerKeycode,
  layerTapKeycode,
  paletteCategories,
  parseKeycodeInput,
} from '../src/core/keycodes';
import type { KeycodeContext } from '../src/core/keycodes';

const ctx: KeycodeContext = { customKeycodes: gen75.customKeycodes, customBase: 0x7e00 };
const label = (code: number) => describeKeycode(code, ctx).label;

describe('describeKeycode', () => {
  it('knows basic keycodes', () => {
    expect(label(0x04)).toBe('A');
    expect(label(0x29)).toBe('Esc');
    expect(label(0x00)).toBe('NO');
    expect(label(0x01)).toBe('▽');
    expect(label(0xe0)).toBe('Ctrl');
    expect(label(0xa8)).toBe('Mute');
  });

  it('knows modifiers, mod tap and layer tap', () => {
    expect(label(0x0204)).toBe('Shift+A');
    expect(label(0x1204)).toBe('RShift+A');
    expect(label(0x0304)).toBe('Ctrl+Shift+A');
    expect(label(0x2104)).toBe('MT(Ctrl,A)');
    expect(label(0x4204)).toBe('LT(2,A)');
  });

  it('knows layer functions', () => {
    expect(label(0x5200)).toBe('TO(0)');
    expect(label(0x5221)).toBe('MO(1)');
    expect(label(0x5241)).toBe('DF(1)');
    expect(label(0x5262)).toBe('TG(2)');
    expect(label(0x5281)).toBe('OSL(1)');
    expect(label(0x52a2)).toBe('OSM(Shift)');
    expect(label(0x52c3)).toBe('TT(3)');
  });

  it('knows macros, RGB and the Gen 75 custom keycodes', () => {
    expect(label(0x7705)).toBe('M5');
    expect(label(0x7822)).toBe('RGB Prev');
    expect(label(0x7e00)).toBe('2.4G');
    expect(label(0x7e01)).toBe('BLE1');
    expect(label(0x7e0a)).toBe('U_EE_CLR');
  });

  it('shows hex for unknown codes', () => {
    expect(describeKeycode(0x00f0, ctx)).toMatchObject({ label: '0x00F0', kind: 'unknown' });
    expect(describeKeycode(0x7e40, ctx)).toMatchObject({ label: '0x7E40', kind: 'unknown' });
  });

  it('numbers the keyboard functions the definition does not name', () => {
    expect(describeKeycode(0x7e0b, ctx)).toMatchObject({ label: 'KB 11', kind: 'custom' });
    expect(describeKeycode(0x7e3f, ctx)).toMatchObject({ label: 'KB 63', kind: 'custom' });
  });

  // values from quantum/keycodes.h of QMK
  it('uses the QMK values for media and lighting keys', () => {
    const media: [number, string][] = [[0xad, 'Stop'], [0xae, 'Play'], [0xaf, 'Player'], [0xb0, 'Eject'], [0xb1, 'Mail'], [0xb2, 'Calc'], [0xb3, 'My PC'], [0xb4, 'Search'], [0xb5, 'Web'], [0xc1, 'Mission']];
    for (const [code, text] of media) expect(label(code)).toBe(text);
    const lights: [number, string][] = [[0x7820, 'RGB Tog'], [0x7821, 'RGB Next'], [0x7823, 'Hue+'], [0x7825, 'Sat+'], [0x7827, 'Light+'], [0x7828, 'Light-'], [0x7829, 'Spd+'], [0x782a, 'Spd-']];
    for (const [code, text] of lights) expect(label(code)).toBe(text);
  });

  it('names and accepts every kind of code the factory keymap of the Gen 75 holds', () => {
    const factory = [
      0x7c16, 0x7e00, 0x7e0a, 0x7e0b, 0x7e0e, 0x7e1d, 0x7e1f, 0x00a8, 0x00ae, 0x00af, 0x00b1, 0x00b2, 0x00b3, 0x00b4, 0x00b5, 0x00bd, 0x00be, 0x00c1,
      0x7823, 0x7825, 0x7826, 0x7827, 0x7828, 0x7829, 0x782a, 0x5200, 0x5202, 0x5222, 0x5223,
    ];
    for (const code of factory) {
      expect(describeKeycode(code, ctx).kind, hex4(code)).not.toBe('unknown');
      expect(isKnownRange(code), hex4(code)).toBe(true);
    }
  });
});

describe('ranges and danger', () => {
  it('accepts known ranges only', () => {
    expect(isKnownRange(0x0004)).toBe(true);
    expect(isKnownRange(0x7e01)).toBe(true);
    expect(isKnownRange(0x00f0)).toBe(false);
    expect(isKnownRange(0x5100)).toBe(false);
    expect(isKnownRange(0x7c00)).toBe(false);
    expect(isKnownRange(0x7c03)).toBe(false);
    expect(isKnownRange(0x7c16)).toBe(true);
    expect(isKnownRange(0x00cd)).toBe(true);
    expect(isKnownRange(0x0002)).toBe(false);
    expect(isKnownRange(-1)).toBe(false);
    expect(isKnownRange(0x10000)).toBe(false);
    expect(isKnownRange(1.5)).toBe(false);
  });

  it('marks bootloader and EEPROM reset as dangerous', () => {
    expect(dangerOf(0x7c00, ctx)).not.toBeNull();
    expect(dangerOf(0x7c03, ctx)).not.toBeNull();
    expect(dangerOf(0x7e0a, ctx)).not.toBeNull();
    expect(dangerOf(0x7e01, ctx)).toBeNull();
    expect(dangerOf(0x0004, ctx)).toBeNull();
  });
});

describe('parseKeycodeInput', () => {
  const parse = (t: string, layers = 4) => parseKeycodeInput(t, ctx, layers);

  it('accepts hex, QMK names, Gen 75 names and layer functions', () => {
    expect(parse('0x0004')).toEqual({ ok: true, code: 0x04 });
    expect(parse('kc_a')).toEqual({ ok: true, code: 0x04 });
    expect(parse('BLE1')).toEqual({ ok: true, code: 0x7e01 });
    expect(parse('UG_TOGG')).toEqual({ ok: true, code: 0x7820 });
    expect(parse('qk_gesc')).toEqual({ ok: true, code: 0x7c16 });
    expect(parse('MO(1)')).toEqual({ ok: true, code: 0x5221 });
    expect(parse('tg(2)')).toEqual({ ok: true, code: 0x5262 });
    expect(parse('LT(1, KC_A)')).toEqual({ ok: true, code: 0x4104 });
  });

  it('rejects bad input', () => {
    expect(parse('').ok).toBe(false);
    expect(parse('banana').ok).toBe(false);
    expect(parse('0x7C00').ok).toBe(false);
    expect(parse('0x12345').ok).toBe(false);
    expect(parse('MO(4)').ok).toBe(false);
    expect(parse('LT(1,KC_NOPE)').ok).toBe(false);
  });

  it('builds layer and layer tap codes', () => {
    expect(layerKeycode('MO', 1)).toBe(0x5221);
    expect(layerKeycode('TG', 2)).toBe(0x5262);
    expect(layerTapKeycode(2, 0x04)).toBe(0x4204);
  });
});

describe('palette', () => {
  const cats = paletteCategories(ctx, 4);

  it('has the expected categories', () => {
    expect(cats.map((c) => c.id)).toEqual(['basic', 'nav', 'fkeys', 'mods', 'keypad', 'media', 'layer', 'device', 'light']);
  });

  it('adds a macro category when the device has macro slots', () => {
    const withMacros = paletteCategories(ctx, 4, 16);
    expect(withMacros.map((c) => c.id)).toContain('macro');
    const macro = withMacros.find((c) => c.id === 'macro')!;
    expect(macro.items).toHaveLength(16);
    expect(macro.items[0]).toMatchObject({ code: 0x7700, label: 'M0' });
    expect(macro.items[15]).toMatchObject({ code: 0x770f, label: 'M15' });
    expect(describeKeycode(0x770f, ctx).label).toBe('M15');
  });

  it('numbers the Gen 75 keycodes from the custom base', () => {
    const device = cats.find((c) => c.id === 'device')!;
    expect(device.items).toHaveLength(11);
    expect(device.items.map((i) => i.code)).toEqual(Array.from({ length: 11 }, (_, i) => 0x7e00 + i));
  });

  it('follows the layer count for layer items', () => {
    const codes = cats.find((c) => c.id === 'layer')!.items.map((i) => i.code);
    expect(codes).toContain(0x5223);
    expect(codes).not.toContain(0x5224);
  });

  it('labels every item like describeKeycode and allows writing all of them', () => {
    for (const cat of cats) {
      for (const item of cat.items) {
        expect(describeKeycode(item.code, ctx).label).toBe(item.label);
        expect(isKnownRange(item.code)).toBe(true);
      }
    }
  });

  it('has unverified items in the lighting category only', () => {
    for (const cat of cats) {
      const unverified = cat.items.some((i) => !i.verified);
      expect(unverified).toBe(cat.id === 'light');
    }
  });
});
