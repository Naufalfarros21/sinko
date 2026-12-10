import {
  APP_VERSION,
  STORAGE_KEY_CURRENT,
  STORAGE_KEYS_LEGACY,
} from '../config/features.js';

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDateKey(daysOffset = 0, baseDate = new Date()) {
  const copy = new Date(baseDate);
  copy.setDate(copy.getDate() + daysOffset);
  return getLocalDateKey(copy);
}

export function createInitialProgressState() {
  return {
    schemaVersion: 3,
    appVersion: APP_VERSION,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    migratedFrom: null,
    dailyGoal: 20, // target soal per hari
    streak: {
      current: 0,
      longest: 0,
      lastActiveDate: null,
    },
    lastStudied: null, // { path, title, subtitle, level, updatedAt }
    dailyActivity: {}, // { 'YYYY-MM-DD': { questionsAnswered, correctCount, roundsCompleted } }
    vocabProgress: {}, // { [wordId]: { level, totalCorrect, totalWrong, correctStreak, needsReview, mastered, nextReviewAt, lastReviewedAt } }
    kanjiProgress: {}, // { [char]: { level, totalCorrect, totalWrong, mastered } }
    grammarProgress: {}, // { [grammarId]: { level, totalCorrect, totalWrong, mastered } }
    kanaProgress: {}, // { [kanaId]: { totalCorrect, totalWrong, mastered } }
    favorites: {
      vocab: [],
      kanji: [],
      grammar: [],
    },
    quizHistory: {}, // { [modeKey]: { bestScore, bestTotal, rounds: [{ id, score, total, level, date, isNewRecord }] } }
    // Slot masa depan untuk Coming Soon agar skema v4+ tinggal melanjutkan
    preferences: {
      theme: 'light',
      meaningLocale: 'id',
      meaningLocaleReady: true,
      audioEnabled: false,
    },
    achievements: [],
    syncMeta: null,
  };
}

/**
 * Memigrasikan format penyimpanan versi lama (v1 / v2) ke skema v3
 * tanpa menghapus kunci lama di localStorage.
 */
function migrateLegacyData(rawLegacy, legacyKey) {
  const base = createInitialProgressState();
  if (!rawLegacy || typeof rawLegacy !== 'object') return base;

  base.migratedFrom = legacyKey;

  if (typeof rawLegacy.dailyGoal === 'number' && rawLegacy.dailyGoal > 0) {
    base.dailyGoal = rawLegacy.dailyGoal;
  }

  if (rawLegacy.streak && typeof rawLegacy.streak === 'object') {
    base.streak = {
      current: Number(rawLegacy.streak.current) || 0,
      longest: Number(rawLegacy.streak.longest || rawLegacy.streak.current) || 0,
      lastActiveDate: rawLegacy.streak.lastActiveDate || null,
    };
  } else if (typeof rawLegacy.streak === 'number') {
    base.streak.current = rawLegacy.streak;
    base.streak.longest = rawLegacy.streak;
  }

  // Migrasi daftar kata dikuasai (jika versi lama memakai array ID atau map)
  if (Array.isArray(rawLegacy.masteredWords)) {
    rawLegacy.masteredWords.forEach((wordId) => {
      if (typeof wordId === 'string') {
        base.vocabProgress[wordId] = {
          level: 'N5',
          totalCorrect: 2,
          totalWrong: 0,
          correctStreak: 2,
          needsReview: false,
          mastered: true,
          nextReviewAt: null,
          lastReviewedAt: new Date().toISOString(),
        };
      }
    });
  } else if (rawLegacy.vocabProgress && typeof rawLegacy.vocabProgress === 'object') {
    base.vocabProgress = { ...rawLegacy.vocabProgress };
  }

  // Migrasi kata sering salah dari versi lama
  if (Array.isArray(rawLegacy.wrongWords)) {
    rawLegacy.wrongWords.forEach((entry) => {
      const id = typeof entry === 'string' ? entry : entry?.id;
      if (id) {
        base.vocabProgress[id] = {
          level: entry?.level || 'N5',
          totalCorrect: 0,
          totalWrong: Number(entry?.count) || 1,
          correctStreak: 0,
          needsReview: true,
          mastered: false,
          nextReviewAt: Date.now(),
          lastReviewedAt: new Date().toISOString(),
        };
      }
    });
  }

  if (rawLegacy.favorites && typeof rawLegacy.favorites === 'object') {
    base.favorites = {
      vocab: Array.isArray(rawLegacy.favorites.vocab) ? rawLegacy.favorites.vocab : [],
      kanji: Array.isArray(rawLegacy.favorites.kanji) ? rawLegacy.favorites.kanji : [],
      grammar: Array.isArray(rawLegacy.favorites.grammar) ? rawLegacy.favorites.grammar : [],
    };
  } else if (Array.isArray(rawLegacy.favorites)) {
    base.favorites.vocab = rawLegacy.favorites;
  }

  if (rawLegacy.quizHistory && typeof rawLegacy.quizHistory === 'object') {
    base.quizHistory = { ...rawLegacy.quizHistory };
  }

  return base;
}

