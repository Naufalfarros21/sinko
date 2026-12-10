/**
 * Skrip pembangun overlay terjemahan Bahasa Indonesia (tanpa terjemahan mesin / tanpa API).
 *
 * Catatan hasil pemeriksaan struktur repositori JIDict (Philia Space Community):
 * 1. `philiaspaceai/jidict-frequency-yomitan` (GPL-3.0) hanya berisi `term_meta_bank_*.json`
 *    (label level frekuensi JLPT N1-N5, tanpa arti bahasa Indonesia).
 * 2. Proyek induk `philiaspaceai/JIDict` (GPL-3.0 karena vendoring engine Yomitan) menautkan
 *    data kamus utamanya ke `philiaspaceai/JIDict-yomitan` (berlisensi CC BY-NC 4.0,
 *    © Utawnyan & Demonkzz) yang memuat `term_bank_*.json` berisi definisi Bahasa Indonesia.
 *
 * Skrip ini mengunduh rilis zip resmi `JIDict-yomitan.zip`, membaca `term_bank_*.json`
 * langsung di memori (menggunakan modul bawaan Node.js `zlib`, tanpa tambahan npm package),
 * mencocokkan ke 674 kata OpenJLPT N5 berdasarkan `word` + `reading`, lalu menulis hasilnya ke
 * `src/data/meanings-id/n5.json` dengan kunci berupa ID stabil kata OpenJLPT.
 *
 * Cara menjalankan ulang:
 *   node scripts/build-meanings-id.mjs
 *   node scripts/build-meanings-id.mjs --refresh   (paksa unduh ulang file zip)
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const JIDICT_ZIP_URL =
  'https://github.com/philiaspaceai/JIDict-yomitan/releases/latest/download/JIDict-yomitan.zip';
const CACHE_DIR = path.join(os.tmpdir(), 'sinko-jidict-cache');
const CACHED_ZIP_PATH = path.join(CACHE_DIR, 'JIDict-yomitan.zip');

const VOCAB_N5_PATH = path.join(ROOT_DIR, 'src', 'data', 'vocab', 'n5.json');
const OUTPUT_N5_PATH = path.join(ROOT_DIR, 'src', 'data', 'meanings-id', 'n5.json');

/**
 * Mengubah Katakana ke Hiragana agar perbandingan bacaan kata serapan/kana murni
 * tetap akurat ketika `expression` (tulisan kata) sudah persis sama.
 */
