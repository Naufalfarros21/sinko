import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getVocabList, hasKanjiCharacter } from '../../data/dataset';
import {
  formatVocabQuizGloss,
  getIndonesianMeaningsList,
  hasIndonesianMeaning,
  resolveVocabMeaning,
} from '../../data/meaningsId';
import { JLPT_LEVELS, getMeaningsList } from '../../config/features';
import { checkVocabRomaji } from '../../utils/romaji';
import { useProgress } from '../../context/ProgressContext';
import {
  QuizHistoryPanel,
  QuizSummaryCard,
  QuizTopBar,
  pickDistractors,
  shuffleArray,
} from '../../components/QuizWidgets';

const ROUND_LENGTH = 10;

const KOTOBA_MODES = [
  {
    id: 'ja-id',
    title: 'Jepang → Indonesia',
    badge: 'Arti Indonesia',
    requiresIdOverlay: true,
    description:
      'Lihat kosakata Jepang beserta bacaannya, lalu pilih arti Bahasa Indonesia yang tepat.',
  },
  {
    id: 'id-ja',
    title: 'Indonesia → Jepang',
    badge: 'Ingat dari Indonesia',
    requiresIdOverlay: true,
    description:
      'Lihat arti Bahasa Indonesia dan temukan kosakata bahasa Jepang yang sesuai.',
  },
  {
    id: 'ja-en',
    title: 'Jepang → Inggris',
    badge: 'Arti Inggris',
    requiresIdOverlay: false,
    description:
      'Lihat kosakata Jepang beserta bacaannya, lalu pilih arti bahasa Inggris yang tepat.',
  },
  {
    id: 'en-ja',
    title: 'Inggris → Jepang',
    badge: 'Ingat dari Inggris',
    requiresIdOverlay: false,
    description:
      'Lihat arti bahasa Inggris dan temukan kosakata bahasa Jepang yang sesuai.',
  },
  {
    id: 'romaji',
    title: 'Ketik Romaji',
    badge: 'Toleran salah ketik',
    requiresIdOverlay: false,
    description:
      'Ketik bacaan romaji dari kata Jepang yang muncul. Kesalahan ketik kecil dan variasi ejaan tetap diterima.',
  },
  {
    id: 'kanji-read',
    title: 'Baca Kanji',
    badge: 'Tanpa furigana',
    requiresIdOverlay: false,
    description:
      'Uji kemampuan membaca kosakata ber-kanji tanpa bantuan furigana dan pilih bacaan kana yang benar.',
  },
];

function formatEnglishText(item) {
  return formatVocabQuizGloss(getMeaningsList(item));
}

function formatIndonesianText(item) {
  return formatVocabQuizGloss(getIndonesianMeaningsList(item));
}

function formatPreferredHint(item, preferredLocale) {
  const resolved = resolveVocabMeaning(item, preferredLocale);
  const text = formatVocabQuizGloss(resolved.meanings);
  return resolved.isFallbackEn ? `${text} [EN]` : text;
}

