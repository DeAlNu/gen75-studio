import { NATIVE } from '../platform/env';
import { hid } from '../platform/hid';
import { appStore, useApp } from '../state/app';
import { tr } from '../i18n';

export function ConnectScreen() {
  const status = useApp((s) => s.status);
  const error = useApp((s) => s.error);
  const supported = hid.supported;
  const connecting = status === 'connecting';
  const act = appStore.getState();

  return (
    <section className="connect">
      <h1>{tr('Connect your Gen 75 keyboard', 'Sambungkan keyboard Gen 75')}</h1>
      <p className="lead">
        {tr(
          'The app reads and changes the keymap and lighting directly over the USB cable. Before anything is changed, the keyboard state is saved as a snapshot ',
          'Aplikasi membaca dan mengubah keymap serta lighting langsung lewat kabel USB. Sebelum mengubah apa pun, keadaan keyboard disimpan sebagai snapshot ',
        )}
        {NATIVE ? tr('on this computer.', 'di komputer ini.') : tr('in this browser.', 'di browser ini.')}
      </p>

      {!supported && (
        <div className="notice bad" role="alert">
          {tr('This browser does not support WebHID. Use a current Chrome or Edge.', 'Browser ini tidak mendukung WebHID. Pakai Chrome atau Edge versi terbaru.')}
        </div>
      )}
      {status === 'disconnected' && (
        <div className="notice" role="status">
          {tr('The keyboard was disconnected. Plug the cable back in, then click Connect.', 'Keyboard terputus. Sambungkan ulang kabelnya, lalu klik Sambungkan.')}
        </div>
      )}
      {status === 'error' && error && (
        <div className="notice bad" role="alert">
          {error}
        </div>
      )}

      <ol className="steps">
        <li>{tr('Connect the keyboard with the USB cable (wired mode).', 'Sambungkan keyboard lewat kabel USB (mode kabel).')}</li>
        <li>{tr('Close VIA tabs and other apps that use the keyboard.', 'Tutup tab VIA dan aplikasi lain yang memakai keyboard.')}</li>
        <li>
          {NATIVE
            ? tr('Click Connect.', 'Klik Sambungkan.')
            : tr('Click Connect, then pick the device in the browser dialog.', 'Klik Sambungkan, lalu pilih perangkat di dialog browser.')}
        </li>
      </ol>

      <div className="row">
        <button type="button" className="btn primary" disabled={!supported || connecting} onClick={() => void act.connectDevice()}>
          {connecting ? tr('Connecting...', 'Menyambung...') : tr('Connect keyboard', 'Sambungkan keyboard')}
        </button>
        <button type="button" className="btn" disabled={connecting} onClick={() => void act.connectMock()}>
          {tr('Try without a keyboard (simulation)', 'Coba tanpa keyboard (simulasi)')}
        </button>
      </div>

      <p className="fine">
        {tr(
          'Save a backup before the first change. Simulation mode uses a pretend keyboard inside this app, so nothing is sent to any device.',
          'Simpan backup sebelum perubahan pertama. Mode simulasi memakai keyboard tiruan di dalam aplikasi, jadi tidak ada yang dikirim ke perangkat.',
        )}
      </p>
    </section>
  );
}
