import vocabN5 from './vocab/n5.json';
import vocabN4 from './vocab/n4.json';
import vocabN3 from './vocab/n3.json';

import kanjiN5 from './kanji/n5.json';
import kanjiN4 from './kanji/n4.json';
import kanjiN3 from './kanji/n3.json';

import grammarN5 from './grammar/n5.json';
import grammarN4 from './grammar/n4.json';
import grammarN3 from './grammar/n3.json';

export const VOCAB_BY_LEVEL = {
  N5: vocabN5,
  N4: vocabN4,
  N3: vocabN3,
};

export const KANJI_BY_LEVEL = {
  N5: kanjiN5,
  N4: kanjiN4,
  N3: kanjiN3,
};

export const GRAMMAR_BY_LEVEL = {
  N5: grammarN5,
  N4: grammarN4,
  N3: grammarN3,
};

export const ALL_VOCAB = [...vocabN5, ...vocabN4, ...vocabN3];
export const ALL_KANJI = [...kanjiN5, ...kanjiN4, ...kanjiN3];
export const ALL_GRAMMAR = [...grammarN5, ...grammarN4, ...grammarN3];

export const DATASET_COUNTS = {
  vocab: {
    N5: vocabN5.length,
    N4: vocabN4.length,
    N3: vocabN3.length,
    total: ALL_VOCAB.length,
  },
  kanji: {
    N5: kanjiN5.length,
    N4: kanjiN4.length,
    N3: kanjiN3.length,
    total: ALL_KANJI.length,
  },
  grammar: {
    N5: grammarN5.length,
    N4: grammarN4.length,
    N3: grammarN3.length,
    total: ALL_GRAMMAR.length,
  },
};

// Fast lookup maps
const vocabByIdMap = new Map();
const vocabBySurfaceMap = new Map();

ALL_VOCAB.forEach((entry) => {
  vocabByIdMap.set(entry.id, entry);
  if (!vocabBySurfaceMap.has(entry.word)) {
    vocabBySurfaceMap.set(entry.word, entry);
  }
});

export function getVocabById(id) {
  return vocabByIdMap.get(id) || null;
}

export function findVocabBySurface(wordSurface) {
  return vocabBySurfaceMap.get(wordSurface) || null;
}

export function getVocabList(level = 'N5') {
  if (level === 'ALL') return ALL_VOCAB;
  return VOCAB_BY_LEVEL[level] || VOCAB_BY_LEVEL.N5;
}

export function getKanjiList(level = 'N5') {
  if (level === 'ALL') return ALL_KANJI;
  return KANJI_BY_LEVEL[level] || KANJI_BY_LEVEL.N5;
}

export function getGrammarList(level = 'N5') {
  if (level === 'ALL') return ALL_GRAMMAR;
  return GRAMMAR_BY_LEVEL[level] || GRAMMAR_BY_LEVEL.N5;
}

/**
 * Mengecek apakah sebuah kata mengandung minimal satu aksara Kanji (CJK Unified Ideographs),
 * berguna untuk mode latihan "Baca Kanji" pada Kotoba.
 */
export function hasKanjiCharacter(text = '') {
  return /[\u4e00-\u9faf\u3400-\u4dbf々]/.test(text);
}
