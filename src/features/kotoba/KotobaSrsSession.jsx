import React, { useEffect, useRef, useState } from 'react';
import { ALL_VOCAB, getVocabList } from '../../data/dataset';
import { formatVocabQuizGloss, resolveVocabMeaning } from '../../data/meaningsId';
import { checkVocabRomaji } from '../../utils/romaji';
import { SRS_GRADUATION_STREAK, useProgress } from '../../context/ProgressContext';
import { IconRepeat } from '../../components/Icons';
import {
  QuizHistoryPanel,
  QuizSummaryCard,
  QuizTopBar,
  pickDistractors,
  shuffleArray,
} from '../../components/QuizWidgets';

const MAX_ROUND_STEPS = 10;
const SRS_MODE_KEY = 'kotoba:srs:all';

function formatMeaningText(item, locale = 'id') {
  const resolved = resolveVocabMeaning(item, locale);
  return formatVocabQuizGloss(resolved.meanings);
}

function createSrsQuestionStep(vocabItem, stepIndex, locale = 'id') {
  const levelPool = getVocabList(vocabItem.level) || ALL_VOCAB;
  // Variasikan bentuk uji: 0 = Jepang->Arti, 1 = Arti->Jepang, 2 = Ketik Romaji
  const formatCycle = stepIndex % 3;

  if (formatCycle === 2) {
    return {
      item: vocabItem,
      promptType: 'romaji',
      kind: 'typing',
      options: [],
    };
  }

  if (formatCycle === 1) {
    const distractors = pickDistractors(levelPool, vocabItem, 3, (v) => v.word);
    const options = shuffleArray([vocabItem, ...distractors]).map((opt) => ({
      value: opt.id,
      label:
        opt.reading && opt.reading !== opt.word
          ? `${opt.word}（${opt.reading}）`
          : opt.word,
      isJp: true,
    }));
    return {
      item: vocabItem,
      promptType: 'en-ja',
      kind: 'choice',
      options,
    };
  }

  const distractors = pickDistractors(levelPool, vocabItem, 3, (v) =>
    formatMeaningText(v, locale)
  );
  const options = shuffleArray([vocabItem, ...distractors]).map((opt) => ({
    value: opt.id,
    label: formatMeaningText(opt, locale),
    isJp: false,
  }));
  return {
    item: vocabItem,
    promptType: 'ja-en',
    kind: 'choice',
    options,
  };
}

