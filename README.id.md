# Gen75 Studio

[English](README.md) · **Bahasa Indonesia**

Aplikasi konfigurasi untuk keyboard ElecFox Gen 75 (75%, mode kabel, 2.4G, Bluetooth). Idenya mirip VIA, tetapi khusus papan ini: definisi sudah tertanam, setiap sesi dimulai dengan snapshot otomatis, dan antarmukanya berbahasa Inggris atau Indonesia.

Proyek pribadi, belum ada rilis. Bukan produk resmi pabrikan.

**Pakai di browser:** https://dealnu.github.io/gen75-studio/ (Chrome atau Edge; diperbarui dari `main`). Versi `.exe` untuk Windows bisa dibangun dari kode sumber, lihat di bawah.

## Mudah dan Advanced

Aplikasi terbuka dalam mode **Mudah**. Tombol di bilah atas (juga di Setelan) menyalakan mode **Advanced**.

| Bagian | Mudah | Tambahan di Advanced |
|---|---|---|
| Keymap | kategori sederhana (huruf, gerak, pintasan, media, fungsi papan, makro) dan susunan siap pakai | palet keycode lengkap dengan kolom keycode bebas, posisi matriks, koordinat dan nilai hex bila diinginkan |
| Lighting | tema, petak warna dan penggeser, kecerahan dan kecepatan dalam persen, efek dengan nama | kontrol manual dari definisi perangkat, kode hex, angka hue dan saturation |
| Makro | template, perekam, daftar isi makro yang mudah dibaca | editor untuk tiap aksi |
| Bandingkan | disembunyikan | ditampilkan |

## Fitur

- **Sambung** lewat WebHID di browser, atau langsung di aplikasi desktop, dengan sambung ulang otomatis.
- **Keymap** semua layer: kanvas dari definisi, pilih satu atau beberapa tombol, palet keycode dengan pencarian, 27 pintasan Windows sehari-hari yang cukup satu tombol, undo dan redo.
- **Susunan siap pakai**: sembilan perubahan sekali klik, misalnya Caps Lock menjadi Ctrl atau Esc, tombol Windows mati saat bermain game, baris bawah gaya Mac, panah di I J K L, kontrol media di tombol panah, dan numpad. Tombol yang akan diubah ditampilkan dulu, dan satu kali undo mengembalikan semuanya.
- **Putaran knob**: keycode searah dan berlawanan jarum jam per layer, bila firmware mendukung encoder map.
- **Fungsi Gen 75**: sebelas keycode khas papan ini (mode koneksi, Win-lock, dan lainnya) dengan penjelasan, dipasang ke tombol lewat satu klik.
- **Makro**: 16 template (ketik teks, email, atau tanda tangan, buka situs atau program, sunting baris, tangkap layar, kunci PC, bisukan rapat), perekam, editor aksi, indikator memori, draf yang disimpan sekaligus dan diverifikasi.
- **Tester**: membaca keadaan matriks langsung dari keyboard (termasuk Fn dan knob), dengan cadangan lewat event browser. Selama tes berjalan, ketikan tidak memengaruhi aplikasi; klik Jeda atau tahan Esc untuk berhenti. Balasan yang hilang dicoba ulang, tes tidak ikut berhenti.
- **Lighting**: 16 tema, 24 warna siap pakai, penggeser pelangi dan penggeser pucat ke pekat, ambil warna dari layar bila browser mengizinkan, dan 45 efek bawaan dengan nama yang mudah dipahami. Perubahan disimpan ke keyboard setelah berhenti digeser.
- **Profil**: simpan keadaan keyboard sebagai profil bernama (sampai 30), tukar cepat dari bilah atas dengan ringkasan perubahan dan konfirmasi, pilih bagian yang diterapkan, ekspor dan impor berkas profil.
- **Bandingkan**: selisih antara keyboard sekarang, profil, atau snapshot, tanpa menulis apa pun.
- **Backup** berkas JSON (keymap, knob, makro, lighting) dan snapshot otomatis; pemulihan menampilkan ringkasan perubahan dulu.
- **Keselamatan**: mode baca saja untuk protokol di bawah 12, daftar putih perintah HID, verifikasi baca-ulang setiap tulis, konfirmasi untuk keycode berisiko.
- **Mode simulasi** untuk mencoba tanpa keyboard.
- **Offline**: versi web adalah PWA yang tetap terbuka tanpa internet setelah termuat; versi baru menunggu sampai diminta.
- **Bahasa**: Inggris (default) dan Indonesia, diganti di Setelan.

