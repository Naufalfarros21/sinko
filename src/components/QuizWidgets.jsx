import React from 'react';
import { pickDistractors, shuffleArray } from '../utils/quizHelpers.js';
import { IconHistory, IconStamp } from './Icons';
import '../styles/quiz.css';

export { pickDistractors, shuffleArray };

export function QuizTopBar({ currentIndex, totalQuestions, score, modeTitle, onBack }) {
  const percent = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  return (
    <div>
      <div className="quiz-topbar">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
          Kembali
        </button>
        <div className="quiz-meta">
          {modeTitle && <span>{modeTitle}</span>}
          <span>
            Soal <strong>{currentIndex + 1}</strong> / {totalQuestions}
          </span>
          <span>
            Skor: <strong>{score}</strong>
          </span>
        </div>
      </div>
      <div className="progress-track" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function HankoNewRecordSeal() {
  return (
    <div className="hanko-seal" role="status" aria-label="Rekor baru tercapai">
      <span className="hanko-seal__kanji" lang="ja">
        新記録
      </span>
      <span className="hanko-seal__label">Rekor baru</span>
    </div>
  );
}

export function QuizSummaryCard({
  modeTitle,
  score,
  total,
  isNewRecord,
  bestScore,
  answerLog = [],
  onRetry,
  onBack,
  historyData,
}) {
  const accuracy = total > 0 ? Math.round((score / total) * 100) : 0;

  let encouragement = 'Terus berlatih, pengulangan rutin membuat pola makin menempel.';
  if (accuracy === 100) {
    encouragement = 'Sempurna! Semua soal pada ronde ini terjawab tepat.';
  } else if (accuracy >= 80) {
    encouragement = 'Hasil sangat baik. Sedikit lagi menuju skor penuh.';
  } else if (accuracy >= 60) {
    encouragement = 'Cukup solid. Periksa soal yang meleset di bawah sebelum lanjut.';
  }

  return (
    <div className="quiz-shell">
      <div className="quiz-summary-card">
        <div className="quiz-summary-header">
          <div>
            <p style={{ fontSize: '0.88rem', color: 'var(--sumi-slate)', fontWeight: 600 }}>
              Ronde selesai — {modeTitle}
            </p>
            <div className="quiz-score-big">
              {score} <span className="quiz-score-total">/ {total} benar ({accuracy}%)</span>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--sumi-slate)', marginTop: '0.4rem' }}>
              {encouragement}
              {typeof bestScore === 'number' && bestScore > 0 && !isNewRecord
                ? ` Skor terbaik mode ini: ${bestScore}/${total}.`
                : ''}
            </p>
          </div>

          {isNewRecord && <HankoNewRecordSeal />}
        </div>

        <div className="quiz-summary-actions">
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            Mulai ronde baru ({total} soal)
          </button>
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            Kembali ke pilihan mode
          </button>
        </div>

        {answerLog.length > 0 && (
          <div className="quiz-review-list">
            <h3 className="section-heading" style={{ fontSize: '0.95rem', marginBottom: '0.35rem' }}>
              <IconStamp size={16} />
              <span>Ringkasan jawaban ronde ini</span>
            </h3>
            {answerLog.map((entry, idx) => (
              <div key={idx} className="quiz-review-row">
                <div>
                  <strong className="jp" lang="ja" style={{ marginRight: '0.5rem' }}>
                    {entry.prompt}
                  </strong>
                  <span style={{ color: 'var(--sumi-slate)' }}>{entry.expected}</span>
                  {!entry.isCorrect && entry.userAnswer && (
                    <span style={{ color: 'var(--shu-vermilion)', marginLeft: '0.5rem' }}>
                      (jawabanmu: {entry.userAnswer})
                    </span>
                  )}
                </div>
                <span
                  className={`quiz-review-badge ${
                    entry.isCorrect ? 'quiz-review-badge--ok' : 'quiz-review-badge--err'
                  }`}
                >
                  {entry.isCorrect ? 'Benar' : 'Salah'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <QuizHistoryPanel modeTitle={modeTitle} historyData={historyData} />
    </div>
  );
}

export function QuizHistoryPanel({ modeTitle, historyData }) {
  const rounds = historyData?.rounds || [];
  const bestScore = historyData?.bestScore || 0;
  const bestTotal = historyData?.bestTotal || 10;

  return (
    <section className="history-panel" aria-label={`Riwayat ronde ${modeTitle || ''}`}>
      <div className="history-header">
        <h3 className="history-title">
          <IconHistory size={16} />
          <span>Riwayat 10 ronde terakhir</span>
        </h3>
        {rounds.length > 0 && (
          <span className="history-best">
            Rekor terbaik: {bestScore}/{bestTotal}
          </span>
        )}
      </div>

      {rounds.length === 0 ? (
        <p className="history-empty">
          Belum ada riwayat untuk mode ini. Selesaikan satu ronde 10 soal untuk mencatat skor pertamamu.
        </p>
      ) : (
        <table className="history-table">
          <thead>
            <tr>
              <th>Ronde</th>
              <th>Tanggal</th>
              <th>Skor</th>
              <th>Catatan</th>
            </tr>
          </thead>
          <tbody>
            {rounds.map((r, index) => {
              const formattedDate = new Date(r.date).toLocaleString('id-ID', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <tr key={r.id || index}>
                  <td>#{rounds.length - index}</td>
                  <td>{formattedDate}</td>
                  <td>
                    <strong>
                      {r.score}/{r.total}
                    </strong>
                  </td>
                  <td>
                    {r.isNewRecord ? (
                      <span className="hanko-mini">Rekor baru</span>
                    ) : (
                      <span style={{ color: 'var(--sumi-slate)' }}>
                        {Math.round((r.score / r.total) * 100)}%
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
