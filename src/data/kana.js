/**
 * Data statis 46 huruf dasar Hiragana & 46 huruf dasar Katakana (Gojuon).
 * Setiap entri menyimpan posisi baris & kolom vokal (0=a, 1=i, 2=u, 3=e, 4=o)
 * serta variasi ejaan romaji yang sah (Hepburn & Kunrei-shiki).
 */

export const VOWEL_COLUMNS = ['a', 'i', 'u', 'e', 'o'];

export const KANA_ROWS = [
  { key: 'a', label: 'Vokal (a)' },
  { key: 'ka', label: 'Baris K' },
  { key: 'sa', label: 'Baris S' },
  { key: 'ta', label: 'Baris T' },
  { key: 'na', label: 'Baris N' },
  { key: 'ha', label: 'Baris H' },
  { key: 'ma', label: 'Baris M' },
  { key: 'ya', label: 'Baris Y' },
  { key: 'ra', label: 'Baris R' },
  { key: 'wa', label: 'Baris W' },
  { key: 'n', label: 'Akhiran N' },
];

const BASE_GOJUON = [
  // Vokal (5)
  { id: 'a', row: 'a', col: 0, hiragana: 'あ', katakana: 'ア', romaji: 'a', aliases: [] },
  { id: 'i', row: 'a', col: 1, hiragana: 'い', katakana: 'イ', romaji: 'i', aliases: [] },
  { id: 'u', row: 'a', col: 2, hiragana: 'う', katakana: 'ウ', romaji: 'u', aliases: [] },
  { id: 'e', row: 'a', col: 3, hiragana: 'え', katakana: 'エ', romaji: 'e', aliases: [] },
  { id: 'o', row: 'a', col: 4, hiragana: 'お', katakana: 'オ', romaji: 'o', aliases: [] },

  // Ka (5)
  { id: 'ka', row: 'ka', col: 0, hiragana: 'か', katakana: 'カ', romaji: 'ka', aliases: [] },
  { id: 'ki', row: 'ka', col: 1, hiragana: 'き', katakana: 'キ', romaji: 'ki', aliases: [] },
  { id: 'ku', row: 'ka', col: 2, hiragana: 'く', katakana: 'ク', romaji: 'ku', aliases: [] },
  { id: 'ke', row: 'ka', col: 3, hiragana: 'け', katakana: 'ケ', romaji: 'ke', aliases: [] },
  { id: 'ko', row: 'ka', col: 4, hiragana: 'こ', katakana: 'コ', romaji: 'ko', aliases: [] },

  // Sa (5)
  { id: 'sa', row: 'sa', col: 0, hiragana: 'さ', katakana: 'サ', romaji: 'sa', aliases: [] },
  { id: 'shi', row: 'sa', col: 1, hiragana: 'し', katakana: 'シ', romaji: 'shi', aliases: ['si'] },
  { id: 'su', row: 'sa', col: 2, hiragana: 'す', katakana: 'ス', romaji: 'su', aliases: [] },
  { id: 'se', row: 'sa', col: 3, hiragana: 'せ', katakana: 'セ', romaji: 'se', aliases: [] },
  { id: 'so', row: 'sa', col: 4, hiragana: 'そ', katakana: 'ソ', romaji: 'so', aliases: [] },

  // Ta (5)
  { id: 'ta', row: 'ta', col: 0, hiragana: 'た', katakana: 'タ', romaji: 'ta', aliases: [] },
  { id: 'chi', row: 'ta', col: 1, hiragana: 'ち', katakana: 'チ', romaji: 'chi', aliases: ['ti'] },
  { id: 'tsu', row: 'ta', col: 2, hiragana: 'つ', katakana: 'ツ', romaji: 'tsu', aliases: ['tu'] },
  { id: 'te', row: 'ta', col: 3, hiragana: 'て', katakana: 'テ', romaji: 'te', aliases: [] },
  { id: 'to', row: 'ta', col: 4, hiragana: 'と', katakana: 'ト', romaji: 'to', aliases: [] },

  // Na (5)
  { id: 'na', row: 'na', col: 0, hiragana: 'な', katakana: 'ナ', romaji: 'na', aliases: [] },
  { id: 'ni', row: 'na', col: 1, hiragana: 'に', katakana: 'ニ', romaji: 'ni', aliases: [] },
  { id: 'nu', row: 'na', col: 2, hiragana: 'ぬ', katakana: 'ヌ', romaji: 'nu', aliases: [] },
  { id: 'ne', row: 'na', col: 3, hiragana: 'ね', katakana: 'ネ', romaji: 'ne', aliases: [] },
  { id: 'no', row: 'na', col: 4, hiragana: 'の', katakana: 'ノ', romaji: 'no', aliases: [] },

  // Ha (5)
  { id: 'ha', row: 'ha', col: 0, hiragana: 'は', katakana: 'ハ', romaji: 'ha', aliases: [] },
  { id: 'hi', row: 'ha', col: 1, hiragana: 'ひ', katakana: 'ヒ', romaji: 'hi', aliases: [] },
  { id: 'fu', row: 'ha', col: 2, hiragana: 'ふ', katakana: 'フ', romaji: 'fu', aliases: ['hu'] },
  { id: 'he', row: 'ha', col: 3, hiragana: 'へ', katakana: 'ヘ', romaji: 'he', aliases: [] },
  { id: 'ho', row: 'ha', col: 4, hiragana: 'ほ', katakana: 'ホ', romaji: 'ho', aliases: [] },

  // Ma (5)
  { id: 'ma', row: 'ma', col: 0, hiragana: 'ま', katakana: 'マ', romaji: 'ma', aliases: [] },
  { id: 'mi', row: 'ma', col: 1, hiragana: 'み', katakana: 'ミ', romaji: 'mi', aliases: [] },
  { id: 'mu', row: 'ma', col: 2, hiragana: 'む', katakana: 'ム', romaji: 'mu', aliases: [] },
  { id: 'me', row: 'ma', col: 3, hiragana: 'め', katakana: 'メ', romaji: 'me', aliases: [] },
  { id: 'mo', row: 'ma', col: 4, hiragana: 'も', katakana: 'モ', romaji: 'mo', aliases: [] },

  // Ya (3)
  { id: 'ya', row: 'ya', col: 0, hiragana: 'や', katakana: 'ヤ', romaji: 'ya', aliases: [] },
  { id: 'yu', row: 'ya', col: 2, hiragana: 'ゆ', katakana: 'ユ', romaji: 'yu', aliases: [] },
  { id: 'yo', row: 'ya', col: 4, hiragana: 'よ', katakana: 'ヨ', romaji: 'yo', aliases: [] },

  // Ra (5)
  { id: 'ra', row: 'ra', col: 0, hiragana: 'ら', katakana: 'ラ', romaji: 'ra', aliases: [] },
  { id: 'ri', row: 'ra', col: 1, hiragana: 'り', katakana: 'リ', romaji: 'ri', aliases: [] },
  { id: 'ru', row: 'ra', col: 2, hiragana: 'る', katakana: 'ル', romaji: 'ru', aliases: [] },
  { id: 're', row: 'ra', col: 3, hiragana: 'れ', katakana: 'レ', romaji: 're', aliases: [] },
  { id: 'ro', row: 'ra', col: 4, hiragana: 'ろ', katakana: 'ロ', romaji: 'ro', aliases: [] },

  // Wa (2)
  { id: 'wa', row: 'wa', col: 0, hiragana: 'わ', katakana: 'ワ', romaji: 'wa', aliases: [] },
  { id: 'wo', row: 'wa', col: 4, hiragana: 'を', katakana: 'ヲ', romaji: 'wo', aliases: ['o'] },

  // N (1)
  { id: 'n', row: 'n', col: 0, hiragana: 'ん', katakana: 'ン', romaji: 'n', aliases: ['nn'] },
];

