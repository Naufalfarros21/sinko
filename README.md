# SinKo — Sinau Kotoba

**Demo Langsung:** [https://naufalfarros21.github.io/sinko/](https://naufalfarros21.github.io/sinko/)

**SinKo** (*Sinau Kotoba*, bahasa Jawa untuk "belajar kata") adalah aplikasi web belajar bahasa Jepang JLPT N5–N3 berantarmuka Bahasa Indonesia yang berjalan sepenuhnya di browser sebagai situs statis (tanpa backend, tanpa database, tanpa perlu akun).

## Fitur Utama (v3)
- **Home (Dashboard)**: Ringkasan kata dikuasai per level (N5/N4/N3), grafik akurasi 7 hari terakhir, streak harian & target soal, tombol *Lanjutkan belajar*, serta daftar kata yang sering salah.
- **Kana**: Tabel Gojūon 46 huruf Hiragana & 46 huruf Katakana lengkap dengan romaji, ditambah latihan *Baca Kana*, *Ketik Romaji*, dan *Kana Campuran*.
- **Kotoba**: 2.963 kosakata JLPT N5 (674), N4 (630), dan N3 (1.659) lengkap dengan furigana contoh kalimat, pencarian, penanda favorit, latihan 4 mode (*Jepang→Inggris*, *Inggris→Jepang*, *Ketik Romaji* toleran salah ketik kecil, *Baca Kanji*), dan *Mode Ulangi (SRS)*.
- **Bunpou**: 280 pola tata bahasa N5–N3 lengkap dengan arti, rumus pembentukan, penjelasan, contoh kalimat, serta latihan *Isi titik-titik* dan *Susun kalimat*.
- **Kanji**: 640 aksara kanji N5–N3 dengan kotak aksara Genkō yōshi, onyomi, kunyomi, jumlah goresan, arti, contoh kata, serta latihan *Tebak bacaan* dan *Tebak arti*.
- **Coming Soon**: Peta pengembangan fitur berikutnya dengan fondasi penyimpanan berversi `localStorage["sinko-v3"]`.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

## Memperbarui Data

Dataset kosakata, kanji, dan tata bahasa disimpan sebagai file JSON statis di `src/data/`. Untuk mengunduh ulang atau memperbarui seluruh dataset dari CDN OpenJLPT, jalankan skrip PowerShell berikut dari root proyek:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/download-data.ps1
```

Setelah memperbarui data, jalankan pemeriksaan integritas untuk memastikan seluruh file valid:

```bash
node scripts/verify-app.mjs
```

## Build & Publikasi GitHub Pages

Aplikasi dipublikasikan di **https://naufalfarros21.github.io/sinko/** menggunakan `base: '/sinko/'` dan `HashRouter` sehingga seluruh rute (`#/kana`, `#/kotoba`, `#/bunpou`, `#/kanji`, `#/coming-soon`) bekerja penuh pada hosting statis.

```bash
npm run build
npm run deploy
```

## Lisensi

- **Kode Sumber Aplikasi**: Berlisensi **MIT** — lihat file [LICENSE](./LICENSE).
- **Data Bahasa Jepang**: Berlisensi **CC BY-SA 4.0** dari **OpenJLPT**, menggunakan kamus **JMdict/EDRDG** serta contoh kalimat **Tatoeba** (huruf Kana ditulis langsung di dalam kode).
