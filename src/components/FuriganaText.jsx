import React from 'react';

/**
 * Mengubah notasi furigana OpenJLPT seperti `もうスミスさんに{会|あ}われましたね。`
 * menjadi elemen HTML <ruby>会<rt>あ</rt></ruby> yang rapi dan mudah dibaca.
 */
export default function FuriganaText({ text, fallbackText = '', showFurigana = true, className = '' }) {
  const source = text || fallbackText || '';
  if (!source) return null;

  const pattern = /\{([^{}|]+)\|([^{}|]+)\}/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(source)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        type: 'plain',
        value: source.slice(lastIndex, match.index),
      });
    }
    parts.push({
      type: 'ruby',
      kanji: match[1],
      reading: match[2],
    });
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < source.length) {
    parts.push({
      type: 'plain',
      value: source.slice(lastIndex),
    });
  }

  return (
    <span lang="ja" className={`jp ${className}`.trim()}>
      {parts.map((part, idx) => {
        if (part.type === 'ruby') {
          if (!showFurigana) {
            return <React.Fragment key={idx}>{part.kanji}</React.Fragment>;
          }
          return (
            <ruby key={idx}>
              {part.kanji}
              <rt>{part.reading}</rt>
            </ruby>
          );
        }
        return <React.Fragment key={idx}>{part.value}</React.Fragment>;
      })}
    </span>
  );
}