export const HIRAGANA_LIST = BASE_GOJUON.map((item) => ({
  id: `hira-${item.id}`,
  baseId: item.id,
  script: 'hiragana',
  scriptLabel: 'Hiragana',
  char: item.hiragana,
  pairChar: item.katakana,
  romaji: item.romaji,
  aliases: item.aliases,
  row: item.row,
  col: item.col,
}));

export const KATAKANA_LIST = BASE_GOJUON.map((item) => ({
  id: `kata-${item.id}`,
  baseId: item.id,
  script: 'katakana',
  scriptLabel: 'Katakana',
  char: item.katakana,
  pairChar: item.hiragana,
  romaji: item.romaji,
  aliases: item.aliases,
  row: item.row,
  col: item.col,
}));

export const ALL_KANA_LIST = [...HIRAGANA_LIST, ...KATAKANA_LIST];

export function getKanaGrid(script = 'hiragana') {
  const source = script === 'katakana' ? KATAKANA_LIST : HIRAGANA_LIST;
  return KANA_ROWS.map((rowMeta) => {
    const cells = [null, null, null, null, null];
    source
      .filter((k) => k.row === rowMeta.key)
      .forEach((k) => {
        cells[k.col] = k;
      });
    return {
      ...rowMeta,
      cells,
    };
  });
}
