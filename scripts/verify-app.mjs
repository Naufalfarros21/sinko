import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { HIRAGANA_LIST, KATAKANA_LIST, getKanaGrid } from '../src/data/kana.js';
import { checkKanaRomaji, checkVocabRomaji } from '../src/utils/romaji.js';
import {
  buildFillBlankQuestions,
  buildSentenceOrderQuestions,
} from '../src/features/bunpou/bunpouQuizUtils.js';
import {
  computeUpdatedStreak,
  getOffsetDateKey,
  getWeeklyScoreSeries,
  loadProgressState,
} from '../src/storage/progressStore.js';
import { PLANNED_FEATURES } from '../src/config/features.js';
import { selectCommonIndonesianMeanings } from '../src/utils/meaningFilter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function readJson(relPath) {
  const full = path.join(rootDir, relPath);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

console.log('1. Memeriksa integritas 9 file dataset OpenJLPT...');
const vocabN5 = readJson('src/data/vocab/n5.json');
const vocabN4 = readJson('src/data/vocab/n4.json');
const vocabN3 = readJson('src/data/vocab/n3.json');
assert.equal(vocabN5.length, 674, 'Vocab N5 harus 674 kata');
assert.equal(vocabN4.length, 630, 'Vocab N4 harus 630 kata');
assert.equal(vocabN3.length, 1659, 'Vocab N3 harus 1659 kata');

const kanjiN5 = readJson('src/data/kanji/n5.json');
const kanjiN4 = readJson('src/data/kanji/n4.json');
const kanjiN3 = readJson('src/data/kanji/n3.json');
assert.equal(kanjiN5.length, 84, 'Kanji N5 harus 84');
assert.equal(kanjiN4.length, 169, 'Kanji N4 harus 169');
assert.equal(kanjiN3.length, 387, 'Kanji N3 harus 387');

const grammarN5 = readJson('src/data/grammar/n5.json');
const grammarN4 = readJson('src/data/grammar/n4.json');
const grammarN3 = readJson('src/data/grammar/n3.json');
assert.equal(grammarN5.length, 81, 'Grammar N5 harus 81');
assert.equal(grammarN4.length, 98, 'Grammar N4 harus 98');
assert.equal(grammarN3.length, 101, 'Grammar N3 harus 101');

console.log('2. Memeriksa data 46 Hiragana & 46 Katakana...');
assert.equal(HIRAGANA_LIST.length, 46, 'Hiragana harus 46 huruf');
assert.equal(KATAKANA_LIST.length, 46, 'Katakana harus 46 huruf');
const hiraGridCount = getKanaGrid('hiragana')
  .flatMap((r) => r.cells)
  .filter(Boolean).length;
const kataGridCount = getKanaGrid('katakana')
  .flatMap((r) => r.cells)
  .filter(Boolean).length;
assert.equal(hiraGridCount, 46);
assert.equal(kataGridCount, 46);

console.log('3. Memeriksa mesin Romaji & toleransi kesalahan ketik kecil...');
const shiItem = HIRAGANA_LIST.find((k) => k.baseId === 'shi');
assert.equal(checkKanaRomaji('shi', shiItem).isCorrect, true);
assert.equal(checkKanaRomaji('si', shiItem).isCorrect, true);
assert.equal(checkKanaRomaji('chi', shiItem).isCorrect, false);

assert.deepEqual(
  {
    ok: checkVocabRomaji('syasin', 'shashin').isCorrect,
    near: checkVocabRomaji('syasin', 'shashin').isNearMatch,
  },
  { ok: true, near: false },
  'Variasi Kunrei syasin == shashin harus diterima penuh'
);
assert.deepEqual(
  {
    ok: checkVocabRomaji('gakuse', 'gakusei').isCorrect,
    near: checkVocabRomaji('gakuse', 'gakusei').isNearMatch,
  },
  { ok: true, near: true },
  'Selisih vokal panjang kecil gakuse -> gakusei harus diterima sebagai near match'
);
assert.equal(
  checkVocabRomaji('tabaru', 'taberu').isCorrect,
  true,
  'Salah ketik 1 huruf pada kata >= 5 karakter harus ditoleransi'
);
assert.equal(
  checkVocabRomaji('nomu', 'taberu').isCorrect,
  false,
  'Jawaban salah tidak boleh lolos'
);

