import { describe, expect, it } from 'vitest';
import { createBackup, sameContent } from '../src/core/backup';
import type { Backup } from '../src/core/backup';
import { compareBackups, describeMacroBytes, isUsableBackup, macroSlots } from '../src/core/compare';
import { gen75 } from '../src/core/definition';
import { controlsOf } from '../src/core/definition/menus';
import {
  checkProfileName,
  cleanName,
  createProfile,
  matchingProfile,
  NAME_MAX,
  parseProfileFile,
  profileParts,
  profileToFile,
  uniqueName,
} from '../src/core/profiles';
import type { Profile } from '../src/core/profiles';
import { DeviceSession } from '../src/core/session';
import { MemoryProfileStore } from '../src/core/storage/profiles';
import { MemorySnapshotStore } from '../src/core/storage/snapshots';
import { MockViaDevice } from '../src/core/transport/mock';
import { slug } from '../src/app/download';
import { createAppStore, ALL_PARTS } from '../src/state/store';

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const NOW = new Date('2026-11-08T00:00:00Z');

async function sample(): Promise<Backup> {
  const session = new DeviceSession(new MockViaDevice(gen75), gen75, { timeoutMs: 50, retries: 0 });
  return createBackup(gen75, await session.open(), NOW);
}

const profile = (name: string, backup: Backup, id = name): Profile => createProfile(name, '', backup, NOW, id);

describe('profile names', () => {
  it('trims spaces and rejects empty, too long or duplicate names', async () => {
    const backup = await sample();
    const list = [profile('Daily', backup)];
    expect(cleanName('  Game   FPS ')).toBe('Game FPS');
    expect(checkProfileName('   ', list)).toMatch(/empty/);
    expect(checkProfileName('x'.repeat(NAME_MAX + 1), list)).toMatch(/at most/);
    expect(checkProfileName('daily', list)).toMatch(/already exists/);
    expect(checkProfileName('Work', list)).toBeNull();
  });

  it('allows the same name for the profile being edited', async () => {
    const list = [profile('Daily', await sample(), 'a')];
    expect(checkProfileName('Daily', list, 'a')).toBeNull();
    expect(checkProfileName('Daily', list, 'b')).toMatch(/already exists/);
  });

  it('makes unique names with a number within the length limit', async () => {
    const backup = await sample();
    const list = [profile('Daily', backup), profile('Daily (2)', backup)];
    expect(uniqueName('Work', list)).toBe('Work');
    expect(uniqueName('Daily', list)).toBe('Daily (3)');
    const long = 'a'.repeat(NAME_MAX);
    const next = uniqueName(long, [profile(long, backup)]);
    expect(next.length).toBeLessThanOrEqual(NAME_MAX);
    expect(next.endsWith(' (2)')).toBe(true);
  });
});

