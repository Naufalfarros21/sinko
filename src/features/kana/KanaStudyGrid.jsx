import React, { useState } from 'react';
import { VOWEL_COLUMNS, getKanaGrid, HIRAGANA_LIST, KATAKANA_LIST } from '../../data/kana';
import { useProgress } from '../../context/ProgressContext';

export default function KanaStudyGrid({ script, onChangeScript, onStartPractice }) {
  const { progress } = useProgress();
  const [showPair, setShowPair] = useState(false);
  const currentList = script === 'katakana' ? KATAKANA_LIST : HIRAGANA_LIST;
  const [selectedKana, setSelectedKana] = useState(currentList[0]);

  const rows = getKanaGrid(script);

  const handleScriptSwitch = (nextScript) => {
    onChangeScript(nextScript);
    const nextList = nextScript === 'katakana' ? KATAKANA_LIST : HIRAGANA_LIST;
    const match = nextList.find((k) => k.baseId === selectedKana?.baseId) || nextList[0];
    setSelectedKana(match);
  };

  const activeItem =
    currentList.find((k) => k.baseId === selectedKana?.baseId) || currentList[0];
  const itemStats = progress.kanaProgress?.[activeItem.id];

  return (
    <div>
      <div className="kana-toolbar">
        <div className="segmented-bar" role="tablist" aria-label="Pilih aksara Kana">
          <button
            type="button"
            role="tab"
            aria-selected={script === 'hiragana'}
            className={`seg-btn ${script === 'hiragana' ? 'is-active' : ''}`}
            onClick={() => handleScriptSwitch('hiragana')}
          >
            Hiragana (46)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={script === 'katakana'}
            className={`seg-btn ${script === 'katakana' ? 'is-active' : ''}`}
            onClick={() => handleScriptSwitch('katakana')}
          >
            Katakana (46)
          </button>
        </div>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            fontSize: '0.86rem',
            color: 'var(--sumi-slate)',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={showPair}
            onChange={(e) => setShowPair(e.target.checked)}
          />
          <span>Tampilkan pasangan {script === 'hiragana' ? 'Katakana' : 'Hiragana'}</span>
        </label>
      </div>

      <div className="kana-study-layout">
        <div className="gojuon-sheet" aria-label={`Tabel 46 huruf ${script}`}>
          <div className="gojuon-col-headers" aria-hidden="true">
            <span>Baris</span>
            {VOWEL_COLUMNS.map((v) => (
              <span key={v}>-{v}</span>
            ))}
          </div>

          {rows.map((row) => (
            <div key={row.key} className="gojuon-row">
              <div className="gojuon-row-label">{row.label}</div>
              {row.cells.map((cell, colIndex) => {
                if (!cell) {
                  return <div key={colIndex} className="kana-cell-empty" aria-hidden="true" />;
                }
                const stats = progress.kanaProgress?.[cell.id];
                const isSelected = activeItem?.id === cell.id;
                return (
                  <button
                    key={cell.id}
                    type="button"
                    className={`kana-cell ${isSelected ? 'is-selected' : ''} ${
                      stats?.mastered ? 'is-mastered' : ''
                    }`}
                    onClick={() => setSelectedKana(cell)}
                    aria-label={`Huruf ${cell.scriptLabel} ${cell.romaji}`}
                  >
                    <span className="kana-cell-char" lang="ja">
                      {cell.char}
                    </span>
                    <span className="kana-cell-romaji">{cell.romaji}</span>
                    {showPair && (
                      <span className="kana-cell-pair" lang="ja">
                        {cell.pairChar}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <aside className="kana-inspector" aria-label="Detail huruf terpilih">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--sumi-slate)' }}>
              Kartu huruf {activeItem.scriptLabel}
            </span>
            <span className="level-tag">{activeItem.romaji}</span>
          </div>

          <div className="kana-inspector-stage">
            <span className="kana-inspector-char" lang="ja">
              {activeItem.char}
            </span>
          </div>

          <div className="kana-inspector-row">
            <span className="kana-inspector-label">Bacaan Romaji</span>
            <strong>
              {activeItem.romaji}
              {activeItem.aliases?.length > 0 ? ` (${activeItem.aliases.join(', ')})` : ''}
            </strong>
          </div>

          <div className="kana-inspector-row">
            <span className="kana-inspector-label">
              Pasangan {activeItem.script === 'hiragana' ? 'Katakana' : 'Hiragana'}
            </span>
            <strong className="jp" lang="ja" style={{ fontSize: '1.1rem' }}>
              {activeItem.pairChar}
            </strong>
          </div>

          <div className="kana-inspector-row">
            <span className="kana-inspector-label">Riwayat latihan</span>
            <span className="tabular">
              {itemStats
                ? `${itemStats.totalCorrect} benar / ${itemStats.totalWrong} salah`
                : 'Belum diuji'}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '0.95rem' }}
            onClick={onStartPractice}
          >
            Latih huruf {activeItem.scriptLabel}
          </button>
        </aside>
      </div>
    </div>
  );
}
