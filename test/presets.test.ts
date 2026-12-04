import { describe, expect, it } from 'vitest';
import { gen75 } from '../src/core/definition';
import { controlsOf } from '../src/core/definition/menus';
import { dangerOf, describeKeycode, easyCategories, isKnownRange } from '../src/core/keycodes';
import { BASIC_BY_NAME } from '../src/core/keycodes/basic';
import { encodeMacroBuffer, parseMacroBytes, serializeEntry } from '../src/core/macros';
import { COLOR_PRESETS, colorName } from '../src/core/presets/colors';
import { KEYMAP_PRESETS, presetChanges } from '../src/core/presets/keymap';
import { effectChoices, LIGHT, LIGHTING_THEMES, themeActive, themeWrites } from '../src/core/presets/lighting';
import { MACRO_TEMPLATES, textActions, untypeable } from '../src/core/presets/macros';
import { SHORTCUTS } from '../src/core/presets/shortcuts';
import { DeviceSession } from '../src/core/session';
import { MemorySnapshotStore } from '../src/core/storage/snapshots';
import { MockViaDevice } from '../src/core/transport/mock';
import { MOCK_LAYER0 } from '../src/core/transport/mock-keymap';
import { createAppStore } from '../src/state/store';

const controls = controlsOf(gen75.menus);
const ctx = { customKeycodes: gen75.customKeycodes, customBase: 0x7e00 };
const code = (name: string): number => BASIC_BY_NAME.get(name)!.code;

describe('color presets', () => {
  it('have unique ids and values the keyboard can store', () => {
    expect(new Set(COLOR_PRESETS.map((p) => p.id)).size).toBe(COLOR_PRESETS.length);
    for (const p of COLOR_PRESETS) expect(p.hs.every((v) => Number.isInteger(v) && v >= 0 && v <= 255)).toBe(true);
  });

  it('name an exact value and the nearest one', () => {
    expect(colorName([0, 255])).toBe('Red');
    expect(colorName([84, 250])).toBe('Close to green');
    expect(colorName([200, 4])).toBe('Close to white');
  });
});

describe('lighting themes', () => {
  it('give every effect of the device a plain name', () => {
    const choices = effectChoices(controls);
    expect(choices.length).toBeGreaterThan(40);
    for (const c of choices) expect(c.name).toMatch(/^[A-Z]/);
  });

  it('only use effects this device has, with unique ids', () => {
    const keys = new Set(effectChoices(controls).map((e) => e.key));
    expect(new Set(LIGHTING_THEMES.map((t) => t.id)).size).toBe(LIGHTING_THEMES.length);
    for (const t of LIGHTING_THEMES) expect(keys.has(t.effect)).toBe(true);
  });

  it('are accepted by the device and then show as active', async () => {
    const session = new DeviceSession(new MockViaDevice(gen75), gen75, { timeoutMs: 50, retries: 0 });
    const state = await session.open();
    for (const t of LIGHTING_THEMES) {
      const writes = themeWrites(t, controls, state.lighting!)!;
      for (const [id, value] of writes) await session.setLighting(id, value);
      expect(themeActive(t, controls, await session.commitLighting())).toBe(true);
    }
  });

  it('turn the brightness back up on a dark keyboard', () => {
    const rainbow = LIGHTING_THEMES.find((t) => t.id === 'rainbow')!;
    const writes = new Map(themeWrites(rainbow, controls, { [LIGHT.brightness]: 0 }));
    expect(writes.get(LIGHT.brightness)).toBe(120);
    expect(new Map(themeWrites(rainbow, controls, { [LIGHT.brightness]: 40 })).has(LIGHT.brightness)).toBe(false);
  });
});

