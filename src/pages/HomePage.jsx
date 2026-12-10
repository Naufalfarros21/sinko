import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext';
import { DATASET_COUNTS } from '../data/dataset';
import { formatVocabQuizGloss, resolveVocabMeaning } from '../data/meaningsId';
import { JLPT_LEVELS } from '../config/features';
import JapaneseTopMotif from '../components/JapaneseTopMotif';
import {
  IconBook,
  IconChart,
  IconFlame,
  IconRepeat,
  IconStamp,
  IconTarget,
} from '../components/Icons';
import '../styles/home.css';

const GOAL_PRESETS = [10, 20, 30, 50];

export default function HomePage() {
  const navigate = useNavigate();
  const {
    progress,
    meaningLocale,
    masteredByLevel,
    totalMasteredVocab,
    frequentMistakes,
    todayStats,
    streakInfo,
    weeklySeries,
    updateDailyGoal,
  } = useProgress();

  const lastStudied = progress.lastStudied;
  const dailyGoal = progress.dailyGoal || 20;
  const goalPercent = Math.min(
    100,
    Math.round(((todayStats.questionsAnswered || 0) / dailyGoal) * 100)
  );
  const isGoalReached = (todayStats.questionsAnswered || 0) >= dailyGoal;

  const hasWeeklyActivity = weeklySeries.some((d) => d.questionsAnswered > 0);

  const handleContinueStudy = () => {
    if (lastStudied?.path) {
      navigate(lastStudied.path);
    } else {
      navigate('/kotoba?level=N5');
    }
  };

  return (
    <div>
      {/* Hero: Meja Belajar Aktif dengan Motif Lingkaran Merah & Aksara 言葉 */}
      <section className="home-desk-grid" aria-label="Meja belajar hari ini">
        <div className="desk-resume-card">
          <div>
            <div className="desk-hero-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                  <span className="desk-ticket-label">
                    <IconBook size={16} />
                    <span>{lastStudied ? 'Materi terakhir dibuka' : 'Sinau Kotoba — Belajar Kata'}</span>
                  </span>
                  {lastStudied?.level && <span className="level-tag">JLPT {lastStudied.level}</span>}
                </div>

                {lastStudied ? (
                  <h1 className="desk-headline">{lastStudied.title}</h1>
                ) : (
                  <h1 className="desk-headline">Belajar kosakata, kanji, dan tata bahasa Jepang</h1>
                )}
              </div>

              <JapaneseTopMotif kanji="言葉" variant="hero" />
            </div>

            {lastStudied ? (
              <p className="desk-description">
                {lastStudied.subtitle ||
                  'Lanjutkan sesi belajar dari posisi terakhir yang kamu buka.'}
              </p>
            ) : (
              <p className="desk-description">
                Semua progres tersimpan otomatis di browser ini tanpa perlu mendaftar akun.
                Mulai dari huruf Kana dasar atau langsung berlatih kosakata JLPT N5.
              </p>
            )}
          </div>

          <div className="desk-actions">
            <button type="button" className="btn btn-primary" onClick={handleContinueStudy}>
              Lanjutkan belajar
            </button>
            {!lastStudied ? (
              <Link to="/kana" className="btn btn-secondary">
                Pelajari huruf Kana
              </Link>
            ) : (
              <Link to="/kotoba?tab=practice" className="btn btn-secondary">
                Latihan 10 soal acak
              </Link>
            )}
          </div>
        </div>

        <div className="desk-target-card">
          <div className="streak-row">
            <div>
              <p className="streak-label">
                <IconFlame size={16} />
                <span>Streak belajar harian</span>
              </p>
              <div className="streak-count-wrap">
                <span className="streak-number">{streakInfo.current}</span>
                <span className="streak-unit">hari berturut-turut</span>
              </div>
            </div>
            <span className="streak-longest">Rekor: {streakInfo.longest} hari</span>
          </div>

          <div>
            <div className="daily-goal-header">
              <span className="daily-goal-title">
                <IconTarget size={16} />
                <span>Target belajar hari ini</span>
              </span>
              <span className="daily-goal-numbers">
                {todayStats.questionsAnswered} / {dailyGoal} soal
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={goalPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="progress-fill progress-fill--vermilion"
                style={{ width: `${goalPercent}%` }}
              />
            </div>
            <div className="daily-goal-controls">
              <span>
                {isGoalReached
                  ? 'Target harian tercapai!'
                  : `${Math.max(0, dailyGoal - todayStats.questionsAnswered)} soal lagi hari ini`}
              </span>
              <div className="goal-preset-group" role="group" aria-label="Ubah target soal harian">
                {GOAL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`goal-chip ${dailyGoal === preset ? 'is-active' : ''}`}
                    onClick={() => updateDailyGoal(preset)}
                    title={`Atur target harian ke ${preset} soal`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ringkasan Progres per Level & Grafik Skor Mingguan */}
      <section className="home-analytics-grid" aria-label="Ringkasan penguasaan dan grafik skor">
        <div className="section-sheet">
          <div className="section-sheet-header">
            <h2 className="section-heading">
              <IconStamp size={17} />
              <span>Kata dikuasai per level</span>
            </h2>
            <span className="section-caption">
              Total {totalMasteredVocab.toLocaleString('id-ID')} /{' '}
              {DATASET_COUNTS.vocab.total.toLocaleString('id-ID')} kata
            </span>
          </div>

          <div className="level-mastery-list">
            {JLPT_LEVELS.map((lvl) => {
              const mastered = masteredByLevel[lvl] || 0;
              const total = DATASET_COUNTS.vocab[lvl] || 1;
              const pct = Math.min(100, Math.round((mastered / total) * 100));
              return (
                <div key={lvl} className="level-mastery-item">
                  <div className="level-mastery-top">
                    <Link to={`/kotoba?level=${lvl}`} className="level-mastery-title">
                      <span className="level-tag">{lvl}</span>
                      <span>Kosakata {lvl}</span>
                    </Link>
                    <span className="level-mastery-count">
                      <strong>{mastered.toLocaleString('id-ID')}</strong> /{' '}
                      {total.toLocaleString('id-ID')} kata ({pct}%)
                    </span>
                  </div>
                  <div className="progress-track" aria-hidden="true">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="section-sheet">
          <div className="section-sheet-header">
            <h2 className="section-heading">
              <IconChart size={17} />
              <span>Grafik skor mingguan</span>
            </h2>
            <span className="section-caption">Akurasi 7 hari terakhir</span>
          </div>

          <div className="weekly-chart-wrap">
            <div className="weekly-bars" role="img" aria-label="Grafik akurasi jawaban 7 hari terakhir">
              {weeklySeries.map((day) => (
                <div key={day.dateKey} className="weekly-col">
                  <span className="weekly-pct">
                    {day.questionsAnswered > 0 ? `${day.accuracy}%` : '—'}
                  </span>
                  <div
                    className="weekly-bar-track"
                    title={
                      day.questionsAnswered > 0
                        ? `${day.dayLabel}: ${day.correctCount}/${day.questionsAnswered} benar (${day.accuracy}%)`
                        : `${day.dayLabel}: belum ada latihan`
                    }
                  >
                    <div
                      className={`weekly-bar-fill ${day.isToday ? 'is-today' : ''}`}
                      style={{
                        height: day.questionsAnswered > 0 ? `${Math.max(8, day.accuracy)}%` : '0%',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="weekly-days-row">
              {weeklySeries.map((day) => (
                <div
                  key={day.dateKey}
                  className={`weekly-day-label ${day.isToday ? 'is-today' : ''}`}
                >
                  {day.shortDay}
                  <span className="weekly-day-sub">{day.questionsAnswered}s</span>
                </div>
              ))}
            </div>

            {!hasWeeklyActivity && (
              <p style={{ fontSize: '0.81rem', color: 'var(--sumi-slate)', marginTop: '0.2rem' }}>
                Selesaikan ronde latihan 10 soal di menu mana saja untuk mulai mengisi grafik akurasi mingguan.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Daftar Kata yang Sering Salah */}
      <section className="section-sheet" aria-label="Daftar kata yang sering salah">
        <div className="section-sheet-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="section-heading">
              <IconRepeat size={17} />
              <span>Kata yang sering salah</span>
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--sumi-slate)', marginTop: '0.35rem' }}>
              {frequentMistakes.length > 0
                ? `${frequentMistakes.length} kata menunggu diulang di Mode Ulangi (SRS) sampai benar-benar hafal.`
                : 'Kata yang meleset saat kuis Kotoba otomatis masuk ke daftar ini agar mudah diulang.'}
            </p>
          </div>

          {frequentMistakes.length > 0 ? (
            <Link to="/kotoba?tab=srs" className="btn btn-primary btn-sm">
              Ulangi kata sulit ({frequentMistakes.length})
            </Link>
          ) : (
            <Link to="/kotoba?level=N5&tab=practice" className="btn btn-primary btn-sm">
              Coba latihan Kotoba N5
            </Link>
          )}
        </div>

        {frequentMistakes.length > 0 && (
          <div className="mistakes-list">
            {frequentMistakes.slice(0, 8).map((item) => {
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
                        <span
                          className="lang-fallback-badge"
                          title="Menampilkan arti Bahasa Inggris"
                        >
                          EN
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="mistake-meta">
                    <span className="level-tag">{item.level}</span>
                    <span className="mistake-wrong-badge">
                      Salah {item.stats.totalWrong}x
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pintasan 4 Materi Utama */}
      <nav className="quick-modules-grid" aria-label="Pintasan materi belajar">
        <Link to="/kana" className="quick-module-link">
          <div className="quick-module-head">
            <span className="quick-module-name">Kana</span>
            <span className="quick-module-jp" lang="ja">かな</span>
          </div>
          <span className="quick-module-desc">46 Hiragana &amp; 46 Katakana</span>
        </Link>

        <Link to="/kotoba" className="quick-module-link">
          <div className="quick-module-head">
            <span className="quick-module-name">Kotoba</span>
            <span className="quick-module-jp" lang="ja">言葉</span>
          </div>
          <span className="quick-module-desc">
            {DATASET_COUNTS.vocab.total.toLocaleString('id-ID')} kosakata N5–N3 &amp; SRS
          </span>
        </Link>

        <Link to="/bunpou" className="quick-module-link">
          <div className="quick-module-head">
            <span className="quick-module-name">Bunpou</span>
            <span className="quick-module-jp" lang="ja">文法</span>
          </div>
          <span className="quick-module-desc">
            {DATASET_COUNTS.grammar.total} pola kalimat N5–N3
          </span>
        </Link>

        <Link to="/kanji" className="quick-module-link">
          <div className="quick-module-head">
            <span className="quick-module-name">Kanji</span>
            <span className="quick-module-jp" lang="ja">漢字</span>
          </div>
          <span className="quick-module-desc">
            {DATASET_COUNTS.kanji.total} aksara Kanji N5–N3
          </span>
        </Link>
      </nav>
    </div>
  );
}
