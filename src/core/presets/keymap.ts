import type { DeviceDefinition } from '../definition/types';
import { tr } from '../../i18n';

/** A key by its place in the switch matrix, so a preset works no matter what the key does now. */
interface Place {
  row: number;
  col: number;
  code: number;
}

export interface KeymapPreset {
  id: string;
  readonly name: string;
  readonly description: string;
  /** Layer the preset is meant for: the one you type on, or one reached with a layer key. */
  target: 'base' | 'upper';
  places: Place[];
}

const preset = (
  id: string,
  target: KeymapPreset['target'],
  name: [string, string],
  description: [string, string],
  places: [number, number, number][],
): KeymapPreset => ({
  id,
  target,
  places: places.map(([row, col, code]) => ({ row, col, code })),
  get name() {
    return tr(name[0], name[1]);
  },
  get description() {
    return tr(description[0], description[1]);
  },
});

const KC = { NO: 0x00, ESC: 0x29, UP: 0x52, DOWN: 0x51, LEFT: 0x50, RIGHT: 0x4f, MENU: 0x65, LCTL: 0xe0, LALT: 0xe2, LGUI: 0xe3 } as const;
const MEDIA = { MUTE: 0xa8, VOLU: 0xa9, VOLD: 0xaa, NEXT: 0xab, PREV: 0xac, PLAY: 0xae } as const;
/** Keypad 0 to 9. */
const KP = [0x62, 0x59, 0x5a, 0x5b, 0x5c, 0x5d, 0x5e, 0x5f, 0x60, 0x61] as const;
/** Hold for Left Ctrl, tap for Esc (QMK mod tap). */
const CTRL_ESC = 0x2000 | (0x01 << 8) | KC.ESC;

export const KEYMAP_PRESETS: readonly KeymapPreset[] = [
  preset('caps-ctrl', 'base', ['Caps Lock becomes Ctrl', 'Caps Lock menjadi Ctrl'], ['Easier shortcuts with your left little finger.', 'Pintasan lebih mudah dengan kelingking kiri.'], [[3, 0, KC.LCTL]]),
  preset('caps-esc', 'base', ['Caps Lock becomes Esc', 'Caps Lock menjadi Esc'], ['Handy for editors and games.', 'Praktis untuk editor teks dan game.'], [[3, 0, KC.ESC]]),
  preset('caps-dual', 'base', ['Caps Lock: tap Esc, hold Ctrl', 'Caps Lock: ketuk Esc, tahan Ctrl'], ['Two jobs on one key.', 'Satu tombol, dua tugas.'], [[3, 0, CTRL_ESC]]),
  preset('win-off', 'base', ['Gaming: no Windows key', 'Gaming: matikan tombol Windows'], ['A mistaken press can no longer leave the game.', 'Tidak sengaja tertekan tidak lagi keluar dari game.'], [[5, 1, KC.NO]]),
  preset('mac-row', 'base', ['Mac style bottom row', 'Baris bawah gaya Mac'], ['Swaps the left Windows and Alt keys.', 'Menukar tombol Windows kiri dan Alt kiri.'], [
    [5, 1, KC.LALT],
    [5, 2, KC.LGUI],
  ]),
  preset('menu-key', 'base', ['Right Ctrl becomes the menu key', 'Ctrl kanan menjadi tombol menu'], ['Opens the right click menu from the keyboard.', 'Membuka menu klik kanan dari keyboard.'], [[5, 12, KC.MENU]]),
  preset('ijkl-arrows', 'upper', ['Arrows on I J K L', 'Panah di I J K L'], ['Move the cursor without leaving the home row.', 'Menggerakkan kursor tanpa memindah tangan.'], [
    [2, 8, KC.UP],
    [3, 7, KC.LEFT],
    [3, 8, KC.DOWN],
    [3, 9, KC.RIGHT],
  ]),
  preset('media-arrows', 'upper', ['Media on the arrow keys', 'Kontrol media di tombol panah'], ['Up and down set the volume, left and right change the track, Space plays or pauses.', 'Atas dan bawah untuk volume, kiri dan kanan untuk lagu, Spasi untuk putar atau jeda.'], [
    [4, 14, MEDIA.VOLU],
    [5, 14, MEDIA.VOLD],
    [5, 13, MEDIA.PREV],
    [5, 15, MEDIA.NEXT],
    [5, 5, MEDIA.PLAY],
  ]),
  preset('numpad', 'upper', ['Number pad under the right hand', 'Numpad di tangan kanan'], ['7 8 9, U I O, J K L and M act as a number pad. Needs Num Lock on.', '7 8 9, U I O, J K L, dan M menjadi numpad. Num Lock harus aktif.'], [
    [1, 7, KP[7]],
    [1, 8, KP[8]],
    [1, 9, KP[9]],
    [2, 7, KP[4]],
    [2, 8, KP[5]],
    [2, 9, KP[6]],
    [3, 7, KP[1]],
    [3, 8, KP[2]],
    [3, 9, KP[3]],
    [4, 8, KP[0]],
  ]),
];

export interface PresetChange {
  keyIndex: number;
  code: number;
}

/** The keys of this device a preset writes. Null when the device lacks one of them. */
export function presetChanges(p: KeymapPreset, def: DeviceDefinition): PresetChange[] | null {
  const out: PresetChange[] = [];
  for (const place of p.places) {
    const key = def.keys.find((k) => k.row === place.row && k.col === place.col);
    if (!key) return null;
    out.push({ keyIndex: key.index, code: place.code });
  }
  return out;
}
