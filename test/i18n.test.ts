import { afterEach, describe, expect, it } from 'vitest';
import { paletteCategories } from '../src/core/keycodes';
import { gen75 } from '../src/core/definition';
import { actionLabel } from '../src/core/macros';
import { DEFAULT_LANG, setLanguage } from '../src/i18n';

describe('languages', () => {
  afterEach(() => setLanguage(DEFAULT_LANG));

  it('starts in English', () => {
    expect(DEFAULT_LANG).toBe('en');
    expect(actionLabel({ kind: 'delay', ms: 5 })).toBe('Delay 5 ms');
  });

  it('switches text that is built when it is shown', () => {
    const titles = () => paletteCategories({ customKeycodes: gen75.customKeycodes, customBase: 0x7e00 }, 4, 4).map((c) => c.label);
    const english = titles();
    setLanguage('id');
    expect(actionLabel({ kind: 'delay', ms: 5 })).toBe('Jeda 5 ms');
    expect(titles()).not.toEqual(english);
  });
});
