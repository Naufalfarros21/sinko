import { pickDistractors, shuffleArray } from '../../utils/quizHelpers.js';

/**
 * Membersihkan penanda pola tata bahasa OpenJLPT seperti `〜に（time）` -> `に`
 * atau `あげる / くれる / もらう` -> `['あげる', 'くれる', 'もらう']`.
 */
export function extractPatternStems(rawPattern = '') {
  const withoutNotes = rawPattern
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .trim();

  const rawParts = withoutNotes
    .split(/[/／・]/)
    .map((p) => p.replace(/[〜~\s]/g, '').trim())
    .filter(Boolean);

  const candidates = new Set();

  rawParts.forEach((stem) => {
    candidates.add(stem);

    // Variasi konjugasi sopan/lampau umum agar cocok dengan kalimat contoh nyata
    if (stem.endsWith('る') && stem.length >= 2) {
      const base = stem.slice(0, -1);
      candidates.add(`${base}ます`);
      candidates.add(`${base}ました`);
      candidates.add(`${base}た`);
      candidates.add(`${base}て`);
      candidates.add(`${base}ない`);
      candidates.add(`${base}ません`);
      candidates.add(`${base}よう`);
    }
    if (stem.startsWith('て') && stem.length >= 3) {
      const afterTe = stem.slice(1);
      candidates.add(`で${afterTe}`);
      candidates.add(`って${afterTe}`);
      if (afterTe.endsWith('る')) {
        const b = afterTe.slice(0, -1);
        candidates.add(`て${b}ます`);
        candidates.add(`て${b}ました`);
        candidates.add(`て${b}た`);
        candidates.add(`で${b}ました`);
        candidates.add(`で${b}た`);
        candidates.add(`って${b}ました`);
        candidates.add(`って${b}た`);
      }
    }
    if (stem.endsWith('だ')) {
      const base = stem.slice(0, -1);
      candidates.add(`${base}です`);
      candidates.add(`${base}でした`);
      candidates.add(`${base}だった`);
    }
    if (stem.endsWith('ない')) {
      const base = stem.slice(0, -2);
      candidates.add(`${base}ません`);
      candidates.add(`${base}なかった`);
    }
    if (stem.endsWith('ではない')) {
      const base = stem.slice(0, -4);
      candidates.add(`${base}ではありません`);
      candidates.add(`${base}じゃない`);
    }
    if (stem.endsWith('がない')) {
      const base = stem.slice(0, -3);
      candidates.add(`${base}がありません`);
    }
    if (stem.endsWith('う') && stem.length >= 2) {
      const base = stem.slice(0, -1);
      candidates.add(`${base}います`);
      candidates.add(`${base}いました`);
      candidates.add(`${base}った`);
    }
    if (stem.endsWith('く') && stem.length >= 2) {
      const base = stem.slice(0, -1);
      candidates.add(`${base}きます`);
      candidates.add(`${base}きました`);
      candidates.add(`${base}いた`);
    }
    if (stem.endsWith('む') && stem.length >= 2) {
      const base = stem.slice(0, -1);
      candidates.add(`${base}みます`);
      candidates.add(`${base}みました`);
      candidates.add(`${base}んだ`);
    }
    if (stem.endsWith('す') && stem.length >= 2) {
      const base = stem.slice(0, -1);
      candidates.add(`${base}します`);
      candidates.add(`${base}しました`);
      candidates.add(`${base}した`);
    }
  });

  // Urutkan dari yang terpanjang supaya pencocokan substring mengambil bentuk paling lengkap lebih dulu
  return Array.from(candidates).sort((a, b) => b.length - a.length);
}

export function getDisplayPatternStem(rawPattern = '') {
  const withoutNotes = rawPattern
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .split(/[/／・]/)[0]
    .replace(/[〜~\s]/g, '')
    .trim();
  return withoutNotes || rawPattern;
}

/**
 * Membangun 10 soal "Isi titik-titik" dari daftar grammar level terpilih.
 */
export function buildFillBlankQuestions(grammarList, count = 10) {
  const validCandidates = [];

  grammarList.forEach((g) => {
    const stems = extractPatternStems(g.pattern);
    const examples = Array.isArray(g.examples) ? g.examples : [];

    for (const ex of examples) {
      const matchedStem = stems.find((st) => st.length >= 1 && ex.ja.includes(st));
      if (matchedStem) {
        const idx = ex.ja.indexOf(matchedStem);
        const before = ex.ja.slice(0, idx);
        const after = ex.ja.slice(idx + matchedStem.length);
        validCandidates.push({
          grammar: g,
          example: ex,
          before,
          after,
          answerText: matchedStem,
        });
        break; // cukup 1 contoh terbaik per poin grammar agar soal beragam
      }
    }
  });

  const chosen = shuffleArray(validCandidates).slice(0, count);

  const distractorPool = grammarList.map((g) => ({
    id: g.id,
    stem: getDisplayPatternStem(g.pattern),
  }));

  return chosen.map((q) => {
    // Pilih pengecoh dengan panjang/kategori sebanding bila memungkinkan & pastikan unik secara teks!
    const isShortParticle = q.answerText.length <= 2;
    const preferredPool = distractorPool.filter((d) =>
      isShortParticle ? d.stem.length <= 3 : d.stem.length >= 2
    );
    const sourcePool = preferredPool.length >= 6 ? preferredPool : distractorPool;

    const distractors = pickDistractors(
      sourcePool,
      { stem: q.answerText },
      3,
      (x) => x.stem
    );

    const options = shuffleArray([
      q.answerText,
      ...distractors.map((d) => d.stem),
    ]);

    return {
      ...q,
      options,
    };
  });
}

