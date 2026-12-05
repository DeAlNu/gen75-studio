# Rancangan Software App: ElecFox Gen 75

[English](DESIGN.md)

**Nama kerja:** Gen75 Studio (sengaja tidak memakai kata "ElecFox" agar tidak tampak sebagai produk resmi pabrikan)
**Status:** draf v0.2, pertama ditulis 2026-11-07
**Dasar rancangan:** berkas proyek (`GEN 75.JSON`, `gen75.bin`), dokumentasi VIA di caniusevia.com, dan spesifikasi QMK/VIA yang diketahui.
**Prototipe UI:** [`prototype/index.html`](prototype/index.html) (mockup statis awal; tidak terhubung ke keyboard).

Tingkat keyakinan setiap klaim:

| Tanda | Arti |
|---|---|
| [V] | Terverifikasi langsung dari berkas proyek atau lewat pengujian |
| [D] | Dari dokumentasi VIA/QMK atau pengetahuan umum; belum dicek pada perangkat |
| [A] | Asumsi atau dugaan; harus diuji pada perangkat sebelum dijadikan fitur |

---

## 0. Ringkasan keputusan

1. **Bentuk app: web app (PWA) berbasis WebHID**, mirip usevia.app tetapi khusus Gen 75, ditambah versi desktop Windows dengan antarmuka yang sama (13.3). Definisi papan sudah tertanam, jadi tidak perlu memuat JSON manual atau menyalakan tab Design.
2. **Protokol: tetap memakai protokol VIA di atas Raw HID.** Firmware sudah memilikinya [V] (usage page `0xFF60`, usage `0x61`, report 32 byte). Tidak perlu perubahan firmware.
3. **Nilai tambah dibanding VIA:** pemetaan cepat fungsi khas Gen 75 (2.4G/BLE1-3/USB, Win-lock, NKRO, dll.), backup, restore, dan profil, editor makro yang lebih nyaman, tester dengan heatmap, mode Mudah dengan tema, susunan siap pakai, dan template makro (kontrol manual ada di Advanced, 7.5), validasi lebih ketat sebelum menulis, serta antarmuka Inggris dengan pilihan Indonesia.
4. **Batasan yang harus diterima:** konfigurasi hampir pasti **hanya lewat kabel USB** [A], dan **membaca baterai atau mode aktif tidak ada di protokol VIA standar**.
5. **Tidak ada flashing firmware.** Bootloader belum teridentifikasi dan risiko merusak papan tinggi (13.1).
6. **Urutan kerja:** Fase 0 probe perangkat read-only, Fase 1 MVP (keymap, lighting, backup), Fase 2 (makro, tester, panel perangkat), Fase 3 (profil, keputusan desktop dan flashing), Fase 4 (kemudahan pakai).

---

## 1. Fakta perangkat

| Item | Nilai | Sumber |
|---|---|---|
| Nama di definisi | `GEN 75` | [V] JSON |
| USB VID:PID | `0x36B0 : 0x3077` | [V] JSON, [V] device descriptor di `gen75.bin` (offset 73.274), [V] dilaporkan Windows saat keyboard terpasang |
| Matriks | 6 baris × 16 kolom = 96 slot; **83 posisi dipakai** (82 tombol + tombol tekan knob), 13 slot kosong | [V] JSON |
| Layout fisik | 75% ANSI; baris F + knob kanan atas; kolom kanan Del/PgUp/PgDn/Home/End; panah terpisah | [V] JSON |
| Lighting | RGB matrix QMK (channel 3), **45 efek** (+ opsi `none`; total 46 entri), brightness **0-160**, speed 0-255, color picker | [V] JSON |
| Keycode kustom | 11: `2.4G, BLE1, BLE2, BLE3, USB, BAT, WLO, SIX_N, FN_ALT, RTOG, U_EE_CLR` | [V] JSON |
| Berkas firmware | `gen75.bin`, 76.304 byte, tabel vektor ARM Cortex-M di offset 0, **tidak terenkripsi** (entropi 6,8 bit/byte, normal untuk kode biasa) | [V] bin |
| USB device descriptor | USB 2.0, EP0 64 B, bcdDevice 0.02, 1 konfigurasi | [V] bin |
| String USB | Manufacturer `RDMCTMZT`, Product `Gaming keyboard` (bukan "GEN 75") | [V] bin |
| Antarmuka HID | Keyboard (boot), **Raw HID `0xFF60/0x61`, in/out masing-masing 32 B, tanpa Report ID**, Mouse, dan Keyboard kedua (kemungkinan jalur NKRO) | [V] bin; antarmuka Raw HID muncul sebagai `MI_01` di Windows [V] |
| Jumlah layer, slot makro, buffer makro, putaran knob | 4 layer, 16 slot makro, 322 byte, putaran terbaca dan berbeda per layer | [V] dibaca dari keyboard asli |
| Bootloader | tidak teridentifikasi (tidak ada string QMK/DFU/bootloader di image) | [A] |
| Versi protokol VIA | 12, penulisan dibuka, tanpa peringatan saat membaca | [V] dilaporkan keyboard asli |

Catatan: pencarian web tidak menemukan halaman produk publik "ElecFox Gen 75" (yang terdekat: ELECFOX INKY75). Karena itu spesifikasi di atas dibangun dari berkas proyek, bukan dari brosur pabrikan.

### Konsekuensi desain dari temuan ini

- Perangkat dikenali lewat **VID/PID + usage Raw HID**, bukan lewat nama. Filter WebHID: `{ vendorId: 0x36B0, productId: 0x3077, usagePage: 0xFF60, usage: 0x61 }`.
- Koleksi keyboard dan mouse di perangkat ini tidak bisa dibuka WebHID (diblokir browser), tetapi koleksi Raw HID vendor-defined bisa [D]. Itu satu-satunya yang dibutuhkan.
- Report tanpa Report ID: pakai `sendReport(0, data32)` dan baca `inputreport` dengan `reportId === 0`.

---

## 2. Temuan pada `GEN 75.JSON`

| # | Temuan | Dampak | Saran |
|---|---|---|---|
| 1 | `GEN 75.JSON` dan `GEN 75 (1).JSON` identik (hash SHA-256 sama) | tidak ada | hapus satu |
| 2 | Opsi layout **"Caps Lock"** (toggle) hanya punya pilihan 0 (`3,0\n\n\n0,0`); tidak ada tombol untuk pilihan 1 | dokumentasi VIA mewajibkan setiap pilihan menutupi area yang sama, dan tidak menjelaskan apa yang terjadi bila tombol pilihan 1 tidak ada; kemungkinan tombol Caps hilang saat opsi dinyalakan [A] | hapus `layouts.labels` atau tambahkan varian tombolnya |
| 3 | Knob `0,15` memakai koordinat matriks `0,15` plus label tengah ` e0 ` (dengan spasi di sekitarnya) | [V] pola ini sesuai dokumentasi VIA untuk encoder **dengan tombol tekan** (`e0` = encoder indeks 0). Putaran baru bisa di-remap bila firmware memakai `ENCODER_MAP_ENABLE` dengan encoder map [A]; spasi di sekitar `e0` mungkin perlu dihapus bila tidak di-trim | Fase 0: baca `dynamic_keymap_get_encoder` (`0x14`); bila gagal, putaran tidak bisa diubah |
| 4 | Brightness dibatasi `0-160` (standar QMK 0-255) | kemungkinan sengaja (batas arus/baterai) | app harus membaca batas dari definisi, bukan hardcode |
| 5 | Panah kanan (`5,15`) di x = 15,25u, sedangkan kolom kanan (End, dll.) di x = 15,5u | selisih 0,25u di kanvas; kosmetik | cocokkan dengan papan fisik |
| 6 | Posisi matriks tidak berurutan (mis. `2,14` di baris F, `3,14` di baris Tab) | normal untuk PCB nyata | tester/heatmap wajib memakai peta dari definisi, jangan asumsi urut |

