import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_KANA_LIST, HIRAGANA_LIST, KATAKANA_LIST } from '../../data/kana';
import { checkKanaRomaji } from '../../utils/romaji';
import { useProgress } from '../../context/ProgressContext';
import {
  QuizHistoryPanel,
  QuizSummaryCard,
  QuizTopBar,
  pickDistractors,
  shuffleArray,
} from '../../components/QuizWidgets';

const ROUND_LENGTH = 10;

const KANA_MODES = [
  {
    id: 'read',
    title: 'Baca Kana',
    badge: 'Pilihan ganda',
    description: 'Lihat satu huruf Kana dan pilih bacaan romaji yang tepat dari 4 pilihan.',
    supportsScriptFilter: true,
  },
  {
    id: 'type',
    title: 'Ketik Romaji',
    badge: 'Ketik jawaban',
    description: 'Lihat huruf Kana lalu ketik langsung bacaan romajinya (mendukung shi/si, tsu/tu).',
    supportsScriptFilter: true,
  },
  {
    id: 'mixed',
    title: 'Kana Campuran',
    badge: 'Hiragana + Katakana',
    description:
      'Ujian gabungan seluruh 92 huruf Hiragana dan Katakana dengan soal pilihan ganda serta ketik romaji.',
    supportsScriptFilter: false,
  },
];

function buildKanaQuestions(modeId, scriptScope) {
  let pool = ALL_KANA_LIST;
  if (modeId !== 'mixed') {
    if (scriptScope === 'hiragana') pool = HIRAGANA_LIST;
    else if (scriptScope === 'katakana') pool = KATAKANA_LIST;
  }

  const chosen = shuffleArray(pool).slice(0, ROUND_LENGTH);

  return chosen.map((item, idx) => {
    const questionKind =
      modeId === 'read'
        ? 'choice'
        : modeId === 'type'
          ? 'typing'
          : idx % 2 === 0
            ? 'choice'
            : 'typing';

    const distractors = pickDistractors(pool, item, 3, (k) => k.romaji);
    const options = shuffleArray([item, ...distractors]).map((opt) => ({
      value: opt.romaji,
      label: opt.romaji,
    }));

    return {
      item,
      kind: questionKind,
      options,
    };
  });
}

