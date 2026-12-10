import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  computeUpdatedStreak,
  getEffectiveStreak,
  getLocalDateKey,
  getWeeklyScoreSeries,
  loadProgressState,
  saveProgressState,
} from '../storage/progressStore';
import { getVocabById } from '../data/dataset';

const ProgressContext = createContext(null);

// Ambang penguasaan SRS: kata yang pernah salah perlu dijawab benar 2x berturut-turut untuk lulus menjadi Hafal
export const SRS_GRADUATION_STREAK = 2;

export function ProgressProvider({ children }) {
  const [progress, setProgress] = useState(() => loadProgressState());

  useEffect(() => {
    saveProgressState(progress);
  }, [progress]);

  const setLastStudied = useCallback((info) => {
    if (!info || !info.path) return;
    setProgress((prev) => {
      // Hindari re-render berulang jika path, level, dan mode tidak berubah
      if (
        prev.lastStudied &&
        prev.lastStudied.path === info.path &&
        prev.lastStudied.level === info.level &&
        prev.lastStudied.subtitle === info.subtitle
      ) {
        return prev;
      }
      return {
        ...prev,
        lastStudied: {
          ...info,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const updateDailyGoal = useCallback((nextGoal) => {
    const parsed = Number(nextGoal);
    if (!parsed || parsed < 5 || parsed > 200) return;
    setProgress((prev) => ({
      ...prev,
      dailyGoal: parsed,
    }));
  }, []);

  const setMeaningLocale = useCallback((locale) => {
    if (locale !== 'id' && locale !== 'en') return;
    setProgress((prev) => ({
      ...prev,
      preferences: {
        ...(prev.preferences || {}),
        meaningLocale: locale,
        meaningLocaleReady: true,
      },
    }));
  }, []);

  const toggleFavorite = useCallback((category, itemId) => {
    if (!['vocab', 'kanji', 'grammar'].includes(category) || !itemId) return;
    setProgress((prev) => {
      const currentList = prev.favorites[category] || [];
      const exists = currentList.includes(itemId);
      const nextList = exists
        ? currentList.filter((id) => id !== itemId)
        : [itemId, ...currentList];
      return {
        ...prev,
        favorites: {
          ...prev.favorites,
          [category]: nextList,
        },
      };
    });
  }, []);

  /**
   * Menandai kata dikuasai / batal dikuasai secara manual dari daftar belajar Kotoba.
   */
  const toggleVocabMasteredManual = useCallback((wordId, level = 'N5') => {
    if (!wordId) return;
    setProgress((prev) => {
      const existing = prev.vocabProgress[wordId] || {
        level,
        totalCorrect: 0,
        totalWrong: 0,
        correctStreak: 0,
        needsReview: false,
        mastered: false,
        nextReviewAt: null,
      };
      const nextMastered = !existing.mastered;
      return {
        ...prev,
        vocabProgress: {
          ...prev.vocabProgress,
          [wordId]: {
            ...existing,
            level: existing.level || level,
            mastered: nextMastered,
            needsReview: nextMastered ? false : existing.needsReview,
            correctStreak: nextMastered
              ? Math.max(existing.correctStreak, SRS_GRADUATION_STREAK)
              : 0,
            lastReviewedAt: new Date().toISOString(),
          },
        },
      };
    });
  }, []);

  /**
   * Mencatat hasil jawaban per soal kosakata (baik di kuis reguler maupun Mode Ulangi SRS).
   */
  const recordVocabAnswer = useCallback((wordId, level, isCorrect) => {
    if (!wordId) return;
    setProgress((prev) => {
      const existing = prev.vocabProgress[wordId] || {
        level: level || 'N5',
        totalCorrect: 0,
        totalWrong: 0,
        correctStreak: 0,
        needsReview: false,
        mastered: false,
        nextReviewAt: null,
      };

      let nextEntry;
      if (isCorrect) {
        const nextStreak = (existing.correctStreak || 0) + 1;
        const wasInReview = Boolean(existing.needsReview);
        const graduatedFromReview = wasInReview && nextStreak >= SRS_GRADUATION_STREAK;
        const masteredCleanly = !wasInReview && existing.totalWrong === 0 && nextStreak >= 1;
        const isNowMastered = existing.mastered || graduatedFromReview || masteredCleanly;
        const stillNeedsReview = wasInReview && !graduatedFromReview;

        // Interval ringan (10 menit) untuk penjadwalan prioritas SRS
        const nextReviewAt = stillNeedsReview ? Date.now() + 10 * 60 * 1000 : null;

        nextEntry = {
          ...existing,
          level: existing.level || level || 'N5',
          totalCorrect: (existing.totalCorrect || 0) + 1,
          correctStreak: nextStreak,
          needsReview: stillNeedsReview,
          mastered: isNowMastered,
          nextReviewAt,
          lastReviewedAt: new Date().toISOString(),
        };
      } else {
        nextEntry = {
          ...existing,
          level: existing.level || level || 'N5',
          totalWrong: (existing.totalWrong || 0) + 1,
          correctStreak: 0,
          needsReview: true,
          mastered: false,
          nextReviewAt: Date.now(),
          lastReviewedAt: new Date().toISOString(),
        };
      }

      return {
        ...prev,
        vocabProgress: {
          ...prev.vocabProgress,
          [wordId]: nextEntry,
        },
      };
    });
  }, []);

  /**
   * Mencatat hasil per item untuk Kanji, Grammar, atau Kana.
   */
  const recordItemAttempt = useCallback((category, itemKey, level, isCorrect) => {
    const bucketName =
      category === 'kanji'
        ? 'kanjiProgress'
        : category === 'grammar'
          ? 'grammarProgress'
          : category === 'kana'
            ? 'kanaProgress'
            : null;
    if (!bucketName || !itemKey) return;

    setProgress((prev) => {
      const bucket = prev[bucketName] || {};
      const existing = bucket[itemKey] || {
        level: level || null,
        totalCorrect: 0,
        totalWrong: 0,
        correctStreak: 0,
        mastered: false,
      };
      const nextStreak = isCorrect ? (existing.correctStreak || 0) + 1 : 0;
      const nextMastered = isCorrect
        ? existing.mastered || (existing.totalWrong === 0 ? nextStreak >= 1 : nextStreak >= 2)
        : false;

      return {
        ...prev,
        [bucketName]: {
          ...bucket,
          [itemKey]: {
            ...existing,
            level: existing.level || level || null,
            totalCorrect: (existing.totalCorrect || 0) + (isCorrect ? 1 : 0),
            totalWrong: (existing.totalWrong || 0) + (isCorrect ? 0 : 1),
            correctStreak: nextStreak,
            mastered: nextMastered,
          },
        },
      };
    });
  }, []);

  /**
   * Mencatat penyelesaian 1 ronde latihan (10 soal), memperbarui riwayat 10 ronde terakhir,
   * mendeteksi "Rekor baru", memperbarui grafik harian & streak belajar.
   */
  const recordQuizRound = useCallback(({ modeKey, level, score, total, lastStudiedInfo }) => {
    let roundRecordResult = { isNewRecord: false, previousBest: 0 };

    setProgress((prev) => {
      const existingHistory = prev.quizHistory[modeKey] || {
        bestScore: 0,
        bestTotal: total,
        rounds: [],
      };
      const prevBest = Number(existingHistory.bestScore) || 0;
      const isNewRecord = score > 0 && score > prevBest;
      const nextBest = Math.max(prevBest, score);

      roundRecordResult = { isNewRecord, previousBest: prevBest };

      const newRound = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        score,
        total,
        level: level || null,
        date: new Date().toISOString(),
        isNewRecord,
      };

      const nextRounds = [newRound, ...(existingHistory.rounds || [])].slice(0, 10);

      const todayKey = getLocalDateKey();
      const prevToday = prev.dailyActivity[todayKey] || {
        questionsAnswered: 0,
        correctCount: 0,
        roundsCompleted: 0,
      };

      const nextDailyActivity = {
        ...prev.dailyActivity,
        [todayKey]: {
          questionsAnswered: prevToday.questionsAnswered + total,
          correctCount: prevToday.correctCount + score,
          roundsCompleted: prevToday.roundsCompleted + 1,
        },
      };

      const nextStreak = computeUpdatedStreak(prev.streak);

      return {
        ...prev,
        streak: nextStreak,
        dailyActivity: nextDailyActivity,
        lastStudied: lastStudiedInfo
          ? { ...lastStudiedInfo, updatedAt: new Date().toISOString() }
          : prev.lastStudied,
        quizHistory: {
          ...prev.quizHistory,
          [modeKey]: {
            bestScore: nextBest,
            bestTotal: total,
            rounds: nextRounds,
          },
        },
      };
    });

    return roundRecordResult;
  }, []);

  // Ringkasan terhitung untuk Dashboard & badge SRS
  const derived = useMemo(() => {
    const masteredByLevel = { N5: 0, N4: 0, N3: 0 };
    const reviewItems = [];

    Object.entries(progress.vocabProgress || {}).forEach(([wordId, entry]) => {
      const vocabItem = getVocabById(wordId);
      const lvl = vocabItem?.level || entry.level || 'N5';
      if (entry.mastered && masteredByLevel[lvl] !== undefined) {
        masteredByLevel[lvl] += 1;
      }
      if (vocabItem && (entry.needsReview || (entry.totalWrong > 0 && !entry.mastered))) {
        reviewItems.push({
          ...vocabItem,
          stats: entry,
        });
      }
    });

    // Urutkan kata sering salah berdasarkan jumlah salah tertinggi lalu streak terendah
    reviewItems.sort((a, b) => {
      const weightA = (a.stats.totalWrong || 0) * 3 - (a.stats.correctStreak || 0);
      const weightB = (b.stats.totalWrong || 0) * 3 - (b.stats.correctStreak || 0);
      return weightB - weightA;
    });

    const todayKey = getLocalDateKey();
    const todayStats = progress.dailyActivity[todayKey] || {
      questionsAnswered: 0,
      correctCount: 0,
      roundsCompleted: 0,
    };

    const streakInfo = getEffectiveStreak(progress.streak);
    const weeklySeries = getWeeklyScoreSeries(progress.dailyActivity);

    return {
      masteredByLevel,
      totalMasteredVocab: masteredByLevel.N5 + masteredByLevel.N4 + masteredByLevel.N3,
      frequentMistakes: reviewItems,
      srsQueueCount: reviewItems.length,
      todayStats,
      streakInfo,
      weeklySeries,
    };
  }, [progress]);

  const meaningLocale = progress.preferences?.meaningLocale === 'en' ? 'en' : 'id';

  const value = useMemo(
    () => ({
      progress,
      meaningLocale,
      ...derived,
      setLastStudied,
      updateDailyGoal,
      setMeaningLocale,
      toggleFavorite,
      toggleVocabMasteredManual,
      recordVocabAnswer,
      recordItemAttempt,
      recordQuizRound,
    }),
    [
      progress,
      meaningLocale,
      derived,
      setLastStudied,
      updateDailyGoal,
      setMeaningLocale,
      toggleFavorite,
      toggleVocabMasteredManual,
      recordVocabAnswer,
      recordItemAttempt,
      recordQuizRound,
    ]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress harus dipakai di dalam ProgressProvider');
  }
  return ctx;
}
