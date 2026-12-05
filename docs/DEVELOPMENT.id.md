# Pengembangan

[English](DEVELOPMENT.md) · **Bahasa Indonesia** · [Kembali ke halaman depan](../README.id.md)

## Menjalankan saat pengembangan

Perlu Node 20 atau lebih baru.

```bash
npm install
npm run dev
```

Buka alamat yang tampil di Chrome atau Edge. Untuk keyboard asli: sambungkan dengan kabel USB dan tutup tab VIA atau aplikasi lain yang memakainya. Tanpa keyboard, klik "Coba tanpa keyboard (simulasi)".

Perintah lain:

```bash
npm test
npm run typecheck
npm run build
```

Mode offline hanya bekerja pada build yang disajikan dari `localhost`, `127.0.0.1`, atau HTTPS:

```bash
npm run build
npm run preview
```

## Aplikasi desktop (Windows)

Build desktop berupa satu `.exe` yang dibuat dengan Tauri 2. Sekali saja perlu:

- [Rust](https://rustup.rs) (toolchain MSVC),
- Microsoft C++ Build Tools dengan workload "Desktop development with C++",
- WebView2 Runtime, yang sudah ada di Windows 11.

```bash
npm install
npm run desktop:build
```

Hasilnya `src-tauri/target/release/Gen75Studio.exe`. Berkas ini portabel: bisa disalin ke mana saja lalu dijalankan. Karena belum ditandatangani, Windows SmartScreen akan memberi peringatan saat pertama dibuka.

Untuk pengembangan dengan muat ulang langsung, pakai `npm run desktop`. Tes Rust dijalankan dengan `cargo test --manifest-path src-tauri/Cargo.toml` setelah `npm run build`.

## Rilis

1. Atur versi di `package.json`.
2. Jalankan tes dan `npm run desktop:build` pada working tree yang bersih.
3. Beri tag `vX.Y.Z` pada commit lalu terbitkan rilis GitHub berisi `.exe` dan SHA-256-nya.

Versi web di-deploy ke GitHub Pages dari setiap push ke `main`.

## Susunan repo

| Path | Isi |
|---|---|
| `src/` | kode aplikasi (React, TypeScript) |
| `src-tauri/` | cangkang desktop dan akses HID native (Rust) |
| `test/` | tes unit untuk inti dan store |
| `docs/` | panduan pemakaian, catatan ini, dokumen rancangan, dan prototipe UI awal |
| `tools/probe/` | halaman probe WebHID yang hanya membaca, untuk memeriksa kemampuan firmware |
| `tools/pwa/` | template service worker dan plugin build yang mengisi daftar berkas serta versinya |
| `tools/icons/` | pembuat ikon; hasilnya di `public/` |
| `public/` | manifest dan ikon aplikasi web |
| `site/` | halaman video, ditambahkan ke situs oleh workflow deploy bersama video dari rilis v0.1.2 |
| `.github/workflows/` | CI (typecheck, tes, build) dan deploy GitHub Pages |
| `GEN 75.JSON` | definisi VIA v3 dari pabrikan, dibaca aplikasi |

Berkas firmware pabrikan (`gen75.bin`) sengaja tidak disertakan.

## Rancangan

[DESIGN.id.md](DESIGN.id.md) berisi fakta perangkat, daftar fitur, antarmuka, arsitektur, catatan protokol, dan peta jalan.
