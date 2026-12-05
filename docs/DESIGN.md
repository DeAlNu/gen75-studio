# Software design: ElecFox Gen 75 app

[Bahasa Indonesia](DESIGN.id.md)

**Working name:** Gen75 Studio (the word "ElecFox" is left out on purpose so the app does not look like an official product of the manufacturer)
**Status:** draft v0.2, first written 2026-11-07
**Based on:** the project files (`GEN 75.JSON`, `gen75.bin`), the VIA documentation at caniusevia.com, and the known QMK/VIA specification.
**UI prototype:** [`prototype/index.html`](prototype/index.html) (an early static mockup in Indonesian; it does not talk to a keyboard).

Confidence level of each claim:

| Mark | Meaning |
|---|---|
| [V] | Verified directly from project files or by testing |
| [D] | From VIA/QMK documentation or general knowledge; not checked on the device |
| [A] | Assumption or guess; must be tested on the device before it becomes a feature |

---

## 0. Decision summary

1. **App form: a web app (PWA) using WebHID**, similar to usevia.app but only for the Gen 75, plus a Windows desktop build of the same interface (13.3). The board definition is built in, so there is no JSON to load and no Design tab to enable.
2. **Protocol: the VIA protocol over Raw HID.** The firmware already has it [V] (usage page `0xFF60`, usage `0x61`, 32 byte reports). No firmware change is needed.
3. **What it adds over VIA:** quick assignment of the Gen 75 functions (2.4G/BLE1-3/USB, Win lock, NKRO and so on), backup, restore and profiles, a more comfortable macro editor, a heat map tester, an Easy mode with themes, ready key setups and macro templates (the manual controls sit in Advanced, 7.5), stricter checks before writing, and an English interface with Indonesian as an option.
4. **Limits to accept:** configuration almost certainly works **over the USB cable only** [A], and **the standard VIA protocol cannot read the battery level or the active mode**.
5. **No firmware flashing.** The bootloader has not been identified and the risk of bricking the board is high (13.1).
6. **Order of work:** Phase 0 read-only device probe, Phase 1 MVP (keymap, lighting, backup), Phase 2 (macros, tester, device panel), Phase 3 (profiles, desktop and flashing decision).

---

## 1. Device facts

| Item | Value | Source |
|---|---|---|
| Name in the definition | `GEN 75` | [V] JSON |
| USB VID:PID | `0x36B0 : 0x3077` | [V] JSON, [V] device descriptor in `gen75.bin` (offset 73,274), [V] reported by Windows with the keyboard attached |
| Matrix | 6 rows × 16 columns = 96 slots; **83 positions used** (82 keys plus the knob press), 13 empty slots | [V] JSON |
| Physical layout | 75% ANSI; F row with knob at the top right; right column Del/PgUp/PgDn/Home/End; separate arrows | [V] JSON |
| Lighting | QMK RGB matrix (channel 3), **45 effects** (plus a `none` option, 46 entries), brightness **0-160**, speed 0-255, color picker | [V] JSON |
| Custom keycodes | 11: `2.4G, BLE1, BLE2, BLE3, USB, BAT, WLO, SIX_N, FN_ALT, RTOG, U_EE_CLR` | [V] JSON |
| Firmware file | `gen75.bin`, 76,304 bytes, ARM Cortex-M vector table at offset 0, **not encrypted** (entropy 6.8 bits per byte, normal for code) | [V] bin |
| USB device descriptor | USB 2.0, EP0 64 B, bcdDevice 0.02, 1 configuration | [V] bin |
| USB strings | Manufacturer `RDMCTMZT`, product `Gaming keyboard` (not "GEN 75") | [V] bin |
| HID interfaces | Keyboard (boot), **Raw HID `0xFF60/0x61`, 32 B in and out, no report ID**, mouse, and a second keyboard (probably the NKRO path) | [V] bin; the Raw HID interface is `MI_01` as reported by Windows [V] |
| Layer count, macro slots, macro buffer, knob rotation | 4 layers, 16 macro slots, 322 bytes, rotation readable and set differently per layer | [V] read from the real keyboard |
| Bootloader | not identified (no QMK/DFU/bootloader string in the image) | [A] |
| VIA protocol version | 12, writing enabled, no warnings while reading | [V] reported by the real keyboard |

A web search found no public product page for "ElecFox Gen 75" (the closest one is ELECFOX INKY75), so the facts above come from the project files rather than from a manufacturer leaflet.

### Design consequences

- The device is recognised by **VID/PID plus the Raw HID usage**, not by its name. WebHID filter: `{ vendorId: 0x36B0, productId: 0x3077, usagePage: 0xFF60, usage: 0x61 }`.
- WebHID cannot open the keyboard and mouse collections (the browser blocks them), but it can open the vendor defined Raw HID collection [D]. That is the only one needed.
- Reports have no report ID: use `sendReport(0, data32)` and read `inputreport` with `reportId === 0`.

---

## 2. Findings in `GEN 75.JSON`

