/**
 * Lapisan pembaca overlay terjemahan Bahasa Indonesia (terpisah dari berkas OpenJLPT).
 * Dirancang modular per level agar penambahan `n4.json` dan `n3.json` di versi berikutnya
 * cukup mendaftarkan berkas JSON baru pada `OVERLAYS_BY_LEVEL` tanpa mengubah komponen UI.
 */

import meaningsIdN5 from './meanings-id/n5.json';
import {
  MAX_COMMON_MEANINGS,
  selectCommonIndonesianMeanings,
} from '../utils/meaningFilter.js';

const OVERLAYS_BY_LEVEL = {
  N5: meaningsIdN5,
};

const idLookupMap = new Map();

Object.values(OVERLAYS_BY_LEVEL).forEach((levelPayload) => {
  if (!levelPayload || typeof levelPayload !== 'object') return;
  Object.entries(levelPayload).forEach(([key, val]) => {
    if (key.startsWith('_')) return;
    if (val && Array.isArray(val.meanings_id) && val.meanings_id.length > 0) {
      idLookupMap.set(key, {
        ...val,
        common_meanings_id: selectCommonIndonesianMeanings(
          val.meanings_id,
          MAX_COMMON_MEANINGS
        ),
      });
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

/**
 * Mengembalikan maksimal 3 makna Bahasa Indonesia paling umum untuk ditampilkan
 * pada daftar Belajar, kuis Jepang->Indonesia / Indonesia->Jepang, SRS, dan Home.
 */
export function getIndonesianMeaningsList(vocabItem) {
  const entry = getIndonesianOverlayEntry(vocabItem?.id);
  return entry ? entry.common_meanings_id : [];
}

/**
 * Mengembalikan seluruh arti Bahasa Indonesia di file overlay khusus untuk pencocokan pencarian
 * supaya kemampuan pencarian dua bahasa tidak berkurang.
 */
export function getSearchableIndonesianMeanings(vocabItem) {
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
    if (idEntry && idEntry.common_meanings_id.length > 0) {
      return {
        meanings: idEntry.common_meanings_id,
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
 * Merapikan daftar makna umum (maksimal 3 makna) untuk ditampilkan pada tombol atau soal kuis.
 */
export function formatVocabQuizGloss(meaningsList = []) {
  if (!Array.isArray(meaningsList) || meaningsList.length === 0) return '';
  const limited = meaningsList.slice(0, MAX_COMMON_MEANINGS);
  const first = limited[0] || '';
  if (first.length >= 46) {
    return first;
  }
  const combinedAll = limited.join('; ');
  if (combinedAll.length <= 80) {
    return combinedAll;
  }
  const combinedTwo = limited.slice(0, 2).join('; ');
  return combinedTwo.length <= 80 ? combinedTwo : first;
}
