/**
 * Fungsi murni pengacakan soal & pemilihan pengecoh kuis (bebas ketergantungan UI/CSS).
 */

export function shuffleArray(list = []) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickDistractors(pool, correctItem, count, keyExtractor = (x) => x) {
  const correctKey = keyExtractor(correctItem);
  const candidates = [];
  const seenKeys = new Set([correctKey]);

  const shuffled = shuffleArray(pool);
  for (const item of shuffled) {
    const k = keyExtractor(item);
    if (k && !seenKeys.has(k)) {
      seenKeys.add(k);
      candidates.push(item);
      if (candidates.length >= count) break;
    }
  }
  return candidates;
}
