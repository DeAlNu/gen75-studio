import { tr } from '../../i18n';

export interface Shortcut {
  id: string;
  code: number;
  readonly name: string;
}

/** Modifier bits of a QMK keycode. */
const CTRL = 0x0100;
const SHIFT = 0x0200;
const ALT = 0x0400;
const WIN = 0x0800;

const shortcut = (id: string, code: number, en: string, idn: string): Shortcut => ({
  id,
  code,
  get name() {
    return tr(en, idn);
  },
});

/** Everyday Windows shortcuts that fit on a single key. */
export const SHORTCUTS: readonly Shortcut[] = [
  shortcut('copy', CTRL | 0x06, 'Copy', 'Salin'),
  shortcut('paste', CTRL | 0x19, 'Paste', 'Tempel'),
  shortcut('cut', CTRL | 0x1b, 'Cut', 'Potong'),
  shortcut('undo', CTRL | 0x1d, 'Undo', 'Urungkan'),
  shortcut('redo', CTRL | 0x1c, 'Redo', 'Ulangi'),
  shortcut('select-all', CTRL | 0x04, 'Select all', 'Pilih semua'),
  shortcut('save', CTRL | 0x16, 'Save', 'Simpan'),
  shortcut('find', CTRL | 0x09, 'Find', 'Cari'),
  shortcut('paste-plain', CTRL | SHIFT | 0x19, 'Paste as plain text', 'Tempel teks polos'),
  shortcut('new-tab', CTRL | 0x17, 'New tab', 'Tab baru'),
  shortcut('close-tab', CTRL | 0x1a, 'Close tab', 'Tutup tab'),
  shortcut('reopen-tab', CTRL | SHIFT | 0x17, 'Reopen tab', 'Buka lagi tab'),
  shortcut('zoom-in', CTRL | 0x2e, 'Zoom in', 'Perbesar'),
  shortcut('zoom-out', CTRL | 0x2d, 'Zoom out', 'Perkecil'),
  shortcut('screenshot', WIN | SHIFT | 0x16, 'Screenshot an area', 'Tangkap area layar'),
  shortcut('clipboard', WIN | 0x19, 'Clipboard history', 'Riwayat clipboard'),
  shortcut('emoji', WIN | 0x37, 'Emoji panel', 'Panel emoji'),
  shortcut('task-manager', CTRL | SHIFT | 0x29, 'Task Manager', 'Task Manager'),
  shortcut('switch-window', ALT | 0x2b, 'Switch window', 'Ganti jendela'),
  shortcut('close-window', ALT | 0x3d, 'Close window', 'Tutup jendela'),
  shortcut('desktop', WIN | 0x07, 'Show desktop', 'Tampilkan desktop'),
  shortcut('explorer', WIN | 0x08, 'File Explorer', 'File Explorer'),
  shortcut('run', WIN | 0x15, 'Run box', 'Kotak Run'),
  shortcut('settings', WIN | 0x0c, 'Windows Settings', 'Setelan Windows'),
  shortcut('snap-left', WIN | 0x50, 'Snap window left', 'Jendela ke kiri'),
  shortcut('snap-right', WIN | 0x4f, 'Snap window right', 'Jendela ke kanan'),
  shortcut('lock', WIN | 0x0f, 'Lock the PC', 'Kunci PC'),
];