Susunan siap pakai, pintasan, dan template makro dibuat untuk Windows dengan tata letak keyboard US.

Belum ada: format simpan dan muat VIA. Flashing firmware sengaja tidak dibuat, lihat [`DESIGN.id.md`](DESIGN.id.md) bagian 13.1.

## Menjalankan saat pengembangan

Butuh Node 20 atau lebih baru.

```bash
npm install
npm run dev
```

Buka alamat yang tampil di Chrome atau Edge. Untuk keyboard asli: sambung lewat kabel USB dan tutup tab VIA atau aplikasi lain yang memakainya. Tanpa keyboard, klik tombol simulasi di layar sambung.

Perintah lain:

```bash
npm test
npm run typecheck
npm run build
```

Mode offline hanya berlaku pada hasil build yang disajikan dari `localhost`, `127.0.0.1`, atau HTTPS:

```bash
npm run build
npm run preview
```

## Aplikasi desktop (Windows)

Versi desktop adalah satu berkas `.exe` yang dibuat dengan Tauri 2. Yang perlu dipasang sekali:

- [Rust](https://rustup.rs) (toolchain MSVC),
- Microsoft C++ Build Tools dengan beban kerja "Desktop development with C++",
- WebView2 Runtime, sudah bagian dari Windows 11.

```bash
npm install
npm run desktop:build
```

Hasilnya `src-tauri/target/release/Gen75Studio.exe`. Berkasnya portabel: salin ke mana saja lalu jalankan. Karena tidak ditandatangani, Windows SmartScreen memberi peringatan saat pertama dibuka. Profil dan snapshot dari versi browser tidak pindah sendiri; ekspor di sana lalu impor di aplikasi.

Untuk pengembangan dengan muat ulang otomatis pakai `npm run desktop`. Tes Rust dijalankan dengan `cargo test --manifest-path src-tauri/Cargo.toml` setelah `npm run build`.

## Isi repo

| Jalur | Keterangan |
|---|---|
| `src/` | kode aplikasi (React, TypeScript) |
| `src-tauri/` | cangkang desktop dan akses HID native (Rust) |
| `test/` | tes unit untuk inti aplikasi dan store |
| `DESIGN.md`, `DESIGN.id.md` | rancangan lengkap dalam bahasa Inggris dan Indonesia: fakta perangkat, fitur, UI, arsitektur, protokol, peta jalan |
| `prototype/index.html` | prototipe UI statis awal |
| `tools/probe/` | halaman probe WebHID yang hanya membaca, untuk memeriksa kemampuan firmware |
| `tools/pwa/` | templat service worker dan plugin build yang menyisipkan daftar berkas serta versi |
| `tools/icons/` | skrip pembuat ikon; hasilnya ada di `public/` |
| `public/` | manifest aplikasi dan ikon |
| `.github/workflows/` | CI (typecheck, tes, build) dan deploy ke GitHub Pages |
| `GEN 75.JSON` | definisi VIA v3 bawaan pabrikan, dibaca langsung oleh aplikasi |

Berkas firmware pabrikan (`gen75.bin`) sengaja tidak disertakan.

## Status

- Lapisan protokol, store, dan UI diuji dengan perangkat simulasi: tes unit, typecheck, build produksi, dan uji manual di browser.
- Pada Gen 75 asli baru **pembacaan** yang diperiksa: protokol 12, 4 layer, 16 slot makro, putaran knob, dan lighting terbaca tanpa peringatan, semua tombol keymap pabrik punya nama, dan backup keyboard itu lolos pemeriksaan pemulihan. **Penulisan belum pernah dicoba pada perangkat nyata.** Unduh backup sebelum perubahan pertama.
- Percobaan pertama pada perangkat nyata menunjukkan Tester menyalakan tombol yang salah. Permintaan keadaan matriks untuk protokol 12 sudah dibetulkan dan posisi tombolnya sudah dikonfirmasi di keyboard. Coba ulang setelah balasan hilang dan penahanan tombol dari halaman sudah tercakup tes dan diperiksa di browser dengan simulator, belum dikonfirmasi di keyboard.
- Mode offline sudah diuji pada build lokal (halaman tetap tampil dengan server dimatikan, alur pembaruan, setel ulang cache). Di situs Pages worker terpasang dan berkas tersimpan; uji dengan jaringan putus belum dilakukan di sana.
- Di aplikasi desktop, simpan berkas dan ambil warna dari layar belum dicoba.
- Penulisan hanya dibuka untuk protokol VIA 12 ke atas.
- Format makro mengikuti QMK dan belum dibandingkan dengan makro buatan VIA pada perangkat nyata.
