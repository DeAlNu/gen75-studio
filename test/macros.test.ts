import { describe, expect, it } from 'vitest';
import { BASIC_BY_CODE } from '../src/core/keycodes/basic';
import { HID_BY_EVENT_CODE, hidFromEventCode } from '../src/core/hid-codes';
import {
  actionLabel,
  encodeMacroBuffer,
  MacroError,
  MacroRecorder,
  macroUsage,
  parseMacroBuffer,
  parseMacroBytes,
  serializeAction,
  serializeEntry,
  validateEntry,
} from '../src/core/macros';
import type { MacroEntry } from '../src/core/macros';
import { decodeMatrix, encodeMatrix } from '../src/core/matrix';

const bytes = (s: string): number[] => Array.from(s, (c) => c.charCodeAt(0));
const PIPE = 0x7c;

describe('macro action serialization', () => {
  it('prefixes tap, down and up with 0x01', () => {
    expect(serializeAction({ kind: 'tap', keycode: 0x06 })).toEqual([1, 1, 6]);
    expect(serializeAction({ kind: 'down', keycode: 0xe0 })).toEqual([1, 2, 0xe0]);
    expect(serializeAction({ kind: 'up', keycode: 0xe0 })).toEqual([1, 3, 0xe0]);
  });

  it('writes a delay as decimal digits ended by a pipe', () => {
    expect(serializeAction({ kind: 'delay', ms: 250 })).toEqual([1, 4, ...bytes('250'), PIPE]);
  });

  it('writes ASCII text as is', () => {
    expect(serializeAction({ kind: 'text', text: 'Hi!' })).toEqual(bytes('Hi!'));
  });

  it('rejects invalid values', () => {
    expect(() => serializeAction({ kind: 'tap', keycode: 0 })).toThrow(MacroError);
    expect(() => serializeAction({ kind: 'tap', keycode: 1 })).toThrow(MacroError);
    expect(() => serializeAction({ kind: 'tap', keycode: 0x1ff })).toThrow(MacroError);
    expect(() => serializeAction({ kind: 'tap', keycode: 0xf0 })).toThrow(MacroError);
    expect(() => serializeAction({ kind: 'delay', ms: 0 })).toThrow(MacroError);
    expect(() => serializeAction({ kind: 'delay', ms: 65536 })).toThrow(MacroError);
    expect(() => serializeAction({ kind: 'delay', ms: 1.5 })).toThrow(MacroError);
    expect(() => serializeAction({ kind: 'text', text: 'é' })).toThrow(MacroError);
    expect(() => serializeAction({ kind: 'text', text: 'a\nb' })).toThrow(MacroError);
  });

  it('describes actions in words', () => {
    expect(actionLabel({ kind: 'tap', keycode: 0x06 })).toBe('Tap C');
    expect(actionLabel({ kind: 'delay', ms: 100 })).toBe('Delay 100 ms');
    expect(actionLabel({ kind: 'text', text: 'ab' })).toBe('Type "ab"');
  });
});

describe('parseMacroBytes', () => {
  it('parses a mixed sequence and joins consecutive characters into one text', () => {
    const e = parseMacroBytes([1, 2, 0xe0, 1, 1, 6, 1, 3, 0xe0, ...bytes('ab'), 1, 4, ...bytes('100'), PIPE, ...bytes('c')]);
    expect(e).toEqual({
      kind: 'actions',
      actions: [
        { kind: 'down', keycode: 0xe0 },
        { kind: 'tap', keycode: 6 },
        { kind: 'up', keycode: 0xe0 },
        { kind: 'text', text: 'ab' },
        { kind: 'delay', ms: 100 },
        { kind: 'text', text: 'c' },
      ],
    });
  });

  it('treats an empty macro as no actions', () => {
    expect(parseMacroBytes([])).toEqual({ kind: 'actions', actions: [] });
  });

  it('keeps an unknown sequence as a raw macro', () => {
    for (const raw of [
      [1, 5, 0x12, 0x34],
      [1, 1],
      [1, 1, 0xf0],
      [1, 4, ...bytes('12')],
      [1, 4, PIPE],
      [1, 4, ...bytes('70000'), PIPE],
      [0x0a],
      [0xc3, 0xa9],
    ]) {
      expect(parseMacroBytes(raw).kind).toBe('raw');
    }
  });
});

