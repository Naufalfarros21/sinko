/**
 * Konfigurasi fitur & jalur ekspansi untuk versi SinKo berikutnya.
 * Dirancang agar penambahan terjemahan Indonesia level lanjutan, audio, lencana,
 * mode gelap, latihan tulis kanji, dan sinkronisasi akun tidak membongkar komponen utama.
 */

export const APP_VERSION = '3.1.0';
export const STORAGE_KEY_CURRENT = 'sinko-v3';
export const STORAGE_KEYS_LEGACY = ['sinko-v2', 'sinko-v1', 'sinko'];

export const JLPT_LEVELS = ['N5', 'N4', 'N3'];
export const MEANING_LOCALES = ['id', 'en'];

/**
 * Helper pembaca arti bahasa Inggris bawaan dataset OpenJLPT (untuk Kanji, Bunpou, & fallback Kotoba).
 */
export function getMeaningsList(item) {
  if (!item) return [];
  return Array.isArray(item.meanings) ? item.meanings : [];
}

export function getPrimaryMeaning(item) {
  if (!item) return '';
  if (typeof item.meaning === 'string') {
    return item.meaning;
  }
  const list = getMeaningsList(item);
  return list[0] || '';
}

/**
 * Daftar resmi fitur pada halaman Coming Soon.
 */
export const PLANNED_FEATURES = [
  {
    id: 'id-translation',
    title: 'Terjemahan arti ke bahasa Indonesia',
    tag: 'Konten & Kamus',
    statusBadge: 'Selesai untuk Kotoba N5',
    isPartiallyCompleted: true,
    kanjiMark: '訳',
    description:
      'Terjemahan Bahasa Indonesia kini sudah aktif untuk Kotoba N5 (640 kata dari kamus JIDict + saklar ID/EN dan mode latihan Indonesia). Tahap berikutnya akan memperluas cakupan ke Kotoba N4 & N3, Kanji, Bunpou, serta contoh kalimat.',
    readinessNote: 'Overlay modular src/data/meanings-id/ siap diperluas ke N4 dan N3.',
  },
  {
    id: 'listening-mode',
    title: 'Mode mendengarkan',
    tag: 'Audio & Pelafalan',
    kanjiMark: '聴',
    description:
      'Latihan menyimak pelafalan kosakata serta contoh kalimat bahasa Jepang untuk melatih pendengaran (Choukai) sejak level dasar.',
    readinessNote: 'Slot preferensi audio telah disediakan pada penyimpanan progres.',
  },
  {
    id: 'achievement-badges',
    title: 'Lencana pencapaian',
    tag: 'Motivasi Belajar',
    kanjiMark: '勲',
    description:
      'Koleksi stempel Hanko khusus ketika menuntaskan seluruh huruf Kana, menjaga streak belajar mingguan, atau menguasai satu level JLPT.',
    readinessNote: 'Ruang riwayat pencapaian sudah tersedia di skema penyimpanan berversi.',
  },
  {
    id: 'dark-mode',
    title: 'Mode gelap',
    tag: 'Kenyamanan Layar',
    kanjiMark: '夜',
    description:
      'Tema malam bernuansa biru tinta gelap (Kon-iro) yang tetap menjaga kontras tinggi untuk sesi belajar sebelum tidur.',
    readinessNote: 'Seluruh warna antarmuka sudah berbasis token variabel CSS bertema.',
  },
  {
    id: 'kanji-writing',
    title: 'Latihan tulis kanji',
    tag: 'Goresan Interaktif',
    kanjiMark: '書',
    description:
      'Kanvas latihan menulis urutan goresan (kakijun) dengan jari di layar HP atau tetikus, lengkap dengan panduan arah tarikan garis.',
    readinessNote: 'Komponen detail Kanji telah dipisahkan agar kanvas goresan mudah disisipkan.',
  },
  {
    id: 'cloud-sync',
    title: 'Akun dengan sinkronisasi antar perangkat',
    tag: 'Lintas Perangkat',
    kanjiMark: '雲',
    description:
      'Masuk opsional untuk mencadangkan dan menyelaraskan progres belajar antara HP dan laptop tanpa kehilangan kemudahan pakai tanpa akun.',
    readinessNote: 'Data progres sudah memiliki penanda waktu dan versi skema untuk penggabungan data.',
  },
];
