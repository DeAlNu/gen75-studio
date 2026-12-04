import { useRef, useState } from 'react';
import { downloadJson, fileStamp } from '../../app/download';
import type { SnapshotReason } from '../../core/storage/snapshots';
import { appStore, useApp } from '../../state/app';
import { runRestore } from './runRestore';
import { tr } from '../../i18n';
import { NATIVE } from '../../platform/env';

const reasons = (): Record<SnapshotReason, string> => ({
  connect: tr('On connect', 'Saat tersambung'),
  manual: 'Manual',
  'before-restore': tr('Before a restore', 'Sebelum pemulihan'),
});

const MAX_FILE = 1024 * 1024;

export function BackupView() {
  const snapshots = useApp((s) => s.snapshots);
  const writable = useApp((s) => s.writable);
  const busy = useApp((s) => s.busy);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const download = (): void => {
    const backup = appStore.getState().exportBackup();
    if (!backup) return;
    downloadJson(`gen75-backup-${fileStamp(new Date())}.json`, backup);
    setMessage({ text: tr('Backup downloaded.', 'Backup diunduh.'), bad: false });
  };

  const restore = async (text: string): Promise<void> => {
    setMessage(null);
    const out = await runRestore(text);
    setMessage({ text: out.applied ? `${tr('Restore', 'Pemulihan')}: ${out.text}` : out.text, bad: out.bad });
  };

  const onFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    if (file.size > MAX_FILE) {
      setMessage({ text: tr('The file is too large to be a backup.', 'Berkas terlalu besar untuk sebuah backup.'), bad: true });
      return;
    }
    await restore(await file.text());
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <section>
      <h2>Backup</h2>
      <p className="hint">
        {tr(
          'A backup is a JSON file with the keymap of all layers, knob rotation, macros and lighting values. Loading rejects a file that does not match the device (VID/PID, matrix size or number of macro slots).',
          'Backup adalah berkas JSON berisi keymap semua layer, putaran knob, makro, dan nilai lighting. Memuat backup menolak berkas yang tidak cocok dengan perangkat (VID/PID, ukuran matriks, atau jumlah slot makro).',
        )}
      </p>

      <div className="card">
        <div className="row">
          <button type="button" className="btn primary" onClick={download}>
            {tr('Download backup', 'Unduh backup')}
          </button>
          <button type="button" className="btn" disabled={!writable || busy} onClick={() => fileRef.current?.click()}>
            {tr('Load backup...', 'Muat backup...')}
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
          <button type="button" className="btn" onClick={() => void appStore.getState().takeSnapshot('manual')}>
            {tr('Take a snapshot now', 'Simpan snapshot sekarang')}
          </button>
        </div>
        {message && (
          <div className={`notice${message.bad ? ' bad' : ''}`} role="status">
            {message.text}
          </div>
        )}
      </div>

      <div className="card">
        <h3>{NATIVE ? tr('Snapshots on this computer', 'Snapshot di komputer ini') : tr('Snapshots in this browser', 'Snapshot di browser ini')}</h3>
        {snapshots.length === 0 ? (
          <p className="fine">{tr('No snapshots yet.', 'Belum ada snapshot.')}</p>
        ) : (
          <ul className="snaps">
            {snapshots.map((s) => (
              <li key={s.id}>
                <span>
                  {new Date(s.takenAt).toLocaleString(tr('en-GB', 'id-ID'))} <span className="tag">{reasons()[s.reason]}</span>
                </span>
                <span className="row">
                  <button type="button" className="btn" disabled={!writable || busy} onClick={() => void restore(JSON.stringify(s.backup))}>
                    {tr('Restore', 'Pulihkan')}
                  </button>
                  <button type="button" className="btn" onClick={() => void appStore.getState().deleteSnapshot(s.id)}>
                    {tr('Delete', 'Hapus')}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="fine">
          {tr('The 10 newest snapshots are kept. The data stays here and is not sent anywhere.', 'Snapshot terbaru 10 buah disimpan. Data hanya ada di sini, tidak dikirim ke mana pun.')}
        </p>
      </div>
    </section>
  );
}
