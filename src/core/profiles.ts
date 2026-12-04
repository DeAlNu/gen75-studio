import { parseBackup, sameContent } from './backup';
import type { Backup } from './backup';
import type { DeviceDefinition } from './definition/types';
import { tr } from '../i18n';

/** A profile is a named backup kept in local storage. */
export interface Profile {
  id: string;
  name: string;
  note: string;
  createdAt: string;
  updatedAt: string;
  backup: Backup;
}

export const PROFILE_LIMIT = 30;
export const NAME_MAX = 40;
export const NOTE_MAX = 200;
export const PROFILE_KIND = 'gen75-studio-profile';

export interface ProfileFile {
  schemaVersion: 1;
  kind: typeof PROFILE_KIND;
  name: string;
  note: string;
  backup: Backup;
}

export const cleanName = (raw: string): string => raw.replace(/\s+/g, ' ').trim();

const sameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

/** An error message when the name cannot be used, or null when it can. */
export function checkProfileName(raw: string, profiles: readonly Profile[], exceptId?: string): string | null {
  const name = cleanName(raw);
  if (name.length === 0) return tr('The profile name cannot be empty.', 'Nama profil tidak boleh kosong.');
  if (name.length > NAME_MAX) return tr(`A profile name can be at most ${NAME_MAX} characters.`, `Nama profil paling panjang ${NAME_MAX} karakter.`);
  if (profiles.some((p) => p.id !== exceptId && sameName(p.name, name))) {
    return tr(`A profile named "${name}" already exists.`, `Sudah ada profil bernama "${name}".`);
  }
  return null;
}

/** A name not in use yet: "Daily", then "Daily (2)", "Daily (3)" and so on. */
export function uniqueName(base: string, profiles: readonly Profile[]): string {
  const root = cleanName(base).slice(0, NAME_MAX) || tr('Profile', 'Profil');
  if (!profiles.some((p) => sameName(p.name, root))) return root;
  for (let n = 2; ; n += 1) {
    const suffix = ` (${n})`;
    const candidate = `${root.slice(0, NAME_MAX - suffix.length)}${suffix}`;
    if (!profiles.some((p) => sameName(p.name, candidate))) return candidate;
  }
}

export function newProfileId(now: Date = new Date()): string {
  return `p-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createProfile(name: string, note: string, backup: Backup, now: Date = new Date(), id: string = newProfileId(now)): Profile {
  const stamp = now.toISOString();
  return { id, name: cleanName(name), note: note.trim().slice(0, NOTE_MAX), createdAt: stamp, updatedAt: stamp, backup };
}

export function profileToFile(p: Profile): ProfileFile {
  return { schemaVersion: 1, kind: PROFILE_KIND, name: p.name, note: p.note, backup: p.backup };
}

export type ProfileImport = { ok: true; name: string; note: string; backup: Backup } | { ok: false; error: string };

/**
 * Reads a profile file. A plain backup file is accepted too; its name comes from `fallbackName`.
 * The backup inside is validated as strictly as when a backup is loaded.
 */
export function parseProfileFile(text: string, def: DeviceDefinition, maxLayers: number, fallbackName: string): ProfileImport {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: tr('The file is not valid JSON.', 'Berkas bukan JSON yang valid.') };
  }
  const fallback = cleanName(fallbackName).slice(0, NAME_MAX) || tr('Imported profile', 'Profil impor');
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;

  if (obj && obj.kind === PROFILE_KIND) {
    if (obj.schemaVersion !== 1) return { ok: false, error: tr('Unknown profile file version.', 'Versi berkas profil tidak dikenal.') };
    const parsed = parseBackup(JSON.stringify(obj.backup ?? null), def, maxLayers);
    if (!parsed.ok) return parsed;
    const name = typeof obj.name === 'string' ? cleanName(obj.name).slice(0, NAME_MAX) : '';
    const note = typeof obj.note === 'string' ? obj.note.trim().slice(0, NOTE_MAX) : '';
    return { ok: true, name: name || fallback, note, backup: parsed.backup };
  }

  const parsed = parseBackup(text, def, maxLayers);
  if (!parsed.ok) return parsed;
  return { ok: true, name: fallback, note: '', backup: parsed.backup };
}

/** The profile whose content equals the current state, if any. */
export function matchingProfile(profiles: readonly Profile[], current: Backup): Profile | undefined {
  return profiles.find((p) => sameContent(p.backup, current));
}

/** Short list of the parts a profile holds, for the list view. */
export function profileParts(b: Backup): string {
  const layers = b.keymap.layers.length;
  const parts = [`${layers} ${tr(layers === 1 ? 'layer' : 'layers', 'layer')}`];
  if (b.encoders) parts.push('knob');
  if (b.macros) parts.push(tr('macros', 'makro'));
  if (b.lighting) parts.push('lighting');
  return parts.join(', ');
}
