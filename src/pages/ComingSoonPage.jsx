import React from 'react';
import { Link } from 'react-router-dom';
import { APP_VERSION, PLANNED_FEATURES, STORAGE_KEY_CURRENT } from '../config/features';
import JapaneseTopMotif from '../components/JapaneseTopMotif';
import { IconStamp } from '../components/Icons';
import '../styles/coming-soon.css';

export default function ComingSoonPage() {
  return (
    <div>
      <header className="page-header">
        <div className="page-header-top">
          <div>
            <h1 className="page-title">
              Coming Soon <span className="page-title-jp" lang="ja">今後の予定</span>
            </h1>
            <p className="page-subtitle">
              Rencana pengembangan SinKo versi berikutnya agar pengalaman belajar bahasa Jepang
              semakin lengkap bagi pembelajar Indonesia.
            </p>
          </div>
          <JapaneseTopMotif kanji="予定" />
        </div>
      </header>

      <section className="roadmap-intro-banner" aria-label="Jaminan keberlanjutan progres belajar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <IconStamp size={17} />
          <span className="level-tag">SinKo v{APP_VERSION}</span>
          <span style={{ fontSize: '0.84rem', color: 'var(--shu-vermilion)', fontWeight: 700 }}>
            Penyimpanan berversi ({STORAGE_KEY_CURRENT})
          </span>
        </div>
        <p style={{ fontSize: '0.92rem', color: 'var(--ai-indigo)', maxWidth: '72ch' }}>
          Kamu bisa langsung belajar dari sekarang tanpa khawatir kehilangan progres. Seluruh skor,
          streak harian, kata favorit, dan antrean SRS disimpan dengan kunci berversi sehingga
          pembaruan fitur di bawah nanti akan membaca progres lamamu secara otomatis.
        </p>
      </section>

      <section className="roadmap-grid" aria-label="Daftar fitur yang direncanakan">
        {PLANNED_FEATURES.map((feat) => (
          <article
            key={feat.id}
            className={`roadmap-card ${feat.isPartiallyCompleted ? 'is-partial-done' : ''}`}
          >
            <div>
              <div className="roadmap-card-top">
                <div className="roadmap-kanji-stamp" lang="ja" aria-hidden="true">
                  {feat.kanjiMark}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <span className="level-tag">{feat.tag}</span>
                    {feat.statusBadge && (
                      <span className="roadmap-status-badge">✓ {feat.statusBadge}</span>
                    )}
                  </div>
                  <h2 className="roadmap-title">{feat.title}</h2>
                </div>
              </div>
              <p className="roadmap-desc" style={{ marginTop: '0.75rem' }}>
                {feat.description}
              </p>
            </div>

            <p className="roadmap-note">{feat.readinessNote}</p>
          </article>
        ))}
      </section>

      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
        <Link to="/" className="btn btn-primary">
          Kembali ke Dashboard
        </Link>
        <Link to="/kotoba?level=N5" className="btn btn-secondary">
          Coba Kotoba N5 (Arti Indonesia)
        </Link>
      </div>
    </div>
  );
}
