import React, { useMemo, useState } from 'react';
import { DATASET_COUNTS, getGrammarList } from '../../data/dataset';
import { JLPT_LEVELS } from '../../config/features';
import { useProgress } from '../../context/ProgressContext';
import FuriganaText from '../../components/FuriganaText';
import { IconSearch } from '../../components/Icons';

export default function BunpouStudyList({ level, onChangeLevel }) {
  const { progress, toggleFavorite } = useProgress();
  const [query, setQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [showFurigana, setShowFurigana] = useState(true);

  const favSet = useMemo(
    () => new Set(progress.favorites?.grammar || []),
    [progress.favorites?.grammar]
  );

  const grammarList = useMemo(() => getGrammarList(level), [level]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return grammarList.filter((g) => {
      if (onlyFavorites && !favSet.has(g.id)) return false;
      if (!q) return true;
      return (
        g.pattern.toLowerCase().includes(q) ||
        (g.romaji && g.romaji.toLowerCase().includes(q)) ||
        (g.meaning && g.meaning.toLowerCase().includes(q)) ||
        (g.formation && g.formation.toLowerCase().includes(q)) ||
        (g.notes && g.notes.toLowerCase().includes(q))
      );
    });
  }, [grammarList, query, onlyFavorites, favSet]);

  return (
    <div>
      <div className="kotoba-controls-panel">
        <div className="kotoba-controls-row">
          <div className="segmented-bar" role="tablist" aria-label="Pilih level JLPT Bunpou">
            {JLPT_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                role="tab"
                aria-selected={level === lvl}
                className={`seg-btn ${level === lvl ? 'is-active' : ''}`}
                onClick={() => onChangeLevel(lvl)}
              >
                {lvl} ({DATASET_COUNTS.grammar[lvl]})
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
              placeholder="Cari pola kalimat, romaji, atau arti Inggris..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari pola tata bahasa"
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
          <div className="filter-chips-row">
            <button
              type="button"
              className={`filter-chip ${!onlyFavorites ? 'is-active' : ''}`}
              onClick={() => setOnlyFavorites(false)}
            >
              Semua pola ({grammarList.length})
            </button>
            <button
              type="button"
              className={`filter-chip ${onlyFavorites ? 'is-active' : ''}`}
              onClick={() => setOnlyFavorites(true)}
            >
              Favorit
            </button>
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
          Menampilkan <strong>{filtered.length}</strong> pola tata bahasa level {level}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="tango-card" style={{ textAlign: 'center', padding: '2rem 1.25rem' }}>
          <p style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
            Tidak ada pola tata bahasa yang cocok
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setQuery('');
              setOnlyFavorites(false);
            }}
          >
            Tampilkan semua pola {level}
          </button>
        </div>
      ) : (
        <div className="bunpou-list">
          {filtered.map((g) => {
            const isFav = favSet.has(g.id);
            const examples = Array.isArray(g.examples) ? g.examples : [];

            return (
              <article key={g.id} className="bunpou-card">
                <div className="bunpou-card-head">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem' }}>
                      <span className="tango-punch" aria-hidden="true" />
                      <span className="level-tag">{g.level}</span>
                    </div>
                    <div>
                      <span className="bunpou-pattern" lang="ja">
                        {g.pattern}
                      </span>
                      <span className="bunpou-romaji">{g.romaji}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`icon-chip-btn ${isFav ? 'is-fav' : ''}`}
                    onClick={() => toggleFavorite('grammar', g.id)}
                    aria-pressed={isFav}
                  >
                    {isFav ? '★ Favorit' : '☆ Favorit'}
                  </button>
                </div>

                <p className="bunpou-meaning">{g.meaning}</p>

                {g.formation && (
                  <div className="bunpou-formation-box">
                    <span className="bunpou-formation-label">Rumus pembentukan:</span>
                    <span className="jp" lang="ja">{g.formation}</span>
                  </div>
                )}

                {g.notes && <p className="bunpou-notes">{g.notes}</p>}

                {examples.length > 0 && (
                  <div className="bunpou-examples-grid">
                    {examples.map((ex, idx) => (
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
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
