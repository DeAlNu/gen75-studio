import { useEffect, useMemo, useState } from 'react';
import { askConfirm } from '../../app/confirm';
import { useSettings } from '../../app/useSettings';
import { useUi } from '../../app/useUi';
import { KeyboardCanvas } from '../../components/KeyboardCanvas';
import { macLabel } from '../../components/labels';
import { defaultChoices, visibleKeys } from '../../core/definition/layout';
import type { PhysicalKey } from '../../core/definition/types';
import { describeKeycode, hex4 } from '../../core/keycodes';
import { appStore, definition, useApp } from '../../state/app';
import type { AssignResult } from '../../state/store';
import { keycodeContext } from '../../state/store';
import { KeycodePalette } from './KeycodePalette';
import { tr } from '../../i18n';
import { KeymapPresets } from './KeymapPresets';

const keys = visibleKeys(definition, defaultChoices(definition));
const cols = definition.matrix.cols;
const encoderIndexes = [...new Set(definition.keys.flatMap((k) => (k.encoder === null ? [] : [k.encoder])))].sort((a, b) => a - b);

export function KeymapView() {
  const keymap = useApp((s) => s.keymap);
  const layer = useApp((s) => s.layer);
  const layerCount = useApp((s) => s.layerCount);
  const selected = useApp((s) => s.selected);
  const writable = useApp((s) => s.writable);
  const busy = useApp((s) => s.busy);
  const customBase = useApp((s) => s.customBase);
  const encoders = useApp((s) => s.encoders);
  const macroCount = useApp((s) => s.macroCount);
  const pending = useUi((s) => s.pending);
  const encoderTarget = useUi((s) => s.encoderTarget);
  const mac = useSettings((s) => s.macLabels);
  const advanced = useSettings((s) => s.mode) === 'advanced';
  const coords = useSettings((s) => s.showCoords) && advanced;
  const dev = useSettings((s) => s.devMode) && advanced;
  const [hint, setHint] = useState<string | null>(null);

  const ctx = useMemo(() => keycodeContext(definition, customBase), [customBase]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const codeAt = (k: PhysicalKey): number => keymap[layer]?.[k.row * cols + k.col] ?? 0;
  const labelOf = (code: number): string => macLabel(describeKeycode(code, ctx).label, mac);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        void appStore.getState().undo();
      } else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        void appStore.getState().redo();
      } else if (e.key === 'Escape') {
        appStore.getState().select([]);
        useUi.getState().setEncoderTarget(null);
        useUi.getState().setPending(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const assign = async (code: number): Promise<void> => {
    setHint(null);
    const target = useUi.getState().encoderTarget;
    const run = (confirmed: boolean): Promise<AssignResult> =>
      target
        ? appStore.getState().assignEncoder(target.index, target.clockwise, code, { confirmed })
        : appStore.getState().assignKeycode(code, { confirmed });
    let res = await run(false);
    if (!res.ok && res.reason === 'danger') {
      const ok = await askConfirm({
        title: tr('Risky keycode', 'Keycode berisiko'),
        message: res.message,
        confirmLabel: tr('Assign anyway', 'Tetap pasang'),
        danger: true,
      });
      if (!ok) return;
      res = await run(true);
    }
    if (!res.ok) setHint(res.message);
  };

  const onKeyClick = (k: PhysicalKey, e: React.MouseEvent): void => {
    setHint(null);
    const ui = useUi.getState();
    ui.setEncoderTarget(null);
    if (ui.pending) {
      const p = ui.pending;
      ui.setPending(null);
      appStore.getState().select([k.index]);
      void assign(p.code);
      return;
    }
    if (e.shiftKey || e.ctrlKey || e.metaKey) appStore.getState().toggleSelect(k.index);
    else appStore.getState().select([k.index]);
  };

  const one = selected.length === 1 ? definition.keys[selected[0] as number] : undefined;
  const oneDesc = one ? describeKeycode(codeAt(one), ctx) : null;
  const canPick = writable && !busy && (selected.length > 0 || encoderTarget !== null);

  return (
    <section>
      <h2>Keymap</h2>
      <p className="hint">
        {advanced
          ? tr(
              'Click a key on the canvas, then pick a keycode. Shift or Ctrl + click selects several keys. Changes are written to the keyboard right away and can be undone with Ctrl+Z.',
              'Klik tombol di kanvas, lalu pilih keycode. Shift atau Ctrl + klik memilih beberapa tombol. Perubahan langsung ditulis ke keyboard dan bisa diurungkan dengan Ctrl+Z.',
            )
          : tr(
              'Click a key on the picture, then pick what it should do, or use a ready setup further down. The keyboard changes right away, and Ctrl+Z takes it back.',
              'Klik tombol pada gambar, lalu pilih fungsinya, atau pakai susunan siap pakai di bawah. Keyboard langsung berubah, dan Ctrl+Z mengembalikannya.',
            )}
      </p>

      {pending && (
        <div className="banner" role="status">
          <span>
            {tr('Click a key on the canvas to put', 'Klik tombol di kanvas untuk memasang')} <b>{pending.label}</b> {tr('on layer', 'pada layer')} {layer}.
          </span>
          <button type="button" className="btn" onClick={() => useUi.getState().setPending(null)}>
            {tr('Cancel', 'Batal')}
          </button>
        </div>
      )}

      <div className="row">
        <span>Layer</span>
        <div className="seg" role="group" aria-label="Layer">
          {Array.from({ length: layerCount }, (_, i) => (
            <button key={i} type="button" aria-pressed={i === layer} onClick={() => appStore.getState().setLayer(i)}>
              {i}
            </button>
          ))}
        </div>
        {!advanced && (
          <span className="fine">
            {layer === 0
              ? tr('Layer 0 is what the keys do normally.', 'Layer 0 adalah fungsi tombol sehari-hari.')
              : tr(`Layer ${layer} applies while its layer key is active.`, `Layer ${layer} berlaku selama tombol layernya aktif.`)}
          </span>
        )}
        {busy && <span className="fine">{tr('Writing to the keyboard...', 'Menulis ke keyboard...')}</span>}
      </div>

      <KeyboardCanvas
        keys={keys}
        width={definition.width}
        height={definition.height}
        label={tr('Keymap canvas', 'Kanvas keymap')}
        legend={(k) => labelOf(codeAt(k))}
        title={(k) => describeKeycode(codeAt(k), ctx).title}
        keyClass={(k) => {
          const kind = describeKeycode(codeAt(k), ctx).kind;
          return kind === 'custom' ? 'custom' : kind === 'unknown' ? 'unk' : '';
        }}
        selected={selectedSet}
        onKeyClick={onKeyClick}
        showCoords={coords}
      />

      <div className="detail" aria-live="polite">
        {selected.length === 0 && !encoderTarget && <span>{tr('No key selected.', 'Belum ada tombol terpilih.')}</span>}
        {encoderTarget && (
          <span>
            {tr('Target: knob', 'Tujuan: putaran knob')} {encoderTarget.index} (
            {encoderTarget.clockwise ? tr('clockwise', 'searah jarum jam') : tr('counterclockwise', 'berlawanan jarum jam')}) {tr('on layer', 'pada layer')} {layer}.
          </span>
        )}
        {selected.length > 1 && (
          <span>
            {tr(
              `Keys selected: ${selected.length}. The picked keycode goes to all of them.`,
              `${selected.length} tombol terpilih. Keycode yang dipilih akan dipasang ke semuanya.`,
            )}
          </span>
        )}
        {one && oneDesc && (
          <>
            {advanced && (
              <span>
                {tr('Matrix', 'Matriks')}{' '}
                <b>
                  {one.row},{one.col}
                </b>
              </span>
            )}
            <span>
              {advanced ? 'Keycode' : tr('Now', 'Sekarang')} <b>{labelOf(codeAt(one))}</b>
            </span>
            {dev && (
              <span>
                Hex <b>{hex4(codeAt(one))}</b>
              </span>
            )}
            <span>{oneDesc.title}</span>
            {one.encoder !== null && <span>{tr('This is the knob press. Its rotation is set in the Knob rotation card below.', 'Ini tombol tekan knob. Putarannya diatur di kartu Putaran knob di bawah.')}</span>}
          </>
        )}
      </div>

      {hint && (
        <div className="notice bad" role="alert">
          {hint}
        </div>
      )}
      {!writable && (
        <div className="notice" role="status">
          {tr('Read only mode: changes are disabled for this device.', 'Mode baca saja: perubahan dinonaktifkan untuk perangkat ini.')}
        </div>
      )}

      {encoderIndexes.length > 0 && (
        <div className="card">
          <h3>{tr('Knob rotation', 'Putaran knob')}</h3>
          {encoders === null ? (
            <p className="fine">
              {tr(
                'This firmware does not allow reading or changing the knob rotation. Only the press can be changed.',
                'Firmware ini tidak mengizinkan membaca atau mengubah putaran knob. Hanya tekanannya yang bisa diubah.',
              )}
            </p>
          ) : (
            encoderIndexes.map((i) => (
              <div className="row" key={i}>
                <span>
                  Knob {i}, layer {layer}
                </span>
                {[false, true].map((cw) => {
                  const code = encoders[layer]?.[i]?.[cw ? 1 : 0] ?? 0;
                  const active = encoderTarget?.index === i && encoderTarget.clockwise === cw;
                  return (
                    <button
                      key={String(cw)}
                      type="button"
                      className="btn"
                      aria-pressed={active}
                      disabled={!writable || busy}
                      title={describeKeycode(code, ctx).title}
                      onClick={() => {
                        useUi.getState().setEncoderTarget(active ? null : { index: i, clockwise: cw });
                        if (!active) appStore.getState().select([]);
                      }}
                    >
                      {cw ? tr('Turn right', 'Putar kanan') : tr('Turn left', 'Putar kiri')}: <b>{labelOf(code)}</b>
                    </button>
                  );
                })}
              </div>
            ))
          )}
          {encoderTarget && <p className="fine">{tr('Pick a keycode in the palette to put it on the selected rotation.', 'Pilih keycode di palet untuk memasangnya pada putaran yang dipilih.')}</p>}
        </div>
      )}

      {!advanced && !canPick && writable && !busy && <p className="fine">{tr('Pick a key on the picture to enable the choices below.', 'Pilih tombol pada gambar dulu supaya pilihan di bawah aktif.')}</p>}
      <KeycodePalette ctx={ctx} layerCount={layerCount} macroCount={macroCount} disabled={!canPick} mac={mac} easy={!advanced} onPick={(c) => void assign(c)} />
      <KeymapPresets ctx={ctx} mac={mac} onError={setHint} />
    </section>
  );
}
