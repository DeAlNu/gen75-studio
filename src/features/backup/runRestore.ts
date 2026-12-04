import { askConfirm } from '../../app/confirm';
import { appStore } from '../../state/app';
import { ALL_PARTS } from '../../state/store';
import type { RestoreParts } from '../../state/store';
import { tr } from '../../i18n';

export interface RestoreOptions {
  parts?: RestoreParts;
  title?: string;
  confirmLabel?: string;
}

export interface RestoreOutcome {
  text: string;
  bad: boolean;
  /** True when changes were really written to the keyboard. */
  applied: boolean;
}

const partNames = (): [keyof RestoreParts, string][] => [
  ['keymap', 'keymap'],
  ['encoders', 'knob'],
  ['macros', tr('macros', 'makro')],
  ['lighting', 'lighting'],
];

/**
 * The restore flow shared by backups, snapshots and profiles: check the content, show a summary of
 * changes, ask for confirmation, then write and verify.
 */
export async function runRestore(text: string, opts: RestoreOptions = {}): Promise<RestoreOutcome> {
  const parts = opts.parts ?? ALL_PARTS;
  const prep = appStore.getState().prepareRestore(text, parts);
  if (!prep.ok) return { text: prep.error, bad: true, applied: false };

  const nothing = prep.keyChanges.length === 0 && prep.encoderChanges.length === 0 && prep.lightingChanges.length === 0 && prep.macroTarget === null;
  if (nothing) {
    const skipped = prep.skipped.length ? ` ${prep.skipped.join(' ')}` : '';
    const same = tr(
      'The selected content already matches the keyboard. There is nothing to write.',
      'Isi yang dipilih sama dengan keadaan keyboard saat ini. Tidak ada yang perlu ditulis.',
    );
    return { text: `${same}${skipped}`, bad: false, applied: false };
  }

  const summary: string[] = [];
  const keys = prep.keyChanges.length;
  const turns = prep.encoderChanges.length;
  const lights = prep.lightingChanges.length;
  if (keys) summary.push(tr(`keycodes to change: ${keys}`, `${keys} keycode akan diubah`));
  if (turns) summary.push(tr(`knob rotations to change: ${turns}`, `${turns} putaran knob akan diubah`));
  if (prep.macroTarget) summary.push(tr('macro content will be replaced', 'isi makro akan diganti'));
  if (lights) summary.push(tr(`lighting values to change: ${lights}`, `${lights} nilai lighting akan diubah`));
  const layers = prep.layers.length ? ` (layer ${prep.layers.join(', ')})` : '';
  let message = `${summary.join(', ')}${layers}. ${tr('The current state is saved as a snapshot first.', 'Keadaan saat ini disimpan dulu sebagai snapshot.')}`;
  const all = partNames();
  const chosen = all.filter(([k]) => parts[k]).map(([, n]) => n);
  if (chosen.length < all.length) message += tr(` Only these parts are applied: ${chosen.join(', ')}.`, ` Hanya bagian ${chosen.join(', ')} yang diterapkan.`);
  if (prep.skipped.length) message += ` ${prep.skipped.join(' ')}`;
  if (prep.dangerous > 0) {
    message += tr(
      ` Warning: risky keycodes (reset or erase settings) are included: ${prep.dangerous}.`,
      ` Peringatan: ${prep.dangerous} keycode berisiko (reset atau hapus pengaturan) ikut diterapkan.`,
    );
  }

  const ok = await askConfirm({
    title: opts.title ?? tr('Restore backup?', 'Pulihkan backup?'),
    message,
    confirmLabel: opts.confirmLabel ?? tr('Restore', 'Pulihkan'),
    danger: prep.dangerous > 0,
  });
  if (!ok) return { text: tr('Cancelled. The keyboard was not changed.', 'Dibatalkan. Keyboard tidak diubah.'), bad: false, applied: false };

  const res = await appStore.getState().applyRestore(prep, { confirmedDanger: prep.dangerous > 0 });
  if (!res.ok) return { text: `${tr('Writing to the keyboard failed', 'Gagal menulis ke keyboard')}: ${res.message}`, bad: true, applied: false };
  if (res.mismatches > 0) {
    const warning = tr(
      `Done, but positions that do not match after reading back: ${res.mismatches}. Check the keymap.`,
      `Selesai, tetapi ${res.mismatches} posisi tidak cocok setelah dibaca ulang. Periksa keymap.`,
    );
    return { text: warning, bad: true, applied: true };
  }
  const done = tr(`Done. Changes written and verified: ${res.applied}.`, `Selesai: ${res.applied} perubahan ditulis dan terverifikasi.`);
  return { text: done, bad: false, applied: true };
}