describe('keymap presets', () => {
  const printed = (id: string): number[] => {
    const preset = KEYMAP_PRESETS.find((p) => p.id === id)!;
    return presetChanges(preset, gen75)!.map((c) => MOCK_LAYER0[c.keyIndex]!);
  };

  it('point at the keys their names talk about', () => {
    expect(printed('caps-ctrl')).toEqual([code('KC_CAPS')]);
    expect(printed('win-off')).toEqual([code('KC_LGUI')]);
    expect(printed('mac-row')).toEqual([code('KC_LGUI'), code('KC_LALT')]);
    expect(printed('menu-key')).toEqual([code('KC_RCTL')]);
    expect(printed('ijkl-arrows')).toEqual(['KC_I', 'KC_J', 'KC_K', 'KC_L'].map(code));
    expect(printed('media-arrows')).toEqual(['KC_UP', 'KC_DOWN', 'KC_LEFT', 'KC_RGHT', 'KC_SPC'].map(code));
    expect(printed('numpad')).toEqual(['KC_7', 'KC_8', 'KC_9', 'KC_U', 'KC_I', 'KC_O', 'KC_J', 'KC_K', 'KC_L', 'KC_M'].map(code));
  });

  it('put the media keys where the description says', () => {
    const written = presetChanges(KEYMAP_PRESETS.find((p) => p.id === 'media-arrows')!, gen75)!.map((c) => c.code);
    // volume up, volume down, previous, next, play or pause (QMK values)
    expect(written).toEqual([0xa9, 0xaa, 0xac, 0xab, 0xae]);
  });

  it('only write known keycodes that need no confirmation', () => {
    for (const p of KEYMAP_PRESETS) {
      for (const c of presetChanges(p, gen75)!) {
        expect(isKnownRange(c.code)).toBe(true);
        expect(dangerOf(c.code, ctx)).toBeNull();
        expect(describeKeycode(c.code, ctx).kind).not.toBe('unknown');
      }
    }
  });

  it('are written as one step that a single undo takes back', async () => {
    let device: MockViaDevice | null = null;
    const store = createAppStore({
      definition: gen75,
      snapshots: new MemorySnapshotStore(),
      openDevice: async () => null,
      findPaired: async () => null,
      openMock: async () => (device = new MockViaDevice(gen75)),
      clientOptions: { timeoutMs: 50, retries: 0 },
    });
    await store.getState().connectMock();
    const changes = presetChanges(KEYMAP_PRESETS.find((p) => p.id === 'mac-row')!, gen75)!;
    const read = (): number[] => changes.map((c) => device!.keycodeAt(0, gen75.keys[c.keyIndex]!.row, gen75.keys[c.keyIndex]!.col));

    const before = read();
    expect(await store.getState().assignMany(changes)).toEqual({ ok: true });
    expect(read()).toEqual([code('KC_LALT'), code('KC_LGUI')]);
    expect(store.getState().past).toHaveLength(1);
    await store.getState().undo();
    expect(read()).toEqual(before);
  });
});

describe('easy palette', () => {
  it('offers every shortcut and nothing dangerous', () => {
    const categories = easyCategories(ctx, 4, 16);
    const items = categories.flatMap((c) => c.items);
    for (const s of SHORTCUTS) {
      expect(isKnownRange(s.code)).toBe(true);
      expect(items.some((i) => i.code === s.code && i.label === s.name)).toBe(true);
    }
    for (const i of items) {
      expect(dangerOf(i.code, ctx)).toBeNull();
      expect(isKnownRange(i.code)).toBe(true);
    }
    expect(categories.map((c) => c.id)).toContain('macro');
  });
});

describe('macro templates', () => {
  const sample: Record<string, string> = { text: 'Hello\nthere', email: 'name@example.com', url: 'https://example.com', program: 'mspaint' };

  it('build macros the keyboard understands and reads back the same', () => {
    expect(new Set(MACRO_TEMPLATES.map((t) => t.id)).size).toBe(MACRO_TEMPLATES.length);
    for (const t of MACRO_TEMPLATES) {
      const actions = t.build(sample);
      expect(actions.length).toBeGreaterThan(0);
      const bytes = serializeEntry({ kind: 'actions', actions });
      const parsed = parseMacroBytes(bytes);
      expect(parsed.kind).toBe('actions');
      expect(serializeEntry(parsed)).toEqual(bytes);
      expect(() => encodeMacroBuffer([{ kind: 'actions', actions }], 512)).not.toThrow();
    }
  });

  it('turn line breaks and tabs into key taps', () => {
    expect(textActions('a\r\nb\tc')).toEqual([
      { kind: 'text', text: 'a' },
      { kind: 'tap', keycode: code('KC_ENT') },
      { kind: 'text', text: 'b' },
      { kind: 'tap', keycode: code('KC_TAB') },
      { kind: 'text', text: 'c' },
    ]);
  });

  it('list the characters that cannot be typed', () => {
    expect(untypeable('plain text 123\n\t')).toEqual([]);
    expect(untypeable('café €5 é')).toEqual(['é', '€']);
  });
});
