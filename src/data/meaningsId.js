/**
 * Lapisan pembaca overlay terjemahan Bahasa Indonesia (terpisah dari berkas OpenJLPT).
 * Dirancang modular per level agar penambahan `n4.json` dan `n3.json` di versi berikutnya
 * cukup mendaftarkan berkas JSON baru pada `OVERLAYS_BY_LEVEL` tanpa mengubah komponen UI.
 */

import meaningsIdN5 from './meanings-id/n5.json';

const OVERLAYS_BY_LEVEL = {
  N5: meaningsIdN5,
};

const idLookupMap = new Map();

Object.values(OVERLAYS_BY_LEVEL).forEach((levelPayload) => {
  if (!levelPayload || typeof levelPayload !== 'object') return;
  Object.entries(levelPayload).forEach(([key, val]) => {
    if (key.startsWith('_')) return;
    if (val && Array.isArray(val.meanings_id) && val.meanings_id.length > 0) {
      idLookupMap.set(key, val);
    }
  });
});

export const MEANINGS_ID_STATS = {
  N5: meaningsIdN5?._meta?.stats || null,
};

export function getIndonesianOverlayEntry(wordId) {
  if (!wordId) return null;
  return idLookupMap.get(wordId) || null;
}

export function hasIndonesianMeaning(vocabItem) {
  if (!vocabItem?.id) return false;
  return idLookupMap.has(vocabItem.id);
}

export function getIndonesianMeaningsList(vocabItem) {
  const entry = getIndonesianOverlayEntry(vocabItem?.id);
  return entry ? entry.meanings_id : [];
}

/**
 * Mengambil daftar arti sesuai preferensi bahasa (`'id'` atau `'en'`),
 * lengkap dengan penanda `isFallbackEn: true` apabila pengguna memilih `'id'`
 * namun kata tersebut belum memiliki arti Bahasa Indonesia.
 */
export function resolveVocabMeaning(vocabItem, preferredLocale = 'id') {
  const enList = Array.isArray(vocabItem?.meanings) ? vocabItem.meanings : [];

  if (preferredLocale === 'id') {
    const idEntry = getIndonesianOverlayEntry(vocabItem?.id);
    if (idEntry && idEntry.meanings_id.length > 0) {
      return {
        meanings: idEntry.meanings_id,
        actualLocale: 'id',
        isFallbackEn: false,
        source: idEntry.source || 'jidict',
      };
    }
    return {
      meanings: enList,
      actualLocale: 'en',
      isFallbackEn: true,
      source: 'openjlpt-en',
    };
  }

  return {
    meanings: enList,
    actualLocale: 'en',
    isFallbackEn: false,
    source: 'openjlpt-en',
  };
}

/**
 * Merapikan teks arti untuk ditampilkan pada tombol pilihan ganda atau soal kuis
 * agar penjelasan kamus yang panjang tetap ringkas dan nyaman dibaca di layar HP.
 */
export function formatVocabQuizGloss(meaningsList = []) {
  if (!Array.isArray(meaningsList) || meaningsList.length === 0) return '';
  const first = meaningsList[0] || '';
  if (first.length >= 38) {
    return first;
  }
  const combined = meaningsList.slice(0, 2).join('; ');
  if (combined.length <= 72) {
    const withThird = meaningsList.slice(0, 3).join('; ');
    return withThird.length <= 72 ? withThird : combined;
  }
  return first;
}
