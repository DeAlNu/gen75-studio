import { BASIC_BY_CODE } from './keycodes/basic';
import { tr } from '../i18n';

/**
 * The macro format follows QMK dynamic keymap: every macro ends with a 0x00 byte.
 * ASCII characters 0x20-0x7E are typed as they are. Special sequences start with 0x01:
 *   0x01 0x01 kc  tap     0x01 0x02 kc  hold     0x01 0x03 kc  release
 *   0x01 0x04 digits... '|'  delay in milliseconds
 * Any other sequence is unknown and kept as is, as a "raw" macro.
 */

export class MacroError extends Error {}

export type MacroAction =
  | { kind: 'tap' | 'down' | 'up'; keycode: number }
  | { kind: 'delay'; ms: number }
  | { kind: 'text'; text: string };

export type MacroEntry =
  | { kind: 'actions'; actions: MacroAction[]; original?: number[] }
  | { kind: 'raw'; bytes: number[] };

const PREFIX = 0x01;
const OP = { tap: 0x01, down: 0x02, up: 0x03, delay: 0x04 } as const;
const PIPE = 0x7c;

export const MAX_DELAY_MS = 65535;

const isPlainChar = (b: number): boolean => b >= 0x20 && b <= 0x7e;
const isMacroKey = (kc: number): boolean => Number.isInteger(kc) && kc >= 2 && kc <= 0xff && BASIC_BY_CODE.has(kc);

export function serializeAction(a: MacroAction): number[] {
  switch (a.kind) {
    case 'tap':
    case 'down':
    case 'up':
      if (!isMacroKey(a.keycode)) throw new MacroError(tr(`invalid macro keycode: ${a.keycode}`, `keycode makro tidak valid: ${a.keycode}`));
      return [PREFIX, OP[a.kind], a.keycode];
    case 'delay':
      if (!Number.isInteger(a.ms) || a.ms < 1 || a.ms > MAX_DELAY_MS) throw new MacroError(tr(`a delay must be 1-${MAX_DELAY_MS} ms`, `jeda harus 1-${MAX_DELAY_MS} ms`));
      return [PREFIX, OP.delay, ...Array.from(String(a.ms), (c) => c.charCodeAt(0)), PIPE];
    case 'text': {
      const out: number[] = [];
      for (const ch of a.text) {
        const c = ch.charCodeAt(0);
        if (ch.length !== 1 || !isPlainChar(c)) throw new MacroError(tr(`character not supported in macro text: "${ch}"`, `karakter tidak didukung dalam teks makro: "${ch}"`));
        out.push(c);
      }
      return out;
    }
  }
}

export function serializeEntry(e: MacroEntry): number[] {
  if (e.kind === 'raw') return e.bytes;
  // an unchanged macro is kept byte for byte
  if (e.original) return e.original;
  return e.actions.flatMap(serializeAction);
}

export function parseMacroBytes(bytes: number[]): MacroEntry {
  const raw: MacroEntry = { kind: 'raw', bytes };
  const actions: MacroAction[] = [];
  let text = '';
  const flush = (): void => {
    if (text) actions.push({ kind: 'text', text });
    text = '';
  };

  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i] as number;
    if (b === PREFIX) {
      flush();
      const op = bytes[i + 1];
      if (op === OP.tap || op === OP.down || op === OP.up) {
        const kc = bytes[i + 2];
        if (kc === undefined || !isMacroKey(kc)) return raw;
        actions.push({ kind: op === OP.tap ? 'tap' : op === OP.down ? 'down' : 'up', keycode: kc });
        i += 3;
      } else if (op === OP.delay) {
        let j = i + 2;
        let digits = '';
        while (j < bytes.length && (bytes[j] as number) >= 0x30 && (bytes[j] as number) <= 0x39) {
          digits += String.fromCharCode(bytes[j] as number);
          j += 1;
        }
        const ms = Number(digits);
        if (digits === '' || bytes[j] !== PIPE || ms < 1 || ms > MAX_DELAY_MS) return raw;
        actions.push({ kind: 'delay', ms });
        i = j + 1;
      } else {
        return raw;
      }
    } else if (isPlainChar(b)) {
      text += String.fromCharCode(b);
      i += 1;
    } else {
      return raw;
    }
  }
  flush();
  return { kind: 'actions', actions };
}