describe('profile files', () => {
  it('round trips name, note and content', async () => {
    const backup = await sample();
    const p = createProfile('Game FPS', 'for Valorant', backup, NOW, 'x');
    const r = parseProfileFile(JSON.stringify(profileToFile(p)), gen75, 4, 'cadangan');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.name).toBe('Game FPS');
      expect(r.note).toBe('for Valorant');
      expect(sameContent(r.backup, backup)).toBe(true);
    }
  });

  it('accepts a plain backup file and uses the fallback name', async () => {
    const r = parseProfileFile(JSON.stringify(await sample()), gen75, 4, 'gen75-backup-20261108');
    expect(r).toMatchObject({ ok: true, name: 'gen75-backup-20261108', note: '' });
  });

  it('rejects broken files, unknown versions and other devices', async () => {
    const backup = await sample();
    const file = profileToFile(profile('A', backup));
    expect(parseProfileFile('not json', gen75, 4, 'x')).toMatchObject({ ok: false, error: expect.stringMatching(/JSON/) });
    expect(parseProfileFile(JSON.stringify({ ...file, schemaVersion: 2 }), gen75, 4, 'x')).toMatchObject({ ok: false });
    const foreign = clone(file);
    foreign.backup.device.vendorId = '0x1234';
    expect(parseProfileFile(JSON.stringify(foreign), gen75, 4, 'x')).toMatchObject({ ok: false, error: expect.stringMatching(/VID\/PID/) });
    expect(parseProfileFile(JSON.stringify({ ...file, backup: null }), gen75, 4, 'x').ok).toBe(false);
  });

  it('cuts long names and notes, and uses the fallback for an empty name', async () => {
    const file = profileToFile(profile('A', await sample()));
    const r = parseProfileFile(JSON.stringify({ ...file, name: 'n'.repeat(100), note: 'c'.repeat(500) }), gen75, 4, 'x');
    expect(r.ok && r.name.length).toBe(NAME_MAX);
    expect(r.ok && r.note.length).toBe(200);
    expect(parseProfileFile(JSON.stringify({ ...file, name: '   ' }), gen75, 4, 'cadangan')).toMatchObject({ ok: true, name: 'cadangan' });
  });

  it('rejects a profile with more layers than the device allows', async () => {
    const file = profileToFile(profile('A', await sample()));
    expect(parseProfileFile(JSON.stringify(file), gen75, 3, 'x')).toMatchObject({ ok: false, error: expect.stringMatching(/4 layer/) });
  });

  it('summarizes the included parts', async () => {
    const backup = await sample();
    expect(profileParts(backup)).toBe('4 layers, knob, macros, lighting');
    expect(profileParts({ ...backup, encoders: null, macros: null, lighting: null })).toBe('4 layers');
  });
});

describe('file names', () => {
  it('turns any name into a safe file name', () => {
    expect(slug('Game FPS (Valorant)')).toBe('game-fps-valorant');
    expect(slug('Fast typing')).toBe('fast-typing');
    expect(slug('Café Night')).toBe('cafe-night');
    expect(slug('///')).toBe('profile');
  });
});

describe('matching profile', () => {
  it('recognizes the same content with another lighting key order', async () => {
    const backup = await sample();
    const reordered = clone(backup);
    reordered.lighting = Object.fromEntries(Object.entries(backup.lighting ?? {}).reverse());
    expect(sameContent(backup, reordered)).toBe(true);
    expect(matchingProfile([profile('A', reordered)], backup)?.name).toBe('A');
  });

  it('does not match when one keycode differs', async () => {
    const backup = await sample();
    const changed = clone(backup);
    changed.keymap.layers[1]![5] = '0x0004';
    expect(matchingProfile([profile('A', changed)], backup)).toBeUndefined();
  });
});

