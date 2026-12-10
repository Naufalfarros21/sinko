/**
 * Penyaring makna umum Bahasa Indonesia untuk tampilan belajar & kuis.
 * Membatasi maksimal 3 makna paling umum (mengutamakan urutan pertama JIDict)
 * serta menyembunyikan makna sekunder yang arkais, slang, atau istilah teknis khusus.
 */

export const MAX_COMMON_MEANINGS = 3;

const RARE_OR_NICHE_SENSE_RE =
  /\b(komunis|berhaluan kiri|berhaluan kanan|kelompok politik|warna bulu kuda|ulat sutra|neko-bon|canis lupus|singkatan dari trumpet|tambang batu bara|perjudian|arkais|makna kuno|istilah kuno|sistem waktu kuno|sistem waktu lama|pra-modern|puisi klasik|mengalami kecelakaan|mengalami pengalaman buruk|meninggal dunia|berpulang|pileus|tutup jamur)\b/i;

const NICHE_TAG_RE =
  /\((?:arsitektur|biologi|botani|zoologi|anatomi|militer|hukum|linguistik|matematika|fisika|kimia|astronomi|geologi|buddhisme|shinto|fotografi|percetakan|bisbol|sumo|shogi|mahjong|slang|arsip|kuno|kiasan|secara figuratif|warna bulu[^)]*|dalam konteks arkais[^)]*|dialek[^)]*)\)/i;

const STRAY_ENGLISH_SYNONYM_RE =
  /^(?:crimson|scarlet|vermilion|vermillion|breakfast|novel|amber)$/i;

function splitGlossOutsideParens(text = '') {
  const parts = [];
  let depth = 0;
  let buffer = '';

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(' || ch === '（') depth += 1;
    else if ((ch === ')' || ch === '）') && depth > 0) depth -= 1;

    if (ch === ';' && depth === 0) {
      if (buffer.trim()) parts.push(buffer.trim());
      buffer = '';
    } else {
      buffer += ch;
    }
  }
  if (buffer.trim()) parts.push(buffer.trim());
  return parts;
}

export function selectCommonIndonesianMeanings(rawSenses = [], maxCount = MAX_COMMON_MEANINGS) {
  if (!Array.isArray(rawSenses) || rawSenses.length === 0) return [];

  const candidates = [];
  rawSenses.forEach((senseText, senseIdx) => {
    splitGlossOutsideParens(String(senseText)).forEach((part, partIdx) => {
      const cleaned = part.replace(/\s+/g, ' ').trim();
      if (cleaned) {
        candidates.push({ text: cleaned, senseIdx, partIdx });
      }
    });
  });

  if (candidates.length === 0) return [];

  const selected = [];
  const seen = new Set();

  for (const cand of candidates) {
    const norm = cand.text.toLowerCase();
    if (seen.has(norm)) continue;

    if (selected.length > 0) {
      if (STRAY_ENGLISH_SYNONYM_RE.test(cand.text)) continue;
      if (RARE_OR_NICHE_SENSE_RE.test(cand.text)) continue;
      if (NICHE_TAG_RE.test(cand.text)) continue;
      if (cand.senseIdx > 0 && /^mengalami$/i.test(cand.text) && selected.length >= 2) {
        continue;
      }
    }

    seen.add(norm);
    selected.push(cand.text);

    const hasLongSentence = selected.some((s) => s.length >= 50);
    const limit = hasLongSentence ? Math.min(2, maxCount) : maxCount;
    if (selected.length >= limit) break;
  }

  return selected.length > 0 ? selected : [candidates[0].text];
}