function toHiragana(str = '') {
  return String(str).replace(/[\u30a1-\u30f6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

/**
 * Pembaca arsip ZIP standar (PKZIP End of Central Directory + Central Directory)
 * menggunakan Buffer & `zlib.inflateRawSync` bawaan Node.js.
 */
function readZipEntries(zipBuffer, filterFn) {
  // Cari signature End of Central Directory (0x06054b50) dari akhir buffer
  let eocdOffset = -1;
  const minSearch = Math.max(0, zipBuffer.length - 65558);
  for (let i = zipBuffer.length - 22; i >= minSearch; i -= 1) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Format ZIP tidak valid: End of Central Directory tidak ditemukan.');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdSize = zipBuffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  const results = [];
  let ptr = cdOffset;
  const cdEnd = cdOffset + cdSize;

  for (let idx = 0; idx < totalEntries && ptr < cdEnd; idx += 1) {
    const sig = zipBuffer.readUInt32LE(ptr);
    if (sig !== 0x02014b50) {
      throw new Error(`Signature Central Directory rusak pada offset ${ptr}`);
    }

    const compressionMethod = zipBuffer.readUInt16LE(ptr + 10);
    const compressedSize = zipBuffer.readUInt32LE(ptr + 20);
    const fileNameLen = zipBuffer.readUInt16LE(ptr + 28);
    const extraLen = zipBuffer.readUInt16LE(ptr + 30);
    const commentLen = zipBuffer.readUInt16LE(ptr + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(ptr + 42);

    const fileName = zipBuffer.toString('utf8', ptr + 46, ptr + 46 + fileNameLen);
    ptr += 46 + fileNameLen + extraLen + commentLen;

    if (filterFn && !filterFn(fileName)) {
      continue;
    }

    // Baca Local File Header (0x04034b50)
    if (zipBuffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new Error(`Local File Header tidak valid untuk ${fileName}`);
    }
    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawSlice = zipBuffer.subarray(dataStart, dataStart + compressedSize);

    let contentBuffer;
    if (compressionMethod === 0) {
      contentBuffer = rawSlice;
    } else if (compressionMethod === 8) {
      contentBuffer = zlib.inflateRawSync(rawSlice);
    } else {
      throw new Error(`Metode kompresi ZIP ${compressionMethod} tidak didukung pada ${fileName}`);
    }

    results.push({
      fileName,
      getText: () => contentBuffer.toString('utf8'),
    });
  }

  return results;
}

/**
 * Mengekstrak daftar teks arti (`data.content === "gloss"`) dari pohon
 * `structured-content` Yomitan Format 3 pada JIDict.
 */
function extractGlossesFromDefinitions(definitions = []) {
  const glosses = [];

  function walk(node) {
    if (!node) return;
    if (typeof node === 'string') return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (typeof node === 'object') {
      // Pada JIDict structured-content, arti kata berada di span dengan data.content === 'gloss'
      if (node.data && node.data.content === 'gloss') {
        const text = collectPlainText(node.content).trim();
        if (text) glosses.push(text);
        return;
      }
      // Jangan masuk ke blok contoh kalimat atau tabel konjugasi atau atribusi
      if (
        node.data &&
        (node.data.content === 'examples' ||
          node.data.content === 'attribution' ||
          node.data.content === 'conjugation' ||
          node.data.content === 'inflection')
      ) {
        return;
      }
      if (node.content !== undefined) {
        walk(node.content);
      }
    }
  }

  function collectPlainText(content) {
    if (content === null || content === undefined) return '';
    if (typeof content === 'string' || typeof content === 'number') return String(content);
    if (Array.isArray(content)) return content.map(collectPlainText).join('');
    if (typeof content === 'object' && content.content !== undefined) {
      return collectPlainText(content.content);
    }
    return '';
  }

  definitions.forEach((def) => {
    if (typeof def === 'string') {
      const t = def.trim();
      if (t) glosses.push(t);
    } else if (def && typeof def === 'object') {
      walk(def.content ?? def);
    }
  });

  return glosses;
}

/**
 * Merapikan dan mendeduplikasi daftar arti Indonesia untuk satu kata
 * agar ringkas dan nyaman ditampilkan di daftar belajar maupun opsi kuis.
 */
function cleanAndSelectGlosses(rawGlosses = []) {
  const unique = [];
  const seen = new Set();

  for (const raw of rawGlosses) {
    let g = String(raw).replace(/\s+/g, ' ').trim();
    // Hapus titik penutup kalimat tunggal jika bukan singkatan
    if (g.length > 4 && g.endsWith('.') && !/\b(dll|dsb|dkk|mis)\.$/.test(g.toLowerCase())) {
      g = g.slice(0, -1).trim();
    }
    if (!g) continue;
    const key = g.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(g);
    }
  }

  if (unique.length <= 4) return unique;

  // Jika entri memiliki banyak sinonim/penjelasan panjang, utamakan arti yang ringkas & padat lebih dulu
  const concise = unique.filter((g) => g.length <= 70);
  if (concise.length >= 2) {
    return concise.slice(0, 4);
  }
  return unique.slice(0, 4);
}

async function ensureJidictZip(forceRefresh = false) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  if (!forceRefresh && fs.existsSync(CACHED_ZIP_PATH)) {
    const stat = fs.statSync(CACHED_ZIP_PATH);
    if (stat.size > 1_000_000) {
      console.log(`Menggunakan arsip cache JIDict: ${CACHED_ZIP_PATH} (${(stat.size / 1048576).toFixed(1)} MB)`);
      return fs.readFileSync(CACHED_ZIP_PATH);
    }
  }

  console.log(`Mengunduh JIDict dari ${JIDICT_ZIP_URL} ...`);
  const res = await fetch(JIDICT_ZIP_URL, {
    headers: { 'User-Agent': 'SinKo-MeaningsBuilder/1.0' },
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Gagal mengunduh JIDict: HTTP ${res.status} ${res.statusText}`);
  }
  const arrayBuf = await res.arrayBuffer();
  const buf = Buffer.from(arrayBuf);
  fs.writeFileSync(CACHED_ZIP_PATH, buf);
  console.log(`Unduhan selesai (${(buf.length / 1048576).toFixed(1)} MB), disimpan di cache sementara.`);
  return buf;
}

async function main() {
  const forceRefresh = process.argv.includes('--refresh');
  const vocabN5 = JSON.parse(fs.readFileSync(VOCAB_N5_PATH, 'utf8'));

  // Indeks target pencocokan: key = `${word}\u0000${hiragana(reading)}`
  // Karena `word` harus cocok persis dan `reading` cocok secara fonetik kana,
  // kasus Yomitan `reading === ""` pada kata kana murni otomatis tertangani dengan aman.
  const targetByExactKey = new Map();
  for (const item of vocabN5) {
    const normReading = toHiragana(item.reading || item.word);
    const key = `${item.word}\u0000${normReading}`;
    if (!targetByExactKey.has(key)) {
      targetByExactKey.set(key, []);
    }
    targetByExactKey.get(key).push(item);
  }

  const zipBuffer = await ensureJidictZip(forceRefresh);

  const entries = readZipEntries(
    zipBuffer,
    (name) => name === 'index.json' || /^term_bank_\d+\.json$/.test(path.posix.basename(name))
  );

  const indexEntry = entries.find((e) => path.posix.basename(e.fileName) === 'index.json');
  const dictMeta = indexEntry ? JSON.parse(indexEntry.getText()) : {};

  // Urutkan term_bank_1..N secara numerik agar urutan definisi deterministik
  const termBanks = entries
    .filter((e) => /^term_bank_\d+\.json$/.test(path.posix.basename(e.fileName)))
    .sort((a, b) => {
      const numA = Number(a.fileName.match(/(\d+)/)?.[1] || 0);
      const numB = Number(b.fileName.match(/(\d+)/)?.[1] || 0);
      return numA - numB;
    });

  console.log(`Memindai ${termBanks.length} berkas term_bank dari ${dictMeta.title || 'JIDict'} (revisi ${dictMeta.revision || '-'})...`);

  const rawMatchesById = new Map();
  let totalRowsScanned = 0;

  for (const bank of termBanks) {
    const rows = JSON.parse(bank.getText());
    totalRowsScanned += rows.length;

    for (const row of rows) {
      // Format Yomitan v3 term_bank: [expression, reading, defTags, rules, score, definitions, sequence, termTags]
      const expression = row[0];
      const rawReading = row[1] || expression;
      const definitions = row[5];

      const key = `${expression}\u0000${toHiragana(rawReading)}`;
      const matchedVocabItems = targetByExactKey.get(key);
      if (!matchedVocabItems) continue;

      const extracted = extractGlossesFromDefinitions(definitions);
      if (extracted.length === 0) continue;

      for (const vocabItem of matchedVocabItems) {
        if (!rawMatchesById.has(vocabItem.id)) {
          rawMatchesById.set(vocabItem.id, []);
        }
        rawMatchesById.get(vocabItem.id).push(...extracted);
      }
    }
  }

  const overlayEntries = {};
  const unmatchedWords = [];

  // Susun mengikuti urutan asli vocab/n5.json supaya diff Git rapi dan stabil
  for (const item of vocabN5) {
    const collected = rawMatchesById.get(item.id);
    const cleaned = collected ? cleanAndSelectGlosses(collected) : [];

    if (cleaned.length > 0) {
      overlayEntries[item.id] = {
        meanings_id: cleaned,
        source: 'jidict',
      };
    } else {
      unmatchedWords.push(item);
    }
  }

  const coveredCount = Object.keys(overlayEntries).length;
  const fallbackCount = unmatchedWords.length;
  const coveragePct = ((coveredCount / vocabN5.length) * 100).toFixed(1);

  const outputPayload = {
    _meta: {
      level: 'N5',
      dictionaryTitle: dictMeta.title || 'JIDict',
      dictionaryRevision: dictMeta.revision || '1.0.3',
      authors: 'Utawnyan (Founder) & Demonkzz (Contributor) — Philia Space Community',
      sourceRepository: 'https://github.com/philiaspaceai/JIDict-yomitan',
      parentProjectRepository: 'https://github.com/philiaspaceai/JIDict',
      frequencyRepository: 'https://github.com/philiaspaceai/jidict-frequency-yomitan',
      license: 'CC BY-NC 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
      attributionAndLicenseNote:
        'Arti Bahasa Indonesia pada berkas terpisah ini diekstrak dari JIDict-yomitan (© Utawnyan & Demonkzz, Philia Space Community) di bawah lisensi Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0) untuk penggunaan nonkomersial dengan atribusi. Data dicocokkan berdasarkan kata + bacaan terhadap kosakata JLPT N5 tanpa mengubah berkas OpenJLPT (CC BY-SA 4.0) dan tanpa mencampuri kode sumber aplikasi SinKo (MIT).',
      stats: {
        totalWords: vocabN5.length,
        jidictCovered: coveredCount,
        englishFallback: fallbackCount,
        coveragePercent: Number(coveragePct),
      },
    },
    ...overlayEntries,
  };

  fs.mkdirSync(path.dirname(OUTPUT_N5_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_N5_PATH, `${JSON.stringify(outputPayload, null, 2)}\n`, 'utf8');

  console.log('\n=== LAPORAN CAKUPAN TERJEMAHAN INDONESIA KOTOBA N5 ===');
  console.log(`Baris kamus JIDict dipindai : ${totalRowsScanned.toLocaleString('id-ID')} entri`);
  console.log(`Total kata Kotoba N5        : ${vocabN5.length} kata`);
  console.log(`Tercakup dari JIDict        : ${coveredCount} kata (${coveragePct}%)`);
  console.log(`Fallback Bahasa Inggris (EN): ${fallbackCount} kata (${(100 - Number(coveragePct)).toFixed(1)}%)`);
  console.log(`Berkas ditulis ke           : ${path.relative(ROOT_DIR, OUTPUT_N5_PATH)}`);

  if (unmatchedWords.length > 0) {
    console.log(
      '\nContoh kata N5 yang menggunakan fallback Inggris (EN):',
      unmatchedWords
        .slice(0, 15)
        .map((w) => `${w.word} (${w.reading})`)
        .join(', ')
    );
  }
}

main().catch((err) => {
  console.error('Gagal membangun meanings-id:', err);
  process.exit(1);
});
