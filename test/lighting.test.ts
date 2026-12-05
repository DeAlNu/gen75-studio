import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { KeyboardCanvas } from '../src/components/KeyboardCanvas';
import { gen75 } from '../src/core/definition';
import { previewVars } from '../src/features/lighting/preview';

describe('lighting preview', () => {
  const cyan = previewVars([128, 255], 0.5);
  const html = renderToStaticMarkup(createElement(KeyboardCanvas, { keys: gen75.keys, width: gen75.width, height: gen75.height, label: 'preview', className: 'pv', style: cyan }));
  const styles = [...html.matchAll(/class="(board|key)[^"]*" style="([^"]*)"/g)];
  const names = (style: string): string[] => style.split(';').map((rule) => rule.split(':')[0] ?? '');

  it('puts the picked color on the board', () => {
    const board = styles.find((m) => m[1] === 'board');
    expect(board?.[2]).toContain('--hue:181');
    expect(board?.[2]).toContain('--sat:100');
    expect(board?.[2]).toContain('--lum:0.5');
  });

  it('lets no key override the color it inherits', () => {
    const keys = styles.filter((m) => m[1] === 'key');
    expect(keys.length).toBeGreaterThan(80);
    for (const key of keys) {
      for (const name of Object.keys(cyan)) expect(names(key[2] ?? '')).not.toContain(name);
    }
  });
});