---

## 3. Tujuan, non-tujuan, pengguna

**Tujuan**

- G1. Remap semua tombol di semua layer, aman, dengan undo/redo.
- G2. Kendali lighting penuh sesuai definisi (45 efek, brightness, speed, warna).
- G3. Akses mudah ke 11 keycode khas Gen 75.
- G4. Backup/restore dan profil yang bisa dibagikan.
- G5. Tanpa instalasi di browser dan tetap bisa dibuka offline (PWA); satu berkas `.exe` bagi yang lebih suka aplikasi.
- G6. **Tidak pernah merusak keyboard**: kebijakan penulisan ketat (bagian 11).

**Non-tujuan v1**

- Flashing firmware, atau mengubah firmware.
- Editor RGB per-tombol ([A] firmware tampaknya hanya mendukung efek; belum dipastikan).
- Aplikasi ponsel; sinkronisasi cloud; akun pengguna.
- Makro yang dijalankan di sisi PC (berbeda dari makro yang tersimpan di keyboard).

**Pengguna:** (1) pemilik sekaligus pengembang (power user); (2) pembeli Gen 75 lain bila app dibagikan (non-teknis; butuh bahasa sederhana dan peringatan jelas).

---

## 4. VIA: apa yang dipakai, apa yang dibenahi

Yang terverifikasi dari dokumentasi VIA (caniusevia.com):

- Web app yang mengonfigurasi keyboard QMK saat runtime; keyboard dideskripsikan oleh **definisi JSON** (layout fisik, opsi layout, elemen yang bisa dikonfigurasi).
- Definisi **v3** (protokol VIA 11 atau lebih baru) memakai `menus` (menu bawaan seperti `qmk_rgb_matrix` atau UI kustom) dan `showIf`; `customKeycodes` hanya memberi **label** pada `CUSTOM(n)`, implementasinya ada di firmware.
- Key tester (kini dengan suara), makro dengan delay dan indikator memori (delay butuh firmware kompatibel), mode tampilan 3D/2D, tema, draf di tab Design yang bertahan antar sesi. Aplikasi desktop lama dinyatakan deprecated; web app adalah jalur yang didukung. WebHID adalah transport yang dipakai.
- **Gen 75 tidak ada di daftar keyboard resmi VIA** (daftar bertanggal 19/9/2026; pencarian "elecfox", "gen 75", "gen75" tidak menemukan apa pun). Definisi buatan pabrikan dimuat lewat *sideload* di tab Design.
- Pengaturan VIA mencakup tampilan slider (hanya slider / dengan nilai / dengan kolom input), tab HID Console (butuh `CONSOLE_ENABLE` di firmware), dan antarmuka dalam 6 bahasa (Inggris, Mandarin, Korea, Jepang, Spanyol, Jerman). **Bahasa Indonesia tidak termasuk.**
- Dukungan encoder di VIA: perlu `ENCODER_MAP_ENABLE` di `rules.mk` dan encoder map per layer di firmware.

Peluang untuk Gen 75 (tidak berarti VIA pasti tidak punya; beberapa perlu dicek):

| Peluang | Alasan |
|---|---|
| Definisi tertanam | Gen 75 tidak ada di daftar resmi, jadi di VIA pengguna harus sideload JSON lewat tab Design; di app ini cukup klik "Sambungkan" |
| Panel fungsi Gen 75 | Di VIA, `2.4G`/`BLE1` hanya label tombol tanpa konteks; app bisa menjelaskan dan memasangkannya dengan satu klik |
| Backup dan profil | Memudahkan eksperimen tanpa takut kehilangan keymap |
| Validasi dan keselamatan | Tolak keycode di luar jangkauan, snapshot otomatis, kunci perintah berbahaya |
| Bahasa Indonesia | VIA tidak menyediakannya; penjelasan dan peringatan dalam bahasa pengguna |

---

## 5. Keputusan platform

