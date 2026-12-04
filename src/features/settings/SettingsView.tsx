import { useSettings } from '../../app/useSettings';
import type { Theme } from '../../app/useSettings';
import { NATIVE } from '../../platform/env';
import { OfflineCard } from './OfflineCard';
import { LANGUAGES, tr } from '../../i18n';
import { ModeSwitch } from '../../components/ModeSwitch';

const themes = (): [Theme, string][] => [
  ['auto', tr('Auto', 'Otomatis')],
  ['dark', tr('Dark', 'Gelap')],
  ['light', tr('Light', 'Terang')],
];

export function SettingsView() {
  const { lang, theme, mode, macLabels, showCoords, devMode, update } = useSettings();
  const advanced = mode === 'advanced';

  return (
    <section>
      <h2>{tr('Settings', 'Setelan')}</h2>
      <div className="card">
        <div className="row">
          <span>{tr('Interface', 'Tampilan')}</span>
          <ModeSwitch />
          <span className="fine">
            {advanced
              ? tr('Manual controls, raw values and comparison are shown.', 'Kontrol manual, nilai mentah, dan perbandingan ditampilkan.')
              : tr('Themes, templates and plain choices. Switch to Advanced for manual controls.', 'Tema, template, dan pilihan sederhana. Pindah ke Advanced untuk kontrol manual.')}
          </span>
        </div>
        <div className="row">
          <span>{tr('Language', 'Bahasa')}</span>
          <div className="seg" role="group" aria-label={tr('Language', 'Bahasa')}>
            {LANGUAGES.map(([id, label]) => (
              <button key={id} type="button" lang={id} aria-pressed={lang === id} onClick={() => update({ lang: id })}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <span>{tr('Theme', 'Tema')}</span>
          <div className="seg" role="group" aria-label={tr('Theme', 'Tema')}>
            {themes().map(([id, label]) => (
              <button key={id} type="button" aria-pressed={theme === id} onClick={() => update({ theme: id })}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <label className="chk">
            <input type="checkbox" checked={macLabels} onChange={(e) => update({ macLabels: e.target.checked })} />{' '}
            {tr('Mac labels (Win becomes Cmd, Alt becomes Opt)', 'Label Mac (Win menjadi Cmd, Alt menjadi Opt)')}
          </label>
        </div>
        {advanced && (
          <>
            <div className="row">
              <label className="chk">
                <input type="checkbox" checked={showCoords} onChange={(e) => update({ showCoords: e.target.checked })} />{' '}
                {tr('Show matrix coordinates on keys', 'Tampilkan koordinat matriks pada tombol')}
              </label>
            </div>
            <div className="row">
              <label className="chk">
                <input type="checkbox" checked={devMode} onChange={(e) => update({ devMode: e.target.checked })} />{' '}
                {tr('Developer mode (show keycode hex values)', 'Mode pengembang (tampilkan nilai hex keycode)')}
              </label>
            </div>
          </>
        )}
        <div className="row">
          <label className="chk">
            <input type="checkbox" checked disabled /> {tr('Block dangerous commands (always on)', 'Kunci perintah berbahaya (selalu aktif)')}
          </label>
        </div>
      </div>
      {!NATIVE && <OfflineCard />}
    </section>
  );
}