export function buildKotobaQuestions(modeId, level, onlyFavoritesSet = null) {
  const fullLevelList = getVocabList(level);
  let candidatePool = fullLevelList;

  if (modeId === 'ja-id' || modeId === 'id-ja') {
    candidatePool = fullLevelList.filter(hasIndonesianMeaning);
  } else if (modeId === 'kanji-read') {
    candidatePool = fullLevelList.filter(
      (v) => hasKanjiCharacter(v.word) && v.reading && v.word !== v.reading
    );
  }

  if (candidatePool.length < 4) {
    return [];
  }

  let targetSource = candidatePool;
  if (onlyFavoritesSet && onlyFavoritesSet.size > 0) {
    const favMatches = candidatePool.filter((v) => onlyFavoritesSet.has(v.id));
    if (favMatches.length >= 4) {
      targetSource = favMatches;
    }
  }

  const chosen = shuffleArray(targetSource).slice(0, ROUND_LENGTH);

  return chosen.map((item) => {
    if (modeId === 'romaji') {
      return {
        item,
        kind: 'typing',
        options: [],
      };
    }

    if (modeId === 'ja-id') {
      const distractors = pickDistractors(candidatePool, item, 3, (v) =>
        formatIndonesianText(v)
      );
      const options = shuffleArray([item, ...distractors]).map((opt) => ({
        value: opt.id,
        label: formatIndonesianText(opt),
      }));
      return { item, kind: 'choice', options };
    }

    if (modeId === 'id-ja') {
      const distractors = pickDistractors(candidatePool, item, 3, (v) => v.word);
      const options = shuffleArray([item, ...distractors]).map((opt) => ({
        value: opt.id,
        label:
          opt.reading && opt.reading !== opt.word
            ? `${opt.word}（${opt.reading}）`
            : opt.word,
        isJp: true,
      }));
      return { item, kind: 'choice', options };
    }

    if (modeId === 'ja-en') {
      const distractors = pickDistractors(candidatePool, item, 3, (v) =>
        formatEnglishText(v)
      );
      const options = shuffleArray([item, ...distractors]).map((opt) => ({
        value: opt.id,
        label: formatEnglishText(opt),
      }));
      return { item, kind: 'choice', options };
    }

    if (modeId === 'en-ja') {
      const distractors = pickDistractors(candidatePool, item, 3, (v) => v.word);
      const options = shuffleArray([item, ...distractors]).map((opt) => ({
        value: opt.id,
        label:
          opt.reading && opt.reading !== opt.word
            ? `${opt.word}（${opt.reading}）`
            : opt.word,
        isJp: true,
      }));
      return { item, kind: 'choice', options };
    }

    // modeId === 'kanji-read'
    const similarLengthPool = candidatePool.filter(
      (v) => Math.abs((v.reading?.length || 0) - (item.reading?.length || 0)) <= 1
    );
    const distractorSource = similarLengthPool.length >= 10 ? similarLengthPool : candidatePool;
    const distractors = pickDistractors(distractorSource, item, 3, (v) => v.reading);
    const options = shuffleArray([item, ...distractors]).map((opt) => ({
      value: opt.id,
      label: opt.reading,
      isJp: true,
    }));
    return { item, kind: 'choice', options };
  });
}