export default function KotobaSrsSession({ onSwitchToPractice }) {
  const {
    progress,
    meaningLocale,
    frequentMistakes,
    recordVocabAnswer,
    recordQuizRound,
  } = useProgress();

  const [inSession, setInSession] = useState(false);
  // Antrean dinamis kata selama sesi SRS: kata yang belum mencapai streak lulus atau dijawab salah muncul kembali otomatis
  const [deckQueue, setDeckQueue] = useState([]);
  const [localStreaks, setLocalStreaks] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [stepCount, setStepCount] = useState(0); // 0..9 (maks 10 soal per ronde)
  const [score, setScore] = useState(0);
  const [graduatedIds, setGraduatedIds] = useState([]);
  const [typedValue, setTypedValue] = useState('');
  const [answered, setAnswered] = useState(null);
  const [answerLog, setAnswerLog] = useState([]);
  const [roundSummary, setRoundSummary] = useState(null);

  const inputRef = useRef(null);

  const startSrsSession = () => {
    if (frequentMistakes.length === 0) return;
    // Prioritaskan kata yang jadwalnya sudah jatuh tempo lalu urutkan berdasarkan bobot salah
    const now = Date.now();
    const sorted = [...frequentMistakes].sort((a, b) => {
      const aDue = (a.stats?.nextReviewAt || 0) <= now ? 1 : 0;
      const bDue = (b.stats?.nextReviewAt || 0) <= now ? 1 : 0;
      if (aDue !== bDue) return bDue - aDue;
      return (b.stats?.totalWrong || 0) - (a.stats?.totalWrong || 0);
    });

    const sessionItems = sorted.slice(0, MAX_ROUND_STEPS);
    const streakMap = {};
    sessionItems.forEach((it) => {
      streakMap[it.id] = it.stats?.correctStreak || 0;
    });

    const firstItem = sessionItems[0];
    setDeckQueue(sessionItems.slice(1));
    setLocalStreaks(streakMap);
    setCurrentQuestion(createSrsQuestionStep(firstItem, 0, meaningLocale));
    setStepCount(0);
    setScore(0);
    setGraduatedIds([]);
    setTypedValue('');
    setAnswered(null);
    setAnswerLog([]);
    setRoundSummary(null);
    setInSession(true);
  };

  useEffect(() => {
    if (inSession && currentQuestion?.kind === 'typing' && !answered && !roundSummary) {
      inputRef.current?.focus();
    }
  }, [inSession, currentQuestion, answered, roundSummary]);

  const processAnswer = ({ isCorrect, isNearMatch = false, userAnswerLabel }) => {
    if (!currentQuestion || answered) return;
    const { item } = currentQuestion;

    recordVocabAnswer(item.id, item.level, isCorrect);

    const prevItemStreak = localStreaks[item.id] || 0;
    const nextItemStreak = isCorrect ? prevItemStreak + 1 : 0;
    const justGraduated = isCorrect && nextItemStreak >= SRS_GRADUATION_STREAK;

    setLocalStreaks((prev) => ({
      ...prev,
      [item.id]: nextItemStreak,
    }));

    if (isCorrect) {
      setScore((s) => s + 1);
    }

    if (justGraduated) {
      setGraduatedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    } else {
      // Kata yang salah ATAU belum mencapai ambang hafal (2x benar berturut) otomatis dimasukkan kembali ke antrean!
      setDeckQueue((prev) => [...prev, item]);
    }

    setAnswered({
      isCorrect,
      isNearMatch,
      justGraduated,
      nextItemStreak,
      userAnswer: userAnswerLabel,
    });

    setAnswerLog((prev) => [
      ...prev,
      {
        prompt: item.word,
        expected: `${item.reading} (${item.romaji}) — ${formatMeaningText(item, meaningLocale)}`,
        userAnswer: userAnswerLabel,
        isCorrect,
      },
    ]);
  };

  const handleChoiceClick = (opt) => {
    if (!currentQuestion || answered) return;
    processAnswer({
      isCorrect: opt.value === currentQuestion.item.id,
      userAnswerLabel: opt.label,
    });
  };

  const handleTypingSubmit = (e) => {
    e.preventDefault();
    if (!currentQuestion) return;
    if (answered) {
      handleNextStep();
      return;
    }
    if (!typedValue.trim()) return;
    const check = checkVocabRomaji(typedValue, currentQuestion.item.romaji);
    processAnswer({
      isCorrect: check.isCorrect,
      isNearMatch: check.isNearMatch,
      userAnswerLabel: typedValue.trim(),
    });
  };

  const handleNextStep = () => {
    const nextStepIndex = stepCount + 1;
    // Ronde selesai ketika mencapai 10 soal ATAU semua kata di antrean sudah lulus menjadi Hafal!
    if (nextStepIndex >= MAX_ROUND_STEPS || deckQueue.length === 0) {
      const totalAsked = nextStepIndex;
      const res = recordQuizRound({
        modeKey: SRS_MODE_KEY,
        level: null,
        score,
        total: totalAsked,
        lastStudiedInfo: {
          path: '/kotoba?tab=srs',
          title: 'Mode Ulangi (SRS) Kotoba',
          subtitle: `${graduatedIds.length} kata lulus menjadi hafal`,
          level: null,
        },
      });
      setRoundSummary({
        score,
        total: totalAsked,
        isNewRecord: res.isNewRecord,
      });
      return;
    }

    const [nextItem, ...restQueue] = deckQueue;
    setDeckQueue(restQueue);
    setCurrentQuestion(createSrsQuestionStep(nextItem, nextStepIndex, meaningLocale));
    setStepCount(nextStepIndex);
    setTypedValue('');
    setAnswered(null);
  };

  const srsHistory = progress.quizHistory?.[SRS_MODE_KEY];

  if (!inSession) {
    return (
      <div>
        <div className="srs-overview-card">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <IconRepeat size={17} />
              <span className="level-tag">Pengulangan Berjarak (SRS)</span>
            </div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
              {frequentMistakes.length > 0
                ? `${frequentMistakes.length} kata menunggu diulang sampai hafal`
                : 'Antrean kata sulit sedang bersih!'}
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--sumi-slate)', marginTop: '0.3rem', maxWidth: '60ch' }}>
              Setiap kata yang pernah salah pada latihan Kotoba otomatis masuk ke sini.
              Jawab benar <strong>{SRS_GRADUATION_STREAK} kali berturut-turut</strong> dalam variasi soal
              agar kata lulus menjadi <strong>Dikuasai</strong>; jika masih salah, kata akan muncul lagi otomatis.
            </p>
          </div>

          <div style={{ flexShrink: 0 }}>
            {frequentMistakes.length > 0 ? (
              <button type="button" className="btn btn-primary" onClick={startSrsSession}>
                Mulai sesi ulangi (maks 10 soal)
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onSwitchToPractice}>
                Latihan kosakata baru
              </button>
            )}
          </div>
        </div>

        {frequentMistakes.length > 0 && (
          <section className="section-sheet" style={{ marginBottom: '1.25rem' }}>
            <div className="section-sheet-header">
              <h3 className="section-heading">
                <IconRepeat size={17} />
                <span>Daftar antrean SRS saat ini</span>
              </h3>
              <span className="section-caption">{frequentMistakes.length} kata</span>
            </div>

            <div className="mistakes-list">
              {frequentMistakes.map((item) => {
                const curStreak = item.stats?.correctStreak || 0;
                const resolved = resolveVocabMeaning(item, meaningLocale);
                return (
                  <div key={item.id} className="mistake-item">
                    <div>
                      <div>
                        <span className="mistake-word" lang="ja">
                          {item.word}
                        </span>
                        <span className="mistake-reading">
                          {item.reading} ({item.romaji})
                        </span>
                      </div>
                      <p className="mistake-meaning">
                        <span>{formatVocabQuizGloss(resolved.meanings)}</span>
                        {resolved.isFallbackEn && (
                          <span className="lang-fallback-badge">EN</span>
                        )}
                      </p>
                    </div>

                    <div className="mistake-meta">
                      <span className="level-tag">{item.level}</span>
                      <span className="mistake-wrong-badge">Salah {item.stats.totalWrong}x</span>
                      <div className="srs-pips" title={`Tahap hafal: ${curStreak}/${SRS_GRADUATION_STREAK}`}>
                        {Array.from({ length: SRS_GRADUATION_STREAK }).map((_, i) => (
                          <span
                            key={i}
                            className={`srs-pip ${i < curStreak ? 'is-filled' : ''}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <QuizHistoryPanel
          modeTitle="Mode Ulangi (SRS)"
          historyData={srsHistory}
        />
      </div>
    );
  }

  if (roundSummary) {
    return (
      <QuizSummaryCard
        modeTitle={`Mode Ulangi (SRS) — ${graduatedIds.length} kata lulus hafal`}
        score={roundSummary.score}
        total={roundSummary.total}
        isNewRecord={roundSummary.isNewRecord}
        bestScore={srsHistory?.bestScore}
        answerLog={answerLog}
        onRetry={() => {
          if (frequentMistakes.length > 0) {
            startSrsSession();
          } else {
            setInSession(false);
          }
        }}
        onBack={() => {
          setInSession(false);
          setRoundSummary(null);
        }}
        historyData={srsHistory}
      />
    );
  }

  const { item, promptType, kind, options } = currentQuestion;
  const activeItemStreak = answered ? answered.nextItemStreak : localStreaks[item.id] || 0;
  const plannedTotal = Math.min(MAX_ROUND_STEPS, stepCount + 1 + deckQueue.length);

  return (
    <div className="quiz-shell">
      <QuizTopBar
        currentIndex={stepCount}
        totalQuestions={plannedTotal}
        score={score}
        modeTitle="Mode Ulangi (SRS)"
        onBack={() => setInSession(false)}
      />

      <div className="quiz-stage-card">
        <div className="quiz-card-header">
          <span className="quiz-card-origin">
            <span className="tango-punch" aria-hidden="true" />
            <span>JLPT {item.level} — Ulangi kata sulit</span>
          </span>

          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 600 }}>
            <span>Tahap hafal:</span>
            <span className="srs-pips">
              {Array.from({ length: SRS_GRADUATION_STREAK }).map((_, i) => (
                <span
                  key={i}
                  className={`srs-pip ${i < activeItemStreak ? 'is-filled' : ''}`}
                />
              ))}
            </span>
          </span>
        </div>

        <div className="quiz-prompt-box">
          {promptType === 'ja-en' && (
            <>
              <p className="quiz-prompt-instruction">Pilih arti yang tepat:</p>
              <div className="quiz-prompt-jp-xl" lang="ja">{item.word}</div>
              {item.reading && item.reading !== item.word && (
                <p className="quiz-prompt-hint jp" lang="ja">{item.reading}</p>
              )}
            </>
          )}

          {promptType === 'en-ja' && (
            <>
              <p className="quiz-prompt-instruction">Pilih kosakata Jepang yang sesuai:</p>
              <div className="quiz-prompt-en">
                <span>{formatMeaningText(item, meaningLocale)}</span>
                {resolveVocabMeaning(item, meaningLocale).isFallbackEn && (
                  <span className="lang-fallback-badge">EN</span>
                )}
              </div>
            </>
          )}

          {promptType === 'romaji' && (
            <>
              <p className="quiz-prompt-instruction">Ketik bacaan romaji untuk mengunci hafalan:</p>
              <div className="quiz-prompt-jp-xl" lang="ja">{item.word}</div>
              <p className="quiz-prompt-hint">
                <span>{formatMeaningText(item, meaningLocale)}</span>
                {resolveVocabMeaning(item, meaningLocale).isFallbackEn && (
                  <span className="lang-fallback-badge">EN</span>
                )}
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
                  onClick={() => handleChoiceClick(opt)}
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
              placeholder="Ketik romaji kata ini..."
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
                {answered.justGraduated
                  ? 'Hafal! Kata ini lulus dari antrean SRS dan ditandai Dikuasai.'
                  : answered.isCorrect
                    ? `Benar (${answered.nextItemStreak}/${SRS_GRADUATION_STREAK}) — muncul 1x lagi untuk memastikan hafal`
                    : 'Masih keliru — kata ini akan muncul kembali di sesi ini'}
              </p>
              <p className="quiz-feedback-detail">
                <strong className="jp" lang="ja">{item.word}</strong> ({item.reading} /{' '}
                <strong>{item.romaji}</strong>) = {formatMeaningText(item, meaningLocale)}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleNextStep}
              autoFocus
            >
              {stepCount + 1 >= MAX_ROUND_STEPS || deckQueue.length === 0
                ? 'Selesaikan sesi'
                : 'Lanjut'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
