import React, { useState } from 'react';
import { findVocabBySurface } from '../../data/dataset';
import { getMeaningsList, getPrimaryMeaning } from '../../config/features';

/**
 * Kotak aksara Kanji bergaris bantu 4-kuadran (Genko-yoshi).
 * Dipisahkan sebagai sub-komponen mandiri supaya fitur "Latihan tulis kanji"
 * pada versi berikutnya dapat menyisipkan kanvas urutan goresan langsung di sini.
 */
export function KanjiSpecimenBox({ character, strokes, grade }) {
  return (
    <div>
      <div className="kanji-specimen-square">
        <span className="kanji-specimen-char" lang="ja">
          {character}
        </span>
      </div>
      <div className="kanji-meta-chips">
        <span className="kanji-stroke-tag">{strokes} goresan</span>
        {grade ? <span className="kanji-stroke-tag">• Kelas {grade}</span> : null}
      </div>
    </div>
  );
}

export default function KanjiDetailCard({ item, isFav, isMastered, onToggleFav }) {
  const [showAllWords, setShowAllWords] = useState(false);

  const onyomiList = Array.isArray(item.onyomi) ? item.onyomi : [];
  const kunyomiList = Array.isArray(item.kunyomi) ? item.kunyomi : [];
  const words = Array.isArray(item.words) ? item.words : [];
  const displayedWords = showAllWords ? words : words.slice(0, 4);

  return (
    <article className={`kanji-card ${isMastered ? 'is-mastered' : ''}`}>
      <div className="kanji-card-top">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
          <span className="tango-punch" aria-hidden="true" />
          <span className="level-tag">{item.level}</span>
          {isMastered && (
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--take-green)',
              }}
            >
              ✓ Dikuasai
            </span>
          )}
        </div>

        <button
          type="button"
          className={`icon-chip-btn ${isFav ? 'is-fav' : ''}`}
          onClick={() => onToggleFav(item.character)}
          aria-pressed={isFav}
        >
          {isFav ? '★ Favorit' : '☆ Favorit'}
        </button>
      </div>

      <div className="kanji-card-body">
        <KanjiSpecimenBox
          character={item.character}
          strokes={item.strokes}
          grade={item.grade}
        />

        <div>
          <p className="kanji-meanings">{getMeaningsList(item).join(', ')}</p>

          <div className="kanji-reading-row">
            <span className="kanji-reading-tag">Onyomi</span>
            <span className="kanji-reading-val" lang="ja">
              {onyomiList.length > 0 ? onyomiList.join('、') : '—'}
            </span>
          </div>

          <div className="kanji-reading-row">
            <span className="kanji-reading-tag">Kunyomi</span>
            <span className="kanji-reading-val" lang="ja">
              {kunyomiList.length > 0 ? kunyomiList.join('、') : '—'}
            </span>
          </div>
        </div>
      </div>

      {words.length > 0 && (
        <div className="kanji-words-section">
          <p className="kanji-words-label">Contoh kata ({words.length}):</p>
          <div className="kanji-words-chips">
            {displayedWords.map((surface) => {
              const matchedVocab = findVocabBySurface(surface);
              return (
                <span key={surface} className="kanji-word-pill">
                  <span className="kanji-word-surface" lang="ja">
                    {surface}
                  </span>
                  {matchedVocab && (
                    <span className="kanji-word-gloss">
                      ({matchedVocab.reading} — {getPrimaryMeaning(matchedVocab)})
                    </span>
                  )}
                </span>
              );
            })}
          </div>

          {words.length > 4 && (
            <button
              type="button"
              className="vocab-more-btn"
              style={{ marginTop: '0.45rem' }}
              onClick={() => setShowAllWords((v) => !v)}
            >
              {showAllWords
                ? 'Ringkas contoh kata'
                : `Tampilkan ${words.length - 4} contoh kata lainnya`}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
