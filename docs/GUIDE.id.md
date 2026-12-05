# Panduan pemakaian

[English](GUIDE.md) · **Bahasa Indonesia** · [Kembali ke halaman depan](../README.id.md)

## Mulai

1. Sambungkan keyboard dengan **kabel USB** dan pilih mode kabel. Setelan tidak bisa diubah lewat 2.4G atau Bluetooth.
2. Tutup tab VIA dan aplikasi lain yang memakai keyboard.
3. Jalankan aplikasi Windows, atau buka https://dealnu.github.io/gen75-studio/ di Chrome atau Edge lalu klik **Sambungkan keyboard**.
4. Sebelum perubahan pertama, buka **Backup** dan unduh berkas backup.

Tanpa keyboard, klik **Coba tanpa keyboard (simulasi)**. Tidak ada yang dikirim ke perangkat mana pun.

## Mudah dan Advanced

Aplikasi terbuka dalam mode **Mudah**. Sakelar di bar atas (juga di Setelan) menyalakan mode **Advanced**.

| Bagian | Mudah | Tambahan di Advanced |
|---|---|---|
| Keymap | kategori sederhana (huruf, gerak, pintasan, media, fungsi papan, makro) dan susunan siap pakai | palet keycode lengkap dengan isian bebas, posisi matriks, koordinat dan nilai hex bila dinyalakan |
| Lighting | tema, pilihan warna dan slider, kecerahan dan kecepatan dalam persen, efek dengan nama | kontrol manual dari definisi perangkat, kode hex, angka hue dan saturasi |
| Makro | template, perekam, daftar isi makro yang mudah dibaca | editor tiap aksi |
| Bandingkan | disembunyikan | ditampilkan |

## Isi tiap bagian

- **Keymap**: semua layer pada gambar keyboard, pilih satu atau banyak tombol, pencarian, 27 pintasan Windows harian yang muat di satu tombol, urungkan dan ulangi.
- **Susunan siap pakai**: sembilan perubahan sekali klik, misalnya Caps Lock jadi Ctrl atau Esc, tombol Windows mati saat bermain, baris bawah gaya Mac, panah di I J K L, kontrol media di tombol panah, dan numpad. Tombol yang akan berubah ditampilkan dulu, dan sekali urungkan mengembalikan semuanya.
- **Putaran knob**: fungsi putaran ke kiri dan ke kanan, per layer.
- **Lighting**: 16 tema, 24 warna siap pakai, slider pelangi dan slider pudar ke pekat, ambil warna dari layar bila browser mengizinkan, dan 45 efek bawaan papan dengan nama yang jelas. Perubahan disimpan ke keyboard begitu slider berhenti.
- **Fungsi Gen 75**: sebelas keycode khas papan ini (mode koneksi, kunci Windows, dan lainnya), dijelaskan dan bisa dipasang sekali klik.
- **Makro**: 16 template (ketik teks, email, atau tanda tangan, buka situs atau program, sunting baris, tangkapan layar, kunci PC, bisukan saat rapat), perekam, editor aksi, dan indikator memori.
- **Tester**: lihat di bawah.
- **Profil**: simpan keadaan keyboard dengan nama (sampai 30), ganti dari bar atas dengan ringkasan perubahan dan konfirmasi, pilih bagian yang diterapkan, ekspor dan impor berkas profil.
- **Bandingkan** (Advanced): perbedaan antara keyboard sekarang, profil, atau snapshot, tanpa menulis apa pun.
- **Backup**: berkas JSON berisi keymap, knob, makro, dan lighting, ditambah snapshot otomatis. Pemulihan menampilkan perubahannya dulu.
- **Setelan**: bahasa (Inggris atau Indonesia), tema, mode Mudah atau Advanced.

Susunan siap pakai, pintasan, dan template makro ditulis untuk Windows dengan layout keyboard US.

## Menguji tombol