describe('compare', () => {
  it('reports identical content as no difference', async () => {
    const backup = await sample();
    const c = compareBackups(gen75, backup, clone(backup));
    expect(c.total).toBe(0);
    expect(c.notes).toEqual([]);
    expect(c.keys).toEqual([]);
  });

  it('finds keycode changes from A to B with layer and key number', async () => {
    const a = await sample();
    const b = clone(a);
    const key = gen75.keys[3]!;
    const slot = key.row * gen75.matrix.cols + key.col;
    b.keymap.layers[2]![slot] = '0x0005';
    const c = compareBackups(gen75, a, b);
    expect(c.keys).toEqual([{ layer: 2, keyIndex: key.index, from: Number.parseInt(a.keymap.layers[2]![slot]!, 16), to: 5 }]);
    expect(c.total).toBe(1);
  });

  it('ignores matrix slots that have no key', async () => {
    const a = await sample();
    const b = clone(a);
    const used = new Set(gen75.keys.map((k) => k.row * gen75.matrix.cols + k.col));
    const empty = [...Array(96).keys()].find((i) => !used.has(i))!;
    b.keymap.layers[0]![empty] = '0x0004';
    expect(compareBackups(gen75, a, b).total).toBe(0);
  });

  it('compares only layers present on both sides and adds a note', async () => {
    const a = await sample();
    const b = clone(a);
    b.keymap.layers = b.keymap.layers.slice(0, 2);
    b.encoders = b.encoders?.slice(0, 2) ?? null;
    const c = compareBackups(gen75, a, b);
    expect(c.layerCounts).toEqual([4, 2]);
    expect(c.notes.join(' ')).toMatch(/layer counts differ/);
    expect(c.keys).toEqual([]);
  });

  it('compares knob rotation and notes when only one side has it', async () => {
    const a = await sample();
    const b = clone(a);
    b.encoders![0]![0]![1] = '0x0006';
    const c = compareBackups(gen75, a, b);
    expect(c.encoders).toEqual([{ layer: 0, index: 0, clockwise: true, from: 0xa9, to: 0x06 }]);

    const none = clone(a);
    none.encoders = null;
    const d = compareBackups(gen75, a, none);
    expect(d.encoders).toBeNull();
    expect(d.notes.join(' ')).toMatch(/Knob/);
  });

  it('writes lighting values with label, effect name and hex color', async () => {
    const a = await sample();
    const b = clone(a);
    const controls = controlsOf(gen75.menus);
    const effect = controls.find((x) => x.ref.id === 'id_qmk_rgb_matrix_effect');
    if (effect?.kind !== 'dropdown') throw new Error('the effect must be a dropdown');
    b.lighting = { ...b.lighting!, id_qmk_rgb_matrix_brightness: 64, id_qmk_rgb_matrix_effect: 1, id_qmk_rgb_matrix_color: [0, 255] };
    const c = compareBackups(gen75, a, b);
    const by = (id: string) => c.lighting!.find((x) => x.id === id)!;
    expect(by('id_qmk_rgb_matrix_brightness')).toMatchObject({ label: 'Brightness', to: '64' });
    expect(by('id_qmk_rgb_matrix_effect').to).toBe(effect.options.find((o) => o.value === 1)!.label);
    expect(by('id_qmk_rgb_matrix_color').to).toBe('#ff0000');
    expect(c.lighting!.every((x) => x.from !== x.to)).toBe(true);
  });

  it('splits macros per slot and explains the differences', async () => {
    const a = await sample();
    const b = clone(a);
    const slots = macroSlots(b.macros!);
    expect(slots).toHaveLength(b.macros!.count);

    // slot 2 gets the text "hi", the other slots stay
    const rebuilt = slots.map((s, i) => (i === 2 ? [0x68, 0x69] : s));
    const hex = rebuilt.map((s) => s.map((x) => x.toString(16).padStart(2, '0')).join('')).join('00').replace(/(00)+$/, '');
    b.macros = { count: b.macros!.count, bytes: hex };
    const c = compareBackups(gen75, a, b);
    expect(c.macros).toEqual([{ slot: 2, from: 'empty', to: 'Type "hi"' }]);
  });

  it('notes when macros or lighting exist on one side only', async () => {
    const a = await sample();
    const b = clone(a);
    b.macros = null;
    b.lighting = null;
    const c = compareBackups(gen75, a, b);
    expect(c.macros).toBeNull();
    expect(c.lighting).toBeNull();
    expect(c.notes.join(' ')).toMatch(/Macros exist/);
    expect(c.notes.join(' ')).toMatch(/Lighting/);
  });

  it('recognizes broken backup data or another version', async () => {
    expect(isUsableBackup(await sample())).toBe(true);
    expect(isUsableBackup({ marker: 'old' })).toBe(false);
    expect(isUsableBackup(null)).toBe(false);
    expect(isUsableBackup({ keymap: { layers: [] } })).toBe(false);
    expect(isUsableBackup({ keymap: { layers: [[1, 2]] } })).toBe(false);
  });

  it('describes a macro of unknown format without throwing', () => {
    expect(describeMacroBytes([])).toBe('empty');
    expect(describeMacroBytes([0x01, 0x09, 0x01])).toMatch(/unknown format \(3 bytes\)/);
    expect(describeMacroBytes([0x01, 0x01, 0x06, 0x01, 0x04, 0x31, 0x30, 0x30, 0x7c])).toBe('Tap C, Delay 100 ms');
  });
});