export default function KanaQuiz({ initialScript = 'hiragana' }) {
  const { progress, recordItemAttempt, recordQuizRound } = useProgress();
  const [scriptScope, setScriptScope] = useState(initialScript);
  const [activeMode, setActiveMode] = useState(null); // null = mode selector
  const [previewHistoryMode, setPreviewHistoryMode] = useState('read');

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [typedValue, setTypedValue] = useState('');
  const [answered, setAnswered] = useState(null); // { isCorrect, userAnswer, expected }
  const [answerLog, setAnswerLog] = useState([]);
  const [roundSummary, setRoundSummary] = useState(null); // { score, total, isNewRecord, modeKey, modeTitle }

  const inputRef = useRef(null);

  const getModeKey = (modeId, scope = scriptScope) =>
    modeId === 'mixed' ? 'kana:mixed:all' : `kana:${modeId}:${scope}`;

  const getModeTitle = (modeId, scope = scriptScope) => {
    const found = KANA_MODES.find((m) => m.id === modeId);
    if (!found) return 'Latihan Kana';
    if (modeId === 'mixed') return 'Kana Campuran (Hiragana + Katakana)';
    const scopeName =
      scope === 'hiragana' ? 'Hiragana' : scope === 'katakana' ? 'Katakana' : 'Semua Kana';
    return `${found.title} — ${scopeName}`;
  };

  const startRound = (modeId) => {
    const qs = buildKanaQuestions(modeId, scriptScope);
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

  const submitAnswer = (isCorrect, userAnswer, item) => {
    if (answered) return;
    const nextScore = isCorrect ? score + 1 : score;
    setScore(nextScore);
    recordItemAttempt('kana', item.id, null, isCorrect);

    const expectedDisplay =
      item.aliases?.length > 0
        ? `${item.romaji} (${item.aliases.join('/')})`
        : item.romaji;

    setAnswered({
      isCorrect,
      userAnswer,
      expected: expectedDisplay,
    });

    setAnswerLog((prev) => [
      ...prev,
      {
        prompt: `${item.char} (${item.scriptLabel})`,
        expected: item.romaji,
        userAnswer,
        isCorrect,
      },
    ]);
  };

  const handleChoiceClick = (optionValue) => {
    const currentQ = questions[currentIndex];
    if (!currentQ || answered) return;
    const isCorrect = optionValue === currentQ.item.romaji;
    submitAnswer(isCorrect, optionValue, currentQ.item);
  };

  const handleTypingSubmit = (e) => {
    e.preventDefault();
    const currentQ = questions[currentIndex];
    if (!currentQ) return;
    if (answered) {
      handleNextQuestion();
      return;
    }
    if (!typedValue.trim()) return;
    const check = checkKanaRomaji(typedValue, currentQ.item);
    submitAnswer(check.isCorrect, typedValue.trim(), currentQ.item);
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setTypedValue('');
      setAnswered(null);
    } else {
      const modeKey = getModeKey(activeMode);
      const modeTitle = getModeTitle(activeMode);
      const result = recordQuizRound({
        modeKey,
        level: null,
        score,
        total: questions.length,
        lastStudiedInfo: {
          path: '/kana?tab=practice',
          title: 'Latihan Kana',
          subtitle: modeTitle,
          level: null,
        },
      });
      setRoundSummary({
        score,
        total: questions.length,
        isNewRecord: result.isNewRecord,
        modeKey,
        modeTitle,
      });
    }
  };

  const previewModeKey = useMemo(
    () => getModeKey(previewHistoryMode, scriptScope),
    [previewHistoryMode, scriptScope]
  );

  // Tampilan pilih mode
  if (!activeMode) {
    return (
      <div>
        <div className="kana-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--sumi-slate)' }}>
              Cakupan huruf (untuk Baca &amp; Ketik):
            </span>
            <div className="segmented-bar" role="group" aria-label="Pilih cakupan huruf Kana">
              <button
                type="button"
                className={`seg-btn ${scriptScope === 'hiragana' ? 'is-active' : ''}`}
                onClick={() => setScriptScope('hiragana')}
              >
                Hiragana
              </button>
              <button
                type="button"
                className={`seg-btn ${scriptScope === 'katakana' ? 'is-active' : ''}`}
                onClick={() => setScriptScope('katakana')}
              >
                Katakana
              </button>
              <button
                type="button"
                className={`seg-btn ${scriptScope === 'all' ? 'is-active' : ''}`}
                onClick={() => setScriptScope('all')}
              >
                Keduanya
              </button>
            </div>
          </div>
        </div>

        <div className="mode-cards-grid">
          {KANA_MODES.map((m) => {
            const mKey = getModeKey(m.id, scriptScope);
            const hist = progress.quizHistory?.[mKey];
            return (
              <div key={m.id} className="mode-card">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="level-tag">{m.badge}</span>
                    {hist?.bestScore > 0 && (
                      <span style={{ fontSize: '0.78rem', color: 'var(--sumi-slate)', fontWeight: 600 }}>
                        Rekor: {hist.bestScore}/10
                      </span>
                    )}
                  </div>
                  <h2 className="mode-card-title">{m.title}</h2>
                  <p className="mode-card-desc">{m.description}</p>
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
                    onClick={() => startRound(m.id)}
                  >
                    Mulai 10 soal
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <QuizHistoryPanel
          modeTitle={getModeTitle(previewHistoryMode, scriptScope)}
          historyData={progress.quizHistory?.[previewModeKey]}
        />
      </div>
    );
  }

  // Tampilan ringkasan akhir ronde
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

  // Panggung Kuis Aktif
  const currentQ = questions[currentIndex];
  const { item, kind, options } = currentQ;

  return (
    <div className="quiz-shell">
      <QuizTopBar
        currentIndex={currentIndex}
        totalQuestions={questions.length}
        score={score}
        modeTitle={getModeTitle(activeMode)}
        onBack={() => setActiveMode(null)}
      />

      <div className="quiz-stage-card">
        <div className="quiz-card-header">
          <span className="quiz-card-origin">
            <span className="tango-punch" aria-hidden="true" />
            <span>Aksara {item.scriptLabel}</span>
          </span>
          <span className="level-tag">
            {kind === 'choice' ? 'Pilih Romaji' : 'Ketik Romaji'}
          </span>
        </div>

        <div className="quiz-prompt-box">
          <p className="quiz-prompt-instruction">
            {kind === 'choice'
              ? 'Pilih bacaan romaji yang tepat:'
              : 'Ketik bacaan romaji untuk huruf ini:'}
          </p>
          <div className="quiz-prompt-jp-xl" lang="ja">
            {item.char}
          </div>
        </div>

        {kind === 'choice' ? (
          <div className="quiz-options-grid quiz-options-grid--2col">
            {options.map((opt, i) => {
              let stateClass = '';
              if (answered) {
                if (opt.value === item.romaji) stateClass = 'is-correct';
                else if (opt.value === answered.userAnswer) stateClass = 'is-wrong';
              }
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={Boolean(answered)}
                  className={`quiz-option-btn ${stateClass}`}
                  onClick={() => handleChoiceClick(opt.value)}
                >
                  <span className="quiz-option-key">{i + 1}</span>
                  <span>{opt.label}</span>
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
              placeholder="Ketik romaji (misal: ka, shi, tsu)..."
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
                {answered.isCorrect ? 'Jawaban tepat!' : 'Belum tepat'}
              </p>
              <p className="quiz-feedback-detail">
                Huruf <strong className="jp" lang="ja">{item.char}</strong> ({item.scriptLabel}) dibaca{' '}
                <strong>{answered.expected}</strong> — pasangan:{' '}
                <span className="jp" lang="ja">{item.pairChar}</span>
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleNextQuestion}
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
