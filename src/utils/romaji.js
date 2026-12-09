/**
 * Utilitas normalisasi Romaji & pemeriksaan jawaban toleran salah ketik kecil.
 * Mendukung Hepburn, Kunrei-shiki, dan variasi vokal panjang umum pembelajar Indonesia.
 */

const MACRON_MAP = {
  ā: 'aa',
  ī: 'ii',
  ū: 'uu',
  ē: 'ee',
  ō: 'ou',
  â: 'aa',
  î: 'ii',
  û: 'uu',
  ê: 'ee',
  ô: 'ou',
};

export function cleanRomaji(raw = '') {
  let str = String(raw).trim().toLowerCase();
  str = str.replace(/[āīūēōâîûêô]/g, (ch) => MACRON_MAP[ch] || ch);
  // Buang tanda baca non-huruf seperti spasi, tanda hubung, apostrof
  str = str.replace(/[\s\-'.~〜]/g, '');
  return str;
}

/**
 * Mengubah variasi Kunrei-shiki / Wapuro ke bentuk kanonik Hepburn sederhana
 * agar `si` == `shi`, `ti` == `chi`, `tu` == `tsu`, `hu` == `fu`, `zi` == `ji`,
 * `sya` == `sha`, `tya` == `cha`, `zya` == `ja`, `nn` == `n`, `oo` == `ou`.
 */
export function canonicalizeRomaji(raw = '') {
  let s = cleanRomaji(raw);
  s = s
    .replace(/sya/g, 'sha')
    .replace(/syu/g, 'shu')
    .replace(/syo/g, 'sho')
    .replace(/tya/g, 'cha')
    .replace(/tyu/g, 'chu')
    .replace(/tyo/g, 'cho')
    .replace(/zya/g, 'ja')
    .replace(/zyu/g, 'ju')
    .replace(/zyo/g, 'jo')
    .replace(/dya/g, 'ja')
    .replace(/dyu/g, 'ju')
    .replace(/dyo/g, 'jo')
    .replace(/tsu/g, 'tu') // samakan sementara agar tu & tsu identik
    .replace(/chi/g, 'ti')
    .replace(/shi/g, 'si')
    .replace(/fu/g, 'hu')
    .replace(/ji/g, 'zi')
    .replace(/tch/g, 'tt')
    .replace(/cch/g, 'tt')
    .replace(/oo/g, 'ou')
    .replace(/nn/g, 'n');
  // np / nb / nm dalam pengucapan Jepang sering ditulis mp / mb / mm
  s = s.replace(/m([bmp])/g, 'n$1');
  return s;
}

/**
 * Menghapus perpanjangan vokal untuk pengecekan toleransi vokal panjang
 * (contoh: `sensei` vs `sense`, `gakusei` vs `gakuse`, `koohii` vs `kohi`).
 */
function collapseLongVowels(s = '') {
  return s
    .replace(/ou/g, 'o')
    .replace(/oo/g, 'o')
    .replace(/uu/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/ii/g, 'i')
    .replace(/ee/g, 'e')
    .replace(/ei/g, 'e');
}

export function levenshteinDistance(a = '', b = '') {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

/**
 * Pemeriksaan jawaban Romaji untuk 1 huruf Kana (harus tepat pada suku kata, menerima alias sah).
 */
export function checkKanaRomaji(userInput, kanaItem) {
  const cleaned = cleanRomaji(userInput);
  if (!cleaned) return { isCorrect: false, exact: false };
  const validAnswers = [kanaItem.romaji, ...(kanaItem.aliases || [])].map(cleanRomaji);
  const isExact = validAnswers.includes(cleaned);
  return {
    isCorrect: isExact,
    exact: isExact,
    expected: kanaItem.romaji,
  };
}

/**
 * Pemeriksaan jawaban Romaji untuk Kotoba dengan toleransi kesalahan kecil:
 * - Tepat (termasuk variasi Hepburn/Kunrei seperti `syasin` vs `shashin`) => benar penuh
 * - Salah ketik kecil (jarak edit <= 1 pada kata >= 5 huruf, atau selisih vokal panjang pada kata >= 4 huruf)
 *   => tetap diterima sebagai benar dengan catatan ejaan baku!
 */
export function checkVocabRomaji(userInput, targetRomaji) {
  const userClean = cleanRomaji(userInput);
  const targetClean = cleanRomaji(targetRomaji);

  if (!userClean) {
    return { isCorrect: false, isNearMatch: false, expected: targetRomaji };
  }

  const userCanon = canonicalizeRomaji(userClean);
  const targetCanon = canonicalizeRomaji(targetClean);

  if (userClean === targetClean || userCanon === targetCanon) {
    return { isCorrect: true, isNearMatch: false, expected: targetRomaji };
  }

  // Toleransi vokal panjang (misal `kyo` vs `kyou`, `koohii` vs `kohi`) untuk kata >= 4 karakter target
  if (
    targetCanon.length >= 4 &&
    userCanon.length >= 3 &&
    collapseLongVowels(userCanon) === collapseLongVowels(targetCanon)
  ) {
    return { isCorrect: true, isNearMatch: true, expected: targetRomaji };
  }

  // Toleransi 1 huruf meleset pada kata yang cukup panjang (>= 5 huruf) agar tidak meloloskan kata pendek yang beda arti (`ka` vs `ki`)
  if (targetCanon.length >= 5 && userCanon.length >= 4) {
    const dist = levenshteinDistance(userCanon, targetCanon);
    if (dist <= 1) {
      return { isCorrect: true, isNearMatch: true, expected: targetRomaji };
    }
  }

  return { isCorrect: false, isNearMatch: false, expected: targetRomaji };
}
