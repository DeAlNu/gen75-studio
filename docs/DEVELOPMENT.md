# Development

**English** · [Bahasa Indonesia](DEVELOPMENT.id.md) · [Back to the front page](../README.md)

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

The result is `src-tauri/target/release/Gen75Studio.exe`. It is a portable file: copy it anywhere and run it. It is not code signed, so Windows SmartScreen warns on first start.

For development with live reload use `npm run desktop`. Rust tests run with `cargo test --manifest-path src-tauri/Cargo.toml` after `npm run build`.

## Releases

1. Set the version in `package.json`.
2. Run the tests and `npm run desktop:build` on a clean working tree.
3. Tag the commit `vX.Y.Z` and publish a GitHub release with the `.exe` and its SHA-256.

The web version is deployed to GitHub Pages from every push to `main`.

## Repository layout

| Path | Content |
|---|---|
| `src/` | application code (React, TypeScript) |
| `src-tauri/` | desktop shell and native HID access (Rust) |
| `test/` | unit tests for the core and the store |
| `docs/` | user guide, these notes, the design document and the early UI mockup |
| `tools/probe/` | a read only WebHID probe page that checks what the firmware supports |
| `tools/pwa/` | service worker template and the build plugin that fills in the file list and version |
| `tools/icons/` | icon generator; results are in `public/` |
| `public/` | web app manifest and icons |
| `site/` | the video page, added to the site by the deploy workflow together with the videos from release v0.1.2 |
| `.github/workflows/` | CI (typecheck, tests, build) and the GitHub Pages deploy |
| `GEN 75.JSON` | the manufacturer's VIA v3 definition, read by the app |

The manufacturer firmware file (`gen75.bin`) is not included on purpose.

## Design

[DESIGN.md](DESIGN.md) holds the device facts, feature list, interface, architecture, protocol notes and roadmap.
