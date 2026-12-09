import React, { useMemo, useState } from 'react';
import { DATASET_COUNTS, getKanjiList } from '../../data/dataset';
import { JLPT_LEVELS, getMeaningsList } from '../../config/features';
import { useProgress } from '../../context/ProgressContext';
import { IconSearch } from '../../components/Icons';
import KanjiDetailCard from './KanjiDetailCard';

const PAGE_STEP = 36;

export default function KanjiStudyList({ level, onChangeLevel }) {
  const { progress, toggleFavorite } = useProgress();
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // all | fav | mastered
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  const favSet = useMemo(
    () => new Set(progress.favorites?.kanji || []),
    [progress.favorites?.kanji]
  );

  const kanjiList = useMemo(() => getKanjiList(level), [level]);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();

    return kanjiList.filter((item) => {
      const stats = progress.kanjiProgress?.[item.character];
      const isFav = favSet.has(item.character);
      const isMastered = Boolean(stats?.mastered);

      if (filterMode === 'fav' && !isFav) return false;
      if (filterMode === 'mastered' && !isMastered) return false;

      if (!q) return true;
      if (item.character.includes(q)) return true;
      if (String(item.strokes) === q) return true;
      if ((item.onyomi || []).some((r) => r.toLowerCase().includes(q))) return true;
      if ((item.kunyomi || []).some((r) => r.toLowerCase().includes(q))) return true;
      if ((item.words || []).some((w) => w.includes(q))) return true;
      return getMeaningsList(item).some((m) => m.toLowerCase().includes(q));
    });
  }, [kanjiList, query, filterMode, progress.kanjiProgress, favSet]);

  const displayed = filteredList.slice(0, visibleCount);

  const handleLevelChange = (lvl) => {
    onChangeLevel(lvl);
    setVisibleCount(PAGE_STEP);
  };

  return (
    <div>
      <div className="kotoba-controls-panel">
        <div className="kotoba-controls-row">
          <div className="segmented-bar" role="tablist" aria-label="Pilih level JLPT Kanji">
            {JLPT_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                role="tab"
                aria-selected={level === lvl}
                className={`seg-btn ${level === lvl ? 'is-active' : ''}`}
                onClick={() => handleLevelChange(lvl)}
              >
                {lvl} ({DATASET_COUNTS.kanji[lvl]})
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
              placeholder="Cari aksara kanji, onyomi, kunyomi, atau arti Inggris..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_STEP);
              }}
              aria-label="Cari kanji"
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

        <div className="filter-chips-row" role="group" aria-label="Saring kanji">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'fav', label: 'Favorit' },
            { id: 'mastered', label: 'Dikuasai' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-chip ${filterMode === f.id ? 'is-active' : ''}`}
              onClick={() => {
                setFilterMode(f.id);
                setVisibleCount(PAGE_STEP);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="kotoba-results-meta">
        <span>
          Menampilkan <strong>{displayed.length}</strong> dari{' '}
          <strong>{filteredList.length}</strong> kanji di level {level}
        </span>
      </div>

      {displayed.length === 0 ? (
        <div className="tango-card" style={{ textAlign: 'center', padding: '2rem 1.25rem' }}>
          <p style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
            Tidak ada kanji yang sesuai dengan pencarian ini
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setQuery('');
              setFilterMode('all');
            }}
          >
            Tampilkan semua kanji {level}
          </button>
        </div>
      ) : (
        <>
          <div className="kanji-grid">
            {displayed.map((item) => (
              <KanjiDetailCard
                key={item.character}
                item={item}
                isFav={favSet.has(item.character)}
                isMastered={Boolean(progress.kanjiProgress?.[item.character]?.mastered)}
                onToggleFav={(char) => toggleFavorite('kanji', char)}
              />
            ))}
          </div>

          {visibleCount < filteredList.length && (
            <div style={{ textAlign: 'center', marginTop: '1.35rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
              >
                Tampilkan lebih banyak ({filteredList.length - visibleCount} kanji tersisa)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
