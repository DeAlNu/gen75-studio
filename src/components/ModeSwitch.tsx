import { useSettings } from '../app/useSettings';
import type { Mode } from '../app/useSettings';
import { tr } from '../i18n';

const modes = (): [Mode, string][] => [
  ['easy', tr('Easy', 'Mudah')],
  ['advanced', 'Advanced'],
];

export function ModeSwitch() {
  const mode = useSettings((s) => s.mode);
  const update = useSettings((s) => s.update);
  return (
    <div className="seg" role="group" aria-label={tr('Interface level', 'Tingkat tampilan')}>
      {modes().map(([id, label]) => (
        <button key={id} type="button" aria-pressed={mode === id} onClick={() => update({ mode: id })}>
          {label}
        </button>
      ))}
    </div>
  );
}