| # | Finding | Effect | Suggestion |
|---|---|---|---|
| 1 | `GEN 75.JSON` and `GEN 75 (1).JSON` are identical (same SHA-256) | none | delete one |
| 2 | The **"Caps Lock"** layout option (a toggle) only has choice 0 (`3,0\n\n\n0,0`); there is no key for choice 1 | the VIA documentation requires each choice to cover the same area and does not say what happens when choice 1 has no key; the Caps key probably disappears when the option is on [A] | remove `layouts.labels` or add the variant key |
| 3 | Knob `0,15` uses matrix position `0,15` plus the center legend ` e0 ` (with spaces) | [V] matches the VIA documentation for an encoder **with a push button** (`e0` is encoder 0). Rotation can only be remapped if the firmware was built with an encoder map [A] | Phase 0: read `dynamic_keymap_get_encoder` (`0x14`); if it fails, rotation cannot be changed |
| 4 | Brightness is limited to `0-160` (QMK standard is 0-255) | probably on purpose (current or battery limit) | the app reads limits from the definition instead of hard coding them |
| 5 | Right arrow (`5,15`) is at x = 15.25u while the right column (End and so on) is at x = 15.5u | 0.25u offset on the canvas; cosmetic | compare with the physical board |
| 6 | Matrix positions are not sequential (for example `2,14` in the F row, `3,14` in the Tab row) | normal for a real PCB | tester and heat map must use the map from the definition |

---

## 3. Goals, non-goals, users

**Goals**

- G1. Remap every key on every layer, safely, with undo and redo.
- G2. Full lighting control as defined (45 effects, brightness, speed, color).
- G3. Easy access to the 11 Gen 75 keycodes.
- G4. Backup, restore and shareable profiles.
- G5. No installation needed in the browser, usable offline (PWA); a single `.exe` for people who prefer an app.
- G6. **Never damage the keyboard**: a strict write policy (section 11).

**Non-goals for v1**

- Flashing or changing the firmware.
- A per-key RGB editor ([A] the firmware seems to support effects only).
- Phone apps, cloud sync, user accounts.
- Macros that run on the PC (as opposed to macros stored in the keyboard).

**Users:** (1) the owner and developer (power user); (2) other Gen 75 buyers if the app is shared (non-technical; needs plain wording and clear warnings).

---

## 4. VIA: what is reused and what is improved

Verified from the VIA documentation (caniusevia.com):

- A web app that configures QMK keyboards at run time; a keyboard is described by a **JSON definition** (physical layout, layout options, configurable items).
- **v3** definitions (VIA protocol 11 or newer) use `menus` (built-in menus such as `qmk_rgb_matrix` or custom UI) and `showIf`; `customKeycodes` only **labels** `CUSTOM(n)`, the behaviour lives in the firmware.
- Key tester, macros with delays and a memory indicator (delays need compatible firmware), 3D and 2D views, themes, Design tab drafts. The old desktop app is deprecated; the web app is the supported path and WebHID is the transport.
- **The Gen 75 is not on VIA's list of supported keyboards** (list dated 2026-09-19; searches for "elecfox", "gen 75" and "gen75" found nothing). The manufacturer definition is side loaded in the Design tab.
- VIA offers an interface in six languages (English, Chinese, Korean, Japanese, Spanish, German). Indonesian is not one of them.
- Encoder support in VIA needs `ENCODER_MAP_ENABLE` and a per layer encoder map in the firmware.

Opportunities for the Gen 75 (some may exist in VIA too):

| Opportunity | Reason |
|---|---|
| Built-in definition | In VIA the JSON has to be side loaded; here "Connect" is enough |
| Gen 75 function panel | In VIA, `2.4G` or `BLE1` are only key labels; the app explains them and assigns them with one click |
| Backup and profiles | Experiments without fear of losing the keymap |
| Validation and safety | Out of range keycodes are rejected, snapshots are automatic, dangerous commands are locked |
| Indonesian | VIA does not offer it |

---

## 5. Platform decision

