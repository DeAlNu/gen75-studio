<p align="center">
  <img src="docs/images/banner.png" width="100%" alt="Gen75 Studio: ubah tombol, atur lampu, dan uji ElecFox Gen 75">
</p>

<p align="center">
  <a href="https://dealnu.github.io/gen75-studio/"><img src="https://img.shields.io/badge/Buka_di_browser-ff7a1a?style=for-the-badge" height="40" alt="Buka di browser"></a>
  &nbsp;
  <a href="https://github.com/DeAlNu/gen75-studio/releases/latest"><img src="https://img.shields.io/badge/Unduh_untuk_Windows-1f2430?style=for-the-badge" height="40" alt="Unduh untuk Windows"></a>
</p>

<p align="center">
  <a href="https://github.com/DeAlNu/gen75-studio/releases/latest"><img src="https://img.shields.io/github/v/release/DeAlNu/gen75-studio?label=versi&color=3ddc97" alt="Versi terbaru"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/lisensi-MIT-3ddc97" alt="Lisensi MIT"></a>
  <a href="https://github.com/DeAlNu/gen75-studio/actions/workflows/ci.yml"><img src="https://github.com/DeAlNu/gen75-studio/actions/workflows/ci.yml/badge.svg" alt="Status build"></a>
</p>

<p align="center"><a href="README.md">English</a> | <b>Bahasa Indonesia</b></p>

Aplikasi gratis untuk keyboard **ElecFox Gen 75**. Ubah fungsi tombol apa pun, pilih lampunya, taruh satu pintasan lengkap di satu tombol, dan cek apakah semua switch bekerja. Bisa dipakai di Chrome atau Edge, atau sebagai satu berkas Windows yang tidak perlu dipasang.

<p align="center">
  <img src="docs/images/demo.gif" width="800" alt="Caps Lock diubah menjadi Ctrl, tema lampu pelangi dipilih, lalu tombol menyala di tester">
</p>
<p align="center"><sub>Direkam dalam mode simulasi, yang bisa dipakai tanpa keyboard. Antarmukanya bisa diganti ke Bahasa Indonesia di Setelan.</sub></p>

## Tonton videonya

<p align="center">
  <a href="https://dealnu.github.io/gen75-studio/watch.html#preview"><img src="docs/images/video-ad.png" width="49%" alt="Putar cuplikan 30 detik"></a>
  <a href="https://dealnu.github.io/gen75-studio/watch.html#tour"><img src="docs/images/video-tour.png" width="49%" alt="Putar panduan 78 detik"></a>
</p>
<p align="center"><sub>Berisi musik dan teks berbahasa Inggris. Berkasnya juga ada di <a href="https://github.com/DeAlNu/gen75-studio/releases/tag/v0.1.2">rilis 0.1.2</a>.</sub></p>

## Mulai dalam semenit

1. Sambungkan keyboard dengan **kabel USB** dan pindahkan ke mode kabel.
2. Buka [versi web](https://dealnu.github.io/gen75-studio/) di Chrome atau Edge, atau ambil `Gen75Studio.exe` dari [rilis terbaru](https://github.com/DeAlNu/gen75-studio/releases/latest).
3. Klik **Sambungkan keyboard**. Sebelum perubahan pertama, simpan berkas di menu **Backup**.

Tidak ada keyboard di tangan? Klik **Coba tanpa keyboard (simulasi)**.

Windows mungkin menampilkan peringatan SmartScreen karena aplikasinya belum ditandatangani. Klik **More info**, lalu **Run anyway**. Halaman rilis mencantumkan SHA-256 berkas bila ingin dicocokkan.

## Ubah tombol apa pun

Klik tombol pada gambar, lalu pilih fungsinya: huruf, pintasan seperti Salin atau Tangkap layar, kontrol media, atau fungsi papan. Knob juga bisa diatur.

<img src="docs/images/keymap.png" width="100%" alt="Gambar keyboard dengan Caps Lock terpilih dan daftar pintasan Windows">

Atau pakai susunan siap pakai. Tombol yang akan berubah ditampilkan dulu sebelum diterapkan.

<img src="docs/images/ready-setups.png" width="100%" alt="Susunan siap pakai seperti Caps Lock menjadi Ctrl, tombol Windows mati saat bermain, dan panah di I J K L">

## Lampu sesuai selera

Mulai dari salah satu dari 16 tema, atau pilih warna dari petak dan penggeser. Ke-45 efek bawaan diberi nama yang mudah dipahami.

<img src="docs/images/lighting.png" width="100%" alt="Pratinjau lampu di atas enam belas tema">

<img src="docs/images/colors.png" width="100%" alt="Petak warna dengan penggeser rona dan kepekatan">

## Satu tombol, banyak ketikan

Template makro tinggal diisi: alamat email, situs atau program yang dibuka, bisukan rapat, kunci PC. Bisa juga direkam sendiri.

<img src="docs/images/macros.png" width="100%" alt="Enam belas template makro dan formulir alamat email">

## Cek semua switch

Tekan tombol dan lihat menyala. Posisinya dibaca langsung dari keyboard, jadi Fn dan knob ikut terlihat, dan tombol yang masih abu-abu adalah yang belum dicoba.

<img src="docs/images/tester.png" width="100%" alt="Tester dengan W A S D sedang ditekan dan tombol lain yang sudah diuji ditandai">

## Gampang dikembalikan

- Snapshot keyboard disimpan setiap kali tersambung.
- Ctrl+Z membatalkan perubahan tombol.
- Profil menukar susunan, dengan daftar perubahan ditampilkan dulu.
- Berkas backup mengembalikan tombol, knob, makro, dan lampu.
- Hanya daftar perintah tertentu yang pernah dikirim ke keyboard. Flashing firmware tidak termasuk.

## Perlu diketahui

**Apakah ini buatan ElecFox?** Bukan. Ini proyek mandiri dan hanya untuk Gen 75 (USB ID `36B0:3077`).

**Bisa lewat 2.4G atau Bluetooth?** Pengaturan diubah lewat kabel, lalu tersimpan di keyboardnya sendiri.

**Mac atau Linux?** Versi web perlu Chrome atau Edge. Sejauh ini baru dipakai di Windows, dan susunan siap pakai serta template makro dibuat untuk Windows dengan tata letak US.

**Bayar?** Tidak. Tanpa akun, tanpa pelacakan, dan versi web tetap bisa dibuka tanpa internet setelah kunjungan pertama.

## Dokumentasi

- [Panduan pemakaian](docs/GUIDE.id.md): tiap bagian, knob, tester, dan pertanyaan umum
- [Pengembangan](docs/DEVELOPMENT.id.md): menjalankan, membangun aplikasi Windows, susunan repo
- [Rancangan](docs/DESIGN.id.md): fakta perangkat, catatan protokol, dan peta jalan

## Dukung proyek ini

Gen75 Studio gratis dan akan tetap gratis. Kalau terbantu:

- beri bintang, supaya pemilik Gen 75 lain mudah menemukannya;
- teruskan ke teman yang punya keyboard yang sama;
- [laporkan masalah atau usulkan fitur](https://github.com/DeAlNu/gen75-studio/issues).

Mau traktir kopi juga boleh, sama sekali tidak wajib.

[![Dukung lewat Ko-fi](https://img.shields.io/badge/Ko--fi-traktir%20kopi-FF5E5B?logo=kofi&logoColor=white)](https://ko-fi.com/destianaldinugraha)

Kode berlisensi [MIT](LICENSE). `GEN 75.JSON` adalah definisi VIA milik pabrikan. ElecFox dan Gen 75 milik pemiliknya masing-masing.