| Opsi | Akses HID | Flashing firmware | Instalasi/update | Usaha | Catatan |
|---|---|---|---|---|---|
| **Web PWA (WebHID)** ← rekomendasi | Raw HID ya | tidak | tanpa instalasi, update instan | rendah | hanya Chrome/Edge/Opera [D]; butuh HTTPS atau localhost; `requestDevice` harus dipicu klik |
| **Desktop (Tauri)** | native | mungkin | satu `.exe`, pembaruan manual | sedang | antarmuka dan inti sama, hanya transport HID berbeda (13.3) |
| Desktop (Electron) | penuh | mungkin | installer | sedang | unduhan jauh lebih besar |
| Native (C#/WinUI) | penuh | mungkin | installer | tinggi | hanya Windows, antarmuka dan tes harus ditulis ulang |

Rencana awal hanya web, dengan Tauri **hanya bila** Fase 0 menemukan jalur flashing yang aman. Pemilik meminta versi desktop pada 2026-12-04, jadi sekarang keduanya dipelihara. Seluruh logika (`core/`) ditulis tanpa ketergantungan pada browser, sehingga versi desktop murah dibuat.

---

## 6. Fitur dan prioritas

| ID | Fitur | Prioritas | Fase |
|---|---|---|---|
| F01 | Koneksi USB (WebHID), auto-reconnect, status jelas | Must | 1 |
| F02 | Baca seluruh keymap semua layer | Must | 1 |
| F03 | Kanvas layout dirender dari definisi (KLE) | Must | 1 |
| F04 | Pemilih keycode: kategori, pencarian, kolom "Any" (hex) | Must | 1 |
| F05 | Edit tombol: klik, multi-pilih, undo/redo | Must | 1 |
| F06 | Layer: jumlah dari firmware, tab layer, salin/reset layer | Must | 1 |
| F07 | Lighting: render menu v3 dari definisi (termasuk `showIf`) | Must | 1 |
| F08 | Backup/restore JSON + snapshot otomatis | Must | 1 |
| F09 | Keycode khas Gen 75 (11 item) dengan deskripsi | Must | 1 |
| F10 | Panel "Fungsi Gen 75": pasang cepat ke tombol, panduan penggunaan | Should | 2 |
| F11 | Makro: rekam, editor skrip, indikator memori | Should | 2 |
| F12 | Key tester berbasis `switch_matrix_state` (heatmap) | Should | 2 |
| F13 | Profil bernama, tukar cepat, ekspor/impor | Should | 3 |
| F14 | Pemetaan putaran knob (bila firmware mendukung) | Should | 2 |
| F19 | Impor/ekspor kompatibel format simpan/muat VIA | Should | 2 |
| F20 | Mode Mudah (default) dan mode Advanced | Must | 4 |
| F21 | Tema lampu, warna, susunan tombol, dan template makro siap pakai | Must | 4 |
| F15 | Indikator baterai dan mode aktif | Could | bergantung firmware |
| F16 | Tema, bahasa Inggris dan Indonesia, label Mac | Could | 2 |
| F18 | Diff antar keymap/profil | Could | 3 |
| F17 | Flashing firmware | Won't (v1) | 3 bila memungkinkan |

---

## 7. Rancangan UI/UX

### 7.1 Navigasi

Sidebar: **Keymap, Lighting, Fungsi Gen 75, Makro, Tester, Profil, Bandingkan, Backup, Setelan**. Profil, Bandingkan, dan Setelan tetap bisa dibuka tanpa keyboard; Bandingkan hanya tampil di mode Advanced.
Bilah atas: status koneksi (nama, versi protokol), tombol Mudah dan Advanced, pilihan profil, Undo dan Redo.

```
┌────────────────────────────────────────────────────────────────────────────┐
│ Gen75 Studio  ● GEN 75 · protokol N  [Mudah|Advanced]  Profil ▾  [↶][↷]    │
├─────────┬──────────────────────────────────────────────────────────────────┤
│ Keymap  │ Layer: [0] [1] [2] [3]                                           │
│ Lighting│ ┌──────────────────────────────────────────────────────────────┐ │
│ Fungsi  │ │ Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12   Del   (●)       │ │
│ Makro   │ │ `  1  2  3  4  5  6  7  8  9  0  -  =  ⌫⌫    PgUp            │ │
│ Tester  │ │ Tab Q  W  E  R  T  Y  U  I  O  P  [  ]  \     PgDn           │ │
│ Backup  │ │ Caps A  S  D  F  G  H  J  K  L  ;  '  Enter    Home          │ │
│ Setelan │ │ Shift Z  X  C  V  B  N  M  ,  .  /  Shift ↑    End           │ │
│         │ │ Ctrl Win Alt   Space   Alt Fn Ctrl      ←  ↓  →              │ │
│         │ └──────────────────────────────────────────────────────────────┘ │
│         │ Terpilih: matriks 0,13 · keycode KC_BSPC                         │
│         │ ┌ Dasar │ Layer │ Media │ Gen 75 │ Lampu │ Makro ┐  cari         │
│         │ │ [A][B][C][D] ...                                               │
└─────────┴──────────────────────────────────────────────────────────────────┘
```

### 7.2 Model penyuntingan

Tulis **langsung ke perangkat** per perubahan (seperti VIA), dilengkapi:
- snapshot otomatis saat terhubung (disimpan 10 terakhir di IndexedDB),
- undo/redo 50 langkah,
- baca-ulang (read-back) setiap penulisan untuk memastikan berhasil.

Tidak memakai mode "staging + Terapkan": kerumitan diff tidak sebanding karena setiap perubahan sudah bisa dibatalkan.

### 7.3 Spesifikasi per layar

| Layar | Isi utama | Keadaan khusus |
|---|---|---|
| **Sambungkan** | Penjelasan singkat, tombol "Sambungkan keyboard" (gestur klik wajib), daftar syarat (kabel USB, Chrome/Edge) | browser tidak mendukung WebHID; izin ditolak; perangkat tidak ditemukan; mode nirkabel terdeteksi (tidak ada Raw HID) |
| **Keymap** | Kanvas layout, tab layer, palet keycode, panel detail tombol, multi-pilih (Shift atau Ctrl + klik), putaran knob, susunan siap pakai | layer kosong; keycode tak dikenal ditampilkan sebagai hex; tombol knob ditandai khusus |
| **Lighting** | Pratinjau, tema, pemilih warna, lalu kecerahan, kecepatan, dan efek bernama (Mudah) atau menu dari definisi (Advanced) | `showIf` menyembunyikan Speed atau Color sesuai efek; slider dibatasi 0-160 |
| **Fungsi Gen 75** | 11 keycode dikelompokkan (Mode koneksi, Fungsi, Berbahaya), tombol "Pasang ke tombol...", kartu status (baterai/mode: "butuh dukungan firmware") | `U_EE_CLR` diberi peringatan merah dan konfirmasi |
| **Makro** | Slot, template, perekam, daftar aksi, indikator memori, pasang ke tombol; editor aksi ada di Advanced | memori penuh; makro kosong; karakter yang tidak bisa diketik makro |
| **Tester** | Heatmap kanvas dari `switch_matrix_state`, penghitung tombol teruji, reset; selama berjalan tombol tidak diteruskan ke halaman, pembacaan gagal dicoba ulang | firmware tak mendukung matrix state → fallback ke event keyboard browser (Fn dan knob tidak terdeteksi) |
| **Backup** | Unduh/muat backup, daftar snapshot, pulihkan | berkas tidak cocok VID/PID/matriks → ditolak dengan alasan jelas |
| **Setelan** | Tingkat tampilan, bahasa, tema, label Mac; koordinat matriks dan mode pengembang di Advanced | kartu offline hanya di versi web |

### 7.4 Prinsip UX

- Kanvas keyboard adalah pusat; semua panel pendukung bersifat sekunder.
- Setiap aksi berisiko memakai kata kerja spesifik ("Hapus semua pengaturan keyboard"), bukan "OK".
- Pesan galat menjelaskan **apa yang terjadi, dampaknya, dan langkah berikutnya**.
- Navigasi penuh dengan keyboard; fokus terlihat; kontras minimal WCAG AA; hormati `prefers-reduced-motion`.
- Tidak ada geser horizontal sampai lebar 375 px.

### 7.5 Mudah dan Advanced

Aplikasi mulai dalam mode Mudah dan mengingat pilihan. Mudah menawarkan pilihan siap pakai dengan nama sederhana. Advanced menambah kontrol manual dan nilai mentah.

| Bagian | Di kedua mode | Mudah | Advanced |
|---|---|---|---|
| Keymap | kanvas, putaran knob, susunan siap pakai | kategori palet sederhana, tanpa kolom keycode bebas | palet lengkap, kolom keycode bebas, posisi matriks, koordinat dan nilai hex bila diinginkan |
| Lighting | pratinjau, tema, petak warna dan penggeser | kecerahan dan kecepatan dalam persen, efek dengan nama | kontrol dari definisi, kode hex, hue dan saturation |
| Makro | template, perekam, simpan, pasang ke tombol | daftar aksi yang mudah dibaca | editor tiap aksi |
| Bagian aplikasi | | Bandingkan disembunyikan | Bandingkan ditampilkan |

Aturan pilihan siap pakai:

- Tema hanya ditawarkan bila definisi punya semua efek dan nilai yang ditulisnya.
- Susunan siap pakai menunjuk tombol lewat posisi matriks, menampilkan perubahan sebelum menulis, memberi peringatan bila layer tujuan butuh tombol layer, dan menjadi satu langkah undo.
- Template makro menghasilkan aksi yang sama dengan editor, jadi melewati pemeriksaan dan batas memori yang sama.
- Pintasan dan template mengandaikan Windows dan tata letak US.

---

## 8. Arsitektur

```mermaid
flowchart TB
  subgraph UI["UI (React)"]
    S1[Keymap] --- S2[Lighting] --- S3[Fungsi Gen 75] --- S4[Makro] --- S5[Tester] --- S6[Backup]
  end
  UI --> ST["State store (Zustand)"]
  ST --> SV["Services: Keymap · Lighting · Macro · Backup · Profile"]
  SV --> VC["ViaClient: encode/decode, antrean 1 perintah, timeout + retry"]
  VC --> TR{Transport}
  TR -->|browser| WH[WebHidTransport]
  TR -->|desktop| NT["NativeTransport + hidapi (Rust)"]
  TR -->|tes| MK["MockViaDevice (simulator)"]
  WH --> DEV[("Gen 75 · Raw HID 0xFF60/0x61 · 32 B")]
  NT --> DEV
  DEF["Definisi gen75.json + parser KLE + menus/showIf"] --> ST
  KC["Katalog keycode + codec 16-bit"] --> ST
  SV --> DB[("IndexedDB: snapshot, profil")]
```

### 8.1 Tumpukan teknologi

| Lapisan | Rencana | Yang dipakai |
|---|---|---|
| Bahasa | TypeScript (strict) | sama; protokol biner rawan salah, tipe membantu |
| Build | Vite + `vite-plugin-pwa` | Vite dengan plugin kecil sendiri (`tools/pwa/`) untuk service worker, tanpa `vite-plugin-pwa`; alasannya di 13.2 |
| UI | React 18, Tailwind CSS, Radix UI | React 18 dengan CSS biasa dan elemen HTML bawaan (`dialog`, `fieldset`); cukup untuk skala ini |
| State | Zustand | sama (`zustand/vanilla` agar store bisa diuji tanpa DOM) |
| Validasi | zod | validasi manual di `backup.ts` dan `definition/` |
| Penyimpanan | `idb` (IndexedDB) | IndexedDB langsung; jatuh ke memori bila tidak tersedia |
| Uji | Vitest, Playwright | Vitest untuk inti dan store dengan perangkat simulasi, `cargo test` untuk sisi Rust; Playwright belum |
| i18n | i18next | pembantu kecil `tr(en, id)` (`src/i18n.ts`); bahasa Inggris default |
| Desktop | Tauri | Tauri 2 dengan `hidapi` (13.3) |

### 8.2 Struktur repositori

```
gen75-studio/
├─ src/
│  ├─ app/            # App, tema, setelan, dialog konfirmasi, CSS
│  ├─ components/     # kanvas keyboard, layar sambung, pilihan profil, banner pembaruan
│  ├─ features/       # keymap, lighting, fungsi, makro, tester, profil (+ bandingkan), backup, settings
│  ├─ platform/       # browser atau desktop: cara menemukan keyboard
│  ├─ pwa/            # status offline, siklus hidup service worker, tawaran pemasangan
│  ├─ state/          # store aplikasi (zustand), instance produksi
│  └─ core/
│     ├─ transport/   # WebHID, jembatan native, perangkat simulasi
│     ├─ via/         # ViaClient, perintah, galat
│     ├─ definition/  # parser KLE, menu v3, showIf, opsi layout (membaca GEN 75.JSON)
│     ├─ keycodes/    # katalog dan codec 16-bit
│     ├─ presets/     # warna, tema lampu, susunan tombol, pintasan, template makro
│     ├─ storage/     # snapshot dan profil (IndexedDB v2 atau memori)
│     └─ session.ts, backup.ts, profiles.ts, compare.ts, macros.ts, matrix.ts, color.ts
├─ src-tauri/         # cangkang desktop dan HID native (Rust)
├─ tools/probe/       # Fase 0, read-only
├─ tools/pwa/         # templat service worker dan plugin build yang menyisipkan daftar berkas
├─ tools/icons/       # skrip pembuat ikon (hasilnya di public/)
├─ public/            # manifest dan ikon
├─ docs/              # panduan, catatan pengembangan, rancangan, prototipe UI awal
└─ test/              # tes unit (Vitest)
```

### 8.3 Keputusan teknis penting

- **Satu perintah dalam penerbangan.** Raw HID VIA tidak punya ID permintaan; respons dicocokkan lewat byte perintah. Semua perintah masuk antrean serial, timeout 500 ms, retry 2×.
- **`showIf` jangan di-`eval`.** Tulis parser ekspresi kecil (`{id}`, angka, `== != < > <= >= && || ( )`).
- **Batas dari definisi.** Rentang slider, daftar efek, label keycode semuanya dibaca dari JSON; tidak ada angka hardcode di UI.
- **Pemisahan murni/efek samping.** `core/` tidak menyentuh DOM, agar bisa diuji di Node dan dipakai ulang oleh versi desktop.
- **Pilihan siap pakai adalah data.** `core/presets/` berisi tema, warna, susunan tombol, pintasan, dan template makro sebagai tabel biasa, diuji terhadap definisi dan perangkat simulasi.

---

## 9. Protokol HID

### 9.1 Transport

- WebHID: `requestDevice({ filters: [{ vendorId: 0x36B0, productId: 0x3077, usagePage: 0xFF60, usage: 0x61 }] })` [V] (descriptor mengonfirmasi usage ini).
- Kirim `sendReport(0, Uint8Array(32))`; terima di event `inputreport`.
- Byte 0 = ID perintah; sisanya payload. Respons umumnya menggemakan perintah dengan data terisi; `0xFF` = perintah tidak dikenal.
- Desktop: sisi Rust membuka antarmuka dengan usage page dan usage yang sama, menulis report ID nol diikuti 32 byte, lalu meneruskan input report ke halaman.

### 9.2 Perintah ([D] `quantum/via.h` QMK; dikonfirmasi di Fase 0)

| Perintah | ID | Payload | Fase 0 |
|---|---|---|---|
| `get_protocol_version` | `0x01` | - → `hi, lo` | baca |
| `get_keyboard_value` | `0x02` | `value_id` (1 uptime, 2 layout options, 3 matrix state, 4 firmware version) | baca |
| `set_keyboard_value` | `0x03` | `value_id, data` | tulis |
| `dynamic_keymap_get_keycode` | `0x04` | `layer, row, col` → `hi, lo` | baca |
| `dynamic_keymap_set_keycode` | `0x05` | `layer, row, col, hi, lo` | tulis |
| `dynamic_keymap_reset` | `0x06` | - | blokir, perlu konfirmasi |
| `custom_set_value` | `0x07` | `channel, value_id, data...` | tulis |
| `custom_get_value` | `0x08` | `channel, value_id` | baca |
| `custom_save` | `0x09` | `channel` | tulis |
| `eeprom_reset` | `0x0A` | - | blokir |
| `bootloader_jump` | `0x0B` | - (perangkat akan terputus) | blokir |
| `macro_get_count` / `get_buffer_size` / `get_buffer` | `0x0C` / `0x0D` / `0x0E` | - / - / `offset(2B BE), size ≤ 28` | baca |
| `macro_set_buffer` / `macro_reset` | `0x0F` / `0x10` | `offset, size, data` / - | tulis / blokir |
| `dynamic_keymap_get_layer_count` | `0x11` | - → `n` | baca |
| `dynamic_keymap_get_buffer` / `set_buffer` | `0x12` / `0x13` | `offset(2B BE), size ≤ 28, [data]` | baca / tulis |
| `dynamic_keymap_get_encoder` / `set_encoder` | `0x14` / `0x15` | `layer, index, clockwise, [hi, lo]` | baca / tulis |

Permintaan matrix state berubah di protokol 12. Permintaan membawa baris awal (`0x02 0x03 baris`), jawaban mengulangnya di byte 2 dan data mulai di byte 3: `ceil(kolom / 8)` byte per baris, big-endian, paling banyak 28 byte data. Protokol lama menaruh data tepat setelah ID nilai. Membaca jawaban protokol 12 dengan cara lama menggeser semua tombol, persis yang terlihat pada percobaan pertama di keyboard asli.

### 9.3 Keymap

- Buffer: `layer × baris × kolom × 2 byte`, keycode big-endian, urut baris-mayor per layer.
- Untuk matriks 6×16: **192 byte per layer**; pembacaan 28 byte per permintaan → **7 permintaan per layer** (28 permintaan untuk 4 layer, ≈ puluhan hingga ratusan ms).
- Indeks: `((layer × 6 + row) × 16 + col) × 2`.
- Posisi tombol di kanvas berasal dari `layouts.keymap` (KLE) → `(row, col)` → indeks buffer. Slot matriks yang tak dipakai (13 slot) diabaikan.

### 9.4 Keycode ([D]/[A], dikunci setelah membaca versi protokol)

| Rentang | Arti |
|---|---|
| `0x0000-0x00FF` | keycode dasar |
| `0x0100-0x1FFF` | dasar + modifier |
| `0x2000-0x3FFF` | mod-tap · `0x4000-0x4FFF` layer-tap |
| `0x5200 / 0x5220 / 0x5240 / 0x5260 / 0x5280 / 0x52A0 / 0x52C0` | TO / MO / DF / TG / OSL / OSM / TT |
| `0x7700+` | makro |
| `0x7820-0x782A` | tombol lampu (kode underglow QMK), dipakai keymap pabrik |
| `0x7C00-0x7DFF` | keycode quantum; `0x7C16` (Grave Escape) ada di tombol Esc pabrik. `0x7C00-0x7C03` (bootloader, reboot, debug, hapus EEPROM) tidak pernah ditulis |
| `0x7E00+` | `QK_KB_n` (`CUSTOM(n)`) pada protokol 12; pada protokol ≤ 11 rentang kustom dimulai di `0x5F80` [A] |

11 keycode Gen 75 = `CUSTOM(0)...CUSTOM(10)` sesuai urutan `customKeycodes`. Keymap pabrik juga memakai kode kustom sampai `CUSTOM(31)` yang tidak diberi nama oleh definisi; aplikasi menampilkannya sebagai `KB 11` dan seterusnya. Nilai tombol dasar dan lampu sudah dicocokkan dengan `quantum/keycodes.h` QMK dan dengan isi keymap pabrik. Katalog keycode harus bergantung pada **versi protokol** yang dibaca dari perangkat.

### 9.5 Lighting

- Dari definisi: seluruh nilai memakai `channel 3` (`qmk_rgb_matrix`): brightness `1`, effect `2`, speed `3`, color `4` (hue, saturasi; 2 byte) [V].
- Alur: geser slider → `custom_set_value` (didebounce ~50 ms) → **sekali** `custom_save` saat dilepas, untuk mengurangi keausan EEPROM.

### 9.6 Makro ([A] diverifikasi dengan round-trip)

- Format mengikuti makro `dynamic_keymap` QMK: urutan aksi dipisah byte `0x00`; aksi diawali prefix `0x01` dengan kode tap/down/up/delay. Buat satu makro di VIA, baca buffer, ubah lewat app, tulis, lalu baca lagi; hasilnya harus identik byte-per-byte sebelum fitur dirilis.
- Jumlah slot dan ukuran buffer dibaca dari `0x0C` dan `0x0D`; jangan diasumsikan.
- Editor di app hanya memakai subset yang paling umum: ketuk, tahan, dan lepas dengan keycode 8-bit (`0x01 0x01|0x02|0x03 kc`), jeda desimal (`0x01 0x04 angka... |`), dan teks ASCII `0x20-0x7E`. Urutan lain (mis. keycode 16-bit) dibaca sebagai makro "mentah": tidak bisa disunting dan dijaga byte demi byte selama tidak dikosongkan.
- Penyimpanan hanya menulis rentang byte yang berubah (dalam potongan 28 byte), lalu membaca seluruh buffer untuk memastikan hasilnya sama. Makro yang tidak diubah tidak ditulis ulang.

### 9.7 Yang tidak ada di protokol VIA: mode nirkabel dan baterai

Definisi hanya memberi label pada `2.4G`, `BLE1-3`, `USB`, `BAT` sebagai keycode. VIA **tidak punya perintah "tekan keycode"** dan **tidak punya perintah baca baterai/mode**. Akibatnya:

| Kemampuan | Status | Cara menyikapi |
|---|---|---|
| Memetakan keycode mode ke tombol | bisa (keymap biasa) | Fitur F10 |
| Beralih mode dari app | tidak bisa lewat VIA standar | tampilkan panduan "Fn + ..."; tidak menyediakan tombol palsu |
| Membaca baterai/mode aktif | tidak ada | kartu status ditandai "butuh dukungan firmware" |
| Konfigurasi saat mode BLE/2.4G | [A] kemungkinan besar tidak ada Raw HID | app mendeteksi "tidak ada antarmuka Raw HID" dan meminta kabel USB |

Jalan keluar (urutan): (a) tanyakan ke pabrikan apakah ada perintah HID kustom; (b) cek apakah `custom_get_value` pada channel 0 mengembalikan sesuatu (read-only, Fase 0); (c) bila tidak ada, F15 dibatalkan, bukan dipalsukan.

---

## 10. Model data

```ts
interface DeviceDefinition {
  name: string;                       // "GEN 75"
  vendorId: number; productId: number;
  matrix: { rows: number; cols: number };
  keys: PhysicalKey[];                // hasil parse KLE
  menus: MenuNode[];                  // lighting, dll.
  customKeycodes: { name: string; title: string; shortName: string }[];
  layoutOptions: string[];
}
interface PhysicalKey {
  row: number; col: number;
  x: number; y: number; w: number; h: number; color: string;
  option?: { group: number; choice: number };
  encoder?: { index: number };
}
interface Capabilities {              // hasil probe saat terhubung
  protocolVersion: number;
  layerCount: number;
  macroCount: number; macroBufferSize: number;
  features: { matrixState: boolean; encoders: boolean; firmwareVersion?: number };
}
interface Backup {                    // berkas .json yang diunduh pengguna
  schemaVersion: 1;
  app: string; createdAt: string;
  device: { name: string; vendorId: string; productId: string;
            matrix: { rows: number; cols: number }; protocolVersion: number };
  keymap: { layers: string[][] };     // keycode heksadesimal, urut baris-mayor
  lighting: Record<string, number | number[]> | null;
  macros?: { count: number; bytes: string } | null;   // isi buffer, heksadesimal
  encoders?: string[][][] | null;     // [layer][knob][0 berlawanan, 1 searah]
}
interface Profile {                   // disimpan di IndexedDB, gudang "profiles"
  id: string; name: string; note: string;
  createdAt: string; updatedAt: string;
  backup: Backup;
}
interface ProfileFile {               // berkas ekspor satu profil
  schemaVersion: 1; kind: 'gen75-studio-profile';
  name: string; note: string; backup: Backup;
}
```

Aturan impor backup: tolak bila VID/PID berbeda, matriks berbeda, jumlah layer melebihi kapasitas perangkat, atau keycode di luar rentang protokol; tampilkan alasan yang spesifik. Ekspor sebisa mungkin kompatibel dengan format simpan/muat VIA (F19, [A] cek format sebelum klaim).

**Profil (F13).** Maksimal 30 profil; nama unik tanpa membedakan huruf besar kecil (paling panjang 40 karakter), catatan paling panjang 200. Menerapkan profil memakai alur pemulihan yang sama dengan backup: validasi ketat, ringkasan perubahan, snapshot "sebelum pemulihan", lalu verifikasi baca-ulang. Pengguna boleh memilih bagian yang diterapkan (keymap, knob, makro, lighting). Profil "aktif" tidak disimpan: dihitung dengan membandingkan isi keyboard dengan tiap profil, jadi tidak pernah basi; bila belum cocok, bilah atas menandai profil yang terakhir diterapkan sebagai "diubah". Impor menerima berkas profil dan berkas backup biasa, hanya menyimpan, dan tidak menulis ke keyboard.

**Perbandingan (F18).** `compareBackups` membandingkan dua Backup mana pun (keyboard sekarang, profil, atau snapshot) dari A ke B tanpa menulis apa pun: keycode per layer dan tombol, putaran knob, makro per slot (dijelaskan dalam kata-kata), dan nilai lighting (memakai label dari definisi). Bagian yang hanya ada di satu sisi, atau jumlah layer dan slot makro yang berbeda, dilaporkan sebagai catatan, bukan sebagai perbedaan. Data lama atau rusak di penyimpanan browser disaring supaya tidak merusak halaman.

**Penyimpanan.** Basis data IndexedDB `gen75-studio` naik ke versi 2: gudang `profiles` ditambahkan tanpa menyentuh `snapshots`. Perpindahan dari versi 1 diuji di browser dengan isi lama yang tetap utuh.

---

## 11. Keselamatan dan kebijakan penulisan

1. **Fase 0 murni baca.** Perintah tulis dan reset tidak pernah dikirim saat probe.
2. **Snapshot otomatis** sebelum perubahan pertama pada setiap sesi.
3. **Perintah berbahaya dikunci:** `bootloader_jump` (`0x0B`), `eeprom_reset` (`0x0A`), `macro_reset` (`0x10`), `dynamic_keymap_reset` (`0x06`), dan penugasan `U_EE_CLR` memerlukan konfirmasi yang menyebut dampaknya. Di kode, klien hanya bisa mengirim perintah baca ditambah lima perintah tulis: `0x05` (satu keycode), `0x07` dan `0x09` (nilai dan simpan lighting), `0x0F` (isi buffer makro), `0x15` (keycode encoder). Selain itu ditolak sebelum sampai ke perangkat, dan seluruh perintah tulis ditolak pada mode baca saja. Versi desktop memeriksa daftar yang sama sekali lagi di Rust.
4. **Validasi keycode** sebelum menulis; di luar rentang protokol → ditolak.
5. **Read-back** setelah setiap penulisan; gagal dua kali → hentikan dan beri tahu pengguna.
6. **Perangkat terputus saat menulis:** jeda, tampilkan status, tawarkan sambung ulang lalu verifikasi ulang seluruh keymap terhadap snapshot.
7. **Privasi:** semua data lokal; tidak ada telemetri, server, atau akun.
8. **Hukum dan hak cipta:** jangan mendistribusikan ulang `gen75.bin` tanpa izin pabrikan; hindari nama dan logo "ElecFox" pada nama app; periksa lisensi bila definisi JSON akan dikirim ke repositori VIA.

---

## 12. Strategi pengujian

| Level | Cakupan |
|---|---|
| Unit | parser KLE (83 tombol, ukuran kanvas), codec keycode (round-trip 0-0xFFFF), parser `showIf`, codec makro, skema backup, pergantian bahasa, pilihan siap pakai terhadap definisi |
| Simulator | `MockViaDevice` menjalankan perintah VIA dengan EEPROM di memori dan injeksi galat |
| Integrasi | `ViaClient` terhadap simulator, termasuk pembacaan buffer berpotongan 28 byte; transport native terhadap jembatan tiruan |
| Rust | pembingkaian report dan daftar putih perintah (`cargo test`) |
| Manual (perangkat) | sambung → baca → ubah 1 tombol → cabut-colok → bertahan; lighting bertahan; backup→restore identik; cabut saat menulis |
| Browser | Chrome dan Edge stabil di Windows 11 |

---

## 13. Peta jalan

| Fase | Isi | Status |
|---|---|---|
| **0: Discovery** | halaman probe read-only di [`tools/probe/`](../tools/probe/index.html) | sudah dibuat dan diuji dengan perangkat simulasi. Aplikasinya sudah membaca keyboard asli; halaman probe belum dijalankan di sana |
| **1: MVP** | F01-F09 | selesai; lolos tes otomatis, build, dan uji browser dengan perangkat simulasi. Penulisan dari aplikasi sudah berhasil pada keyboard asli; cabut-colok belum diuji di sana |
| **2: Lengkap** | F10, F11, F12, F14, F16, F19 | F10, F11, F12, F14, dan F16 (tema, label Mac, Inggris dan Indonesia) selesai. F19 ditunda sampai format VIA bisa diperiksa. PWA offline selesai (13.2). Round-trip terhadap makro buatan VIA belum diuji |
| **3: Lanjutan** | F13, F18, keputusan flashing dan desktop | F13 dan F18 selesai dan diuji dengan perangkat simulasi. Versi desktop ditambahkan kemudian (13.3). Flashing tetap no-go (13.1) |
| **4: Kemudahan pakai** | F20, F21 | selesai dan diuji dengan perangkat simulasi |

### 13.1 Keputusan flashing dan desktop (Fase 3)

**Keputusan saat itu: no-go untuk flashing firmware, dan no-go untuk membungkus app sebagai aplikasi desktop.** Keputusan flashing masih berlaku. Bagian desktop diubah pada 2026-12-04 atas permintaan pemilik (13.3): versi desktop menambah kenyamanan, bukan kemampuan baru terhadap perangkat.

Bukti yang dipakai:

| Temuan | Sumber |
|---|---|
| Tabel vektor `gen75.bin` di offset 0: SP awal `0x20000400`, reset handler `0x00000191` (Thumb, kode di `0x190`). Image ditautkan untuk alamat dasar 0x0, bukan 0x08000000 (khas STM32) dan tanpa jejak offset bootloader di alamatnya | [V] bin |
| Dari sini MCU tidak bisa disimpulkan, dan belum jelas apakah berkas ini isi flash penuh atau paket untuk alat update pabrikan | [A] |
| Tidak ada string bootloader, DFU, atau QMK di image | [V] bin |
| Satu-satunya jalur bootloader di protokol VIA adalah `bootloader_jump` (`0x0B`). Klien memblokirnya, dan belum terbukti firmware pabrikan mengimplementasikannya | [V] kode, [A] firmware |
| Tidak ada firmware sumber dan tidak ada alat update pabrikan yang diketahui, jadi papan yang gagal flash tidak punya jalur pulih yang terbukti | [A] |
| WebHID tidak bisa berbicara dengan bootloader DFU (kelas USB lain). Flashing dari browser butuh WebUSB dan bootloader berprotokol terbuka | [D] |

Mengapa flashing tidak diteruskan: flashing salah pada papan tanpa jalur pulih yang terbukti bisa mematikan papan secara permanen, sementara semua fitur lain jalan tanpa flashing.

Syarat go (semuanya harus terpenuhi):

1. Bootloader teridentifikasi: VID:PID saat papan dalam mode bootloader (dicatat pengguna dari Device Manager lewat cara masuk resmi pabrikan) dan protokolnya terdokumentasi.
2. Ada firmware sumber atau berkas pemulihan resmi yang bisa di-flash kembali.
3. Ada jalur pulih yang terbukti, misalnya bootloader di ROM yang tidak bisa tertimpa, atau papan cadangan untuk percobaan.
4. Lisensi firmware mengizinkan (lihat bagian 11, butir 8).

Yang dibutuhkan dari pengguna bila ingin melanjutkan: hasil `tools/probe/` dari keyboard asli, nama dan tautan alat update pabrikan (kalau ada), dan VID:PID saat papan dalam mode bootloader.

### 13.2 PWA dan mode offline

Tujuannya satu: app tetap terbuka dan berguna tanpa internet (G5). Setelah berkas terunduh, app hanya bicara ke keyboard lewat USB, jadi tidak ada fungsi yang butuh jaringan.

Isi:

- `public/manifest.webmanifest` dan ikon (192, 512, maskable, apple-touch, favicon SVG). Ikon dibuat skrip `tools/icons/make-icons.mjs` dari satu definisi geometri dan hasilnya di-commit.
- `tools/pwa/sw.template.js` dan plugin `tools/pwa/plugin.ts`. Saat `vite build`, plugin memindai `dist/`, menghitung sidik jari isi semua berkas (ditambah templat worker), lalu menulis `dist/sw.js` berisi daftar berkas dan versi. Versi menjadi nama cache: berkas yang berubah menghasilkan cache baru, dan cache lama dihapus saat worker baru aktif.
- Di halaman: `src/pwa/` (status, siklus hidup, tawaran pemasangan), banner pembaruan, kartu "Aplikasi dan offline" di Setelan, dan penanda offline di bilah atas. Service worker hanya didaftarkan pada build produksi.

Keputusan dan alasannya:

| Keputusan | Alasan |
|---|---|
| Service worker ditulis tangan, tanpa `vite-plugin-pwa` dan Workbox | Kebutuhannya kecil (satu daftar berkas, satu cache). Tanpa dependensi baru, seluruh logikanya terbaca dan teruji. Rencana awal di 8.1 memakai plugin itu; diganti. |
| Versi baru menunggu sampai pengguna memintanya | Muat ulang otomatis bisa memotong penulisan ke keyboard dan menghapus riwayat undo. Tombolnya mati saat store sibuk, dan perubahan lighting yang tertunda ditulis dulu. |
| Halaman memuat ulang hanya bila pengguna yang meminta | `clients.claim()` pada instalasi pertama juga memicu `controllerchange`; tanpa penjaga halaman memuat ulang sendiri pada kunjungan pertama. |
| Pencocokan cache memakai `ignoreVary` | Server dev dan sebagian host menjawab `Vary: Origin`, sedangkan skrip modul bertanda `crossorigin` membawa header Origin yang tidak ada saat instalasi. Tanpa opsi ini pencocokan meleset dan halaman kosong saat offline. Ditemukan lewat uji offline sungguhan, bukan lewat tes unit; sekarang ada tes regresi. |
| Cache yang hilang diisi ulang oleh worker (pesan `HEAL`, dan saat navigasi) | Registrasi bisa hidup lebih lama dari cache-nya: reset dari tab lain, atau dibuang browser. Tanpa ini status "siap offline" menyesatkan. Halaman memeriksa cache versi aktif saat dimuat; bila tidak ada, status turun ke "menyimpan" lalu kembali "siap" atau jadi galat. |
| Pencarian lewat `caches.match` dengan `cacheName`, bukan `caches.open` | `open` membuat cache kosong, sehingga pemeriksaan "cache ada" selalu lolos. |
| Tombol "Setel ulang cache offline" | Jalan keluar bila cache bermasalah. Hanya mencabut worker dan menghapus cache berawalan `gen75-studio-`; IndexedDB dan localStorage (profil, snapshot, setelan) tidak disentuh. |

Hosting: WebHID dan service worker sama-sama butuh konteks aman, jadi di luar `localhost` app harus dilayani lewat HTTPS [D]. App dilayani lewat GitHub Pages di https://dealnu.github.io/gen75-studio/ (HTTPS dipaksa). Alur kerja `.github/workflows/pages.yml` men-deploy `dist/` setiap push ke `main`, setelah `npm test` dan `npm run build` lolos. Hasil build statis juga bisa diletakkan di host statis mana pun; `base: './'` sudah relatif, jadi subjalur seperti `/gen75-studio/` tidak perlu pengaturan tambahan [V].

Verifikasi:

- [V] Tes unit untuk fungsi plugin (daftar berkas, sidik jari, render templat), worker hasil render dijalankan di sandbox `vm` dengan cache palsu (instalasi, aktivasi, navigasi, `Vary`, pemulihan), dan siklus hidup halaman dengan registrasi palsu. Mutasi sengaja pada worker terdeteksi tes.
- [V] Uji browser pada `vite preview` di `127.0.0.1`: worker terpasang dan mengontrol halaman; dengan server dimatikan halaman, chunk simulasi, dan Setelan tetap tampil; alur pembaruan (versi menunggu, banner, muat ulang atas permintaan, cache lama terhapus, tanpa muat ulang sendiri); setel ulang cache dengan IndexedDB dan localStorage tetap utuh; cache yang dihapus saat registrasi hidup terisi lagi setelah muat ulang.
- [V] Uji browser pada situs Pages (HTTPS): konteks aman, worker aktif dan mengontrol halaman dengan scope `/gen75-studio/`, sepuluh berkas tersimpan di cache, Setelan menampilkan "siap dipakai tanpa internet", manifest terbaca, dan `navigator.hid` tersedia. Uji offline dengan jaringan putus hanya dilakukan pada `127.0.0.1`, belum pada situs Pages.
- Belum terbukti: tawaran pemasangan (`beforeinstallprompt`) belum teramati; WebHID di jendela aplikasi terpasang belum diuji; tampilan banner di lebar ponsel belum dicek; toast "siap dipakai tanpa internet" pada instalasi pertama belum teramati langsung di browser (hanya tercakup tes unit untuk perubahan statusnya).

### 13.3 Versi desktop (`.exe` Windows)

**Tujuan:** satu berkas yang terbuka sebagai aplikasi, tanpa browser. Antarmuka, inti, dan tesnya sama dengan versi web.

Isi:

- `src-tauri/`: cangkang Tauri 2. `src/hid.rs` menyediakan empat perintah (list, open, send, close) di atas `hidapi`.
- `src/core/transport/native.ts`: antarmuka `Transport` yang sama dengan WebHID, di atas jembatan kecil yang bisa ditiru tes.
- `src/platform/`: memilih WebHID atau jembatan native saat berjalan.

Keputusan:

| Keputusan | Alasan |
|---|---|
| Tauri (Rust), bukan Electron atau tulis ulang native | Unduhan kecil, memakai runtime WebView2 yang sudah ada di Windows, dan semua kode lama tetap dipakai. Tulis ulang native tidak terasa lebih cepat: waktunya habis menunggu report HID 32 byte |
| HID di Rust, bukan WebHID di dalam web view | Pemilih perangkat WebHID dilaporkan tidak muncul di WebView2 |
| Hanya usage page `0xFF60`, usage `0x61` yang bisa dibuka, dan hanya perintah di daftar putih yang dikirim | Lapis kedua di samping klien TypeScript; sebuah tes memastikan kedua daftar sama |
| Dua handle perangkat, satu khusus membaca | Penulisan tidak pernah menunggu batas waktu baca |
| Memeriksa tiap 2 detik untuk keyboard yang baru dicolok | Sederhana dan cukup; keyboard yang sengaja diputus tidak disambung ulang |
| `.exe` portabel, tanpa installer | Satu berkas untuk disalin. Setelan, profil, dan snapshot disimpan di data aplikasi lokal pengguna |

Batasan:

- Butuh Microsoft Edge WebView2 Runtime (sudah ada di Windows 11).
- Berkas tidak ditandatangani, jadi Windows SmartScreen memberi peringatan saat pertama dibuka.
- Profil dan snapshot dari versi web tidak pindah sendiri; ekspor lalu impor.
- Tidak ada pembaruan otomatis.

---

## 14. Risiko dan pertanyaan terbuka

| # | Risiko | Mitigasi |
|---|---|---|
| R1 | Firmware pabrikan menyimpang dari VIA standar | Fase 0 + simulator berbasis perilaku nyata |
| R2 | Raw HID hanya aktif via USB | deteksi eksplisit + pesan "pakai kabel USB" |
| R3 | Baterai/mode tidak bisa dibaca | F15 opsional; tidak dipalsukan |
| R4 | Penulisan merusak EEPROM/keymap | snapshot, read-back, debounce, kunci perintah berbahaya |
| R5 | Bug di definisi JSON (bagian 2) | perbaiki definisi; uji dengan kanvas dan opsi layout |
| R6 | Dukungan browser terbatas | pesan jelas; versi desktop (13.3) tidak butuh browser |
| R7 | Isu merek/hak cipta | nama netral, tanpa redistribusi firmware |

**Pertanyaan terbuka** (jawabannya mengubah rancangan):

1. Apa nama/tautan toko produk yang tepat? (Pencarian tidak menemukan "ElecFox Gen 75".)
2. `gen75.bin` berasal dari mana (situs resmi, alat update pabrikan)? Apakah ada source QMK atau alat update dari pabrikan?
3. Saat ini keyboard sudah bisa dipakai di usevia.app dengan JSON ini? Apa yang kurang?
4. Apakah papan benar-benar punya knob putar?
5. App ini untuk pemakaian pribadi atau akan dibagikan ke pembeli lain?
6. Tiga fitur yang paling dibutuhkan?

---

## Lampiran A: 11 keycode khas Gen 75

| Nama | Keterangan di definisi | Dugaan fungsi | Risiko |
|---|---|---|---|
| `2.4G` | Set to 2.4G working mode | pindah ke mode dongle 2.4G | rendah |
| `BLE1`, `BLE2`, `BLE3` | Set to Bluetooth Channel 1/2/3 working mode | pindah ke slot Bluetooth | rendah |
| `USB` | Set to USB working mode | pindah ke mode kabel | rendah |
| `BAT` | Querying Battery Status | tampilkan baterai (kemungkinan lewat LED) [A] | rendah |
| `WLO` | Lock WIN | kunci tombol Windows | rendah |
| `SIX_N` | Full-key six-key switch | tukar 6KRO ↔ NKRO [A] (dugaan dari nama dan dua descriptor keyboard) | sedang |
| `FN_ALT` | Switch multimedia function keys | tukar baris F ↔ fungsi media [A] | rendah |
| `RTOG` | Toggle led lighting on or off | hidup/matikan lampu | rendah |
| `U_EE_CLR` | Customize the reset button | reset pengaturan/EEPROM [A] | **tinggi** |

## Lampiran B: Sumber

- Dokumentasi VIA: [caniusevia.com](https://www.caniusevia.com/), [Specification](https://www.caniusevia.com/docs/specification), [What's New](https://www.caniusevia.com/docs/whats_new), [V3 changes](https://www.caniusevia.com/docs/v3_changes), [Supported keyboards](https://www.caniusevia.com/docs/supported_keyboards).
- Berkas proyek: `GEN 75.JSON`, `gen75.bin` (analisis descriptor USB/HID dilakukan langsung pada byte berkas).
- Produk terdekat yang ditemukan pencarian: [ELECFOX INKY75 (manual)](https://manuals.plus/elec-fox/inky75-aluminum-custom-mechanical-keyboard-manual).