export function parseMacroBuffer(buffer: Uint8Array, count: number): MacroEntry[] {
  const entries: MacroEntry[] = [];
  let pos = 0;
  for (let i = 0; i < count; i += 1) {
    const start = pos;
    while (pos < buffer.length && buffer[pos] !== 0) pos += 1;
    const bytes = Array.from(buffer.subarray(start, pos));
    const parsed = parseMacroBytes(bytes);
    entries.push(parsed.kind === 'actions' ? { ...parsed, original: bytes } : parsed);
    pos += 1;
  }
  return entries;
}

/** Byte length of an entry; an invalid entry counts as 0 because it cannot be written. */
function entryLength(e: MacroEntry): number {
  try {
    return serializeEntry(e).length;
  } catch {
    return 0;
  }
}

/** Bytes used: the content of every macro plus the separators between them. */
export function macroUsage(entries: readonly MacroEntry[], size: number): { used: number; size: number; fits: boolean } {
  const used = entries.reduce((a, e) => a + entryLength(e), 0) + Math.max(0, entries.length - 1);
  // one trailing zero byte is kept to close the last macro
  return { used, size, fits: used + 1 <= size };
}

export function encodeMacroBuffer(entries: readonly MacroEntry[], size: number): Uint8Array {
  const parts = entries.map(serializeEntry);
  const usage = macroUsage(entries, size);
  if (!usage.fits) {
    throw new MacroError(tr(`Macro memory is full: ${usage.used + 1} bytes needed, ${size} available.`, `Memori makro penuh: butuh ${usage.used + 1} byte, tersedia ${size}.`));
  }
  const buf = new Uint8Array(size);
  let pos = 0;
  parts.forEach((p, i) => {
    buf.set(p, pos);
    pos += p.length;
    if (i < parts.length - 1) pos += 1;
  });
  return buf;
}

export function validateEntry(e: MacroEntry): string | null {
  try {
    serializeEntry(e);
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

export function actionLabel(a: MacroAction): string {
  const key = (kc: number): string => BASIC_BY_CODE.get(kc)?.label ?? `0x${kc.toString(16)}`;
  switch (a.kind) {
    case 'tap':
      return `${tr('Tap', 'Ketuk')} ${key(a.keycode)}`;
    case 'down':
      return `${tr('Hold', 'Tahan')} ${key(a.keycode)}`;
    case 'up':
      return `${tr('Release', 'Lepas')} ${key(a.keycode)}`;
    case 'delay':
      return `${tr('Delay', 'Jeda')} ${a.ms} ms`;
    case 'text':
      return `${tr('Type', 'Ketik')} "${a.text}"`;
  }
}

export interface RecordedEvent {
  type: 'down' | 'up';
  keycode: number;
  t: number;
}

/** Turns a series of key presses and releases into macro actions. */
export class MacroRecorder {
  private readonly events: RecordedEvent[] = [];
  private readonly held = new Set<number>();

  get size(): number {
    return this.events.length;
  }

  down(keycode: number, t: number): void {
    if (this.held.has(keycode)) return;
    this.held.add(keycode);
    this.events.push({ type: 'down', keycode, t });
  }

  up(keycode: number, t: number): void {
    if (!this.held.has(keycode)) return;
    this.held.delete(keycode);
    this.events.push({ type: 'up', keycode, t });
  }

  finish(t: number, opts: { delays: boolean }): MacroAction[] {
    for (const kc of [...this.held]) this.up(kc, t);
    const actions: MacroAction[] = [];
    let lastEnd: number | null = null;
    const push = (a: MacroAction, start: number): void => {
      if (opts.delays && lastEnd !== null) {
        const gap = Math.round((start - lastEnd) / 10) * 10;
        if (gap >= 40) actions.push({ kind: 'delay', ms: Math.min(gap, 10000) });
      }
      actions.push(a);
    };
    for (let i = 0; i < this.events.length; i += 1) {
      const e = this.events[i] as RecordedEvent;
      const next = this.events[i + 1];
      if (e.type === 'down' && next && next.type === 'up' && next.keycode === e.keycode) {
        push({ kind: 'tap', keycode: e.keycode }, e.t);
        lastEnd = next.t;
        i += 1;
      } else {
        push({ kind: e.type, keycode: e.keycode }, e.t);
        lastEnd = e.t;
      }
    }
    return actions;
  }
}