export function loadProgressState() {
  try {
    const currentRaw = window.localStorage.getItem(STORAGE_KEY_CURRENT);
    if (currentRaw) {
      const parsed = JSON.parse(currentRaw);
      const defaults = createInitialProgressState();
      const savedPrefs = parsed.preferences || {};
      // Pastikan pengguna lama sebelum hadirnya fitur ID otomatis mendapat default 'id' tanpa mereset progres lain
      const normalizedPrefs = {
        ...defaults.preferences,
        ...savedPrefs,
        meaningLocale: savedPrefs.meaningLocaleReady
          ? savedPrefs.meaningLocale || 'id'
          : 'id',
        meaningLocaleReady: true,
      };
      return {
        ...defaults,
        ...parsed,
        streak: { ...defaults.streak, ...(parsed.streak || {}) },
        favorites: { ...defaults.favorites, ...(parsed.favorites || {}) },
        preferences: normalizedPrefs,
      };
    }

    // Cek kunci versi sebelumnya secara berurutan tanpa menghapusnya
    for (const legacyKey of STORAGE_KEYS_LEGACY) {
      const legacyRaw = window.localStorage.getItem(legacyKey);
      if (legacyRaw) {
        const parsedLegacy = JSON.parse(legacyRaw);
        const migrated = migrateLegacyData(parsedLegacy, legacyKey);
        saveProgressState(migrated);
        return migrated;
      }
    }
  } catch (err) {
    console.warn('Gagal memuat progres dari localStorage, memakai state awal:', err);
  }

  return createInitialProgressState();
}

export function saveProgressState(state) {
  try {
    const next = {
      ...state,
      schemaVersion: 3,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY_CURRENT, JSON.stringify(next));
  } catch (err) {
    console.warn('Gagal menyimpan progres ke localStorage:', err);
  }
}

/**
 * Menghitung streak aktif untuk ditampilkan hari ini.
 * Jika pengguna belum belajar sejak kemarin lusa, streak aktif kembali ke 0.
 */
export function getEffectiveStreak(streakObj = {}) {
  const { current = 0, longest = 0, lastActiveDate = null } = streakObj;
  if (!lastActiveDate) {
    return { current: 0, longest, isStudiedToday: false };
  }
  const today = getLocalDateKey();
  const yesterday = getOffsetDateKey(-1);

  if (lastActiveDate === today) {
    return { current, longest, isStudiedToday: true };
  }
  if (lastActiveDate === yesterday) {
    return { current, longest, isStudiedToday: false };
  }
  return { current: 0, longest, isStudiedToday: false };
}

/**
 * Menghitung pembaruan streak ketika aktivitas belajar selesai dilakukan hari ini.
 */
export function computeUpdatedStreak(streakObj = {}) {
  const today = getLocalDateKey();
  const yesterday = getOffsetDateKey(-1);
  const prevLast = streakObj.lastActiveDate;
  const prevCurrent = Number(streakObj.current) || 0;
  const prevLongest = Number(streakObj.longest) || 0;

  if (prevLast === today) {
    return {
      current: Math.max(prevCurrent, 1),
      longest: Math.max(prevLongest, prevCurrent, 1),
      lastActiveDate: today,
    };
  }

  const nextCurrent = prevLast === yesterday ? prevCurrent + 1 : 1;
  return {
    current: nextCurrent,
    longest: Math.max(prevLongest, nextCurrent),
    lastActiveDate: today,
  };
}

/**
 * Menghasilkan data 7 hari terakhir untuk grafik skor mingguan di Home.
 */
export function getWeeklyScoreSeries(dailyActivity = {}) {
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const series = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const key = getLocalDateKey(d);
    const entry = dailyActivity[key] || {
      questionsAnswered: 0,
      correctCount: 0,
      roundsCompleted: 0,
    };
    const accuracy =
      entry.questionsAnswered > 0
        ? Math.round((entry.correctCount / entry.questionsAnswered) * 100)
        : 0;

    series.push({
      dateKey: key,
      dayLabel: offset === 0 ? 'Hari ini' : dayNames[d.getDay()],
      shortDay: dayNames[d.getDay()],
      isToday: offset === 0,
      questionsAnswered: entry.questionsAnswered,
      correctCount: entry.correctCount,
      roundsCompleted: entry.roundsCompleted,
      accuracy,
    });
  }

  return series;
}
