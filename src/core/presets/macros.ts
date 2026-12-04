import type { MacroAction } from '../macros';
import { tr } from '../../i18n';

const KEY = { ENTER: 0x28, TAB: 0x2b, HOME: 0x4a, END: 0x4d, ESC: 0x29, CTRL: 0xe0, SHIFT: 0xe1, WIN: 0xe3 } as const;
const letter = (c: string): number => 0x04 + c.toUpperCase().charCodeAt(0) - 65;

/** Holds the modifiers, taps the key, then releases in reverse order. */
function chord(mods: number[], key: number): MacroAction[] {
  return [
    ...mods.map((keycode): MacroAction => ({ kind: 'down', keycode })),
    { kind: 'tap', keycode: key },
    ...[...mods].reverse().map((keycode): MacroAction => ({ kind: 'up', keycode })),
  ];
}

const pause = (ms: number): MacroAction => ({ kind: 'delay', ms });

/** Turns free text into actions: line breaks become Enter, tabs become Tab. */
export function textActions(text: string): MacroAction[] {
  const out: MacroAction[] = [];
  for (const part of text.replace(/\r\n?/g, '\n').split(/([\n\t])/)) {
    if (part === '\n') out.push({ kind: 'tap', keycode: KEY.ENTER });
    else if (part === '\t') out.push({ kind: 'tap', keycode: KEY.TAB });
    else if (part) out.push({ kind: 'text', text: part });
  }
  return out;
}

/** Characters a macro cannot type: anything outside plain ASCII, tab and line break. */
export function untypeable(text: string): string[] {
  return [...new Set([...text].filter((c) => !/^[\x20-\x7e\t\r\n]$/.test(c)))];
}

/** Opens the Windows Run box, types a command and confirms it. */
const viaRun = (command: string): MacroAction[] => [...chord([KEY.WIN], letter('R')), pause(400), ...textActions(command), { kind: 'tap', keycode: KEY.ENTER }];

export interface MacroField {
  key: string;
  readonly label: string;
  readonly placeholder: string;
  multiline: boolean;
}

export interface MacroTemplate {
  id: string;
  group: 'type' | 'open' | 'edit' | 'system';
  readonly name: string;
  fields: MacroField[];
  build(values: Record<string, string>): MacroAction[];
}

export const templateGroups = (): [MacroTemplate['group'], string][] => [
  ['type', tr('Type text', 'Ketik otomatis')],
  ['open', tr('Open something', 'Buka sesuatu')],
  ['edit', tr('Editing', 'Menyunting')],
  ['system', tr('Windows and meetings', 'Windows dan rapat')],
];

const field = (key: string, label: [string, string], placeholder: [string, string], multiline = false): MacroField => ({
  key,
  multiline,
  get label() {
    return tr(label[0], label[1]);
  },
  get placeholder() {
    return tr(placeholder[0], placeholder[1]);
  },
});

const template = (
  id: string,
  group: MacroTemplate['group'],
  name: [string, string],
  build: MacroTemplate['build'],
  fields: MacroField[] = [],
): MacroTemplate => ({
  id,
  group,
  fields,
  build,
  get name() {
    return tr(name[0], name[1]);
  },
});

const fixed = (id: string, group: MacroTemplate['group'], name: [string, string], actions: () => MacroAction[]): MacroTemplate => template(id, group, name, actions);

export const MACRO_TEMPLATES: readonly MacroTemplate[] = [
  template('text', 'type', ['Any text', 'Teks apa saja'], (v) => textActions(v.text ?? ''), [
    field('text', ['Text to type', 'Teks yang diketik'], ['Thank you, talk soon.', 'Terima kasih, sampai jumpa.'], true),
  ]),
  template('email', 'type', ['Email address', 'Alamat email'], (v) => textActions(v.email ?? ''), [
    field('email', ['Email address', 'Alamat email'], ['name@example.com', 'nama@example.com']),
  ]),
  template('signature', 'type', ['Signature', 'Tanda tangan pesan'], (v) => textActions(v.text ?? ''), [
    field('text', ['Lines of your signature', 'Baris tanda tangan'], ['Best regards,\nName', 'Salam,\nNama'], true),
  ]),

  template('website', 'open', ['A website', 'Situs web'], (v) => viaRun(v.url ?? ''), [
    field('url', ['Web address', 'Alamat situs'], ['https://example.com', 'https://example.com']),
  ]),
  template('program', 'open', ['A program', 'Program'], (v) => viaRun(v.program ?? ''), [
    field('program', ['Command, as typed in the Run box', 'Perintah seperti di kotak Run'], ['notepad', 'notepad']),
  ]),
  fixed('calculator', 'open', ['Calculator', 'Kalkulator'], () => viaRun('calc')),
  fixed('notepad', 'open', ['Notepad', 'Notepad'], () => viaRun('notepad')),

  fixed('select-line', 'edit', ['Select the whole line', 'Pilih satu baris'], () => [{ kind: 'tap', keycode: KEY.HOME }, ...chord([KEY.SHIFT], KEY.END)]),
  fixed('duplicate-line', 'edit', ['Duplicate the line', 'Gandakan baris'], () => [
    { kind: 'tap', keycode: KEY.HOME },
    ...chord([KEY.SHIFT], KEY.END),
    ...chord([KEY.CTRL], letter('C')),
    { kind: 'tap', keycode: KEY.END },
    { kind: 'tap', keycode: KEY.ENTER },
    ...chord([KEY.CTRL], letter('V')),
  ]),
  fixed('select-copy', 'edit', ['Select all and copy', 'Pilih semua lalu salin'], () => [...chord([KEY.CTRL], letter('A')), ...chord([KEY.CTRL], letter('C'))]),
  fixed('paste-enter', 'edit', ['Paste and send', 'Tempel lalu kirim'], () => [...chord([KEY.CTRL], letter('V')), pause(100), { kind: 'tap', keycode: KEY.ENTER }]),

  fixed('screenshot', 'system', ['Screenshot an area', 'Tangkap area layar'], () => chord([KEY.WIN, KEY.SHIFT], letter('S'))),
  fixed('task-manager', 'system', ['Task Manager', 'Task Manager'], () => chord([KEY.CTRL, KEY.SHIFT], KEY.ESC)),
  fixed('lock', 'system', ['Lock the PC', 'Kunci PC'], () => chord([KEY.WIN], letter('L'))),
  fixed('mute-teams', 'system', ['Mute in Teams', 'Bisukan di Teams'], () => chord([KEY.CTRL, KEY.SHIFT], letter('M'))),
  fixed('mute-meet', 'system', ['Mute in Google Meet', 'Bisukan di Google Meet'], () => chord([KEY.CTRL], letter('D'))),
];