| Option | HID access | Firmware flashing | Install and update | Effort | Notes |
|---|---|---|---|---|---|
| **Web PWA (WebHID)** | Raw HID | no | none, instant updates | low | Chrome, Edge or Opera only [D]; needs HTTPS or localhost; `requestDevice` needs a click |
| **Desktop (Tauri)** | native | possible | a single `.exe`, manual update | medium | same interface and core, only the HID transport differs (13.3) |
| Desktop (Electron) | full | possible | installer | medium | much larger download |
| Native (C#/WinUI) | full | possible | installer | high | Windows only, would rewrite the interface and the tests |

The first plan was web only, with a Tauri shell **only if** Phase 0 found a safe flashing path. The owner asked for a desktop build on 2026-12-04, so both are now kept. All logic (`core/`) is written without a browser dependency, which is what made the desktop build cheap.

---

## 6. Features and priorities

| ID | Feature | Priority | Phase |
|---|---|---|---|
| F01 | USB connection, auto reconnect, clear status | Must | 1 |
| F02 | Read the whole keymap on all layers | Must | 1 |
| F03 | Layout canvas drawn from the definition (KLE) | Must | 1 |
| F04 | Keycode picker: categories, search, "Any" (hex) field | Must | 1 |
| F05 | Key editing: click, multi select, undo and redo | Must | 1 |
| F06 | Layers: count from the firmware, tabs, copy and reset a layer | Must | 1 |
| F07 | Lighting: v3 menus drawn from the definition (including `showIf`) | Must | 1 |
| F08 | JSON backup and restore plus automatic snapshots | Must | 1 |
| F09 | The 11 Gen 75 keycodes with descriptions | Must | 1 |
| F10 | "Gen 75 functions" panel: quick assignment and usage notes | Should | 2 |
| F11 | Macros: recorder, action editor, memory indicator | Should | 2 |
| F12 | Key tester based on `switch_matrix_state` (heat map) | Should | 2 |
| F13 | Named profiles, quick switching, export and import | Should | 3 |
| F14 | Knob rotation mapping (if the firmware supports it) | Should | 2 |
| F19 | Import and export compatible with VIA's save and load format | Should | 2 |
| F20 | Easy mode (default) and Advanced mode | Must | 4 |
| F21 | Ready lighting themes, colors, key setups and macro templates | Must | 4 |
| F15 | Battery and active mode indicator | Could | depends on firmware |
| F16 | Themes, English and Indonesian, Mac labels | Could | 2 |
| F18 | Differences between keymaps and profiles | Could | 3 |
| F17 | Firmware flashing | Won't (v1) | 3 if possible |

---

## 7. UI and UX design

### 7.1 Navigation

Sidebar: **Keymap, Lighting, Gen 75 functions, Macros, Tester, Profiles, Compare, Backup, Settings**. Profiles, Compare and Settings open without a keyboard; Compare is only listed in Advanced mode.
Top bar: connection status (name, protocol version), the Easy and Advanced switch, profile switcher, Undo and Redo.

```
┌────────────────────────────────────────────────────────────────────────────┐
│ Gen75 Studio  ● GEN 75 · protocol N  [Easy|Advanced]  Profile ▾  [↶][↷]    │
├─────────┬──────────────────────────────────────────────────────────────────┤
│ Keymap  │ Layer: [0] [1] [2] [3]                                           │
│ Lighting│ ┌──────────────────────────────────────────────────────────────┐ │
│ Gen 75  │ │ Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12   Del   (●)       │ │
│ Macros  │ │ `  1  2  3  4  5  6  7  8  9  0  -  =  ⌫⌫    PgUp            │ │
│ Tester  │ │ Tab Q  W  E  R  T  Y  U  I  O  P  [  ]  \     PgDn           │ │
│ Backup  │ │ Caps A  S  D  F  G  H  J  K  L  ;  '  Enter    Home          │ │
│ Settings│ │ Shift Z  X  C  V  B  N  M  ,  .  /  Shift ↑    End           │ │
│         │ │ Ctrl Win Alt   Space   Alt Fn Ctrl      ←  ↓  →              │ │
│         │ └──────────────────────────────────────────────────────────────┘ │
│         │ Selected: matrix 0,13 · keycode KC_BSPC                          │
│         │ ┌ Basic │ Layer │ Media │ Gen 75 │ Light │ Macro ┐  search       │
└─────────┴──────────────────────────────────────────────────────────────────┘
```

### 7.2 Editing model

Changes are written **directly to the device** one by one (as in VIA), with:
- an automatic snapshot on connect (the last 10 are kept),
- 50 steps of undo and redo,
- a read back after every write to confirm it.

There is no "staging then apply" mode: the complexity is not worth it when every change can be undone.

### 7.3 Screens

| Screen | Main content | Special states |
|---|---|---|
| **Connect** | Short explanation, "Connect keyboard" button, requirements (USB cable) | browser without WebHID; permission denied; keyboard not found; wireless mode (no Raw HID) |
| **Keymap** | Layout canvas, layer tabs, keycode palette, key details, multi select (Shift or Ctrl + click), knob rotation, ready setups | empty layer; unknown keycodes shown as hex; knob marked |
| **Lighting** | Preview, themes, color picker, then brightness, speed and named effects (Easy) or the menu built from the definition (Advanced) | `showIf` hides Speed or Color depending on the effect; slider limited to 0-160 |
| **Gen 75 functions** | The 11 keycodes grouped (connection mode, functions, dangerous), "Assign to key" | `U_EE_CLR` has a red warning and a confirmation |
| **Macros** | Slots, templates, recorder, list of actions, memory indicator, put on a key; the action editor is in Advanced | memory full; empty macro; characters a macro cannot type |
| **Tester** | Heat map from `switch_matrix_state`, tested key counter, reset; keys are held back from the page while it runs, failed reads are retried | no matrix state: fall back to browser key events (Fn and knob not detected) |
| **Backup** | Download and load a backup, snapshot list, restore | wrong VID/PID or matrix: rejected with a clear reason |
| **Settings** | Interface level, language, theme, Mac labels; matrix coordinates and developer mode in Advanced | the offline card only appears in the web version |

### 7.4 UX principles

- The keyboard canvas is the center; other panels are secondary.
- Every risky action uses a specific verb ("Erase all keyboard settings"), not "OK".
- Error messages say **what happened, what it affects, and what to do next**.
- Full keyboard navigation, visible focus, at least WCAG AA contrast, respect `prefers-reduced-motion`.
- No horizontal scrolling down to a width of 375 px.

### 7.5 Easy and Advanced

The app starts in Easy mode and remembers the choice. Easy offers ready choices under plain names. Advanced adds the manual controls and raw values.

| Section | In both modes | Easy | Advanced |
|---|---|---|---|
| Keymap | canvas, knob rotation, ready setups | plain palette categories, no free keycode field | full palette, free keycode field, matrix position, optional coordinates and hex values |
| Lighting | preview, themes, color swatches and sliders | brightness and speed in percent, effects by name | controls from the definition, hex code, hue and saturation |
| Macros | templates, recorder, save, put on a key | readable list of actions | editor for each action |
| Sections | | Compare hidden | Compare shown |

Rules for the ready choices:

- A theme is offered only if the definition has every effect and value it writes.
- A ready setup addresses keys by matrix position, lists its changes before writing, warns when its layer needs a layer key, and is a single undo step.
- A macro template produces the same actions as the editor, so it passes the same checks and memory limit.
- Shortcuts and templates assume Windows and the US layout.

---

## 8. Architecture

```mermaid
flowchart TB
  subgraph UI["UI (React)"]
    S1[Keymap] --- S2[Lighting] --- S3[Gen 75 functions] --- S4[Macros] --- S5[Tester] --- S6[Backup]
  end
  UI --> ST["State store (Zustand)"]
  ST --> SV["Services: keymap, lighting, macro, backup, profile"]
  SV --> VC["ViaClient: encode and decode, one command at a time, timeout and retry"]
  VC --> TR{Transport}
  TR -->|browser| WH[WebHidTransport]
  TR -->|desktop| NT["NativeTransport + Rust hidapi"]
  TR -->|tests| MK["MockViaDevice (simulator)"]
  WH --> DEV[("Gen 75 · Raw HID 0xFF60/0x61 · 32 B")]
  NT --> DEV
  DEF["gen75 definition + KLE parser + menus/showIf"] --> ST
  KC["Keycode catalog + 16 bit codec"] --> ST
  SV --> DB[("IndexedDB: snapshots, profiles")]
```

### 8.1 Technology stack

| Layer | Plan | As built |
|---|---|---|
| Language | TypeScript (strict) | the same; a binary protocol is error prone and types help |
| Build | Vite + `vite-plugin-pwa` | Vite with a small plugin of our own (`tools/pwa/`) for the service worker; see 13.2 |
| UI | React 18, Tailwind CSS, Radix UI | React 18 with plain CSS and native elements (`dialog`, `fieldset`) |
| State | Zustand | the same (`zustand/vanilla` so the store is testable without a DOM) |
| Validation | zod | hand written checks in `backup.ts` and `definition/` |
| Storage | `idb` (IndexedDB) | IndexedDB directly, falling back to memory |
| Tests | Vitest, Playwright | Vitest for the core and the store with a simulated device, `cargo test` for the Rust side; no Playwright yet |
| i18n | i18next | a small `tr(en, id)` helper (`src/i18n.ts`); English is the default |
| Desktop | Tauri | Tauri 2 with `hidapi` (13.3) |

### 8.2 Repository layout

```
gen75-studio/
├─ src/
│  ├─ app/            # app shell, theme, settings, confirm dialog, CSS
│  ├─ components/     # keyboard canvas, connect screen, profile switcher, update banner
│  ├─ features/       # keymap, lighting, functions, macros, tester, profiles (+ compare), backup, settings
│  ├─ platform/       # browser or desktop: how the keyboard is found
│  ├─ pwa/            # offline status, service worker life cycle, install prompt
│  ├─ state/          # application store (zustand), production instance
│  └─ core/
│     ├─ transport/   # WebHID, native bridge, simulated device
│     ├─ via/         # ViaClient, commands, errors
│     ├─ definition/  # KLE parser, v3 menus, showIf, layout options (reads GEN 75.JSON)
│     ├─ keycodes/    # catalog and 16 bit codec
│     ├─ presets/     # colors, lighting themes, key setups, shortcuts, macro templates
│     ├─ storage/     # snapshots and profiles (IndexedDB v2 or memory)
│     └─ session.ts, backup.ts, profiles.ts, compare.ts, macros.ts, matrix.ts, color.ts
├─ src-tauri/         # desktop shell and native HID (Rust)
├─ tools/probe/       # Phase 0, read only
├─ tools/pwa/         # service worker template and build plugin
├─ tools/icons/       # icon generator (results in public/)
├─ public/            # manifest and icons
├─ docs/              # user guide, development notes, design, early UI mockup
└─ test/              # unit tests (Vitest)
```

### 8.3 Key technical decisions

- **One command in flight.** VIA Raw HID has no request ID; replies are matched by the command byte. Every command is queued, with a 500 ms timeout and 2 retries.
- **No `eval` for `showIf`.** A small expression parser handles `{id}`, numbers and `== != < > <= >= && || ( )`.
- **Limits come from the definition.** Slider ranges, effect list and keycode labels are read from the JSON.
- **Pure core.** `core/` does not touch the DOM, so it is tested in Node and reused by the desktop build.
- **Presets are data.** `core/presets/` holds themes, colors, key setups, shortcuts and macro templates as plain tables, tested against the definition and the simulated device.

---

## 9. HID protocol

### 9.1 Transport

- Browser: `requestDevice({ filters: [{ vendorId: 0x36B0, productId: 0x3077, usagePage: 0xFF60, usage: 0x61 }] })`, `sendReport(0, Uint8Array(32))`, replies through `inputreport`.
- Desktop: the Rust side opens the interface with the same usage page and usage, writes a zero report ID followed by 32 bytes, and streams input reports back to the page.
- Byte 0 is the command ID, the rest is payload. Replies usually echo the command with data filled in; `0xFF` means unknown command.

### 9.2 Commands ([D] QMK `quantum/via.h`; to be confirmed in Phase 0)

| Command | ID | Payload | Phase 0 |
|---|---|---|---|
| `get_protocol_version` | `0x01` | - → `hi, lo` | read |
| `get_keyboard_value` | `0x02` | `value_id` (1 uptime, 2 layout options, 3 matrix state, 4 firmware version) | read |
| `set_keyboard_value` | `0x03` | `value_id, data` | write |
| `dynamic_keymap_get_keycode` | `0x04` | `layer, row, col` → `hi, lo` | read |
| `dynamic_keymap_set_keycode` | `0x05` | `layer, row, col, hi, lo` | write |
| `dynamic_keymap_reset` | `0x06` | - | blocked |
| `custom_set_value` | `0x07` | `channel, value_id, data...` | write |
| `custom_get_value` | `0x08` | `channel, value_id` | read |
| `custom_save` | `0x09` | `channel` | write |
| `eeprom_reset` | `0x0A` | - | blocked |
| `bootloader_jump` | `0x0B` | - (the device disconnects) | blocked |
| `macro_get_count` / `get_buffer_size` / `get_buffer` | `0x0C` / `0x0D` / `0x0E` | - / - / `offset (2 B BE), size ≤ 28` | read |
| `macro_set_buffer` / `macro_reset` | `0x0F` / `0x10` | `offset, size, data` / - | write / blocked |
| `dynamic_keymap_get_layer_count` | `0x11` | - → `n` | read |
| `dynamic_keymap_get_buffer` / `set_buffer` | `0x12` / `0x13` | `offset (2 B BE), size ≤ 28, [data]` | read / write |
| `dynamic_keymap_get_encoder` / `set_encoder` | `0x14` / `0x15` | `layer, index, clockwise, [hi, lo]` | read / write |

The matrix state request changed in protocol 12. The request carries a first row (`0x02 0x03 row`), the reply repeats it in byte 2 and the data starts at byte 3: `ceil(columns / 8)` bytes per row, big endian, at most 28 data bytes. Older protocols put the data right after the value ID. Reading a protocol 12 reply the old way shifts every key, which is what the first try on the real keyboard showed.

### 9.3 Keymap

- Buffer: `layer × row × column × 2 bytes`, big endian keycodes, row major per layer.
- For a 6×16 matrix: **192 bytes per layer**; 28 bytes per request gives **7 requests per layer**.
- Index: `((layer × 6 + row) × 16 + col) × 2`.
- Key positions on the canvas come from `layouts.keymap` (KLE) → `(row, col)` → buffer index. The 13 unused matrix slots are ignored.

### 9.4 Keycodes ([D]/[A], fixed after the protocol version is read)

| Range | Meaning |
|---|---|
| `0x0000-0x00FF` | basic keycodes |
| `0x0100-0x1FFF` | basic plus modifiers |
| `0x2000-0x3FFF` | mod tap; `0x4000-0x4FFF` layer tap |
| `0x5200 / 0x5220 / 0x5240 / 0x5260 / 0x5280 / 0x52A0 / 0x52C0` | TO / MO / DF / TG / OSL / OSM / TT |
| `0x7700+` | macros |
| `0x7820-0x782A` | lighting keys (QMK underglow codes), used by the factory keymap |
| `0x7C00-0x7DFF` | quantum keycodes; `0x7C16` (Grave Escape) sits on the factory Esc key. `0x7C00-0x7C03` (bootloader, reboot, debug, EEPROM clear) are never written |
| `0x7E00+` | `QK_KB_n` (`CUSTOM(n)`) on protocol 12; on protocol 11 and older the custom range starts at `0x5F80` [A] |

The 11 Gen 75 keycodes are `CUSTOM(0)` to `CUSTOM(10)` in `customKeycodes` order. The factory keymap also uses custom codes up to `CUSTOM(31)` that the definition does not name; the app shows them as `KB 11` and so on. Basic and lighting values were checked against QMK `quantum/keycodes.h` and against what the factory keymap holds. The keycode catalog depends on the **protocol version** read from the device.

### 9.5 Lighting

- From the definition: every value uses `channel 3` (`qmk_rgb_matrix`): brightness `1`, effect `2`, speed `3`, color `4` (hue and saturation, 2 bytes) [V].
- Flow: moving a slider sends `custom_set_value` (debounced) and **one** `custom_save` after it stops, to reduce EEPROM wear.

### 9.6 Macros ([A] to be verified with a round trip)

- The format follows QMK `dynamic_keymap` macros: sequences separated by `0x00`; actions start with prefix `0x01` followed by a tap, down, up or delay code. Before release: create a macro in VIA, read the buffer, change it in the app, write and read again; the result must match byte for byte.
- Slot count and buffer size are read with `0x0C` and `0x0D`.
- The editor uses the common subset: tap, down and up with 8 bit keycodes (`0x01 0x01|0x02|0x03 kc`), decimal delays (`0x01 0x04 digits... |`) and ASCII text `0x20-0x7E`. Anything else (for example 16 bit keycodes) is shown as a "raw" macro: it cannot be edited and is kept byte for byte unless cleared.
- Saving writes only the changed byte range (28 byte chunks) and then reads the whole buffer back to compare. Unchanged macros are not rewritten.

### 9.7 What VIA does not offer: wireless mode and battery

The definition only labels `2.4G`, `BLE1-3`, `USB` and `BAT` as keycodes. VIA has **no command to press a keycode** and **no command to read the battery or mode**.

| Ability | Status | Handling |
|---|---|---|
| Assign mode keycodes to keys | possible (normal keymap) | feature F10 |
| Switch mode from the app | not possible with standard VIA | explain the key combination; no fake buttons |
| Read battery or active mode | not available | status marked "needs firmware support" |
| Configure while in BLE or 2.4G mode | [A] probably no Raw HID | the app reports that no Raw HID interface was found and asks for the cable |

Possible way forward, in order: (a) ask the manufacturer about custom HID commands; (b) check whether `custom_get_value` on channel 0 returns anything (read only, Phase 0); (c) if not, F15 is dropped rather than faked.

---

## 10. Data model

```ts
interface DeviceDefinition {
  name: string;                       // "GEN 75"
  vendorId: number; productId: number;
  matrix: { rows: number; cols: number };
  keys: PhysicalKey[];                // parsed from KLE
  menus: MenuNode[];                  // lighting and so on
  customKeycodes: { name: string; title: string; shortName: string }[];
  layoutOptions: string[];
}
interface PhysicalKey {
  row: number; col: number;
  x: number; y: number; w: number; h: number; color: string;
  option?: { group: number; choice: number };
  encoder?: { index: number };
}
interface Backup {                    // the .json file the user downloads
  schemaVersion: 1;
  app: string; createdAt: string;
  device: { name: string; vendorId: string; productId: string;
            matrix: { rows: number; cols: number }; protocolVersion: number };
  keymap: { layers: string[][] };     // hex keycodes, row major
  lighting: Record<string, number | number[]> | null;
  macros?: { count: number; bytes: string } | null;   // buffer content in hex
  encoders?: string[][][] | null;     // [layer][knob][0 counterclockwise, 1 clockwise]
}
interface Profile {                   // IndexedDB store "profiles"
  id: string; name: string; note: string;
  createdAt: string; updatedAt: string;
  backup: Backup;
}
interface ProfileFile {               // exported profile
  schemaVersion: 1; kind: 'gen75-studio-profile';
  name: string; note: string; backup: Backup;
}
```

Backup import rules: reject a different VID/PID or matrix, more layers than the device has, or keycodes outside the protocol range, with a specific reason. VIA compatible export is F19 ([A] the format must be checked first).

**Profiles (F13).** At most 30; names are unique ignoring case (40 characters), notes 200 characters. Applying a profile uses the same flow as restoring a backup: strict validation, a summary of changes, a "before restore" snapshot, then read back verification. The user picks which parts to apply (keymap, knob, macros, lighting). The "active" profile is not stored: it is computed by comparing the keyboard with each profile, so it never goes stale; when nothing matches, the top bar marks the last applied profile as "changed". Import accepts profile files and plain backups, only stores them, and writes nothing to the keyboard.

**Compare (F18).** `compareBackups` compares any two backups (current keyboard, profile or snapshot) without writing: keycodes per layer and key, knob rotation, macros per slot (described in words) and lighting values. Parts that exist on one side only, or different layer and macro counts, are reported as notes, not differences. Old or damaged records in storage are filtered out.

**Storage.** The IndexedDB database `gen75-studio` is at version 2: the `profiles` store was added without touching `snapshots`. The migration from version 1 was tested in a browser with the old data intact.

---

## 11. Safety and write policy

1. **Phase 0 only reads.** No write or reset command is ever sent by the probe.
2. **Automatic snapshot** before the first change of each session.
3. **Dangerous commands are locked:** `bootloader_jump` (`0x0B`), `eeprom_reset` (`0x0A`), `macro_reset` (`0x10`), `dynamic_keymap_reset` (`0x06`); assigning `U_EE_CLR` needs a confirmation that names the effect. The client can only send read commands plus five write commands: `0x05` (one keycode), `0x07` and `0x09` (set and save lighting), `0x0F` (macro buffer), `0x15` (encoder keycode). Anything else is rejected before it reaches the device, and every write is rejected in read only mode. The desktop build checks the same list a second time in Rust.
4. **Keycodes are validated** before writing.
5. **Read back** after every write; if it fails, stop and tell the user.
6. **Unplugged while writing:** stop, show the status, offer to reconnect.
7. **Privacy:** all data stays local; no telemetry, server or account.
8. **Legal:** do not redistribute `gen75.bin` without permission; avoid the "ElecFox" name and logo in the app name.

---

## 12. Test strategy

| Level | Coverage |
|---|---|
| Unit | KLE parser (83 keys, canvas size), keycode codec (round trip 0-0xFFFF), `showIf` parser, macro codec, backup schema, language switching, presets against the definition |
| Simulator | `MockViaDevice` runs the VIA commands with an in memory EEPROM and fault injection |
| Integration | `ViaClient` against the simulator, including 28 byte chunked reads; the native transport against a fake bridge |
| Rust | report framing and the command allowlist (`cargo test`) |
| Manual (device) | connect, read, change one key, replug, persisted; lighting persisted; backup and restore identical; unplug while writing |
| Browsers | current Chrome and Edge on Windows 11 |

---

## 13. Roadmap

| Phase | Content | Status |
|---|---|---|
| **0: Discovery** | read only probe page in [`tools/probe/`](../tools/probe/index.html) | built and tested with a simulated device. The app itself has read the real keyboard; the probe page has not been run on it |
| **1: MVP** | F01-F09 | done; passes automated tests, build and browser tests with a simulated device. Writing from the app has worked on the real keyboard; replug behaviour is untested there |
| **2: Complete** | F10, F11, F12, F14, F16, F19 | F10, F11, F12, F14 and F16 (themes, Mac labels, English and Indonesian) done. F19 postponed until VIA's format can be checked. Offline PWA done (13.2). Macro round trip against a VIA made macro not tested |
| **3: Advanced** | F13, F18, flashing and desktop decision | F13 and F18 done and tested with a simulated device. Desktop build added later (13.3). Flashing stays no-go (13.1) |
| **4: Ease of use** | F20, F21 | done and tested with a simulated device |

### 13.1 Flashing and desktop decision (Phase 3)

**Decision at the time: no-go for firmware flashing and no-go for a desktop wrapper.** The flashing decision still stands. The desktop part was changed on 2026-12-04 at the owner's request (13.3): the desktop build adds convenience, not new device abilities.

Evidence:

| Finding | Source |
|---|---|
| Vector table of `gen75.bin` at offset 0: initial SP `0x20000400`, reset handler `0x00000191` (Thumb). The image is linked for base address 0x0, not 0x08000000 (typical for STM32), with no sign of a bootloader offset | [V] bin |
| The MCU cannot be identified from this, and it is unclear whether the file is a full flash image or a package for a vendor update tool | [A] |
| No bootloader, DFU or QMK strings in the image | [V] bin |
| The only bootloader path in VIA is `bootloader_jump` (`0x0B`). The client blocks it and it is unknown whether the factory firmware implements it | [V] code, [A] firmware |
| No firmware source and no known vendor update tool, so a board that fails to flash has no proven way back | [A] |
| WebHID cannot talk to a DFU bootloader (a different USB class) | [D] |

A wrong flash on a board with no proven recovery path can kill it for good, while every other feature works without flashing.

Conditions to reconsider flashing (all required):

1. The bootloader is identified: VID:PID in bootloader mode and a documented protocol.
2. Firmware source or an official recovery file is available.
3. A proven recovery path exists, for example a ROM bootloader or a spare board.
4. The firmware license allows it (section 11, item 8).

Needed from the owner to continue: the `tools/probe/` result from the real keyboard, the name and link of the vendor update tool if any, and the VID:PID in bootloader mode.

### 13.2 PWA and offline mode

One aim: the app still opens and works without internet (G5). Once the files are downloaded the app only talks to the keyboard over USB.

Contents:

- `public/manifest.webmanifest` and icons. Icons are generated by `tools/icons/make-icons.mjs` and committed.
- `tools/pwa/sw.template.js` and the plugin `tools/pwa/plugin.ts`. During `vite build` the plugin scans `dist/`, fingerprints every file (plus the worker template) and writes `dist/sw.js` with the file list and version. The version is the cache name.
- In the page: `src/pwa/`, the update banner, the "App and offline" card in Settings and the offline badge. The service worker is only registered in production builds, and never in the desktop build.

Decisions:

| Decision | Reason |
|---|---|
| Hand written service worker, no `vite-plugin-pwa` or Workbox | The need is small (one file list, one cache) and the logic stays readable and tested |
| A new version waits until the user asks for it | An automatic reload could cut a write to the keyboard and lose the undo history. The button is disabled while the store is busy, and pending lighting changes are written first |
| The page only reloads when the user asked | `clients.claim()` on first install also fires `controllerchange` |
| Cache matching uses `ignoreVary` | Some servers answer `Vary: Origin` while `crossorigin` module scripts send an Origin header that was absent at install time; without this the page was blank offline. Found by a real offline test; now covered by a regression test |
| A missing cache is refilled by the worker | A registration can outlive its cache |
| `caches.match` with `cacheName` instead of `caches.open` | `open` creates an empty cache |
| "Reset offline cache" button | A way out when the cache misbehaves; user data is not touched |

Hosting: WebHID and service workers need a secure context [D]. The app is served by GitHub Pages at https://dealnu.github.io/gen75-studio/ with HTTPS enforced. `.github/workflows/pages.yml` deploys `dist/` on every push to `main` after tests and build pass. `base: './'` is relative, so sub paths work [V].

Verification:

- [V] Unit tests for the plugin, for the rendered worker in a `vm` sandbox with a fake cache, and for the page life cycle.
- [V] Browser test of `vite preview` on `127.0.0.1`: offline with the server stopped, update flow, cache reset, cache refill.
- [V] Browser test of the Pages site: worker active with scope `/gen75-studio/`, files cached. The offline test with the network cut was only done locally.
- Not shown yet: the install prompt, WebHID in an installed app window, the banner at phone width.

### 13.3 Desktop build (Windows `.exe`)

**Aim:** one file that opens as an app, without a browser. The interface, the core and the tests are the same as the web version.

Contents:

- `src-tauri/`: a Tauri 2 shell. `src/hid.rs` offers four commands (list, open, send, close) built on `hidapi`.
- `src/core/transport/native.ts`: the same `Transport` interface as WebHID, over a small bridge that tests can fake.
- `src/platform/`: picks WebHID or the native bridge at run time.

Decisions:

| Decision | Reason |
|---|---|
| Tauri (Rust) rather than Electron or a native rewrite | Small download, uses the WebView2 runtime that Windows already has, and keeps all existing code. A native rewrite would not feel faster: the time is spent waiting for 32 byte HID reports |
| HID in Rust, not WebHID inside the web view | The WebHID device picker is reported not to appear in WebView2 |
| Only usage page `0xFF60`, usage `0x61` can be opened, and only allowlisted commands are sent | A second line of defence next to the TypeScript client; a test checks that both lists match |
| Two device handles, one only for reading | Writes never wait for a read timeout |
| Polling every 2 seconds to notice a plugged keyboard | Simple and enough; a keyboard the user disconnected on purpose is not reconnected |
| Portable `.exe`, no installer | One file to copy. Settings, profiles and snapshots are kept in the user's local app data |

Limits:

- Needs the Microsoft Edge WebView2 Runtime (included in Windows 11).
- The file is not code signed, so Windows SmartScreen warns on first start.
- Profiles and snapshots from the web version do not move over on their own; export and import them.
- No automatic update.

---

## 14. Risks and open questions

| # | Risk | Mitigation |
|---|---|---|
| R1 | The factory firmware differs from standard VIA | Phase 0 and a simulator that follows real behaviour |
| R2 | Raw HID only works over USB | explicit detection and a "use the USB cable" message |
| R3 | Battery and mode cannot be read | F15 is optional; nothing is faked |
| R4 | A write damages the keymap or EEPROM | snapshot, read back, debounce, locked dangerous commands |
| R5 | Mistakes in the definition JSON (section 2) | fix the definition; test with the canvas and layout options |
| R6 | Limited browser support | clear message; the desktop build (13.3) does not need a browser |
| R7 | Trademark and copyright | neutral name, no redistribution of the firmware |

**Open questions** (the answers change the design):

1. What is the exact product name or shop link? A search found no "ElecFox Gen 75".
2. Where does `gen75.bin` come from (official site, vendor update tool)? Is there QMK source or an update tool from the manufacturer?
3. Does the keyboard work in usevia.app with this JSON today? What is missing there?
4. Does the board really have a rotary knob?
5. Is the app for personal use or will it be shared with other buyers?
6. Which three features matter most?

---

## Appendix A: the 11 Gen 75 keycodes

| Name | Description in the definition | Assumed function | Risk |
|---|---|---|---|
| `2.4G` | Set to 2.4G working mode | switch to the 2.4G dongle | low |
| `BLE1`, `BLE2`, `BLE3` | Set to Bluetooth Channel 1/2/3 working mode | switch to a Bluetooth slot | low |
| `USB` | Set to USB working mode | switch to cable mode | low |
| `BAT` | Querying Battery Status | show the battery level (probably on the LEDs) [A] | low |
| `WLO` | Lock WIN | lock the Windows key | low |
| `SIX_N` | Full-key six-key switch | switch between 6KRO and NKRO [A] (guessed from the name and the two keyboard descriptors) | medium |
| `FN_ALT` | Switch multimedia function keys | swap the F row with media functions [A] | low |
| `RTOG` | Toggle led lighting on or off | lights on or off | low |
| `U_EE_CLR` | Customize the reset button | reset settings or EEPROM [A] | **high** |

## Appendix B: sources

- VIA documentation: [caniusevia.com](https://www.caniusevia.com/), [Specification](https://www.caniusevia.com/docs/specification), [What's New](https://www.caniusevia.com/docs/whats_new), [V3 changes](https://www.caniusevia.com/docs/v3_changes), [Supported keyboards](https://www.caniusevia.com/docs/supported_keyboards).
- Project files: `GEN 75.JSON` and `gen75.bin` (the USB and HID descriptors were read directly from the file bytes).
- Closest product found by search: [ELECFOX INKY75 (manual)](https://manuals.plus/elec-fox/inky75-aluminum-custom-mechanical-keyboard-manual).
