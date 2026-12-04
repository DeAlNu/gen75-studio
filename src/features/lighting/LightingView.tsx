import type { CSSProperties } from 'react';
import { useSettings } from '../../app/useSettings';
import { ColorPicker } from '../../components/ColorPicker';
import { KeyboardCanvas } from '../../components/KeyboardCanvas';
import { hexToHs, hsToHex } from '../../core/color';
import { controlsOf, isVisible } from '../../core/definition/menus';
import type { MenuControl, MenuNode } from '../../core/definition/types';
import type { Hs } from '../../core/presets/colors';
import { effectChoices, effectGroups, LIGHT, LIGHTING_THEMES, picksOwnColors, themeActive, themeWrites } from '../../core/presets/lighting';
import type { EffectChoice, LightingTheme } from '../../core/presets/lighting';
import type { LightingValues } from '../../core/session';
import { appStore, definition, useApp } from '../../state/app';
import { tr } from '../../i18n';

const controls = controlsOf(definition.menus);
const control = (id: string): MenuControl | undefined => controls.find((c) => c.ref.id === id);
const brightnessControl = control(LIGHT.brightness);
const speedControl = control(LIGHT.speed);
const colorControl = control(LIGHT.color);
const maxBrightness = brightnessControl?.kind === 'range' ? brightnessControl.max : 255;
const maxSpeed = speedControl?.kind === 'range' ? speedControl.max : 255;

const valueOf = (values: LightingValues, id: string): number => {
  const v = values[id];
  return Array.isArray(v) ? (v[0] ?? 0) : (v ?? 0);
};

const colorOf = (values: LightingValues): Hs => {
  const v = values[LIGHT.color];
  return Array.isArray(v) ? [v[0] ?? 0, v[1] ?? 0] : [0, 255];
};

const set = (id: string, value: number | number[]): void => appStore.getState().setLightingValue(id, value);

const solidEffect = (choices: EffectChoice[]): number | undefined => choices.find((e) => e.key === 'solid_color')?.value;

/** Writes a color and makes sure it can be seen: a switched off or dark keyboard comes back on. */
function pickColor(hs: Hs, values: LightingValues, choices: EffectChoice[]): void {
  const effect = choices.find((e) => e.value === valueOf(values, LIGHT.effect));
  const solid = solidEffect(choices);
  if (effect?.key === 'none' && solid !== undefined) set(LIGHT.effect, solid);
  if (valueOf(values, LIGHT.brightness) === 0) set(LIGHT.brightness, Math.round(maxBrightness * 0.75));
  set(LIGHT.color, hs);
}

