import { useMemo, useState } from 'react';
import { easyCategories, paletteCategories, parseKeycodeInput } from '../../core/keycodes';
import type { KeycodeContext, PaletteItem } from '../../core/keycodes';
import { macLabel } from '../../components/labels';
import { tr } from '../../i18n';

interface Props {
  ctx: KeycodeContext;
  layerCount: number;
  macroCount: number;
  disabled: boolean;
  mac: boolean;
  /** Plain categories with shortcuts, and no field for typing a keycode by hand. */
  easy: boolean;
  onPick: (code: number) => void;
}

export function KeycodePalette({ ctx, layerCount, macroCount, disabled, mac, easy, onPick }: Props) {
  const categories = useMemo(() => (easy ? easyCategories : paletteCategories)(ctx, layerCount, macroCount), [easy, ctx, layerCount, macroCount]);
  const [active, setActive] = useState('basic');
  const [query, setQuery] = useState('');
  const [anyText, setAnyText] = useState('');
  const [anyError, setAnyError] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  // the other mode has other category ids, so fall back to the first one
  const category = categories.find((c) => c.id === active) ?? categories[0];
  const items: PaletteItem[] = q
    ? categories.flatMap((c) => c.items).filter((i) => i.label.toLowerCase().includes(q) || i.title.toLowerCase().includes(q)).slice(0, 80)
    : (category?.items ?? []);

  const submitAny = (e: React.FormEvent): void => {
    e.preventDefault();
    const r = parseKeycodeInput(anyText, ctx, layerCount);
    if (!r.ok) {
      setAnyError(r.error);
      return;
    }
    setAnyError(null);
    onPick(r.code);
  };

  return (
    <div className="card palette">
      <div className="palette-head">
        <div className="tabs" role="tablist" aria-label={easy ? tr('What the key should do', 'Fungsi tombol') : tr('Keycode categories', 'Kategori keycode')}>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={!q && c.id === category?.id}
              className="tab"
              onClick={() => {
                setActive(c.id);
                setQuery('');
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
        <input
          className="input search"
          type="search"
          placeholder={easy ? tr('Search', 'Cari') : tr('Search keycodes', 'Cari keycode')}
          aria-label={easy ? tr('Search', 'Cari') : tr('Search keycodes', 'Cari keycode')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="grid">
        {items.map((i) => (
          <button
            key={`${i.code}-${i.label}`}
            type="button"
            className={`kc${i.verified ? '' : ' unv'}`}
            disabled={disabled}
            title={i.verified ? i.title : `${i.title} (${tr('not verified on the device', 'belum diverifikasi pada perangkat')})`}
            onClick={() => onPick(i.code)}
          >
            {macLabel(i.label, mac)}
          </button>
        ))}
        {items.length === 0 && <p className="fine">{tr('No keycode matches.', 'Tidak ada keycode yang cocok.')}</p>}
      </div>

      {!easy && (
        <form className="any" onSubmit={submitAny}>
          <label htmlFor="any-code">{tr('Any keycode', 'Keycode bebas')}</label>
          <input
            id="any-code"
            className="input"
            placeholder="0x7E01, KC_A, MO(1), LT(1,KC_A)"
            value={anyText}
            onChange={(e) => setAnyText(e.target.value)}
            disabled={disabled}
          />
          <button type="submit" className="btn" disabled={disabled}>
            {tr('Assign', 'Pasang')}
          </button>
          {anyError && (
            <span className="error" role="alert">
              {anyError}
            </span>
          )}
        </form>
      )}
    </div>
  );
}