console.log('4. Memeriksa generator soal Bunpou (Isi titik-titik & Susun kalimat) N5-N3...');
for (const [lvl, list] of [
  ['N5', grammarN5],
  ['N4', grammarN4],
  ['N3', grammarN3],
]) {
  const fillQs = buildFillBlankQuestions(list, 10);
  assert.equal(fillQs.length, 10, `Bunpou fill ${lvl} harus menghasilkan 10 soal`);
  for (const q of fillQs) {
    assert.equal(q.before + q.answerText + q.after, q.example.ja);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4, `Pilihan ganda Bunpou ${lvl} harus unik`);
    assert.ok(q.options.includes(q.answerText));
  }

  const orderQs = buildSentenceOrderQuestions(list, 10);
  assert.equal(orderQs.length, 10, `Bunpou order ${lvl} harus menghasilkan 10 soal`);
  for (const q of orderQs) {
    assert.ok(q.scrambledTiles.length >= 3 && q.scrambledTiles.length <= 6);
    assert.equal(q.orderedChunks.join(''), q.targetBody);
  }
}

console.log('5. Memeriksa penyimpanan berversi sinko-v3 & migrasi tanpa menghapus data lama...');
const mockStore = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (mockStore.has(k) ? mockStore.get(k) : null),
    setItem: (k, v) => mockStore.set(k, String(v)),
  },
};
mockStore.set(
  'sinko-v2',
  JSON.stringify({
    streak: 4,
    masteredWords: ['ada066edfd'],
    wrongWords: [{ id: 'ebec658463', level: 'N5', count: 2 }],
    favorites: ['ada066edfd'],
  })
);
const migrated = loadProgressState();
assert.equal(migrated.schemaVersion, 3);
assert.equal(migrated.migratedFrom, 'sinko-v2');
assert.equal(migrated.streak.current, 4);
assert.equal(migrated.vocabProgress['ada066edfd'].mastered, true);
assert.equal(migrated.vocabProgress['ebec658463'].needsReview, true);
assert.ok(mockStore.has('sinko-v2'), 'Data versi lama sinko-v2 tidak boleh dihapus');
assert.ok(mockStore.has('sinko-v3'), 'Data baru harus tersimpan di sinko-v3');

const yesterday = getOffsetDateKey(-1);
const nextStreak = computeUpdatedStreak({ current: 4, longest: 4, lastActiveDate: yesterday });
assert.equal(nextStreak.current, 5);
assert.equal(getWeeklyScoreSeries({}).length, 7);

console.log('6. Memeriksa hasil build situs statis dist/ (kesiapan GitHub Pages)...');
const distHtmlPath = path.join(rootDir, 'dist', 'index.html');
assert.ok(fs.existsSync(distHtmlPath), 'dist/index.html harus tersedia');
const distHtml = fs.readFileSync(distHtmlPath, 'utf8');
assert.ok(distHtml.includes('lang="id"'), 'index.html harus memakai lang="id"');
assert.ok(distHtml.includes('SinKo — Sinau Kotoba'), 'Judul halaman harus benar');
assert.ok(distHtml.includes('/sinko/assets/'), 'Path aset harus memakai base /sinko/assets/ untuk GitHub Pages');

