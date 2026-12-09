import React, { useState } from 'react';
import { getKanjiList } from '../../data/dataset';
import { JLPT_LEVELS, getMeaningsList } from '../../config/features';
import { useProgress } from '../../context/ProgressContext';
import {
  QuizHistoryPanel,
  QuizSummaryCard,
  QuizTopBar,
  pickDistractors,
  shuffleArray,
} from '../../components/QuizWidgets';

const ROUND_LENGTH = 10;

const KANJI_MODES = [
  {
    id: 'reading',
    title: 'Tebak bacaan kanji',
    badge: 'Onyomi & Kunyomi',
    description:
      'Lihat satu aksara Kanji dan pilih pasangan bacaan Onyomi / Kunyomi yang benar.',
  },
  {
    id: 'meaning',
    title: 'Tebak arti kanji',
    badge: 'Arti Inggris',
    description:
      'Kenali makna utama dalam bahasa Inggris dari aksara Kanji yang ditampilkan.',
  },
];

function formatKanjiReading(item) {
  const on = (item.onyomi || []).slice(0, 2).join('・');
  const kun = (item.kunyomi || []).slice(0, 2).join('・');
  if (on && kun) return `${on} ／ ${kun}`;
  return on || kun || '—';
}

function formatKanjiMeaning(item) {
  return getMeaningsList(item).slice(0, 3).join(', ');
}

function buildKanjiQuestions(modeId, level) {
  const fullPool = getKanjiList(level).filter((k) =>
    modeId === 'reading'
      ? (k.onyomi && k.onyomi.length > 0) || (k.kunyomi && k.kunyomi.length > 0)
      : getMeaningsList(k).length > 0
  );

  const chosen = shuffleArray(fullPool).slice(0, ROUND_LENGTH);

  return chosen.map((item) => {
    if (modeId === 'reading') {
      const answerLabel = formatKanjiReading(item);
      const distractors = pickDistractors(fullPool, item, 3, (k) =>
        formatKanjiReading(k)
      );
      const options = shuffleArray([item, ...distractors]).map((opt) => ({
        value: opt.character,
        label: formatKanjiReading(opt),
        isJp: true,
      }));
      return { item, answerLabel, options };
    }

    const answerLabel = formatKanjiMeaning(item);
    const distractors = pickDistractors(fullPool, item, 3, (k) =>
      formatKanjiMeaning(k)
    );
    const options = shuffleArray([item, ...distractors]).map((opt) => ({
      value: opt.character,
      label: formatKanjiMeaning(opt),
      isJp: false,
    }));
    return { item, answerLabel, options };
  });
}

export default function KanjiQuiz({ level, onChangeLevel }) {
  const { progress, recordItemAttempt, recordQuizRound } = useProgress();
  const [activeMode, setActiveMode] = useState(null);
  const [previewHistoryMode, setPreviewHistoryMode] = useState('reading');

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(null);
  const [answerLog, setAnswerLog] = useState([]);
  const [roundSummary, setRoundSummary] = useState(null);

  const getModeKey = (modeId, lvl = level) => `kanji:${modeId}:${lvl}`;
  const getModeTitle = (modeId, lvl = level) => {
    const found = KANJI_MODES.find((m) => m.id === modeId);
    return found ? `${found.title} (${lvl})` : `Latihan Kanji (${lvl})`;
  };

  const startRound = (modeId) => {
    const qs = buildKanjiQuestions(modeId, level);
    setActiveMode(modeId);
    setQuestions(qs);
    setCurrentIndex(0);
    setScore(0);
    setAnswered(null);
    setAnswerLog([]);
    setRoundSummary(null);
  };

  const handleSelectOption = (opt) => {
    const currentQ = questions[currentIndex];
    if (!currentQ || answered) return;
    const isCorrect = opt.value === currentQ.item.character;
    setScore((s) => (isCorrect ? s + 1 : s));
    recordItemAttempt('kanji', currentQ.item.character, level, isCorrect);

    setAnswered({
      isCorrect,
      userAnswer: opt.label,
      expected: currentQ.answerLabel,
    });

    setAnswerLog((prev) => [
      ...prev,
      {
        prompt: currentQ.item.character,
        expected: `${formatKanjiReading(currentQ.item)} — ${formatKanjiMeaning(currentQ.item)}`,
        userAnswer: opt.label,
        isCorrect,
      },
    ]);
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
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
          path: `/kanji?level=${level}&tab=practice`,
          title: `Kanji ${level}`,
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
              <div className="segmented-bar" role="group" aria-label="Pilih level latihan Kanji">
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
          </div>
        </div>

        <div className="kotoba-modes-grid">
          {KANJI_MODES.map((m) => {
            const mKey = getModeKey(m.id, level);
            const hist = progress.quizHistory?.[mKey];
            return (
              <div key={m.id} className="mode-card">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="level-tag">{m.badge}</span>
                    {hist?.bestScore > 0 && (
                      <span style={{ fontSize: '0.78rem', color: 'var(--sumi-slate)', fontWeight: 600 }}>
                        Rekor {level}: {hist.bestScore}/10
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
  const { item, options } = currentQ;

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
            <span>Kanji JLPT {item.level} • {item.strokes} goresan</span>
          </span>
          <span className="level-tag">
            {activeMode === 'reading' ? 'Tebak Bacaan' : 'Tebak Arti'}
          </span>
        </div>

        <div className="quiz-prompt-box">
          <p className="quiz-prompt-instruction">
            {activeMode === 'reading'
              ? 'Pilih bacaan Onyomi / Kunyomi yang tepat untuk kanji ini:'
              : 'Pilih arti bahasa Inggris yang tepat untuk kanji ini:'}
          </p>
          <div className="quiz-prompt-jp-xl" lang="ja" style={{ fontSize: '3.6rem' }}>
            {item.character}
          </div>
          {activeMode === 'reading' && item.words?.length > 0 && (
            <p className="quiz-prompt-hint">
              Contoh pemakaian:{' '}
              <span className="jp" lang="ja">{item.words.slice(0, 2).join('、')}</span>
            </p>
          )}
        </div>

        <div className="quiz-options-grid quiz-options-grid--2col">
          {options.map((opt, idx) => {
            let stateClass = '';
            if (answered) {
              if (opt.value === item.character) stateClass = 'is-correct';
              else if (opt.label === answered.userAnswer) stateClass = 'is-wrong';
            }
            return (
              <button
                key={opt.value}
                type="button"
                disabled={Boolean(answered)}
                className={`quiz-option-btn ${stateClass}`}
                onClick={() => handleSelectOption(opt)}
              >
                <span className="quiz-option-key">{idx + 1}</span>
                <span className={opt.isJp ? 'jp' : ''} lang={opt.isJp ? 'ja' : undefined}>
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>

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
                <strong className="jp" lang="ja">{item.character}</strong>:{' '}
                <span className="jp" lang="ja">{formatKanjiReading(item)}</span> —{' '}
                {formatKanjiMeaning(item)}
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
