import React, { useState } from 'react';
import { getGrammarList } from '../../data/dataset';
import { JLPT_LEVELS } from '../../config/features';
import { useProgress } from '../../context/ProgressContext';
import {
  QuizHistoryPanel,
  QuizSummaryCard,
  QuizTopBar,
} from '../../components/QuizWidgets';
import {
  buildFillBlankQuestions,
  buildSentenceOrderQuestions,
} from './bunpouQuizUtils';

const ROUND_LENGTH = 10;

const BUNPOU_MODES = [
  {
    id: 'fill',
    title: 'Isi titik-titik',
    badge: 'Lengkapi pola',
    description:
      'Pilih partikel atau pola tata bahasa yang tepat untuk melengkapi bagian rumpang pada kalimat Jepang.',
  },
  {
    id: 'order',
    title: 'Susun kalimat',
    badge: 'Urutan frasa',
    description:
      'Susun kepingan frasa bahasa Jepang yang diacak menjadi kalimat utuh sesuai arti bahasa Inggris dan polanya.',
  },
];

export default function BunpouQuiz({ level, onChangeLevel }) {
  const { progress, recordItemAttempt, recordQuizRound } = useProgress();
  const [activeMode, setActiveMode] = useState(null); // 'fill' | 'order' | null
  const [previewHistoryMode, setPreviewHistoryMode] = useState('fill');

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [placedTileIds, setPlacedTileIds] = useState([]);
  const [answered, setAnswered] = useState(null);
  const [answerLog, setAnswerLog] = useState([]);
  const [roundSummary, setRoundSummary] = useState(null);

  const getModeKey = (modeId, lvl = level) => `bunpou:${modeId}:${lvl}`;
  const getModeTitle = (modeId, lvl = level) => {
    const found = BUNPOU_MODES.find((m) => m.id === modeId);
    return found ? `${found.title} (${lvl})` : `Latihan Bunpou (${lvl})`;
  };

  const startRound = (modeId) => {
    const grammarList = getGrammarList(level);
    const qs =
      modeId === 'fill'
        ? buildFillBlankQuestions(grammarList, ROUND_LENGTH)
        : buildSentenceOrderQuestions(grammarList, ROUND_LENGTH);

    setActiveMode(modeId);
    setQuestions(qs);
    setCurrentIndex(0);
    setScore(0);
    setPlacedTileIds([]);
    setAnswered(null);
    setAnswerLog([]);
    setRoundSummary(null);
  };

  const handleFillSelect = (selectedOption) => {
    const currentQ = questions[currentIndex];
    if (!currentQ || answered) return;
    const isCorrect = selectedOption === currentQ.answerText;
    setScore((s) => (isCorrect ? s + 1 : s));
    recordItemAttempt('grammar', currentQ.grammar.id, level, isCorrect);

    setAnswered({
      isCorrect,
      userAnswer: selectedOption,
      expected: currentQ.answerText,
    });

    setAnswerLog((prev) => [
      ...prev,
      {
        prompt: `${currentQ.before}【${currentQ.answerText}】${currentQ.after}`,
        expected: `${currentQ.grammar.pattern} (${currentQ.grammar.meaning})`,
        userAnswer: selectedOption,
        isCorrect,
      },
    ]);
  };

  const handlePlaceTile = (tileId) => {
    if (answered) return;
    setPlacedTileIds((prev) => (prev.includes(tileId) ? prev : [...prev, tileId]));
  };

  const handleUnplaceTile = (tileId) => {
    if (answered) return;
    setPlacedTileIds((prev) => prev.filter((id) => id !== tileId));
  };

  const handleCheckSentenceOrder = () => {
    const currentQ = questions[currentIndex];
    if (!currentQ || answered) return;

    const tileMap = new Map(currentQ.scrambledTiles.map((t) => [t.id, t.text]));
    const userSentenceBody = placedTileIds.map((id) => tileMap.get(id) || '').join('');
    const isCorrect = userSentenceBody === currentQ.targetBody;

    setScore((s) => (isCorrect ? s + 1 : s));
    recordItemAttempt('grammar', currentQ.grammar.id, level, isCorrect);

    setAnswered({
      isCorrect,
      userAnswer: `${userSentenceBody}${currentQ.endPunct}`,
      expected: `${currentQ.targetBody}${currentQ.endPunct}`,
    });

    setAnswerLog((prev) => [
      ...prev,
      {
        prompt: currentQ.example.ja,
        expected: currentQ.example.en,
        userAnswer: isCorrect ? '' : `${userSentenceBody}${currentQ.endPunct}`,
        isCorrect,
      },
    ]);
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setPlacedTileIds([]);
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
          path: `/bunpou?level=${level}&tab=practice`,
          title: `Bunpou ${level}`,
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
              <div className="segmented-bar" role="group" aria-label="Pilih level latihan Bunpou">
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
          {BUNPOU_MODES.map((m) => {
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
            <span>Bunpou JLPT {level}</span>
          </span>
          <span className="level-tag">
            {activeMode === 'fill' ? 'Isi titik-titik' : 'Susun kalimat'}
          </span>
        </div>

        {activeMode === 'fill' ? (
          <>
            <div className="quiz-prompt-box quiz-prompt-box--left">
              <p className="quiz-prompt-instruction">
                Lengkapi bagian kosong agar sesuai dengan arti kalimat:
              </p>
              <div className="quiz-prompt-jp-lg" lang="ja">
                <span>{currentQ.before}</span>
                <span className={`blank-slot ${answered?.isCorrect ? 'is-filled-ok' : ''}`}>
                  {answered ? currentQ.answerText : '＿＿＿'}
                </span>
                <span>{currentQ.after}</span>
              </div>
              <p className="quiz-prompt-hint" style={{ marginTop: '0.65rem' }}>
                Arti: &ldquo;{currentQ.example.en}&rdquo;
              </p>
            </div>

            <div className="quiz-options-grid quiz-options-grid--2col">
              {currentQ.options.map((optText, idx) => {
                let stateClass = '';
                if (answered) {
                  if (optText === currentQ.answerText) stateClass = 'is-correct';
                  else if (optText === answered.userAnswer) stateClass = 'is-wrong';
                }
                return (
                  <button
                    key={`${optText}-${idx}`}
                    type="button"
                    disabled={Boolean(answered)}
                    className={`quiz-option-btn ${stateClass}`}
                    onClick={() => handleFillSelect(optText)}
                  >
                    <span className="quiz-option-key">{idx + 1}</span>
                    <span className="jp" lang="ja">{optText}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <div className="quiz-prompt-box quiz-prompt-box--left">
              <p className="quiz-prompt-instruction">
                Susun frasa Jepang berikut agar memiliki arti:
              </p>
              <div className="quiz-prompt-en">&ldquo;{currentQ.example.en}&rdquo;</div>
              <p className="quiz-prompt-hint">
                Petunjuk pola:{' '}
                <strong className="jp" lang="ja">{currentQ.grammar.pattern}</strong> (
                {currentQ.grammar.meaning})
              </p>
            </div>

            <div className="scramble-answer-tray" aria-label="Susunan kalimatmu">
              {placedTileIds.length === 0 ? (
                <span className="scramble-placeholder">
                  Ketuk kepingan kata di bawah secara berurutan...
                </span>
              ) : (
                placedTileIds.map((tileId) => {
                  const tile = currentQ.scrambledTiles.find((t) => t.id === tileId);
                  if (!tile) return null;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      disabled={Boolean(answered)}
                      className="word-tile word-tile--placed"
                      onClick={() => handleUnplaceTile(tile.id)}
                      title="Ketuk untuk melepas frasa ini"
                    >
                      {tile.text}
                    </button>
                  );
                })
              )}
              {placedTileIds.length > 0 && (
                <span className="scramble-end-punct" lang="ja">
                  {currentQ.endPunct}
                </span>
              )}
            </div>

            <div className="scramble-bank" aria-label="Pilihan kepingan frasa">
              {currentQ.scrambledTiles.map((tile) => {
                const isUsed = placedTileIds.includes(tile.id);
                return (
                  <button
                    key={tile.id}
                    type="button"
                    disabled={isUsed || Boolean(answered)}
                    className={`word-tile ${isUsed ? 'word-tile--used' : ''}`}
                    onClick={() => handlePlaceTile(tile.id)}
                  >
                    {tile.text}
                  </button>
                );
              })}
            </div>

            {!answered && (
              <div className="scramble-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={placedTileIds.length === 0}
                  onClick={() => setPlacedTileIds([])}
                >
                  Ulangi susunan
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={placedTileIds.length < currentQ.scrambledTiles.length}
                  onClick={handleCheckSentenceOrder}
                >
                  Periksa susunan
                </button>
              </div>
            )}
          </>
        )}

        {answered && (
          <div
            className={`quiz-feedback ${
              answered.isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'
            }`}
          >
            <div>
              <p className="quiz-feedback-title">
                {answered.isCorrect ? 'Susunan & pola tepat!' : 'Belum tepat'}
              </p>
              <p className="quiz-feedback-detail">
                Kalimat utuh:{' '}
                <strong className="jp" lang="ja">{currentQ.example.ja}</strong> — Pola:{' '}
                <span className="jp" lang="ja">{currentQ.grammar.pattern}</span> (
                {currentQ.grammar.meaning})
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