describe('macro buffer', () => {
  const sample = (): MacroEntry[] => [
    { kind: 'actions', actions: [{ kind: 'tap', keycode: 6 }] },
    { kind: 'actions', actions: [] },
    { kind: 'actions', actions: [{ kind: 'text', text: 'hi' }] },
  ];

  it('separates macros with a zero byte and fills the rest with zeros', () => {
    const expected = new Array<number>(16).fill(0);
    expected.splice(0, 7, 1, 1, 6, 0, 0, 0x68, 0x69);
    expect(Array.from(encodeMacroBuffer(sample(), 16))).toEqual(expected);
  });

  it('round trips between buffer and entries', () => {
    const buf = encodeMacroBuffer(sample(), 16);
    const entries = parseMacroBuffer(buf, 3);
    expect(entries).toHaveLength(3);
    expect(entries[0]).toMatchObject({ kind: 'actions', actions: [{ kind: 'tap', keycode: 6 }] });
    expect(entries[1]).toMatchObject({ kind: 'actions', actions: [] });
    expect(entries[2]).toMatchObject({ kind: 'actions', actions: [{ kind: 'text', text: 'hi' }] });
    expect(Array.from(encodeMacroBuffer(entries, 16))).toEqual(Array.from(buf));
  });

  it('treats an empty buffer as empty macros', () => {
    const entries = parseMacroBuffer(new Uint8Array(32), 4);
    expect(entries).toHaveLength(4);
    expect(entries.every((e) => e.kind === 'actions' && e.actions.length === 0)).toBe(true);
  });

  it('keeps the original bytes of unchanged macros', () => {
    const original = [1, 4, ...bytes('0250'), PIPE];
    const [entry] = parseMacroBuffer(Uint8Array.from([...original, 0, 0]), 1);
    expect(serializeEntry(entry!)).toEqual(original);
    if (entry?.kind !== 'actions') throw new Error('seharusnya makro biasa');
    expect(serializeEntry({ kind: 'actions', actions: entry.actions })).toEqual([1, 4, ...bytes('250'), PIPE]);
  });

  it('keeps raw macros as they are', () => {
    const raw: MacroEntry = { kind: 'raw', bytes: [1, 5, 0x12, 0x34] };
    const buf = encodeMacroBuffer([raw, { kind: 'actions', actions: [{ kind: 'text', text: 'x' }] }], 16);
    expect(Array.from(buf.subarray(0, 8))).toEqual([1, 5, 0x12, 0x34, 0, 0x78, 0, 0]);
  });

  it('counts memory use and rejects what does not fit', () => {
    expect(macroUsage(sample(), 16)).toEqual({ used: 7, size: 16, fits: true });
    expect(macroUsage(sample(), 8).fits).toBe(true);
    expect(macroUsage(sample(), 7).fits).toBe(false);
    expect(() => encodeMacroBuffer(sample(), 7)).toThrow(/full/);
  });

  it('does not throw when counting an invalid entry', () => {
    const invalid: MacroEntry = { kind: 'actions', actions: [{ kind: 'delay', ms: 0 }] };
    expect(() => macroUsage([invalid, ...sample()], 16)).not.toThrow();
    expect(macroUsage([invalid, ...sample()], 16).used).toBe(macroUsage(sample(), 16).used + 1);
    expect(() => encodeMacroBuffer([invalid], 16)).toThrow(MacroError);
  });

  it('validates entries', () => {
    expect(validateEntry({ kind: 'actions', actions: [{ kind: 'tap', keycode: 6 }] })).toBeNull();
    expect(validateEntry({ kind: 'actions', actions: [{ kind: 'delay', ms: 0 }] })).toMatch(/delay/);
  });
});

