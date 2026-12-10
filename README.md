# SinKo — Sinau Kotoba

**Demo Langsung:** [https://naufalfarros21.github.io/sinko/](https://naufalfarros21.github.io/sinko/)

**SinKo** (*Sinau Kotoba*, bahasa Jawa untuk "belajar kata") adalah aplikasi web belajar bahasa Jepang JLPT N5–N3 berantarmuka Bahasa Indonesia yang berjalan sepenuhnya di browser sebagai situs statis (tanpa backend, tanpa database, tanpa perlu akun).

## Fitur Utama (v3.1)
- **Home (Dashboard)**: Ringkasan kata dikuasai per level (N5/N4/N3), grafik akurasi 7 hari terakhir, streak harian & target soal, tombol *Lanjutkan belajar*, serta daftar kata yang sering salah.
- **Kana**: Tabel Gojūon 46 huruf Hiragana & 46 huruf Katakana lengkap dengan romaji, ditambah latihan *Baca Kana*, *Ketik Romaji*, dan *Kana Campuran*.
- **Kotoba**: 2.963 kosakata JLPT N5 (674), N4 (630), dan N3 (1.659) lengkap dengan saklar bahasa **ID / EN** (default Indonesia; 640 kata N5 memiliki terjemahan Bahasa Indonesia dari JIDict dan 34 kata sisanya menampilkan fallback Inggris berpenanda `EN`), pencarian dua bahasa (Jepang, romaji, Indonesia, Inggris), penanda favorit, latihan 6 mode (*Jepang→Indonesia*, *Indonesia→Jepang*, *Jepang→Inggris*, *Inggris→Jepang*, *Ketik Romaji* toleran salah ketik kecil, *Baca Kanji*), dan *Mode Ulangi (SRS)*.
- **Bunpou**: 280 pola tata bahasa N5–N3 lengkap dengan arti, rumus pembentukan, penjelasan, contoh kalimat, serta latihan *Isi titik-titik* dan *Susun kalimat*.
- **Kanji**: 640 aksara kanji N5–N3 dengan kotak aksara Genkō yōshi, onyomi, kunyomi, jumlah goresan, arti, contoh kata, serta latihan *Tebak bacaan* dan *Tebak arti*.
- **Coming Soon**: Peta pengembangan fitur berikutnya dengan fondasi penyimpanan berversi `localStorage["sinko-v3"]` (terjemahan Indonesia Kotoba N5 telah selesai; N4 & N3 menyusul).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

## Memperbarui Data

Dataset kosakata, kanji, dan tata bahasa OpenJLPT disimpan di `src/data/`, sedangkan terjemahan Bahasa Indonesia disimpan **terpisah** sebagai overlay di `src/data/meanings-id/n5.json` agar pembaruan OpenJLPT tidak menimpa terjemahan.

1. Mengunduh ulang dataset dasar OpenJLPT:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/download-data.ps1
   ```
2. Membangun ulang overlay terjemahan Bahasa Indonesia Kotoba N5 dari rilis resmi JIDict (tanpa API / tanpa terjemahan mesin):
   ```bash
   node scripts/build-meanings-id.mjs
   ```
3. Menjalankan pemeriksaan integritas aplikasi:
   ```bash
   node scripts/verify-app.mjs
   ```

## Build & Publikasi GitHub Pages

Aplikasi dipublikasikan di **https://naufalfarros21.github.io/sinko/** menggunakan `base: '/sinko/'` dan `HashRouter` sehingga seluruh rute (`#/kana`, `#/kotoba`, `#/bunpou`, `#/kanji`, `#/coming-soon`) bekerja penuh pada hosting statis.

```bash
npm run build
npm run deploy
```

## Lisensi & Atribusi Data

Setiap komponen kode dan berkas data disimpan terpisah sesuai lisensi masing-masing:

- **Kode Sumber Aplikasi SinKo**: Berlisensi **MIT** — lihat berkas [LICENSE](./LICENSE).
- **Data Kosakata, Kanji & Tata Bahasa (`src/data/vocab/`, `kanji/`, `grammar/`)**: Berlisensi **CC BY-SA 4.0** dari **OpenJLPT**, menggunakan kamus **JMdict/EDRDG** serta contoh kalimat **Tatoeba** (huruf Kana ditulis langsung di dalam kode).
- **Data Terjemahan Bahasa Indonesia (`src/data/meanings-id/n5.json`)**: Berlisensi **Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)** dari **[JIDict-yomitan](https://github.com/philiaspaceai/JIDict-yomitan)** (© **Utawnyan** & **Demonkzz** — **Philia Space Community**), khusus untuk penggunaan nonkomersial dengan atribusi. *(Catatan: repositori aplikasi induk `philiaspaceai/JIDict` dan kamus frekuensi `philiaspaceai/jidict-frequency-yomitan` berlisensi GPL-3.0 untuk kode/tag frekuensinya, namun SinKo tidak menyalin kode dari kedua repo tersebut dan hanya memuat subset arti Indonesia dari `JIDict-yomitan` dalam berkas data terpisah).*