Buka **Tester** lalu tekan tombol. Tombol menyala selama ditahan dan tetap berwarna sesudahnya, jadi yang belum teruji mudah terlihat. Posisi dibaca langsung dari keyboard, sehingga Fn dan tekanan knob ikut terbaca.

- Selama tes berjalan, ketikan tidak memengaruhi aplikasi. Klik **Jeda** atau tahan **Esc** untuk berhenti.
- Tombol Windows dan Alt+Tab dipegang Windows. Pada keymap pabrik, **Fn+Win** mengunci tombol Windows; tekan lagi untuk membukanya.
- Pada keymap pabrik, **Fn+E, R, T, atau Y** memindahkan keyboard ke Bluetooth atau 2.4G sehingga sambungan USB putus (Fn+U untuk kembali). **Fn+`** berisi fungsi reset keyboard, jadi jangan ditekan.

## Knob

Menekan knob adalah fungsi bawaan keyboard: memindahkan knob antara volume komputer dan lampu keyboard. Tekan dua atau tiga kali cepat tidak bisa diatur dari aplikasi ini maupun dari VIA.

Fungsi putarannya bisa diatur per layer. Untuk mengatur kecerahan layar laptop dengan Fn dan knob:

1. Buka **Keymap** dan pilih layer 2.
2. Di **Putaran knob**, klik **Putar kiri**, lalu pilih **Bri-** di kategori Media.
3. Klik **Putar kanan** dan pilih **Bri+**.

Ini menggantikan fungsi Fn dan putar sebelumnya. Monitor eksternal biasanya tidak menanggapi tombol ini.

## Keamanan

- Setiap sesi diawali snapshot otomatis.
- Hanya daftar perintah tertentu yang pernah dikirim ke keyboard. Flashing firmware, reset EEPROM, dan perintah bootloader tidak ada di dalamnya.
- Setiap penulisan dibaca ulang dan diperiksa.
- Keycode yang bisa mengunci pemakai dari keyboardnya meminta konfirmasi.
- Keyboard dengan protokol VIA lebih lama dari 12 dibuka dalam mode baca saja.

## Belum ada

- Simpan dan muat berkas berformat VIA.
- Flashing firmware, yang sengaja tidak dibuat (lihat [DESIGN.id.md](DESIGN.id.md), bagian 13.1).

## Yang sudah diperiksa

- Lapisan protokol, store, dan antarmuka diuji dengan perangkat simulasi.
- Pada Gen 75 asli, pembacaan berjalan, perubahan dari aplikasi sudah berhasil, dan Tester sudah dikonfirmasi. Tidak semua fitur sudah dicoba pada perangkat nyata.
- Format makro mengikuti QMK dan belum dibandingkan dengan makro buatan VIA di perangkat nyata.
- Di aplikasi Windows, simpan berkas backup sudah bekerja. Ambil warna dari layar belum dicoba di sana.
- Versi web tetap terbuka dengan jaringan diputus setelah satu kali kunjungan; diperiksa di Edge dengan browser dibuat offline.

## Tanya jawab

**Windows bilang melindungi PC.** Aplikasi ini belum ditandatangani secara digital karena biayanya tahunan. Klik **More info**, lalu **Run anyway**. Kalau ragu, pakai versi web atau [bangun sendiri](DEVELOPMENT.id.md).

**Keyboard apa yang didukung?** Hanya ElecFox Gen 75 (USB ID `36B0:3077`).

**Perlu instal sesuatu?** Tidak. Aplikasi Windows berupa satu berkas. Ia memakai WebView2 Runtime yang sudah ada di Windows 11.

**Profil disimpan di mana?** Di folder data aplikasi, `%LOCALAPPDATA%\io.github.dealnu.gen75studio`. Profil buatan di browser tetap di browser; ekspor dari sana lalu impor di aplikasi.

**Ada yang rusak.** Pulihkan backup atau snapshot di **Backup**, lalu [buat issue](https://github.com/DeAlNu/gen75-studio/issues) dan ceritakan langkahnya.
