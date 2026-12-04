import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { hexToHs, hsToHex } from '../core/color';
import { colorName, COLOR_PRESETS, presetOf } from '../core/presets/colors';
import type { Hs } from '../core/presets/colors';
import { tr } from '../i18n';

type EyeDropperCtor = new () => { open(): Promise<{ sRGBHex: string }> };
const eyeDropper = (): EyeDropperCtor | undefined => (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;

/** Below this saturation a change of hue is hardly visible. */
const PALE = 40;

interface Props {
  value: Hs;
  disabled: boolean;
  /** Adds the exact numbers and the hex code. */
  advanced: boolean;
  onChange: (hs: Hs) => void;
}

export function ColorPicker({ value, disabled, advanced, onChange }: Props) {
  const [h, s] = value;
  const hex = hsToHex(h, s);
  const [hexText, setHexText] = useState(hex);
  const [pickFailed, setPickFailed] = useState(false);
  const Dropper = eyeDropper();

  // follows the keyboard value unless the user is in the middle of typing another one
  useEffect(() => {
    setHexText((text) => {
      const full = /^#?[0-9a-f]{6}$/i.exec(text) ? (text.startsWith('#') ? text : `#${text}`) : null;
      if (!full) return hex;
      const [th, ts] = hexToHs(full);
      return th === h && ts === s ? text : hex;
    });
  }, [hex, h, s]);

  const typeHex = (text: string): void => {
    setHexText(text);
    const m = /^#?([0-9a-f]{6})$/i.exec(text.trim());
    if (m) onChange(hexToHs(`#${m[1]}`));
  };

  const pickFromScreen = async (): Promise<void> => {
    if (!Dropper) return;
    setPickFailed(false);
    try {
      onChange(hexToHs((await new Dropper().open()).sRGBHex));
    } catch (e) {
      // AbortError is the user closing the picker; anything else means it cannot run here
      if (!(e instanceof Error && e.name === 'AbortError')) setPickFailed(true);
    }
  };

  return (
    <div className="picker">
      <div className="swatches" role="group" aria-label={tr('Ready colors', 'Warna siap pakai')}>
        {COLOR_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="swatch"
            style={{ background: hsToHex(...p.hs) }}
            title={p.name}
            aria-label={p.name}
            aria-pressed={presetOf(value)?.id === p.id}
            disabled={disabled}
            onClick={() => onChange([...p.hs])}
          />
        ))}
      </div>

      <div className="current">
        <span className="chip" style={{ background: hex }} aria-hidden="true" />
        <span>{colorName(value)}</span>
        {Dropper && (
          <button type="button" className="btn" disabled={disabled} onClick={() => void pickFromScreen()}>
            {tr('Pick from the screen', 'Ambil warna dari layar')}
          </button>
        )}
        {pickFailed && (
          <span className="error" role="alert">
            {tr('Picking from the screen does not work here.', 'Mengambil warna dari layar tidak bisa di sini.')}
          </span>
        )}
      </div>

      <label className="slide">
        <span>{tr('Rainbow', 'Pelangi')}</span>
        <input
          type="range"
          className="hue"
          min={0}
          max={255}
          value={h}
          disabled={disabled}
          onChange={(e) => onChange([Number(e.target.value), s < PALE ? 255 : s])}
        />
      </label>
      <label className="slide">
        <span>{tr('Pale to vivid', 'Pucat ke pekat')}</span>
        <input
          type="range"
          className="sat"
          min={0}
          max={255}
          value={s}
          style={{ '--full': hsToHex(h, 255) } as CSSProperties}
          disabled={disabled}
          onChange={(e) => onChange([h, Number(e.target.value)])}
        />
      </label>

      {advanced && (
        <div className="row">
          <label className="fld">
            {tr('Hex code', 'Kode hex')}
            <input className="input hex" value={hexText} maxLength={7} spellCheck={false} disabled={disabled} onChange={(e) => typeHex(e.target.value)} />
          </label>
          <span className="val">
            H {h}, S {s}
          </span>
        </div>
      )}
    </div>
  );
}
