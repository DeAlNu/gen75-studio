# User guide

**English** · [Bahasa Indonesia](GUIDE.id.md) · [Back to the front page](../README.md)

## Getting started

1. Connect the keyboard with the **USB cable** and set it to wired mode. Settings cannot be changed over 2.4G or Bluetooth.
2. Close VIA tabs and other apps that talk to the keyboard.
3. Start the Windows app, or open https://dealnu.github.io/gen75-studio/ in Chrome or Edge and click **Connect keyboard**.
4. Before your first change, open **Backup** and download a backup file.

Without a keyboard, click **Try without a keyboard (simulation)**. Nothing is sent to any device.

## Easy and Advanced

The app opens in **Easy** mode. The switch in the top bar (also in Settings) turns on **Advanced**.

| Section | Easy | Advanced adds |
|---|---|---|
| Keymap | plain categories (letters, movement, shortcuts, media, board functions, macros) and ready setups | the full keycode palette with a free keycode field, matrix position, optional coordinates and hex values |
| Lighting | themes, color swatches and sliders, brightness and speed in percent, effects by name | the manual controls from the device definition, hex code, hue and saturation numbers |
| Macros | templates, recording, a readable list of what the macro does | the editor for each single action |
| Compare | hidden | shown |

## What each section does

- **Keymap**: all layers on a picture of the keyboard, single or multi key selection, search, 27 everyday Windows shortcuts that fit on one key, undo and redo.
- **Ready setups**: nine changes in one click, such as Caps Lock as Ctrl or Esc, no Windows key while gaming, a Mac style bottom row, arrows on I J K L, media control on the arrow keys and a number pad. The keys to be changed are listed first, and one undo takes the whole setup back.
- **Knob rotation**: what a turn to the left and to the right does, per layer.
- **Lighting**: 16 themes, 24 ready colors, a rainbow slider and a pale to vivid slider, picking a color from the screen where the browser allows it, and the 45 effects of the board under plain names. Changes are saved to the keyboard once the slider stops.
- **Gen 75 functions**: the eleven keycodes of this board (connection mode, Win lock and others), explained and assigned to a key in one click.
- **Macros**: 16 templates (type a text, email or signature, open a website or program, edit a line, screenshot, lock the PC, mute in a meeting), a recorder, an action editor and a memory indicator.
- **Tester**: see below.
- **Profiles**: save the keyboard state under a name (up to 30), switch from the top bar with a summary of changes and a confirmation, choose which parts to apply, export and import profile files.
- **Compare** (Advanced): differences between the current keyboard, a profile or a snapshot, without writing anything.
- **Backup**: a JSON file with keymap, knob, macros and lighting, plus automatic snapshots. Restoring shows the changes first.
- **Settings**: language (English or Bahasa Indonesia), theme, Easy or Advanced.

The ready setups, shortcuts and macro templates are written for Windows with a US keyboard layout.

## Testing the keys

Open **Tester** and press keys. A key lights up while held and keeps its color afterwards, so the untested ones stand out. Positions are read from the keyboard itself, so Fn and the knob press are seen too.

- While the test runs, keys do nothing else in the app. Click **Pause** or hold **Esc** to stop.
- The Windows key and Alt+Tab belong to Windows. On the factory layout, **Fn+Win** locks the Windows key; press it again to unlock.
- On the factory layout, **Fn+E, R, T or Y** moves the keyboard to Bluetooth or 2.4G, which ends the USB connection (Fn+U goes back). **Fn+`** holds the keyboard's reset function, so leave it alone.

## The knob

Pressing the knob is a function built into the keyboard: it switches the knob between PC volume and keyboard backlight. A double or triple press cannot be set from this app or from VIA.

What a turn does can be set per layer. To control the screen brightness of a laptop with Fn and the knob:

1. Open **Keymap** and select layer 2.
2. In **Knob rotation**, click **Turn left**, then pick **Bri-** in the Media category.
3. Click **Turn right** and pick **Bri+**.

This replaces what Fn and a turn did before. External monitors usually ignore these keys.

## Safety

- Every session starts with an automatic snapshot.
- Only a fixed list of commands is ever sent to the keyboard. Firmware flashing, EEPROM reset and bootloader commands are not on it.
- Every write is read back and checked.
- Keycodes that can lock you out ask for confirmation.
- Keyboards with a VIA protocol older than 12 open in read only mode.

## Not there yet

- Saving and loading VIA's own file format.
- Firmware flashing, which is left out on purpose (see [DESIGN.md](DESIGN.md), section 13.1).

## What has been checked

- The protocol layer, the store and the interface are tested with a simulated device.
- On a real Gen 75, reading works, changes made from the app have worked, and the Tester has been confirmed. Not every feature has been exercised on hardware.
- The macro format follows QMK and has not been compared with a macro made in VIA on a real device.
- In the Windows app, saving a backup file works. Picking a color from the screen has not been tried there yet.
- The web version opens with the network cut after one visit; this was checked in Edge with the browser set to offline.

## Questions

**Windows says it protected your PC.** The app is not code signed, which costs money every year. Click **More info**, then **Run anyway**. If you would rather not, use the web version or [build it yourself](DEVELOPMENT.md).

**Which keyboards work?** Only the ElecFox Gen 75 (USB ID `36B0:3077`).

**Do I have to install anything?** No. The Windows app is a single file. It uses the WebView2 Runtime, which Windows 11 already has.

**Where are my profiles kept?** In the app's data folder, `%LOCALAPPDATA%\io.github.dealnu.gen75studio`. Profiles made in the browser stay in the browser; export them there and import them in the app.

**Something broke.** Restore a backup or a snapshot in **Backup**, then [open an issue](https://github.com/DeAlNu/gen75-studio/issues) and say what you did.
