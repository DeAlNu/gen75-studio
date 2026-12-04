import { useEffect } from 'react';
import { askConfirm } from '../../app/confirm';
import { pwa, promptInstall } from '../../pwa';
import { usePwa } from '../../pwa/status';
import type { OfflineState } from '../../pwa/status';
import { appStore } from '../../state/app';
import { tr } from '../../i18n';

const statusText = (): Record<OfflineState, string> => ({
  unsupported: tr(
    'Not available here. Offline mode needs a page opened over HTTPS or localhost.',
    'Tidak tersedia di sini. Mode offline butuh halaman yang dibuka lewat HTTPS atau localhost.',
  ),
  disabled: tr('Off in development mode. On in a production build.', 'Nonaktif pada mode pengembangan. Aktif pada hasil build.'),
  idle: tr('Not active yet.', 'Belum aktif.'),
  installing: tr('Saving the app files.', 'Sedang menyimpan berkas aplikasi.'),
  ready: tr('Ready to use without internet.', 'Siap dipakai tanpa internet.'),
  error: tr(
    'Offline mode could not be set up. Reload the page; if it still fails, reset the offline cache.',
    'Gagal menyiapkan mode offline. Muat ulang halaman; bila tetap gagal, setel ulang cache offline.',
  ),
});

const clock = (ms: number): string => new Date(ms).toLocaleTimeString(tr('en-GB', 'id-ID'), { hour: '2-digit', minute: '2-digit' });

const toast = (text: string): void => appStore.setState({ toast: text });

export function OfflineCard() {
  const offline = usePwa((s) => s.offline);
  const updateReady = usePwa((s) => s.updateReady);
  const installable = usePwa((s) => s.installable);
  const standalone = usePwa((s) => s.standalone);
  const version = usePwa((s) => s.version);
  const checking = usePwa((s) => s.checking);
  const checkedAt = usePwa((s) => s.checkedAt);

  useEffect(() => {
    if (offline === 'ready') void pwa.refreshVersion();
  }, [offline]);

  const check = async (): Promise<void> => {
    const ran = await pwa.checkForUpdate();
    toast(
      ran
        ? tr('Check finished. A notice appears if there is a new version.', 'Pemeriksaan selesai. Pemberitahuan muncul bila ada versi baru.')
        : tr('The check failed. Check your internet connection.', 'Pemeriksaan gagal. Periksa koneksi internet.'),
    );
  };

  const install = async (): Promise<void> => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') toast(tr('App installed.', 'Aplikasi dipasang.'));
  };

  const reset = async (): Promise<void> => {
    const ok = await askConfirm({
      title: tr('Reset the offline cache?', 'Setel ulang cache offline?'),
      message: tr(
        'The app files saved for offline mode are deleted, then the page reloads and downloads them again (needs internet). Profiles, snapshots and settings are kept.',
        'Berkas aplikasi yang tersimpan untuk mode offline dihapus, lalu halaman dimuat ulang dan berkas diunduh lagi (butuh internet). Profil, snapshot, dan setelan tidak ikut terhapus.',
      ),
      confirmLabel: tr('Reset', 'Setel ulang'),
      danger: true,
    });
    if (!ok) return;
    try {
      await pwa.removeOfflineData();
    } catch {
      toast(tr('Could not reset the offline cache.', 'Gagal menyetel ulang cache offline.'));
      return;
    }
    window.location.reload();
  };

  const active = offline === 'ready' || offline === 'error';

  return (
    <div className="card">
      <h3>{tr('App and offline', 'Aplikasi dan offline')}</h3>
      <p>
        {statusText()[offline]}
        {offline === 'ready' && version && <span className="tag">cache {version.slice(0, 8)}</span>}
        {standalone && <span className="tag">{tr('installed', 'terpasang')}</span>}
      </p>
      {updateReady && (
        <div className="notice">
          {tr('A new version is downloaded. Use the "Reload now" button at the top of the page.', 'Versi baru sudah diunduh. Pakai tombol "Muat ulang sekarang" di bagian atas halaman.')}
        </div>
      )}
      <div className="row">
        {offline === 'ready' && (
          <button type="button" className="btn" disabled={checking} onClick={() => void check()}>
            {checking ? tr('Checking...', 'Memeriksa...') : tr('Check for updates', 'Periksa pembaruan')}
          </button>
        )}
        {installable && (
          <button type="button" className="btn primary" onClick={() => void install()}>
            {tr('Install as an app', 'Pasang sebagai aplikasi')}
          </button>
        )}
        {active && (
          <button type="button" className="btn danger-outline" onClick={() => void reset()}>
            {tr('Reset offline cache', 'Setel ulang cache offline')}
          </button>
        )}
      </div>
      {checkedAt !== null && offline === 'ready' && (
        <p className="fine">
          {tr('Last checked at', 'Pemeriksaan terakhir pukul')} {clock(checkedAt)}.
        </p>
      )}
      <p className="fine">
        {tr(
          'The cache only holds app files. A new version is not used until you ask for it, so the page never reloads in the middle of a write to the keyboard.',
          'Cache hanya berisi berkas aplikasi. Versi baru tidak dipakai sebelum pemakai memintanya, supaya halaman tidak dimuat ulang di tengah penulisan ke keyboard.',
        )}
      </p>
    </div>
  );
}