function Control({ c, values, disabled }: { c: MenuControl; values: LightingValues; disabled: boolean }) {
  const id = `ctl-${c.ref.id}`;
  const v = values[c.ref.id];

  switch (c.kind) {
    case 'range': {
      const n = typeof v === 'number' ? v : c.min;
      return (
        <div className="ctl">
          <label htmlFor={id}>{c.label}</label>
          <input id={id} type="range" min={c.min} max={c.max} value={n} disabled={disabled} onChange={(e) => set(c.ref.id, Number(e.target.value))} />
          <span className="val">
            {n} / {c.max}
          </span>
        </div>
      );
    }
    case 'dropdown': {
      const n = typeof v === 'number' ? v : (c.options[0]?.value ?? 0);
      return (
        <div className="ctl">
          <label htmlFor={id}>{c.label}</label>
          <select id={id} value={n} disabled={disabled} onChange={(e) => set(c.ref.id, Number(e.target.value))}>
            {c.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <span className="val">id {n}</span>
        </div>
      );
    }
    case 'color': {
      const [h, s] = Array.isArray(v) ? v : [0, 0];
      return (
        <div className="ctl">
          <label htmlFor={id}>{c.label}</label>
          <input id={id} type="color" value={hsToHex(h ?? 0, s ?? 0)} disabled={disabled} onChange={(e) => set(c.ref.id, hexToHs(e.target.value))} />
          <span className="val">
            H {h}, S {s}
          </span>
        </div>
      );
    }
    case 'toggle':
      return (
        <div className="ctl">
          <label htmlFor={id}>{c.label}</label>
          <input id={id} type="checkbox" checked={v === 1} disabled={disabled} onChange={(e) => set(c.ref.id, e.target.checked ? 1 : 0)} />
          <span className="val">{v === 1 ? tr('on', 'aktif') : tr('off', 'mati')}</span>
        </div>
      );
  }
}

function MenuNodeView({ node, values, disabled }: { node: MenuNode; values: LightingValues; disabled: boolean }) {
  if (!isVisible(node, (id) => valueOf(values, id))) return null;
  if (node.kind === 'group') {
    return (
      <fieldset>
        <legend>{node.label}</legend>
        {node.items.map((n, i) => (
          <MenuNodeView key={i} node={n} values={values} disabled={disabled} />
        ))}
      </fieldset>
    );
  }
  return <Control c={node} values={values} disabled={disabled} />;
}

function Themes({ values, disabled }: { values: LightingValues; disabled: boolean }) {
  const apply = (t: LightingTheme): void => {
    for (const [id, value] of themeWrites(t, controls, values) ?? []) appStore.getState().setLightingValue(id, value);
  };
  return (
    <div className="card">
      <h3>{tr('Themes', 'Tema lampu')}</h3>
      <div className="tiles">
        {LIGHTING_THEMES.map((t) =>
          themeWrites(t, controls, values) === null ? null : (
            <button key={t.id} type="button" className="tile" aria-pressed={themeActive(t, controls, values)} disabled={disabled} onClick={() => apply(t)}>
              <span className="board-strip" style={{ background: `linear-gradient(90deg, ${t.tile.join(', ')})` }} aria-hidden="true" />
              <span>{t.name}</span>
            </button>
          ),
        )}
      </div>
    </div>
  );
}

function Level({ id, label, value, max, low, high, disabled }: { id: string; label: string; value: number; max: number; low: string; high: string; disabled: boolean }) {
  return (
    <label className="slide">
      <span>{label}</span>
      <span className="ends">
        <small>{low}</small>
        <input type="range" min={0} max={max} value={value} disabled={disabled} onChange={(e) => set(id, Number(e.target.value))} />
        <small>{high}</small>
      </span>
      <span className="val">{Math.round((value / max) * 100)}%</span>
    </label>
  );
}

/** Plain sliders and named effects, in place of the raw controls. */
function EasyControls({ values, choices, disabled }: { values: LightingValues; choices: EffectChoice[]; disabled: boolean }) {
  const current = valueOf(values, LIGHT.effect);
  const group = choices.find((e) => e.value === current)?.group;
  return (
    <>
      <div className="card">
        <h3>{tr('Brightness and speed', 'Kecerahan dan kecepatan')}</h3>
        {brightnessControl && (
          <Level
            id={LIGHT.brightness}
            label={tr('Brightness', 'Kecerahan')}
            value={valueOf(values, LIGHT.brightness)}
            max={maxBrightness}
            low={tr('Dim', 'Redup')}
            high={tr('Bright', 'Terang')}
            disabled={disabled}
          />
        )}
        {speedControl && group !== 'still' && group !== 'off' && (
          <Level
            id={LIGHT.speed}
            label={tr('Speed', 'Kecepatan')}
            value={valueOf(values, LIGHT.speed)}
            max={maxSpeed}
            low={tr('Slow', 'Pelan')}
            high={tr('Fast', 'Cepat')}
            disabled={disabled}
          />
        )}
      </div>
      <div className="card">
        <h3>{tr('All effects', 'Semua efek')}</h3>
        {effectGroups().map(([id, title]) => {
          const items = choices.filter((e) => e.group === id);
          if (items.length === 0) return null;
          return (
            <div className="effects" key={id} role="group" aria-label={title}>
              <span className="fine">{title}</span>
              <span>
                {items.map((e) => (
                  <button key={e.value} type="button" className="btn" aria-pressed={e.value === current} disabled={disabled} onClick={() => set(LIGHT.effect, e.value)}>
                    {e.name}
                  </button>
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function LightingView() {
  const lighting = useApp((s) => s.lighting);
  const writable = useApp((s) => s.writable);
  const advanced = useSettings((s) => s.mode) === 'advanced';
  const keys = definition.keys;

  if (!lighting) {
    return (
      <section>
        <h2>Lighting</h2>
        <div className="notice" role="status">
          {tr(
            'Lighting is not available on this device. See the warning at the top for the reason.',
            'Lighting tidak tersedia pada perangkat ini. Lihat peringatan di bagian atas untuk alasannya.',
          )}
        </div>
      </section>
    );
  }

  const choices = effectChoices(controls);
  const effectValue = valueOf(lighting, LIGHT.effect);
  const effect = choices.find((e) => e.value === effectValue);
  const effectKey = effect?.key ?? '';
  const hs = colorOf(lighting);
  const previewStyle = {
    '--h': Math.round((hs[0] / 255) * 360),
    '--s': Math.round((hs[1] / 255) * 100),
    '--b': valueOf(lighting, LIGHT.brightness) / maxBrightness,
  } as CSSProperties;
  const mode = effectKey === 'none' ? 'off' : /^(cycle|rainbow|hue)/.test(effectKey) ? 'cyc' : effectKey === 'breathing' ? 'brt' : '';
  const colorUsed = !colorControl || isVisible(colorControl, (id) => valueOf(lighting, id));
  const ownColors = effectKey !== 'none' && (!colorUsed || picksOwnColors(effectKey));
  const solid = solidEffect(choices);

  return (
    <section>
      <h2>Lighting</h2>
      <p className="hint">
        {advanced
          ? tr(
              'The manual controls below are built from the device definition. Changes are sent to the keyboard while you drag and saved to its memory after a short pause. The preview is simplified and does not imitate every effect.',
              'Kontrol manual di bawah dibangun dari definisi perangkat. Perubahan dikirim ke keyboard saat digeser dan disimpan ke memori keyboard setelah berhenti sebentar. Pratinjau disederhanakan dan tidak meniru semua efek.',
            )
          : tr(
              'Pick a theme, or choose your own color. The keyboard changes right away and remembers it. The picture here is only a rough preview.',
              'Pilih tema, atau tentukan warna sendiri. Keyboard langsung berubah dan mengingatnya. Gambar di sini hanya pratinjau kasar.',
            )}
      </p>
      <div className="card pv-card">
        <KeyboardCanvas keys={keys} width={definition.width} height={definition.height} label={tr('Light preview', 'Pratinjau lampu')} className={`pv ${mode}`} style={previewStyle} />
        {effect && (
          <div className="fine">
            {tr('Effect now', 'Efek sekarang')}: {effect.name}
          </div>
        )}
      </div>
      {!writable && (
        <div className="notice" role="status">
          {tr('Read only mode: lighting settings are disabled.', 'Mode baca saja: pengaturan lighting dinonaktifkan.')}
        </div>
      )}

      <Themes values={lighting} disabled={!writable} />

      {colorControl && (
        <div className="card">
          <h3>{tr('Color', 'Warna')}</h3>
          {ownColors && solid !== undefined && (
            <div className="banner">
              <span>{tr('This effect makes its own colors, so your color barely shows.', 'Efek ini membuat warnanya sendiri, jadi warna pilihan hampir tidak terlihat.')}</span>
              <button type="button" className="btn" disabled={!writable} onClick={() => set(LIGHT.effect, solid)}>
                {tr('Use one color', 'Pakai satu warna')}
              </button>
            </div>
          )}
          <ColorPicker value={hs} disabled={!writable} advanced={advanced} onChange={(next) => pickColor(next, lighting, choices)} />
        </div>
      )}

      {advanced ? (
        definition.menus.map((m, i) => <MenuNodeView key={i} node={m} values={lighting} disabled={!writable} />)
      ) : (
        <EasyControls values={lighting} choices={choices} disabled={!writable} />
      )}
    </section>
  );
}
