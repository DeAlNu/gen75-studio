import type { CSSProperties } from 'react';
import type { Hs } from '../../core/presets/colors';

/**
 * Custom properties the preview board passes down to its keys. The names must
 * stay clear of the ones each key sets for its own position and size (--x, --y,
 * --w, --h), which would otherwise override them.
 */
export function previewVars(hs: Hs, brightness: number): CSSProperties {
  return {
    '--hue': Math.round((hs[0] / 255) * 360),
    '--sat': Math.round((hs[1] / 255) * 100),
    '--lum': brightness,
  } as CSSProperties;
}
