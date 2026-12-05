import { useEffect, useMemo, useRef, useState } from 'react';
import { useSettings } from '../../app/useSettings';
import { KeyboardCanvas } from '../../components/KeyboardCanvas';
import { macLabel } from '../../components/labels';
import { defaultChoices, visibleKeys } from '../../core/definition/layout';
import { hidFromEventCode } from '../../core/hid-codes';
import { describeKeycode } from '../../core/keycodes';
import { appStore, definition, useApp } from '../../state/app';
import { keycodeContext } from '../../state/store';
import { tr } from '../../i18n';
import { guardKeys } from './keyGuard';
import { startMatrixPoll } from './matrixPoll';

const keys = visibleKeys(definition, defaultChoices(definition));
const cols = definition.matrix.cols;
const winLock = definition.customKeycodes.findIndex((c) => c.name === 'WLO');
const WIN_KEY = 0xe3;

type Mode = 'device' | 'browser' | 'idle';

const sameSet = (a: ReadonlySet<string>, b: ReadonlySet<string>): boolean => a.size === b.size && [...a].every((x) => b.has(x));

export function TesterView() {
  const keymap = useApp((s) => s.keymap);
  const layer0 = keymap[0];
  const customBase = useApp((s) => s.customBase);
  const mac = useSettings((s) => s.macLabels);
  const [running, setRunning] = useState(true);
  const [mode, setMode] = useState<Mode>('idle');
  const [error, setError] = useState<string | null>(null);
  const [front, setFront] = useState(() => document.hasFocus());
  const [now, setNow] = useState<ReadonlySet<string>>(new Set());
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const nowRef = useRef<ReadonlySet<string>>(now);
  nowRef.current = now;

  const ctx = useMemo(() => keycodeContext(definition, customBase), [customBase]);
  const codeAt = (row: number, col: number): number => layer0?.[row * cols + col] ?? 0;
  // true when a layer puts the board's Windows lock on the Windows key
  const winKey = keys.find((k) => codeAt(k.row, k.col) === WIN_KEY);
  const lockOnWin = winKey !== undefined && keymap.some((layer) => layer[winKey.row * cols + winKey.col] === customBase + winLock);

  const press = (pressed: ReadonlySet<string>): void => {
    if (!sameSet(pressed, nowRef.current)) setNow(pressed);
    if (pressed.size > 0) {
      setSeen((prev) => {
        if ([...pressed].every((k) => prev.has(k))) return prev;
        const next = new Set(prev);
        pressed.forEach((k) => next.add(k));
        return next;
      });
    }
  };

  // main source: the matrix state from the device
  useEffect(() => {
    if (!running || mode === 'browser') return;
    return startMatrixPoll({
      read: () => appStore.getState().readMatrix(),
      onPressed: (pressed) => {
        setMode('device');
        setError(null);
        press(pressed);
      },
      onUnsupported: () => setMode('browser'),
      onTrouble: (message) => {
        setMode('idle');
        setError(message);
      },
    });
  }, [running, mode === 'browser']);

  // keys must not act on the page while testing; without the matrix state they are also the source
  useEffect(() => {
    if (!running) return;
    // a focused button would otherwise keep its outline although keys no longer reach it
    (document.activeElement as HTMLElement | null)?.blur();
    const browser = mode === 'browser';
    const held = new Set<string>();
    const sync = (): void => {
      const hids = new Set([...held].map((c) => hidFromEventCode(c)).filter((v): v is number => v !== null));
      const pressed = new Set<string>();
      for (const k of keys) if (hids.has(codeAt(k.row, k.col))) pressed.add(`${k.row},${k.col}`);
      press(pressed);
    };
    const release = guardKeys(window, {
      onHoldEscape: () => setRunning(false),
      onKey: (e) => {
        if (!browser || e.type === 'keypress' || hidFromEventCode(e.code) === null) return;
        if (e.type === 'keydown') held.add(e.code);
        else held.delete(e.code);
        sync();
      },
    });
    const clear = (): void => {
      held.clear();
      if (browser) sync();
    };
    window.addEventListener('blur', clear);
    return () => {
      release();
      window.removeEventListener('blur', clear);
    };
  }, [running, mode === 'browser']);

  useEffect(() => {
    if (running) return;
    setNow(new Set());
    setError(null);
  }, [running]);

  useEffect(() => {
    const update = (): void => setFront(document.hasFocus());
    window.addEventListener('focus', update);
    window.addEventListener('blur', update);
    update();
    return () => {
      window.removeEventListener('focus', update);
      window.removeEventListener('blur', update);
    };
  }, []);

  const tested = keys.filter((k) => seen.has(`${k.row},${k.col}`)).length;
  const modeText =
    mode === 'device'
      ? tr('Reading the matrix state from the keyboard.', 'Membaca keadaan matriks langsung dari keyboard.')
      : mode === 'browser'
        ? tr(
            'The firmware does not support reading the matrix. Using browser key events: Fn and the knob are not detected.',
            'Firmware tidak mendukung pembacaan matriks. Memakai event keyboard browser: Fn dan knob tidak terdeteksi.',
          )
        : running
          ? tr('Waiting for data from the keyboard...', 'Menunggu data dari keyboard...')
          : tr('Paused.', 'Dijeda.');

  return (
    <section>
      <h2>Tester</h2>
      <p className="hint">
        {tr(
          'Press keys on the keyboard to see them light up. Keys pressed before stay colored, so the untested ones stand out. Positions come from the matrix, so a key with any keycode is seen, including Fn and the knob.',
          'Tekan tombol di keyboard untuk melihatnya menyala. Tombol yang pernah ditekan tetap berwarna agar kelihatan mana yang belum teruji. Posisi dibaca dari matriks, jadi tombol dengan keycode apa pun ikut terbaca, termasuk Fn dan knob.',
        )}
      </p>
      <p className="hint">
        {tr(
          'While the test runs, keys do nothing else in this app. To stop, click Pause or hold Esc. System shortcuts and Fn functions still work.',
          'Selama tes berjalan, ketikan tidak memengaruhi aplikasi ini. Untuk berhenti, klik Jeda atau tahan Esc. Pintasan sistem dan fungsi Fn tetap bekerja.',
        )}
        {lockOnWin &&
          ` ${tr(
            'Press Fn+Win first so the Windows key does not open the Start menu, and press it again afterwards to unlock.',
            'Tekan Fn+Win dulu agar tombol Windows tidak membuka menu Start, lalu tekan lagi setelah selesai untuk membukanya.',
          )}`}
      </p>
      <div className="row">
        <button type="button" className="btn primary" onClick={() => setRunning((r) => !r)}>
          {running ? tr('Pause', 'Jeda') : tr('Resume', 'Lanjutkan')}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setSeen(new Set());
            setNow(new Set());
          }}
        >
          Reset
        </button>
        <span className="fine">{modeText}</span>
      </div>
      {error && (
        <div className="notice bad" role="alert">
          {tr(`Reading failed: ${error}. Trying again.`, `Pembacaan gagal: ${error}. Mencoba lagi.`)}
        </div>
      )}
      {running && !front && (
        <div className="notice" role="status">
          {tr('This window is not in front, so what you type goes to another program. Click here to bring it back.', 'Jendela ini tidak di depan, jadi ketikan masuk ke program lain. Klik di sini untuk kembali.')}
        </div>
      )}
      <div className="stats">
        <div>
          {tr('Tested', 'Teruji')}{' '}
          <b>
            {tested} / {keys.length}
          </b>
        </div>
      </div>
      <KeyboardCanvas
        keys={keys}
        width={definition.width}
        height={definition.height}
        label={tr('Tester canvas', 'Kanvas tester')}
        legend={(k) => macLabel(describeKeycode(codeAt(k.row, k.col), ctx).label, mac)}
        keyClass={(k) => (now.has(`${k.row},${k.col}`) ? 'now' : seen.has(`${k.row},${k.col}`) ? 'seen' : '')}
      />
    </section>
  );
}
