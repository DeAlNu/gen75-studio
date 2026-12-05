import { useUi } from '../../app/useUi';
import { appStore, definition, useApp } from '../../state/app';
import { tr } from '../../i18n';

const groups = (): { title: string; names: string[] }[] => [
  { title: tr('Connection mode', 'Mode koneksi'), names: ['2.4G', 'BLE1', 'BLE2', 'BLE3', 'USB'] },
  { title: tr('Functions', 'Fungsi'), names: ['BAT', 'WLO', 'SIX_N', 'FN_ALT', 'RTOG'] },
  { title: tr('Dangerous', 'Berbahaya'), names: ['U_EE_CLR'] },
];

const explain = (): Record<string, string> => ({
  '2.4G': tr('Switch to 2.4G dongle mode.', 'Pindah ke mode dongle 2.4G.'),
  BLE1: tr('Switch to Bluetooth slot 1.', 'Pindah ke slot Bluetooth 1.'),
  BLE2: tr('Switch to Bluetooth slot 2.', 'Pindah ke slot Bluetooth 2.'),
  BLE3: tr('Switch to Bluetooth slot 3.', 'Pindah ke slot Bluetooth 3.'),
  USB: tr('Switch to wired USB mode.', 'Pindah ke mode kabel USB.'),
  BAT: tr('Shows the battery level (probably with the keyboard lights).', 'Menampilkan status baterai (kemungkinan lewat lampu keyboard).'),
  WLO: tr('Locks or unlocks the Windows key.', 'Kunci atau buka tombol Windows.'),
  SIX_N: tr('Probably switches between 6KRO and NKRO (guessed from the name and the USB descriptor).', 'Diduga menukar 6KRO dan NKRO (dugaan dari nama dan descriptor USB).'),
  FN_ALT: tr('Probably swaps the F row and the media functions.', 'Diduga menukar baris F dan fungsi media.'),
  RTOG: tr('Turns the lights on or off.', 'Hidupkan atau matikan lampu.'),
  U_EE_CLR: tr(
    'Probably resets the keyboard settings (EEPROM). Do not put it on a key that is easy to hit.',
    'Diduga mereset pengaturan keyboard (EEPROM). Jangan dipasang di tombol yang mudah tertekan.',
  ),
});

export function FunctionsView() {
  const customBase = useApp((s) => s.customBase);
  const writable = useApp((s) => s.writable);

  const assign = (name: string, code: number): void => {
    useUi.getState().setPending({ code, label: name });
    useUi.getState().setTab('keymap');
    appStore.getState().select([]);
  };

  return (
    <section>
      <h2>{tr('Gen 75 functions', 'Fungsi Gen 75')}</h2>
      <p className="hint">
        {tr(
          'The eleven keycodes specific to the Gen 75, taken from the device definition. Each one is explained here and can be put on a key with one click on the keymap canvas.',
          'Sebelas keycode khas Gen 75 dari definisi perangkat. Di sini masing-masing dijelaskan dan bisa dipasang ke tombol dengan satu klik pada kanvas keymap.',
        )}
      </p>
      <div className="notice" role="note">
        {tr(
          'Configuration works over the USB cable only. To change mode (2.4G, BLE, USB), press the key that carries the keycode on the keyboard. The app cannot press it from the screen because the VIA protocol has no command for that.',
          'Konfigurasi hanya lewat kabel USB. Pindah mode (2.4G, BLE, USB) dilakukan dengan menekan tombol yang dipasangi keycode di keyboard. Aplikasi tidak bisa menekannya dari layar karena protokol VIA tidak punya perintah untuk itu.',
        )}
      </div>

      {groups().map((g) => (
        <div className="card" key={g.title}>
          <h3>{g.title}</h3>
          <div className="grid2">
            {g.names.map((name) => {
              const i = definition.customKeycodes.findIndex((c) => c.name === name);
              if (i < 0) return null;
              const danger = name === 'U_EE_CLR';
              return (
                <div className={`fn${danger ? ' danger' : ''}`} key={name}>
                  <b>{name}</b>
                  <span>
                    {explain()[name]} ({tr('definition', 'definisi')}: &quot;{definition.customKeycodes[i]?.title}&quot;)
                  </span>
                  <button type="button" className={`btn${danger ? ' danger-outline' : ''}`} disabled={!writable} onClick={() => assign(name, customBase + i)}>
                    {tr('Assign to a key...', 'Pasang ke tombol...')}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <div className="card">
        <h3>{tr('Device status', 'Status perangkat')}</h3>
        <div className="stats">
          <div>
            {tr('Active mode', 'Mode aktif')} <b>-</b>
          </div>
          <div>
            {tr('Battery', 'Baterai')} <b>-</b>
          </div>
        </div>
        <div className="notice bad" role="note">
          {tr(
            'Not available: the standard VIA protocol has no command that reads the mode or the battery. This can only be built if the firmware provides it (see docs/DESIGN.md, section 9.7).',
            'Belum tersedia: protokol VIA standar tidak punya perintah untuk membaca mode atau baterai. Fitur ini baru bisa dibuat bila firmware menyediakannya (lihat docs/DESIGN.id.md, bagian 9.7).',
          )}
        </div>
      </div>
    </section>
  );
}