console.log('7. Memeriksa token visual washi hangat, aksen merah utama & motif Jepang...');
const tokensCss = fs.readFileSync(path.join(rootDir, 'src', 'styles', 'tokens.css'), 'utf8');
assert.ok(tokensCss.includes('#FAF6F0'), 'Latar washi hangat #FAF6F0 harus diterapkan');
assert.ok(tokensCss.includes('#C81E2B'), 'Aksen merah Jepang #C81E2B harus diterapkan');
assert.ok(tokensCss.includes('#122342'), 'Biru gelap #122342 untuk tombol utama & teks harus dipertahankan');
const motifFile = fs.readFileSync(path.join(rootDir, 'src', 'components', 'JapaneseTopMotif.jsx'), 'utf8');
assert.ok(motifFile.includes('jp-hinomaru-circle') && motifFile.includes('言葉'), 'Motif lingkaran merah & aksara Jepang besar harus tersedia');
const headerFile = fs.readFileSync(path.join(rootDir, 'src', 'components', 'Header.jsx'), 'utf8');
const globalCss = fs.readFileSync(path.join(rootDir, 'src', 'styles', 'global.css'), 'utf8');
assert.ok(headerFile.includes('site-header-pill') && headerFile.includes('Sinau Kotoba'), 'Header harus memakai struktur floating pill dengan logo & tagline utuh');
assert.ok(globalCss.includes('backdrop-filter: blur') && globalCss.includes('border-radius: 9999px'), 'Floating pill harus memiliki sudut kapsul penuh & efek blur halus');

console.log('8. Memeriksa overlay terjemahan Bahasa Indonesia Kotoba N5 (JIDict)...');
const meaningsIdN5 = readJson('src/data/meanings-id/n5.json');
assert.ok(meaningsIdN5._meta && meaningsIdN5._meta.license === 'CC BY-NC 4.0', 'Metadata atribusi & lisensi JIDict harus tercantum di dalam n5.json');
const n5IdSet = new Set(vocabN5.map((v) => v.id));
const overlayKeys = Object.keys(meaningsIdN5).filter((k) => !k.startsWith('_'));
assert.equal(overlayKeys.length, 640, 'Overlay N5 harus memuat 640 kata tercakup JIDict');
for (const k of overlayKeys) {
  assert.ok(n5IdSet.has(k), `Kunci overlay ${k} harus merupakan ID stabil kata N5 OpenJLPT`);
  assert.equal(meaningsIdN5[k].source, 'jidict');
  assert.ok(Array.isArray(meaningsIdN5[k].meanings_id) && meaningsIdN5[k].meanings_id.length > 0);
  const common = selectCommonIndonesianMeanings(meaningsIdN5[k].meanings_id);
  assert.ok(common.length >= 1 && common.length <= 3, `Tampilan makna umum ${k} harus 1..3 makna`);
}
const auCommon = selectCommonIndonesianMeanings(meaningsIdN5['ada066edfd'].meanings_id).join('; ');
const aoCommon = selectCommonIndonesianMeanings(meaningsIdN5['ebec658463'].meanings_id).join('; ');
const akaCommon = selectCommonIndonesianMeanings(meaningsIdN5['2dacb910b2'].meanings_id).join('; ');
assert.ok(auCommon.includes('bertemu') && !auCommon.includes('kecelakaan'), '会う hanya boleh menampilkan makna umum');
assert.ok(aoCommon.includes('biru') && !aoCommon.includes('bulu kuda'), '青 tidak boleh menampilkan warna bulu kuda');
assert.ok(akaCommon.includes('merah') && !akaCommon.toLowerCase().includes('komunis'), '赤 tidak boleh menampilkan komunis');

const distAssetsDir = path.join(rootDir, 'dist', 'assets');
const builtCssFile = fs.readdirSync(distAssetsDir).find((f) => f.endsWith('.css'));
const builtCss = fs.readFileSync(path.join(distAssetsDir, builtCssFile), 'utf8');
assert.ok(
  builtCss.includes('.text-input.kotoba-search-input{padding-left:2.5rem'),
  'CSS terkompilasi harus menerapkan padding-left 2.5rem pada .text-input.kotoba-search-input'
);

// Pastikan preferensi bahasa default adalah Indonesia ('id'), termasuk untuk data sinko-v3 lama
assert.equal(migrated.preferences.meaningLocale, 'id', 'Bahasa arti default harus Indonesia (id)');
const idRoadmapItem = PLANNED_FEATURES.find((f) => f.id === 'id-translation');
assert.ok(idRoadmapItem?.isPartiallyCompleted, 'Coming Soon harus menandai terjemahan N5 selesai');

console.log('SEMUA PENGUJIAN LULUS 100% TANPA ERROR!');
