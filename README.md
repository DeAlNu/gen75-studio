# Gen75 Studio

**English** · [Bahasa Indonesia](README.id.md)

A configuration app for the ElecFox Gen 75 keyboard (75%, wired, 2.4G and Bluetooth). The idea is close to VIA, but built for this one board: the definition is built in, every session starts with an automatic snapshot, and the interface is in English or Indonesian.

A personal project without a release yet. Not an official product of the manufacturer.

**Use it in the browser:** https://dealnu.github.io/gen75-studio/ (Chrome or Edge; updated from `main`). A Windows `.exe` can be built from the source, see below.

## Easy and Advanced

The app opens in **Easy** mode. The switch in the top bar (also in Settings) turns on **Advanced**.

| Section | Easy | Advanced adds |
|---|---|---|
| Keymap | plain categories (letters, movement, shortcuts, media, board functions, macros) and ready setups | the full keycode palette with a free keycode field, matrix position, optional coordinates and hex values |
| Lighting | themes, color swatches and sliders, brightness and speed in percent, effects by name | the manual controls from the device definition, hex code, hue and saturation numbers |
| Macros | templates, recording, a readable list of what the macro does | the editor for each single action |
| Compare | hidden | shown |

## Features

- **Connect** over WebHID in the browser, or directly in the desktop app, with automatic reconnect.
- **Keymap** for all layers: a canvas drawn from the definition, single or multi key selection, a keycode palette with search, 27 everyday Windows shortcuts that fit on one key, undo and redo.
- **Ready setups**: nine changes in one click, such as Caps Lock as Ctrl or Esc, no Windows key while gaming, a Mac style bottom row, arrows on I J K L, media control on the arrow keys and a number pad. The keys to be changed are listed first, and one undo takes the whole setup back.
- **Knob rotation**: clockwise and counterclockwise keycodes per layer, if the firmware supports an encoder map.
- **Gen 75 functions**: the eleven keycodes of this board (connection mode, Win lock and others) explained and assigned to a key in one click.
- **Macros**: 16 templates (type a text, email or signature, open a website or program, edit a line, screenshot, lock the PC, mute in a meeting), a recorder, an action editor, a memory indicator, drafts saved together and verified.
- **Tester**: reads the matrix state from the keyboard (including Fn and the knob), with a browser key event fallback. While a test runs the keys do nothing else in the app; click Pause or hold Esc to stop. A lost reply is retried instead of ending the test.
- **Lighting**: 16 themes, 24 ready colors, a rainbow slider and a pale to vivid slider, picking a color from the screen where the browser allows it, and the 45 effects of the board under plain names. Changes are saved to the keyboard once the slider stops.
- **Profiles**: save the keyboard state under a name (up to 30), switch from the top bar with a summary of changes and a confirmation, choose which parts to apply, export and import profile files.
- **Compare**: differences between the current keyboard, a profile or a snapshot, without writing anything.
- **Backup** to a JSON file (keymap, knob, macros, lighting) plus automatic snapshots; restoring shows the changes first.
- **Safety**: read only mode for protocols older than 12, an allowlist of HID commands, read back verification after every write, confirmation for risky keycodes.
- **Simulation mode** to try everything without a keyboard.
- **Offline**: the web version is a PWA that opens without internet once loaded; a new version waits until you ask for it.
- **Languages**: English (default) and Bahasa Indonesia, switched in Settings.

The ready setups, shortcuts and macro templates are written for Windows with a US keyboard layout.

Not there yet: VIA save and load format. Firmware flashing is left out on purpose, see [`DESIGN.md`](DESIGN.md) section 13.1.

## Run in development

Needs Node 20 or newer.

```bash
npm install
npm run dev
```

Open the shown address in Chrome or Edge. For a real keyboard: connect it with the USB cable and close VIA tabs or other apps that use it. Without a keyboard, click "Try without a keyboard (simulation)".

Other commands:

```bash
npm test
npm run typecheck
npm run build
```

The offline mode only works in a build served from `localhost`, `127.0.0.1` or HTTPS:

```bash
npm run build
npm run preview
```

## Desktop app (Windows)

The desktop build is a single `.exe` made with Tauri 2. It needs, once:

- [Rust](https://rustup.rs) (MSVC toolchain),
- Microsoft C++ Build Tools with the "Desktop development with C++" workload,
- the WebView2 Runtime, already part of Windows 11.

```bash
npm install
npm run desktop:build
```

The result is `src-tauri/target/release/Gen75Studio.exe`. It is a portable file: copy it anywhere and run it. It is not code signed, so Windows SmartScreen warns on first start. Profiles and snapshots made in the browser do not move over on their own; export them there and import them in the app.

For development with live reload use `npm run desktop`. Rust tests run with `cargo test --manifest-path src-tauri/Cargo.toml` after `npm run build`.

## Repository layout

| Path | Content |
|---|---|
| `src/` | application code (React, TypeScript) |
| `src-tauri/` | desktop shell and native HID access (Rust) |
| `test/` | unit tests for the core and the store |
| `DESIGN.md`, `DESIGN.id.md` | design document in English and Indonesian: device facts, features, UI, architecture, protocol, roadmap |
| `prototype/index.html` | early static UI mockup (Indonesian) |
| `tools/probe/` | a read only WebHID probe page that checks what the firmware supports |
| `tools/pwa/` | service worker template and the build plugin that fills in the file list and version |
| `tools/icons/` | icon generator; results are in `public/` |
| `public/` | web app manifest and icons |
| `.github/workflows/` | CI (typecheck, tests, build) and the GitHub Pages deploy |
| `GEN 75.JSON` | the manufacturer's VIA v3 definition, read by the app |

The manufacturer firmware file (`gen75.bin`) is not included on purpose.

## Status

- The protocol layer, the store and the UI are tested with a simulated device: unit tests, typecheck, production build and manual browser tests.
- On a real Gen 75 only **reading** has been checked: protocol 12, 4 layers, 16 macro slots, knob rotation and lighting were read without warnings, every key of the factory keymap is named, and the backup of that keyboard passes the restore checks. **Writing has not been tried on real hardware.** Download a backup before the first change.
- A first try on real hardware showed the Tester lighting up the wrong keys. The matrix state request of protocol 12 was corrected and the key positions are now confirmed on the keyboard. Retrying after a lost reply and holding keys back from the page are covered by tests and a browser check with the simulator, not yet confirmed on the keyboard.
- Offline mode was tested with a local build (page still works with the server stopped, update flow, cache reset). The Pages site registers the worker and caches the files; a test with the network cut has not been done there.
- In the desktop app, saving files and picking a color from the screen have not been tried yet.
- Writing is only enabled for VIA protocol 12 and newer.
- The macro format follows QMK and has not been compared with a macro made in VIA on a real device.
