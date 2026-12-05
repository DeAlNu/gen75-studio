<p align="center">
  <img src="docs/images/banner.png" width="100%" alt="Gen75 Studio: remap, light and test your ElecFox Gen 75">
</p>

<p align="center">
  <a href="https://dealnu.github.io/gen75-studio/"><img src="https://img.shields.io/badge/Open_in_your_browser-ff7a1a?style=for-the-badge" height="40" alt="Open in your browser"></a>
  &nbsp;
  <a href="https://github.com/DeAlNu/gen75-studio/releases/latest"><img src="https://img.shields.io/badge/Download_for_Windows-1f2430?style=for-the-badge" height="40" alt="Download for Windows"></a>
</p>

<p align="center">
  <a href="https://github.com/DeAlNu/gen75-studio/releases/latest"><img src="https://img.shields.io/github/v/release/DeAlNu/gen75-studio?label=version&color=3ddc97" alt="Latest version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-3ddc97" alt="MIT license"></a>
  <a href="https://github.com/DeAlNu/gen75-studio/actions/workflows/ci.yml"><img src="https://github.com/DeAlNu/gen75-studio/actions/workflows/ci.yml/badge.svg" alt="Build status"></a>
</p>

<p align="center"><b>English</b> | <a href="README.id.md">Bahasa Indonesia</a></p>

A free app for the **ElecFox Gen 75** keyboard. Change what any key does, pick your lighting, put a whole shortcut on one key and check that every switch works. It runs in Chrome or Edge, or as a single Windows file with nothing to install.

<p align="center">
  <img src="docs/images/demo.gif" width="800" alt="Caps Lock turned into Ctrl, a rainbow lighting theme picked, then keys lighting up in the tester">
</p>
<p align="center"><sub>Recorded in simulation mode, which works without a keyboard.</sub></p>

## Watch it

<p align="center">
  <a href="https://dealnu.github.io/gen75-studio/watch.html#preview"><img src="docs/images/video-ad.png" width="49%" alt="Play the 30 second preview"></a>
  <a href="https://dealnu.github.io/gen75-studio/watch.html#tour"><img src="docs/images/video-tour.png" width="49%" alt="Play the 78 second tour"></a>
</p>
<p align="center"><sub>Music and captions. The files are also attached to <a href="https://github.com/DeAlNu/gen75-studio/releases/tag/v0.1.2">release 0.1.2</a>.</sub></p>

## Start in a minute

1. Plug the keyboard in with its **USB cable** and set it to wired mode.
2. Open [the web app](https://dealnu.github.io/gen75-studio/) in Chrome or Edge, or get `Gen75Studio.exe` from the [latest release](https://github.com/DeAlNu/gen75-studio/releases/latest).
3. Click **Connect keyboard**. Before the first change, save a file under **Backup**.

No keyboard at hand? Click **Try without a keyboard (simulation)**.

Windows may say it protected your PC, because the app is not code signed. Click **More info**, then **Run anyway**. The release page lists the file's SHA-256 if you would like to check it.

## Change any key

Click a key on the picture, then pick what it should do: a letter, a shortcut such as Copy or Screenshot, a media control or a board function. The knob can be set too.

<img src="docs/images/keymap.png" width="100%" alt="The keyboard picture with Caps Lock selected and a list of Windows shortcuts">

Or start from a ready setup. The keys that will change are listed before anything does.

<img src="docs/images/ready-setups.png" width="100%" alt="Ready setups such as Caps Lock as Ctrl, no Windows key while gaming and arrows on I J K L">

## Light it your way

Start from one of 16 themes, or choose a color from swatches and sliders. All 45 effects of the board are listed under plain names.

<img src="docs/images/lighting.png" width="100%" alt="A lighting preview above sixteen themes">

<img src="docs/images/colors.png" width="100%" alt="Color swatches with sliders for hue and strength">

## One key, many keystrokes

Macro templates fill themselves in: your email address, a website or program to open, mute in a meeting, lock the PC. Or record your own.

<img src="docs/images/macros.png" width="100%" alt="Sixteen macro templates and the form for an email address">

## Check every switch

Press keys and watch them light up. Positions are read from the keyboard itself, so Fn and the knob show up as well, and the keys that stay grey are the ones still to try.

<img src="docs/images/tester.png" width="100%" alt="The tester with W A S D held down and other tested keys marked">

## Easy to take back

- A snapshot of the keyboard is saved every time it connects.
- Ctrl+Z takes back a key change.
- Profiles switch between setups, and show what will change first.
- A backup file brings keys, knob, macros and lighting back.
- Only a fixed list of commands is ever sent to the keyboard. Flashing firmware is not on it.

## Good to know

**Is it from ElecFox?** No. It is an independent project and works only with the Gen 75 (USB ID `36B0:3077`).

**Does it work over 2.4G or Bluetooth?** Settings are changed over the cable. They are stored on the keyboard itself.

**Mac or Linux?** The web app needs Chrome or Edge. It has only been used on Windows, and the ready setups and macro templates assume Windows with a US layout.

**What does it cost?** Nothing. No account, no tracking, and the web version keeps working offline after the first visit.

## Documentation

- [User guide](docs/GUIDE.md): every section, the knob, the tester and common questions
- [Development](docs/DEVELOPMENT.md): run it, build the Windows app, repository layout
- [Design](docs/DESIGN.md): device facts, protocol notes and roadmap

## Support the project

Gen75 Studio is free and stays free. If it saved you some time:

- leave a star, so other Gen 75 owners can find it;
- pass it on to someone with the same keyboard;
- [report a problem or ask for a feature](https://github.com/DeAlNu/gen75-studio/issues).

A coffee is welcome too, and entirely optional.

[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-buy%20a%20coffee-FF5E5B?logo=kofi&logoColor=white)](https://ko-fi.com/destianaldinugraha)

The code is under the [MIT license](LICENSE). `GEN 75.JSON` is the manufacturer's VIA definition. ElecFox and Gen 75 belong to their owners.
