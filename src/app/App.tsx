import { useEffect } from 'react';
import { ConnectScreen } from '../components/ConnectScreen';
import { ProfileSwitcher } from '../components/ProfileSwitcher';
import { PwaBanner } from '../components/PwaBanner';
import { NATIVE } from '../platform/env';
import { hid } from '../platform/hid';
import { BackupView } from '../features/backup/BackupView';
import { FunctionsView } from '../features/functions/FunctionsView';
import { KeymapView } from '../features/keymap/KeymapView';
import { LightingView } from '../features/lighting/LightingView';
import { MacroView } from '../features/macros/MacroView';
import { CompareView } from '../features/profiles/CompareView';
import { ProfilesView } from '../features/profiles/ProfilesView';
import { SettingsView } from '../features/settings/SettingsView';
import { TesterView } from '../features/tester/TesterView';
import { pwaStore, usePwa } from '../pwa/status';
import { appStore, definition, useApp } from '../state/app';
import { ConfirmHost } from './confirm';
import { useUi } from './useUi';
import type { Tab } from './useUi';
import { applyTheme, useSettings } from './useSettings';
import { tr } from '../i18n';
import { ModeSwitch } from '../components/ModeSwitch';

const tabs = (): { id: Tab; label: string }[] => [
  { id: 'keymap', label: 'Keymap' },
  { id: 'lighting', label: 'Lighting' },
  { id: 'functions', label: tr('Gen 75 functions', 'Fungsi Gen 75') },
  { id: 'macros', label: tr('Macros', 'Makro') },
  { id: 'tester', label: 'Tester' },
  { id: 'profiles', label: tr('Profiles', 'Profil') },
  { id: 'compare', label: tr('Compare', 'Bandingkan') },
  { id: 'backup', label: 'Backup' },
  { id: 'settings', label: tr('Settings', 'Setelan') },
];

/** Sections only shown in advanced mode. */
const ADVANCED_TABS: readonly Tab[] = ['compare'];

/** Sections that open without a keyboard: settings, saved profiles and comparison. */
const OFFLINE_TABS: readonly Tab[] = ['settings', 'profiles', 'compare'];

const statusText = () =>
  ({
    idle: tr('not connected', 'belum terhubung'),
    connecting: tr('connecting', 'menyambung'),
    ready: tr('connected', 'terhubung'),
    error: tr('connection failed', 'gagal menyambung'),
    disconnected: tr('disconnected', 'terputus'),
  }) as const;

function viewFor(tab: Tab) {
  switch (tab) {
    case 'keymap':
      return <KeymapView />;
    case 'lighting':
      return <LightingView />;
    case 'functions':
      return <FunctionsView />;
    case 'macros':
      return <MacroView />;
    case 'tester':
      return <TesterView />;
    case 'profiles':
      return <ProfilesView />;
    case 'compare':
      return <CompareView />;
    case 'backup':
      return <BackupView />;
    case 'settings':
      return <SettingsView />;
  }
}

export default function App() {
  const status = useApp((s) => s.status);
  const deviceLabel = useApp((s) => s.deviceLabel);
  const protocolVersion = useApp((s) => s.protocolVersion);
  const simulated = useApp((s) => s.simulated);
  const writable = useApp((s) => s.writable);
  const warnings = useApp((s) => s.warnings);
  const toast = useApp((s) => s.toast);
  const busy = useApp((s) => s.busy);
  const canUndo = useApp((s) => s.past.length > 0);
  const canRedo = useApp((s) => s.future.length > 0);
  const theme = useSettings((s) => s.theme);
  const lang = useSettings((s) => s.lang);
  const mode = useSettings((s) => s.mode);
  const picked = useUi((s) => s.tab);
  // a section left open in advanced mode has no place in easy mode
  const tab = mode === 'easy' && ADVANCED_TABS.includes(picked) ? 'profiles' : picked;
  const online = usePwa((s) => s.online);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    void appStore.getState().loadStored();
  }, []);

  useEffect(
    () =>
      pwaStore.subscribe((s, prev) => {
        if (prev.offline === 'installing' && s.offline === 'ready') appStore.setState({ toast: tr('The app is ready to use without internet.', 'Aplikasi siap dipakai tanpa internet.') });
      }),
    [],
  );

  useEffect(() => {
    if (!hid.supported) return;
    const connect = (): void => void appStore.getState().tryAutoConnect();
    connect();
    return hid.watch(definition, connect);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => appStore.getState().clearToast(), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    // a new section starts at its top, so a banner there is not missed
    window.scrollTo(0, 0);
    if (tab !== 'lighting') void appStore.getState().flushLighting();
  }, [tab]);

  useEffect(() => {
    if (status !== 'ready') useUi.getState().resetDeviceState();
  }, [status]);

  useEffect(() => {
    const flush = (): void => void appStore.getState().flushLighting();
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  const ready = status === 'ready';
  const act = appStore.getState();
  const view = OFFLINE_TABS.includes(tab) || ready ? viewFor(tab) : <ConnectScreen />;

  return (
    // a new key redraws everything below in the chosen language
    <div className="app" key={lang}>
      <header className="top">
        <span className="brand">
          Gen75 <b>Studio</b>
        </span>
        <span className={`pill${ready ? ' on' : ''}`}>
          <span className="dot" aria-hidden="true" />
          {ready ? `${deviceLabel} · ${tr('protocol', 'protokol')} ${protocolVersion}` : statusText()[status]}
        </span>
        {!online && !NATIVE && <span className="pill warn">offline</span>}
        {ready && simulated && <span className="pill warn">{tr('SIMULATION', 'SIMULASI')}</span>}
        {ready && !writable && <span className="pill warn">{tr('READ ONLY', 'BACA SAJA')}</span>}
        <span className="sp" />
        <ModeSwitch />
        {ready && (
          <>
            <ProfileSwitcher />
            <button type="button" className="btn" disabled={!canUndo || busy || !writable} onClick={() => void act.undo()} title={tr('Undo (Ctrl+Z)', 'Urungkan (Ctrl+Z)')}>
              Undo
            </button>
            <button type="button" className="btn" disabled={!canRedo || busy || !writable} onClick={() => void act.redo()} title={tr('Redo (Ctrl+Y)', 'Ulangi (Ctrl+Y)')}>
              Redo
            </button>
            <button type="button" className="btn" onClick={() => void act.disconnect()}>
              {tr('Disconnect', 'Putuskan')}
            </button>
          </>
        )}
      </header>

      <div className="main">
        <nav aria-label={tr('App sections', 'Bagian aplikasi')}>
          {tabs()
            .filter((t) => mode === 'advanced' || !ADVANCED_TABS.includes(t.id))
            .map((t) => (
              <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => useUi.getState().setTab(t.id)}>
                {t.label}
              </button>
            ))}
        </nav>

        <main>
          <PwaBanner />
          {ready && warnings.length > 0 && (
            <div className="notice" role="status">
              {warnings.map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>
          )}
          {view}
        </main>
      </div>

      <div className={`toast${toast ? ' on' : ''}`} role="status">
        {toast}
      </div>
      <ConfirmHost />
    </div>
  );
}