describe('MacroRecorder', () => {
  it('joins a press and release in a row into a tap', () => {
    const r = new MacroRecorder();
    r.down(6, 0);
    r.up(6, 50);
    r.down(7, 100);
    r.up(7, 150);
    expect(r.finish(200, { delays: false })).toEqual([
      { kind: 'tap', keycode: 6 },
      { kind: 'tap', keycode: 7 },
    ]);
  });

  it('keeps down and up for combinations with a modifier', () => {
    const r = new MacroRecorder();
    r.down(0xe0, 0);
    r.down(6, 20);
    r.up(6, 60);
    r.up(0xe0, 100);
    expect(r.finish(200, { delays: false })).toEqual([
      { kind: 'down', keycode: 0xe0 },
      { kind: 'tap', keycode: 6 },
      { kind: 'up', keycode: 0xe0 },
    ]);
  });

  it('adds delays only when asked and long enough', () => {
    const make = (): MacroRecorder => {
      const r = new MacroRecorder();
      r.down(6, 0);
      r.up(6, 30);
      r.down(7, 330);
      r.up(7, 360);
      r.down(8, 380);
      r.up(8, 400);
      return r;
    };
    expect(make().finish(500, { delays: true })).toEqual([
      { kind: 'tap', keycode: 6 },
      { kind: 'delay', ms: 300 },
      { kind: 'tap', keycode: 7 },
      { kind: 'tap', keycode: 8 },
    ]);
    expect(make().finish(500, { delays: false })).toHaveLength(3);
  });

  it('releases keys still held at the end and ignores repeats', () => {
    const r = new MacroRecorder();
    r.down(6, 0);
    r.down(6, 10);
    r.up(9, 20);
    expect(r.size).toBe(1);
    expect(r.finish(100, { delays: false })).toEqual([{ kind: 'tap', keycode: 6 }]);
  });
});

describe('HID codes from browser events', () => {
  it('maps common keys', () => {
    expect(hidFromEventCode('KeyA')).toBe(0x04);
    expect(hidFromEventCode('Digit1')).toBe(0x1e);
    expect(hidFromEventCode('Enter')).toBe(0x28);
    expect(hidFromEventCode('ArrowUp')).toBe(0x52);
    expect(hidFromEventCode('ControlLeft')).toBe(0xe0);
    expect(hidFromEventCode('F13')).toBe(0x68);
    expect(hidFromEventCode('Unidentified')).toBeNull();
  });

  it('maps only to catalogued keycodes, without duplicates', () => {
    const values = [...HID_BY_EVENT_CODE.values()];
    for (const v of values) expect(BASIC_BY_CODE.has(v)).toBe(true);
    expect(new Set(values).size).toBe(values.length);
  });
});

describe('matrix', () => {
  it('turns pressed positions into bytes and back', () => {
    const pressed = new Set(['0,1', '3,15', '5,0']);
    const bytes16 = encodeMatrix(pressed, 6, 16);
    expect(bytes16).toHaveLength(12);
    expect(decodeMatrix(bytes16, 6, 16)).toEqual(pressed);
  });

  it('uses the high byte first, with bit 0 as column 0', () => {
    expect(Array.from(encodeMatrix(new Set(['0,15']), 1, 16))).toEqual([0x80, 0x00]);
    expect(Array.from(encodeMatrix(new Set(['0,0']), 1, 16))).toEqual([0x00, 0x01]);
    expect(Array.from(encodeMatrix(new Set(['1,7']), 2, 8))).toEqual([0x00, 0x80]);
  });

  it('ignores positions outside the matrix', () => {
    expect(encodeMatrix(new Set(['9,9']), 6, 16).every((b) => b === 0)).toBe(true);
    expect(decodeMatrix(new Uint8Array(12), 6, 16).size).toBe(0);
  });
});
