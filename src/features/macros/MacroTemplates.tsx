import { useState } from 'react';
import { MACRO_TEMPLATES, templateGroups, untypeable } from '../../core/presets/macros';
import type { MacroTemplate } from '../../core/presets/macros';
import type { MacroAction } from '../../core/macros';
import { tr } from '../../i18n';

/** Fills a macro slot from a ready recipe, asking for the few things it needs. */
export function MacroTemplates({ slot, disabled, onUse }: { slot: number; disabled: boolean; onUse: (actions: MacroAction[]) => void }) {
  const [open, setOpen] = useState<MacroTemplate | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});

  const choose = (t: MacroTemplate): void => {
    if (t.fields.length === 0) {
      setOpen(null);
      onUse(t.build({}));
      return;
    }
    setValues({});
    setOpen(t);
  };

  const missing = open?.fields.some((f) => !values[f.key]?.trim()) ?? false;
  const bad = open ? untypeable(Object.values(values).join('')) : [];

  const submit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!open || missing || bad.length > 0) return;
    onUse(open.build(values));
    setOpen(null);
  };

  return (
    <div className="templates">
      <h3>{tr('Start from a template', 'Mulai dari template')}</h3>
      {templateGroups().map(([group, title]) => (
        <div className="effects" key={group} role="group" aria-label={title}>
          <span className="fine">{title}</span>
          <span>
            {MACRO_TEMPLATES.filter((t) => t.group === group).map((t) => (
              <button key={t.id} type="button" className="btn" aria-pressed={open?.id === t.id} disabled={disabled} onClick={() => choose(t)}>
                {t.name}
              </button>
            ))}
          </span>
        </div>
      ))}

      {open && (
        <form className="template-form" onSubmit={submit}>
          {open.fields.map((f) => (
            <label className="fld" key={f.key}>
              {f.label}
              {f.multiline ? (
                <textarea className="input" rows={3} placeholder={f.placeholder} value={values[f.key] ?? ''} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} autoFocus />
              ) : (
                <input className="input" placeholder={f.placeholder} value={values[f.key] ?? ''} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} autoFocus />
              )}
            </label>
          ))}
          {bad.length > 0 && (
            <div className="error" role="alert">
              {tr('A macro cannot type these characters:', 'Makro tidak bisa mengetik karakter ini:')} {bad.join(' ')}
            </div>
          )}
          {open.group === 'type' && (
            <div className="fine">
              {tr(
                'Do not store passwords here: anyone holding the keyboard can read its macros.',
                'Jangan menyimpan kata sandi di sini: siapa pun yang memegang keyboard bisa membaca makronya.',
              )}
            </div>
          )}
          <div className="row">
            <button type="submit" className="btn primary" disabled={disabled || missing || bad.length > 0}>
              {tr(`Put into M${slot}`, `Isi ke M${slot}`)}
            </button>
            <button type="button" className="btn" onClick={() => setOpen(null)}>
              {tr('Cancel', 'Batal')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
