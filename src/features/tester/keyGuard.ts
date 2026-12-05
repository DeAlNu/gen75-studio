/** How long Esc has to be held to pause the test without the mouse. */
export const ESCAPE_HOLD_MS = 1500;

export interface KeyGuardOptions {
  onKey?: (e: KeyboardEvent) => void;
  onHoldEscape: () => void;
}

/**
 * While a test runs the keys belong to the test, so nothing in the page may react to them:
 * no focus moves, no button clicks, no scrolling, no reload. Keys the system takes for itself
 * (Windows, Alt+Tab, volume and the like) never pass through the page and cannot be held back.
 */
export function guardKeys(target: EventTarget, { onKey, onHoldEscape }: KeyGuardOptions): () => void {
  let hold: ReturnType<typeof setTimeout> | undefined;

  const release = (): void => {
    if (hold) clearTimeout(hold);
    hold = undefined;
  };

  const swallow = (event: Event): void => {
    const e = event as KeyboardEvent;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === 'Escape') {
      if (e.type === 'keyup') release();
      else if (e.type === 'keydown' && !e.repeat && !hold) hold = setTimeout(onHoldEscape, ESCAPE_HOLD_MS);
    }
    onKey?.(e);
  };

  const types = ['keydown', 'keypress', 'keyup'];
  for (const type of types) target.addEventListener(type, swallow, { capture: true });
  target.addEventListener('blur', release);
  return () => {
    release();
    for (const type of types) target.removeEventListener(type, swallow, { capture: true });
    target.removeEventListener('blur', release);
  };
}
