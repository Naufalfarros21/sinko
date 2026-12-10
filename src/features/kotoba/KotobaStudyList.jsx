import React, { useMemo, useState } from 'react';
import { DATASET_COUNTS, getVocabList } from '../../data/dataset';
import {
  getSearchableIndonesianMeanings,
  MEANINGS_ID_STATS,
  resolveVocabMeaning,
} from '../../data/meaningsId';
import { JLPT_LEVELS, getMeaningsList } from '../../config/features';
import { useProgress } from '../../context/ProgressContext';
import FuriganaText from '../../components/FuriganaText';
import { IconSearch } from '../../components/Icons';

const PAGE_STEP = 30;

export default function KotobaStudyList({ level, onChangeLevel }) {
  const {
    progress,
    meaningLocale,
    toggleFavorite,
    toggleVocabMasteredManual,
  } = useProgress();
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // all | fav | unmastered | mastered | review
  const [showFurigana, setShowFurigana] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [expandedExamples, setExpandedExamples] = useState({});

  const favSet = useMemo(
    () => new Set(progress.favorites?.vocab || []),
    [progress.favorites?.vocab]
  );

  const rawList = useMemo(() => getVocabList(level), [level]);

  // Pencarian berjalan di dua bahasa sekaligus: Jepang, bacaan kana, romaji, arti Indonesia, dan arti Inggris
  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();

    return rawList.filter((item) => {
      const stats = progress.vocabProgress?.[item.id];
      const isFav = favSet.has(item.id);
      const isMastered = Boolean(stats?.mastered);
      const isReview = Boolean(stats?.needsReview);

      if (filterMode === 'fav' && !isFav) return false;
      if (filterMode === 'mastered' && !isMastered) return false;
      if (filterMode === 'unmastered' && isMastered) return false;
      if (filterMode === 'review' && !isReview) return false;

      if (!q) return true;

      if (item.word.toLowerCase().includes(q)) return true;
      if (item.reading && item.reading.toLowerCase().includes(q)) return true;
      if (item.romaji && item.romaji.toLowerCase().includes(q)) return true;
      if (getSearchableIndonesianMeanings(item).some((m) => m.toLowerCase().includes(q))) {
        return true;
      }
      return getMeaningsList(item).some((m) => m.toLowerCase().includes(q));
    });
  }, [rawList, query, filterMode, progress.vocabProgress, favSet]);

  const handleLevelSwitch = (lvl) => {
    onChangeLevel(lvl);
    setVisibleCount(PAGE_STEP);
  };

  const handleFilterSwitch = (nextFilter) => {
    setFilterMode(nextFilter);
    setVisibleCount(PAGE_STEP);
  };

  const toggleExpandWord = (id) => {
    setExpandedExamples((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const displayedItems = filteredList.slice(0, visibleCount);
  const levelIdStats = MEANINGS_ID_STATS[level];

  return (
    <div>
      <div className="kotoba-controls-panel">
        <div className="kotoba-controls-row">
          <div className="segmented-bar" role="tablist" aria-label="Pilih level JLPT">
            {JLPT_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                role="tab"
                aria-selected={level === lvl}
                className={`seg-btn ${level === lvl ? 'is-active' : ''}`}
                onClick={() => handleLevelSwitch(lvl)}
              >
                {lvl} ({DATASET_COUNTS.vocab[lvl].toLocaleString('id-ID')})
              </button>
            ))}
          </div>

          <div className="kotoba-search-wrap">
            <span className="kotoba-search-icon" aria-hidden="true">
              <IconSearch size={16} />
            </span>
            <input
              type="search"
              className="text-input kotoba-search-input"
              placeholder="Cari kata Jepang, romaji, arti Indonesia, atau Inggris..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_STEP);
              }}
              aria-label="Cari kosakata dalam bahasa Jepang, romaji, Indonesia, atau Inggris"
            />
            {query && (
              <button
                type="button"
                className="kotoba-search-clear"
                onClick={() => setQuery('')}
              >
                Hapus
              </button>
            )}
          </div>
        </div>

        <div className="kotoba-controls-row">
          <div className="filter-chips-row" role="group" aria-label="Saring kosakata">
            {[
              { id: 'all', label: 'Semua' },
              { id: 'fav', label: 'Favorit' },
              { id: 'unmastered', label: 'Belum dikuasai' },
              { id: 'mastered', label: 'Dikuasai' },
              { id: 'review', label: 'Perlu diulang' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`filter-chip ${filterMode === f.id ? 'is-active' : ''}`}
                onClick={() => handleFilterSwitch(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.84rem',
              color: 'var(--sumi-slate)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={showFurigana}
              onChange={(e) => setShowFurigana(e.target.checked)}
            />
            <span>Furigana kalimat contoh</span>
          </label>
        </div>
      </div>

      <div className="kotoba-results-meta">
        <span>
          Menampilkan <strong>{displayedItems.length.toLocaleString('id-ID')}</strong> dari{' '}
          <strong>{filteredList.length.toLocaleString('id-ID')}</strong> kata di level {level}
        </span>

        {meaningLocale === 'id' && (
          <span>
            {levelIdStats
              ? `Terjemahan ID: ${levelIdStats.jidictCovered}/${levelIdStats.totalWords} kata (JIDict) • sisanya fallback EN`
              : `Terjemahan ID untuk ${level} menyusul — menampilkan arti Inggris (EN)`}
          </span>
        )}
      </div>

      {displayedItems.length === 0 ? (
        <div className="tango-card" style={{ textAlign: 'center', padding: '2rem 1.25rem' }}>
          <p style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
            Tidak ada kosakata yang cocok dengan saringan ini
          </p>
          <p style={{ fontSize: '0.88rem', color: 'var(--sumi-slate)', marginBottom: '1rem' }}>
            Coba ubah kata kunci pencarian atau kembalikan saringan ke Semua.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setQuery('');
              setFilterMode('all');
            }}
          >
            Tampilkan semua kata {level}
          </button>
        </div>
      ) : (
        <>
          <div className="vocab-grid">
            {displayedItems.map((item) => {
              const stats = progress.vocabProgress?.[item.id];
              const isFav = favSet.has(item.id);
              const isMastered = Boolean(stats?.mastered);
              const needsReview = Boolean(stats?.needsReview);
              const examples = Array.isArray(item.examples) ? item.examples : [];
              const isExpanded = Boolean(expandedExamples[item.id]);
              const shownExamples = isExpanded ? examples : examples.slice(0, 1);
              const resolvedMeaning = resolveVocabMeaning(item, meaningLocale);

              return (
                <article
                  key={item.id}
                  className={`vocab-card ${isMastered ? 'is-mastered' : ''} ${
                    needsReview ? 'needs-review' : ''
                  }`}
                >
                  <div className="vocab-card-top">
                    <div className="vocab-card-badges">
                      <span className="tango-punch" aria-hidden="true" />
                      <span className="level-tag">{item.level}</span>
                      {needsReview && (
                        <span className="level-tag level-tag--vermilion">
                          Salah {stats.totalWrong}x
                        </span>
                      )}
                    </div>

                    <div className="vocab-card-actions">
                      <button
                        type="button"
                        className={`icon-chip-btn ${isFav ? 'is-fav' : ''}`}
                        onClick={() => toggleFavorite('vocab', item.id)}
                        aria-pressed={isFav}
                        title={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                      >
                        {isFav ? '★ Favorit' : '☆ Favorit'}
                      </button>

                      <button
                        type="button"
                        className={`icon-chip-btn ${isMastered ? 'is-mastered' : ''}`}
                        onClick={() => toggleVocabMasteredManual(item.id, item.level)}
                        aria-pressed={isMastered}
                        title={
                          isMastered
                            ? 'Klik untuk membatalkan tanda dikuasai'
                            : 'Tandai kata ini sudah dikuasai'
                        }
                      >
                        {isMastered ? '✓ Dikuasai' : 'Tandai hafal'}
                      </button>
                    </div>
                  </div>

                  <div className="vocab-headword-row">
                    <span className="vocab-word" lang="ja">
                      {item.word}
                    </span>
                    {item.reading && item.reading !== item.word && (
                      <span className="vocab-reading" lang="ja">
                        {item.reading}
                      </span>
                    )}
                    <span className="vocab-romaji">{item.romaji}</span>
                  </div>

                  <p className="vocab-meanings">
                    <span>{resolvedMeaning.meanings.join('; ')}</span>
                    {resolvedMeaning.isFallbackEn && (
                      <span
                        className="lang-fallback-badge"
                        title="Arti Bahasa Indonesia belum tersedia — menampilkan arti Bahasa Inggris"
                      >
                        EN
                      </span>
                    )}
                  </p>

                  {shownExamples.length > 0 && (
                    <div className="vocab-example-box">
                      {shownExamples.map((ex, idx) => (
                        <div key={idx} className="vocab-example-item">
                          <div className="jp-sentence">
                            <FuriganaText
                              text={ex.furigana || ex.ja}
                              fallbackText={ex.ja}
                              showFurigana={showFurigana}
                            />
                          </div>
                          <p className="vocab-example-en">{ex.en}</p>
                        </div>
                      ))}

                      {examples.length > 1 && (
                        <button
                          type="button"
                          className="vocab-more-btn"
                          onClick={() => toggleExpandWord(item.id)}
                        >
                          {isExpanded
                            ? 'Sembunyikan contoh tambahan'
                            : `Lihat ${examples.length - 1} contoh kalimat lagi`}
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {visibleCount < filteredList.length && (
            <div style={{ textAlign: 'center', marginTop: '1.35rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
              >
                Tampilkan lebih banyak ({(filteredList.length - visibleCount).toLocaleString('id-ID')} kata tersisa)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
