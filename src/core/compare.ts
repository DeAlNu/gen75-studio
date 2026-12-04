import { backupEncoders, backupKeymap, diffEncoders, diffKeymap } from './backup';
import type { Backup, EncoderChange, KeyChange } from './backup';
import { hsToHex } from './color';
import { controlsOf } from './definition/menus';
import type { DeviceDefinition, MenuControl } from './definition/types';
import { actionLabel, parseMacroBytes } from './macros';
import type { LightingValue } from './session';
import { tr } from '../i18n';

export interface LightingDiff {
  id: string;
  label: string;
  from: string;
  to: string;
}

export interface MacroDiff {
  slot: number;
  from: string;
  to: string;
}

export interface Comparison {
  layerCounts: [number, number];
  /** Changes from side A to side B, only on layers present in both. */
  keys: KeyChange[];
  /** null when one side does not hold this part. */
  encoders: EncoderChange[] | null;
  lighting: LightingDiff[] | null;
  macros: MacroDiff[] | null;
  notes: string[];
  total: number;
}

const MAX_TEXT = 90;

/** Old or damaged data in storage must not break a comparison. */
export function isUsableBackup(b: unknown): b is Backup {
  const layers = (b as { keymap?: { layers?: unknown } } | null)?.keymap?.layers;
  return Array.isArray(layers) && layers.length > 0 && layers.every((l) => Array.isArray(l) && l.every((v) => typeof v === 'string'));
}

function clip(text: string): string {
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT - 3)}...` : text;
}

/** Splits the macro buffer (hex) into bytes per slot; missing slots count as empty. */
export function macroSlots(macros: { count: number; bytes: string }): number[][] {
  const bytes = Array.from({ length: macros.bytes.length / 2 }, (_, i) => Number.parseInt(macros.bytes.slice(i * 2, i * 2 + 2), 16));
  const slots: number[][] = [];
  let current: number[] = [];
  for (const b of bytes) {
    if (b === 0) {
      slots.push(current);
      current = [];
    } else {
      current.push(b);
    }
  }
  slots.push(current);
  while (slots.length < macros.count) slots.push([]);
  return slots.slice(0, macros.count);
}

export function describeMacroBytes(bytes: number[]): string {
  if (bytes.length === 0) return tr('empty', 'kosong');
  try {
    const entry = parseMacroBytes(bytes);
    if (entry.kind === 'raw') return `${tr('unknown format', 'format tidak dikenal')} (${bytes.length} ${tr('bytes', 'byte')})`;
    return clip(entry.actions.map(actionLabel).join(', '));
  } catch {
    return `${tr('unreadable', 'tidak terbaca')} (${bytes.length} ${tr('bytes', 'byte')})`;
  }
}

export function describeLightingValue(control: MenuControl | undefined, value: LightingValue | undefined): string {
  if (value === undefined) return tr('none', 'tidak ada');
  if (!control) return JSON.stringify(value);
  switch (control.kind) {
    case 'dropdown':
      return control.options.find((o) => o.value === value)?.label ?? String(value);
    case 'color':
      return Array.isArray(value) && value.length >= 2 ? hsToHex(value[0] as number, value[1] as number) : JSON.stringify(value);
    case 'toggle':
      return value ? tr('on', 'hidup') : tr('off', 'mati');
    case 'range':
      return String(value);
  }
}

const sameValue = (a: LightingValue | undefined, b: LightingValue | undefined): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Compares two backups (keyboard state, profile or snapshot) from A to B. */
export function compareBackups(def: DeviceDefinition, a: Backup, b: Backup): Comparison {
  const notes: string[] = [];
  const la = a.keymap.layers.length;
  const lb = b.keymap.layers.length;
  const common = Math.min(la, lb);
  if (la !== lb) {
    notes.push(
      tr(
        `The layer counts differ (${la} and ${lb}); only layers 0 to ${common - 1} are compared.`,
        `Jumlah layer berbeda (${la} dan ${lb}); hanya layer 0 sampai ${common - 1} yang dibandingkan.`,
      ),
    );
  }
  const keys = diffKeymap(def, backupKeymap(a).slice(0, common), backupKeymap(b).slice(0, common));

  let encoders: EncoderChange[] | null = null;
  const ea = backupEncoders(a);
  const eb = backupEncoders(b);
  if (ea && eb) encoders = diffEncoders(ea, eb);
  else if (ea || eb) notes.push(tr('Knob rotation exists on one side only, so it is not compared.', 'Putaran knob hanya ada di salah satu sisi, jadi tidak dibandingkan.'));

  const controls = controlsOf(def.menus);
  let lighting: LightingDiff[] | null = null;
  if (a.lighting && b.lighting) {
    const ids = [...new Set([...controls.map((c) => c.ref.id), ...Object.keys(a.lighting), ...Object.keys(b.lighting)])];
    lighting = ids
      .filter((id) => !sameValue(a.lighting?.[id], b.lighting?.[id]))
      .map((id) => {
        const control = controls.find((c) => c.ref.id === id);
        return {
          id,
          label: control?.label ?? id,
          from: describeLightingValue(control, a.lighting?.[id]),
          to: describeLightingValue(control, b.lighting?.[id]),
        };
      });
  } else if (a.lighting || b.lighting) {
    notes.push(tr('Lighting exists on one side only, so it is not compared.', 'Lighting hanya ada di salah satu sisi, jadi tidak dibandingkan.'));
  }

  let macros: MacroDiff[] | null = null;
  if (a.macros && b.macros) {
    if (a.macros.count !== b.macros.count) {
      notes.push(tr(`The numbers of macro slots differ (${a.macros.count} and ${b.macros.count}).`, `Jumlah slot makro berbeda (${a.macros.count} dan ${b.macros.count}).`));
    }
    const sa = macroSlots(a.macros);
    const sb = macroSlots(b.macros);
    macros = [];
    for (let slot = 0; slot < Math.min(sa.length, sb.length); slot += 1) {
      const x = sa[slot] as number[];
      const y = sb[slot] as number[];
      if (x.length === y.length && x.every((v, i) => v === y[i])) continue;
      macros.push({ slot, from: describeMacroBytes(x), to: describeMacroBytes(y) });
    }
  } else if (a.macros || b.macros) {
    notes.push(tr('Macros exist on one side only, so they are not compared.', 'Makro hanya ada di salah satu sisi, jadi tidak dibandingkan.'));
  }

  const total = keys.length + (encoders?.length ?? 0) + (lighting?.length ?? 0) + (macros?.length ?? 0);
  return { layerCounts: [la, lb], keys, encoders, lighting, macros, notes, total };
}