function build(profiles = new MemoryProfileStore()) {
  const holder: { dev: MockViaDevice | null } = { dev: null };
  const store = createAppStore({
    definition: gen75,
    snapshots: new MemorySnapshotStore(),
    profiles,
    openDevice: async () => null,
    findPaired: async () => null,
    openMock: async () => {
      holder.dev = new MockViaDevice(gen75);
      return holder.dev;
    },
    clientOptions: { timeoutMs: 100, retries: 0 },
    lightingWriteMs: 5,
    lightingCommitMs: 20,
  });
  return { store, holder, profiles };
}

describe('profiles in the store', () => {
  it('refuses to save a profile before connecting', async () => {
    const { store } = build();
    expect(await store.getState().saveProfile('Daily', '')).toMatchObject({ ok: false, message: expect.stringMatching(/Connect/) });
  });

  it('saves the current state, records the last profile and rejects duplicate names', async () => {
    const { store, profiles } = build();
    await store.getState().connectMock();
    const r = await store.getState().saveProfile('  Daily ', 'a note');
    expect(r.ok).toBe(true);
    const s = store.getState();
    expect(s.profiles.map((p) => p.name)).toEqual(['Daily']);
    expect(s.lastProfileId).toBe(s.profiles[0]!.id);
    expect(sameContent(s.profiles[0]!.backup, s.exportBackup()!)).toBe(true);
    expect((await profiles.list()).map((p) => p.name)).toEqual(['Daily']);
    expect(await s.saveProfile('daily', '')).toMatchObject({ ok: false, message: expect.stringMatching(/already exists/) });
  });

  it('loads profiles saved in an earlier session', async () => {
    const shared = new MemoryProfileStore();
    const first = build(shared);
    await first.store.getState().connectMock();
    await first.store.getState().saveProfile('Work', '');

    const second = build(shared);
    expect(second.store.getState().profiles).toEqual([]);
    await second.store.getState().loadStored();
    expect(second.store.getState().profiles.map((p) => p.name)).toEqual(['Work']);
  });

  it('applies a profile to the keyboard and recognizes it as matching', async () => {
    const { store, holder } = build();
    await store.getState().connectMock();
    const saved = await store.getState().saveProfile('Start', '');
    if (!saved.ok) throw new Error(saved.message);

    const key = gen75.keys[10]!;
    store.getState().select([key.index]);
    await store.getState().assignKeycode(0x05);
    expect(matchingProfile(store.getState().profiles, store.getState().exportBackup()!)).toBeUndefined();

    const prep = store.getState().prepareRestore(JSON.stringify(saved.profile.backup));
    if (!prep.ok) throw new Error(prep.error);
    expect(prep.keyChanges).toHaveLength(1);
    expect(await store.getState().applyRestore(prep)).toEqual({ ok: true, applied: 1, mismatches: 0 });
    expect(holder.dev!.keycodeAt(0, key.row, key.col)).not.toBe(0x05);
    expect(matchingProfile(store.getState().profiles, store.getState().exportBackup()!)?.name).toBe('Start');
  });

  it('writes only the chosen parts when applying', async () => {
    const { store, holder } = build();
    await store.getState().connectMock();
    const base = store.getState().exportBackup()!;
    const target = clone(base);
    const key = gen75.keys[10]!;
    target.keymap.layers[0]![key.row * 16 + key.col] = '0x0005';
    target.lighting = { ...target.lighting!, id_qmk_rgb_matrix_brightness: 32 };
    target.encoders![0]![0]![0] = '0x0006';
    const text = JSON.stringify(target);

    const all = store.getState().prepareRestore(text);
    if (!all.ok) throw new Error(all.error);
    expect(all.keyChanges).toHaveLength(1);
    expect(all.lightingChanges).toHaveLength(1);
    expect(all.encoderChanges).toHaveLength(1);

    const only = store.getState().prepareRestore(text, { ...ALL_PARTS, encoders: false, lighting: false, macros: false });
    if (!only.ok) throw new Error(only.error);
    expect(only.keyChanges).toHaveLength(1);
    expect(only.encoderChanges).toEqual([]);
    expect(only.lightingChanges).toEqual([]);
    expect(await store.getState().applyRestore(only)).toEqual({ ok: true, applied: 1, mismatches: 0 });
    expect(holder.dev!.lighting.get(1)).not.toEqual([32]);
    expect(holder.dev!.encoderMap.get('0,0,0')).toBe(0xaa);
  });

  it('updates a profile from the keyboard without changing name and note', async () => {
    const { store } = build();
    await store.getState().connectMock();
    const saved = await store.getState().saveProfile('Start', 'a note');
    if (!saved.ok) throw new Error(saved.message);
    store.getState().select([gen75.keys[10]!.index]);
    await store.getState().assignKeycode(0x05);
    const r = await store.getState().overwriteProfile(saved.profile.id);
    expect(r.ok).toBe(true);
    const p = store.getState().profiles[0]!;
    expect(p).toMatchObject({ name: 'Start', note: 'a note', createdAt: saved.profile.createdAt });
    expect(sameContent(p.backup, store.getState().exportBackup()!)).toBe(true);
    expect(await store.getState().overwriteProfile('missing')).toMatchObject({ ok: false });
  });

  it('renames with the unique name rule and deletes profiles', async () => {
    const { store } = build();
    await store.getState().connectMock();
    const a = await store.getState().saveProfile('A', '');
    const b = await store.getState().saveProfile('B', '');
    if (!a.ok || !b.ok) throw new Error('saving failed');
    expect(await store.getState().editProfile(b.profile.id, 'a', '')).toMatchObject({ ok: false });
    expect(await store.getState().editProfile(b.profile.id, ' Work ', 'new')).toMatchObject({ ok: true });
    expect(store.getState().profiles.map((p) => p.name)).toEqual(['A', 'Work']);

    expect(store.getState().lastProfileId).toBe(b.profile.id);
    await store.getState().deleteProfile(b.profile.id);
    expect(store.getState().profiles.map((p) => p.name)).toEqual(['A']);
    expect(store.getState().lastProfileId).toBeNull();
  });

  it('imports a profile without a keyboard, picks a unique name and exports it again', async () => {
    const { store } = build();
    const file = profileToFile(profile('Imported', await sample()));
    const text = JSON.stringify(file);
    expect(store.getState().status).toBe('idle');
    expect(await store.getState().importProfile(text, 'x')).toMatchObject({ ok: true });
    const second = await store.getState().importProfile(text, 'x');
    expect(second.ok && second.profile.name).toBe('Imported (2)');
    expect(store.getState().profiles.map((p) => p.name)).toEqual(['Imported', 'Imported (2)']);

    const out = store.getState().exportProfile(store.getState().profiles[0]!.id);
    expect(out).toMatchObject({ kind: 'gen75-studio-profile', name: 'Imported' });
    expect(store.getState().exportProfile('missing')).toBeNull();
    expect(await store.getState().importProfile('{}', 'x')).toMatchObject({ ok: false });
  });

  it('limits the number of profiles', async () => {
    const { store } = build();
    await store.getState().connectMock();
    for (let n = 0; n < 30; n += 1) expect(await store.getState().saveProfile(`P${n}`, '')).toMatchObject({ ok: true });
    expect(await store.getState().saveProfile('Extra', '')).toMatchObject({ ok: false, message: expect.stringMatching(/limit of 30/) });
    const file = JSON.stringify(profileToFile(profile('Imported', await sample())));
    expect(await store.getState().importProfile(file, 'x')).toMatchObject({ ok: false, message: expect.stringMatching(/limit of 30/) });
  });
});