export default function KotobaQuiz({ level, onChangeLevel }) {
  const { progress, meaningLocale, recordVocabAnswer, recordQuizRound } = useProgress();
  const [useFavoritesOnly, setUseFavoritesOnly] = useState(false);
  const [activeMode, setActiveMode] = useState(null);

  const idPoolCount = useMemo(
    () => getVocabList(level).filter(hasIndonesianMeaning).length,
    [level]
  );

  const [previewHistoryMode, setPreviewHistoryMode] = useState(() =>
    meaningLocale === 'id' && idPoolCount >= 4 ? 'ja-id' : 'ja-en'
  );

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [typedValue, setTypedValue] = useState('');
  const [answered, setAnswered] = useState(null);
  const [answerLog, setAnswerLog] = useState([]);
  const [roundSummary, setRoundSummary] = useState(null);

  const inputRef = useRef(null);

  const favInLevelSet = useMemo(() => {
    const allFavs = new Set(progress.favorites?.vocab || []);
    const matches = getVocabList(level).filter((v) => allFavs.has(v.id));
    return new Set(matches.map((v) => v.id));
  }, [progress.favorites?.vocab, level]);

  const getModeKey = (modeId, lvl = level) => `kotoba:${modeId}:${lvl}`;

  const getModeTitle = (modeId, lvl = level) => {
    const found = KOTOBA_MODES.find((m) => m.id === modeId);
    return found ? `${found.title} (${lvl})` : `Latihan Kotoba (${lvl})`;
  };

  const startRound = (modeId) => {
    const qs = buildKotobaQuestions(
      modeId,
      level,
      useFavoritesOnly && favInLevelSet.size >= 4 ? favInLevelSet : null
    );
    if (qs.length === 0) return;
    setActiveMode(modeId);
    setQuestions(qs);
    setCurrentIndex(0);
    setScore(0);
    setTypedValue('');
    setAnswered(null);
    setAnswerLog([]);
    setRoundSummary(null);
  };

  useEffect(() => {
    const currentQ = questions[currentIndex];
    if (activeMode && currentQ?.kind === 'typing' && !answered && !roundSummary) {
      inputRef.current?.focus();
    }
  }, [activeMode, questions, currentIndex, answered, roundSummary]);

  const getAnswerGlossForMode = (item, modeId) => {
    if (modeId === 'ja-id' || modeId === 'id-ja') return formatIndonesianText(item);
    if (modeId === 'ja-en' || modeId === 'en-ja') return formatEnglishText(item);
    return formatPreferredHint(item, meaningLocale);
  };

  const finalizeQuestion = ({ isCorrect, isNearMatch = false, userAnswerLabel, item }) => {
    if (answered) return;
    setScore((s) => (isCorrect ? s + 1 : s));
    recordVocabAnswer(item.id, item.level, isCorrect);

    const glossText = getAnswerGlossForMode(item, activeMode);

    const expectedLabel =
      activeMode === 'ja-id' || activeMode === 'ja-en'
        ? glossText
        : activeMode === 'id-ja' || activeMode === 'en-ja'
          ? `${item.word} (${item.reading})`
          : activeMode === 'kanji-read'
            ? item.reading
            : item.romaji;

    setAnswered({
      isCorrect,
      isNearMatch,
      userAnswer: userAnswerLabel,
      glossText,
    });

    setAnswerLog((prev) => [
      ...prev,
      {
        prompt:
          activeMode === 'id-ja'
            ? formatIndonesianText(item)
            : activeMode === 'en-ja'
              ? formatEnglishText(item)
              : item.word,
        expected: expectedLabel,
        userAnswer: userAnswerLabel,
        isCorrect,
      },
    ]);
  };

  const handleChoiceSelect = (opt) => {
    const currentQ = questions[currentIndex];
    if (!currentQ || answered) return;
    const isCorrect = opt.value === currentQ.item.id;
    finalizeQuestion({
      isCorrect,
      userAnswerLabel: opt.label,
      item: currentQ.item,
    });
  };

  const handleTypingSubmit = (e) => {
    e.preventDefault();
    const currentQ = questions[currentIndex];
    if (!currentQ) return;
    if (answered) {
      handleNext();
      return;
    }
    if (!typedValue.trim()) return;
    const check = checkVocabRomaji(typedValue, currentQ.item.romaji);
    finalizeQuestion({
      isCorrect: check.isCorrect,
      isNearMatch: check.isNearMatch,
      userAnswerLabel: typedValue.trim(),
      item: currentQ.item,
    });
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setTypedValue('');
      setAnswered(null);
    } else {
      const modeKey = getModeKey(activeMode, level);
      const modeTitle = getModeTitle(activeMode, level);
      const res = recordQuizRound({
        modeKey,
        level,
        score,
        total: questions.length,
        lastStudiedInfo: {
          path: `/kotoba?level=${level}&tab=practice`,
          title: `Kotoba ${level}`,
          subtitle: `Latihan ${modeTitle}`,
          level,
        },
      });
      setRoundSummary({
        score,
        total: questions.length,
        isNewRecord: res.isNewRecord,
        modeKey,
        modeTitle,
      });
    }
  };

  if (!activeMode) {
    const previewKey = getModeKey(previewHistoryMode, level);
    return (
      <div>
        <div className="kotoba-controls-panel">
          <div className="kotoba-controls-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--sumi-slate)' }}>
                Level latihan:
              </span>
              <div className="segmented-bar" role="group" aria-label="Pilih level latihan Kotoba">
                {JLPT_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`seg-btn ${level === lvl ? 'is-active' : ''}`}
                    onClick={() => onChangeLevel(lvl)}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {favInLevelSet.size >= 4 && (
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.85rem',
                  color: 'var(--ai-indigo)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={useFavoritesOnly}
                  onChange={(e) => setUseFavoritesOnly(e.target.checked)}
                />
                <span>Hanya dari kata Favorit ({favInLevelSet.size} kata)</span>
              </label>
            )}
          </div>
        </div>

        <div className="kotoba-modes-grid">
          {KOTOBA_MODES.map((m) => {
            const mKey = getModeKey(m.id, level);
            const hist = progress.quizHistory?.[mKey];
            const isModeUnavailable = m.requiresIdOverlay && idPoolCount < 4;

            return (
              <div key={m.id} className="mode-card">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                    <span className="level-tag">{m.badge}</span>
                    {hist?.bestScore > 0 ? (
                      <span style={{ fontSize: '0.78rem', color: 'var(--sumi-slate)', fontWeight: 600 }}>
                        Rekor {level}: {hist.bestScore}/10
                      </span>
                    ) : isModeUnavailable ? (
                      <span style={{ fontSize: '0.76rem', color: 'var(--sumi-slate)', fontWeight: 600 }}>
                        Tersedia di N5
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mode-card-title">{m.title}</h2>
                  <p className="mode-card-desc">
                    {m.description}
                    {isModeUnavailable
                      ? ` (Arti Bahasa Indonesia untuk ${level} menyusul di versi berikutnya.)`
                      : ''}
                  </p>
                </div>

                <div className="mode-card-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setPreviewHistoryMode(m.id)}
                  >
                    Riwayat ({hist?.rounds?.length || 0})
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={isModeUnavailable}
                    onClick={() => startRound(m.id)}
                  >
                    {isModeUnavailable ? 'Khusus N5 dulu' : 'Mulai 10 soal'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <QuizHistoryPanel
          modeTitle={getModeTitle(previewHistoryMode, level)}
          historyData={progress.quizHistory?.[previewKey]}
        />
      </div>
    );
  }

  if (roundSummary) {
    const historyData = progress.quizHistory?.[roundSummary.modeKey];
    return (
      <QuizSummaryCard
        modeTitle={roundSummary.modeTitle}
        score={roundSummary.score}
        total={roundSummary.total}
        isNewRecord={roundSummary.isNewRecord}
        bestScore={historyData?.bestScore}
        answerLog={answerLog}
        onRetry={() => startRound(activeMode)}
        onBack={() => {
          setPreviewHistoryMode(activeMode);
          setActiveMode(null);
          setRoundSummary(null);
        }}
        historyData={historyData}
      />
    );
  }

  const currentQ = questions[currentIndex];
  const { item, kind, options } = currentQ;

  return (
    <div className="quiz-shell">
      <QuizTopBar
        currentIndex={currentIndex}
        totalQuestions={questions.length}
        score={score}
        modeTitle={getModeTitle(activeMode, level)}
        onBack={() => setActiveMode(null)}
      />

      <div className="quiz-stage-card">
        <div className="quiz-card-header">
          <span className="quiz-card-origin">
            <span className="tango-punch" aria-hidden="true" />
            <span>Kotoba JLPT {item.level}</span>
          </span>
          <span className="level-tag">
            {KOTOBA_MODES.find((m) => m.id === activeMode)?.title}
          </span>
        </div>

        <div className="quiz-prompt-box">
          {activeMode === 'ja-id' && (
            <>
              <p className="quiz-prompt-instruction">Pilih arti Bahasa Indonesia yang tepat:</p>
              <div className="quiz-prompt-jp-xl" lang="ja">
                {item.word}
              </div>
              {item.reading && item.reading !== item.word && (
                <p className="quiz-prompt-hint jp" lang="ja">
                  {item.reading}
                </p>
              )}
            </>
          )}

          {activeMode === 'id-ja' && (
            <>
              <p className="quiz-prompt-instruction">Pilih kosakata Jepang yang berarti:</p>
              <div className="quiz-prompt-en">{formatIndonesianText(item)}</div>
            </>
          )}

          {activeMode === 'ja-en' && (
            <>
              <p className="quiz-prompt-instruction">Pilih arti bahasa Inggris yang tepat:</p>
              <div className="quiz-prompt-jp-xl" lang="ja">
                {item.word}
              </div>
              {item.reading && item.reading !== item.word && (
                <p className="quiz-prompt-hint jp" lang="ja">
                  {item.reading}
                </p>
              )}
            </>
          )}

          {activeMode === 'en-ja' && (
            <>
              <p className="quiz-prompt-instruction">Pilih kosakata Jepang yang berarti:</p>
              <div className="quiz-prompt-en">{formatEnglishText(item)}</div>
            </>
          )}

          {activeMode === 'romaji' && (
            <>
              <p className="quiz-prompt-instruction">Ketik bacaan romaji untuk kata ini:</p>
              <div className="quiz-prompt-jp-xl" lang="ja">
                {item.word}
              </div>
              <p className="quiz-prompt-hint">
                {item.reading && item.reading !== item.word ? (
                  <>
                    <span className="jp" lang="ja">{item.reading}</span> —{' '}
                  </>
                ) : null}
                <span>{formatPreferredHint(item, meaningLocale)}</span>
              </p>
            </>
          )}

          {activeMode === 'kanji-read' && (
            <>
              <p className="quiz-prompt-instruction">
                Bagaimana cara membaca kata ber-kanji berikut?
              </p>
              <div className="quiz-prompt-jp-xl" lang="ja">
                {item.word}
              </div>
              <p className="quiz-prompt-hint">
                Arti: {formatPreferredHint(item, meaningLocale)}
              </p>
            </>
          )}
        </div>

        {kind === 'choice' ? (
          <div className="quiz-options-grid quiz-options-grid--2col">
            {options.map((opt, idx) => {
              let stateClass = '';
              if (answered) {
                if (opt.value === item.id) stateClass = 'is-correct';
                else if (opt.label === answered.userAnswer) stateClass = 'is-wrong';
              }
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={Boolean(answered)}
                  className={`quiz-option-btn ${stateClass}`}
                  onClick={() => handleChoiceSelect(opt)}
                >
                  <span className="quiz-option-key">{idx + 1}</span>
                  <span className={opt.isJp ? 'jp' : ''} lang={opt.isJp ? 'ja' : undefined}>
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <form className="quiz-typing-form" onSubmit={handleTypingSubmit}>
            <input
              ref={inputRef}
              type="text"
              className="text-input quiz-typing-input"
              placeholder="Ketik romaji di sini..."
              value={typedValue}
              disabled={Boolean(answered)}
              onChange={(e) => setTypedValue(e.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            {!answered && (
              <button type="submit" className="btn btn-primary">
                Periksa
              </button>
            )}
          </form>
        )}

        {answered && (
          <div
            className={`quiz-feedback ${
              answered.isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'
            }`}
          >
            <div>
              <p className="quiz-feedback-title">
                {answered.isCorrect
                  ? answered.isNearMatch
                    ? 'Diterima! (toleransi kesalahan ketik kecil)'
                    : 'Jawaban tepat!'
                  : 'Belum tepat — otomatis ditambahkan ke Mode Ulangi (SRS)'}
              </p>
              <p className="quiz-feedback-detail">
                <strong className="jp" lang="ja">{item.word}</strong> ({item.reading} /{' '}
                <strong>{item.romaji}</strong>) = {answered.glossText}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleNext}
              autoFocus
            >
              {currentIndex + 1 < questions.length ? 'Soal berikutnya' : 'Lihat skor akhir'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