/**
 * Memecah kalimat bahasa Jepang menjadi 4-6 keping frasa (bunsetsu) alami
 * untuk latihan "Susun kalimat".
 */
export function splitSentenceIntoChunks(rawJa = '') {
  let body = rawJa.trim();
  let endPunct = '';
  if (/[。？?！!]$/.test(body)) {
    endPunct = body.slice(-1);
    body = body.slice(0, -1);
  }

  // Titik potong alami: setelah tanda koma, atau setelah partikel umum sebelum kata berikutnya
  const rawTokens = [];
  let buffer = '';

  const isKanjiOrKatakanaOrNum = (ch) =>
    /[\u4e00-\u9faf\u30a0-\u30ff0-9０-９]/.test(ch);

  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    const nextCh = body[i + 1] || '';
    buffer += ch;

    if (ch === '、' || ch === '。') {
      rawTokens.push(buffer);
      buffer = '';
      continue;
    }

    // Potong setelah partikel bila buffer sudah >= 2 karakter & huruf berikutnya memulai kata baru
    if (
      buffer.length >= 2 &&
      /[はがをにでへとものやもか]/.test(ch) &&
      nextCh &&
      isKanjiOrKatakanaOrNum(nextCh)
    ) {
      rawTokens.push(buffer);
      buffer = '';
    }
  }
  if (buffer) rawTokens.push(buffer);

  // Jika hasil potongan masih terlalu sedikit (< 4), pecah segmen terpanjang menjadi dua bagian seimbang
  let chunks = [...rawTokens];
  while (chunks.length < 4) {
    let longestIdx = -1;
    let longestLen = 0;
    chunks.forEach((c, idx) => {
      if (c.length > longestLen) {
        longestLen = c.length;
        longestIdx = idx;
      }
    });
    if (longestIdx === -1 || longestLen < 4) break;
    const target = chunks[longestIdx];
    const mid = Math.ceil(target.length / 2);
    chunks.splice(longestIdx, 1, target.slice(0, mid), target.slice(mid));
  }

  // Jika hasil potongan terlalu banyak (> 6), gabungkan dua segmen bersebelahan terpendek
  while (chunks.length > 6) {
    let bestPairIdx = 0;
    let minCombined = Infinity;
    for (let i = 0; i < chunks.length - 1; i += 1) {
      const combinedLen = chunks[i].length + chunks[i + 1].length;
      if (combinedLen < minCombined) {
        minCombined = combinedLen;
        bestPairIdx = i;
      }
    }
    chunks.splice(bestPairIdx, 2, chunks[bestPairIdx] + chunks[bestPairIdx + 1]);
  }

  return {
    chunks,
    targetBody: body,
    endPunct: endPunct || '。',
  };
}

/**
 * Membangun 10 soal "Susun kalimat" dari kalimat contoh grammar level terpilih.
 */
export function buildSentenceOrderQuestions(grammarList, count = 10) {
  const candidates = [];

  grammarList.forEach((g) => {
    const examples = Array.isArray(g.examples) ? g.examples : [];
    // Utamakan kalimat tunggal (tanpa dua kalimat terpisah) dengan panjang nyaman 8..38 karakter
    const suitable =
      examples.find((ex) => {
        const trimmed = ex.ja.trim();
        const innerPeriod = trimmed.slice(0, -1).includes('。');
        return !innerPeriod && trimmed.length >= 8 && trimmed.length <= 38;
      }) || examples[0];

    if (suitable) {
      const split = splitSentenceIntoChunks(suitable.ja);
      if (split.chunks.length >= 3) {
        // Pastikan urutan acak tidak kebetulan persis sama dengan urutan asli
        let tiles = split.chunks.map((text, idx) => ({ id: `t-${idx}`, text }));
        for (let attempt = 0; attempt < 5; attempt += 1) {
          tiles = shuffleArray(tiles);
          if (tiles.map((t) => t.text).join('') !== split.targetBody) break;
        }

        candidates.push({
          grammar: g,
          example: suitable,
          targetBody: split.targetBody,
          endPunct: split.endPunct,
          orderedChunks: split.chunks,
          scrambledTiles: tiles,
        });
      }
    }
  });

  return shuffleArray(candidates).slice(0, count);
}
