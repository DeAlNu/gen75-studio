import { askConfirm } from '../../app/confirm';
import { macLabel } from '../../components/labels';
import { describeKeycode } from '../../core/keycodes';
import type { KeycodeContext } from '../../core/keycodes';
import { KEYMAP_PRESETS, presetChanges } from '../../core/presets/keymap';
import type { KeymapPreset, PresetChange } from '../../core/presets/keymap';
import { appStore, definition, useApp } from '../../state/app';
import { tr } from '../../i18n';

const cols = definition.matrix.cols;

/** One click setups that change a few keys of the layer on screen. */
export function KeymapPresets({ ctx, mac, onError }: { ctx: KeycodeContext; mac: boolean; onError: (message: string | null) => void }) {
  const keymap = useApp((s) => s.keymap);
  const layer = useApp((s) => s.layer);
  const writable = useApp((s) => s.writable);
  const busy = useApp((s) => s.busy);

  const codeAt = (l: number, keyIndex: number): number => {
    const key = definition.keys[keyIndex];
    return key ? (keymap[l]?.[key.row * cols + key.col] ?? 0) : 0;
  };
  const labelOf = (code: number): string => macLabel(describeKeycode(code, ctx).label, mac);

  const apply = async (p: KeymapPreset, changes: PresetChange[]): Promise<void> => {
    onError(null);
    // keys are named by what they type on layer 0, which is what is printed on the cap
    const lines = changes.map((c) => tr(`Key ${labelOf(codeAt(0, c.keyIndex))}: ${labelOf(codeAt(layer, c.keyIndex))} becomes ${labelOf(c.code)}`, `Tombol ${labelOf(codeAt(0, c.keyIndex))}: ${labelOf(codeAt(layer, c.keyIndex))} menjadi ${labelOf(c.code)}`));
    const warnings: string[] = [];
    if (p.target === 'upper' && layer === 0) {
      warnings.push(
        tr(
          'This one is meant for a higher layer, reached by holding a layer key. On layer 0 these keys stop typing what they type now.',
          'Susunan ini untuk layer atas, yang dipakai sambil menahan tombol layer. Di layer 0, tombol-tombol ini tidak lagi mengetik seperti sekarang.',
        ),
      );
    }
    if (p.target === 'base' && layer > 0) {
      warnings.push(tr(`This changes layer ${layer}. For everyday typing, switch to layer 0 first.`, `Ini mengubah layer ${layer}. Untuk mengetik sehari-hari, pindah dulu ke layer 0.`));
    }
    const ok = await askConfirm({
      title: p.name,
      message: [tr(`Changes on layer ${layer}:`, `Perubahan pada layer ${layer}:`), ...lines, ...warnings, tr('Undo (Ctrl+Z) brings the old keys back.', 'Urungkan (Ctrl+Z) mengembalikan tombol lama.')].join('\n'),
      confirmLabel: tr('Apply', 'Pasang'),
    });
    if (!ok) return;
    const res = await appStore.getState().assignMany(changes);
    if (!res.ok) onError(res.message);
  };

  return (
    <div className="card">
      <h3>{tr('Ready setups', 'Susunan siap pakai')}</h3>
      <div className="grid2">
        {KEYMAP_PRESETS.map((p) => {
          const all = presetChanges(p, definition);
          if (!all) return null;
          const changes = all.filter((c) => codeAt(layer, c.keyIndex) !== c.code);
          const done = changes.length === 0;
          return (
            <div className="fn" key={p.id}>
              <b>{p.name}</b>
              <span>{p.description}</span>
              <button type="button" className="btn" disabled={done || !writable || busy} onClick={() => void apply(p, changes)}>
                {done ? tr(`Already on layer ${layer}`, `Sudah terpasang di layer ${layer}`) : tr(`Apply to layer ${layer}`, `Pasang di layer ${layer}`)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
