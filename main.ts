// Fastest Top-10 Word Frequency Sprint in Node.
//
// Reads the only file in /input (<id>.in): lowercase a-z words separated by
// whitespace (spaces, tabs, LFs, CRs, in runs, possibly at either end).
// Writes /output/<id>.out with the ten most frequent words, one per line as
// "<word> <count>", ordered by count descending and then by word ascending
// in byte order. Fewer than ten distinct words are all written; a tie at
// the tenth count is cut by that same word order.
//
// Two counting cores, chosen by the average word length in the first 8 KiB
// (the choice affects only speed, never the answer):
//
//  * Short words (the usual case): a word of at most 11 letters is packed
//    exactly into one float64 as base-27 digits 1..26 (27^11 < 2^53, so
//    the packing is lossless and two different words never share a key).
//    Counts live in a small open-addressing table keyed by that integer,
//    so an occurrence allocates nothing and hashes no string. Words over
//    11 letters are counted in a Map by their string, which is exact for
//    any length (and counts "constructor" right). The best ten are picked
//    without decoding: padding a packed key with zero digits (a digit
//    below every letter) to a common length makes numeric order of the
//    padded keys exactly byte order of the words, prefix words first.
//
//  * Long words: a byte-level open-addressing hash table storing each
//    distinct word's offset, length and count in the input buffer. A
//    hash hit is always confirmed by comparing the word's bytes, so hash
//    collisions can never merge two different words.

// require, not import: measured end-to-end on the practice file, the ESM
// loader costs tens of milliseconds of CPU that require does not.
const { readdirSync, readFileSync, writeFileSync } = require('node:fs');

const POW27 = [1, 27, 729, 19683, 531441, 14348907, 387420489, 10460353203,
  282429536481, 7625597484987, 205891132094649, 5559060566555523];

function keyLen(k) {
  if (k < 531441) return k < 729 ? (k < 27 ? 1 : 2) : (k < 19683 ? 3 : 4);
  if (k < 282429536481) return k < 387420489 ? (k < 14348907 ? 5 : 6) : (k < 10460353203 ? 7 : 8);
  return k < 7625597484987 ? 9 : (k < 205891132094649 ? 10 : 11);
}

function decodeKey(k) {
  let w = '';
  while (k > 0) {
    const d = k % 27;
    w = String.fromCharCode(96 + d) + w;
    k = (k - d) / 27;
  }
  return w;
}

// Insert (word, count) into the sorted top-ten lists, dropping the tenth
// entry when the lists are full and the newcomer does not beat it.
function considerWord(topWords, topCnts, word, count) {
  let idx = topWords.length;
  if (idx === 10) {
    const last = topCnts[9];
    if (count < last || (count === last && word > topWords[9])) return;
    idx = 9;
  }
  while (idx > 0) {
    const prev = topCnts[idx - 1];
    if (count < prev || (count === prev && word > topWords[idx - 1])) break;
    topWords[idx] = topWords[idx - 1];
    topCnts[idx] = prev;
    idx--;
  }
  topWords[idx] = word;
  topCnts[idx] = count;
}

function packTop(buf) {
  const n = buf.length;
  let cap = 16384;
  while (cap < n / 6 && cap < 262144) cap <<= 1;
  let mask = cap - 1;
  let keys = new Float64Array(cap);
  let cnts = new Int32Array(cap);
  let occupied = new Int32Array(cap);
  let distinct = 0;
  const long = new Map();
  let i = 0;
  while (i < n) {
    while (i < n && buf[i] < 97) i++;
    if (i >= n) break;
    const start = i;
    let key = 0, len = 0;
    while (i < n) {
      const c = buf[i];
      if (c < 97) break;
      if (len < 12) key = key * 27 + (c - 96);
      len++;
      i++;
    }
    if (len <= 11) {
      let slot = Math.imul(key, 2654435761) & mask;
      for (;;) {
        const k = keys[slot];
        if (k === 0) {
          keys[slot] = key;
          cnts[slot] = 1;
          occupied[distinct++] = slot;
          if (distinct === cap - 1) { // safety net; not hit on sized inputs
            const ncap = cap << 1, nmask = ncap - 1;
            const nkeys = new Float64Array(ncap);
            const ncnts = new Int32Array(ncap);
            const nocc = new Int32Array(ncap);
            for (let o = 0; o < distinct; o++) {
              const os = occupied[o], kk = keys[os];
              let ns = Math.imul(kk, 2654435761) & nmask;
              while (nkeys[ns] !== 0) ns = (ns + 1) & nmask;
              nkeys[ns] = kk;
              ncnts[ns] = cnts[os];
              nocc[o] = ns;
            }
            cap = ncap; mask = nmask; keys = nkeys; cnts = ncnts; occupied = nocc;
          }
          break;
        }
        if (k === key) { cnts[slot]++; break; }
        slot = (slot + 1) & mask;
      }
    } else {
      const w = buf.toString('latin1', start, i);
      long.set(w, (long.get(w) || 0) + 1);
    }
  }
  const topKeys = [], topCnts = [], topLens = [];
  for (let o = 0; o < distinct; o++) {
    const slot = occupied[o];
    const count = cnts[slot];
    if (topKeys.length === 10 && count < topCnts[9]) continue;
    const key = keys[slot];
    const len = keyLen(key);
    let idx = topKeys.length;
    if (idx === 10) {
      if (count === topCnts[9]) {
        const scaled = len < topLens[9] ? key * POW27[topLens[9] - len] : key;
        const lastScaled = topLens[9] < len ? topKeys[9] * POW27[len - topLens[9]] : topKeys[9];
        if (scaled > lastScaled) continue;
      }
      idx = 9;
    }
    while (idx > 0) {
      const prev = topCnts[idx - 1];
      if (count < prev) break;
      if (count === prev) {
        const pl = topLens[idx - 1];
        const scaled = len < pl ? key * POW27[pl - len] : key;
        const prevScaled = pl < len ? topKeys[idx - 1] * POW27[len - pl] : topKeys[idx - 1];
        if (scaled > prevScaled) break;
      }
      topKeys[idx] = topKeys[idx - 1];
      topCnts[idx] = prev;
      topLens[idx] = topLens[idx - 1];
      idx--;
    }
    topKeys[idx] = key;
    topCnts[idx] = count;
    topLens[idx] = len;
  }
  const topWords = topKeys.map(decodeKey);
  for (const [word, count] of long) considerWord(topWords, topCnts, word, count);
  let out = '';
  for (let j = 0; j < topWords.length; j++) out += topWords[j] + ' ' + topCnts[j] + '\n';
  return out;
}

function hashTop(buf) {
  const n = buf.length;
  let cap = 16384;
  while (cap < n / 6 && cap < 262144) cap <<= 1;
  let mask = cap - 1;
  let starts = new Int32Array(cap);
  let lens = new Int32Array(cap);
  let cnts = new Int32Array(cap);
  let occupied = new Int32Array(cap);
  let distinct = 0;
  let i = 0;
  while (i < n) {
    while (i < n && buf[i] < 97) i++;
    if (i >= n) break;
    const start = i;
    let h = 0;
    while (i < n) {
      const c = buf[i];
      if (c < 97) break;
      h = Math.imul(h, 31) + c;
      i++;
    }
    const len = i - start;
    let slot = Math.imul(h, 2654435761) & mask;
    for (;;) {
      if (cnts[slot] === 0) {
        starts[slot] = start;
        lens[slot] = len;
        cnts[slot] = 1;
        occupied[distinct++] = slot;
        if (distinct === cap - 1) { // safety net; not hit on sized inputs
          const ncap = cap << 1, nmask = ncap - 1;
          const nstarts = new Int32Array(ncap);
          const nlens = new Int32Array(ncap);
          const ncnts = new Int32Array(ncap);
          const nocc = new Int32Array(ncap);
          for (let o = 0; o < distinct; o++) {
            const os = occupied[o];
            let hh = 0;
            const s0 = starts[os], L = lens[os];
            for (let j = 0; j < L; j++) hh = Math.imul(hh, 31) + buf[s0 + j];
            let ns = Math.imul(hh, 2654435761) & nmask;
            while (ncnts[ns] !== 0) ns = (ns + 1) & nmask;
            nstarts[ns] = s0;
            nlens[ns] = L;
            ncnts[ns] = cnts[os];
            nocc[o] = ns;
          }
          cap = ncap; mask = nmask; starts = nstarts; lens = nlens; cnts = ncnts; occupied = nocc;
        }
        break;
      }
      if (lens[slot] === len) {
        const s0 = starts[slot];
        let j = 0;
        while (j < len && buf[s0 + j] === buf[start + j]) j++;
        if (j === len) { cnts[slot]++; break; }
      }
      slot = (slot + 1) & mask;
    }
  }
  const topWords = [], topCnts = [];
  for (let o = 0; o < distinct; o++) {
    const slot = occupied[o];
    const count = cnts[slot];
    if (topWords.length === 10 && count < topCnts[9]) continue;
    const word = buf.toString('latin1', starts[slot], starts[slot] + lens[slot]);
    considerWord(topWords, topCnts, word, count);
  }
  let out = '';
  for (let j = 0; j < topWords.length; j++) out += topWords[j] + ' ' + topCnts[j] + '\n';
  return out;
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);

// Average word length over the first 8 KiB picks the counting core.
const m = Math.min(buf.length, 8192);
let letters = 0, words = 0, inWord = false;
for (let i = 0; i < m; i++) {
  if (buf[i] >= 97) {
    letters++;
    if (!inWord) { words++; inWord = true; }
  } else {
    inWord = false;
  }
}
const out = words > 0 && letters > words * 14 ? hashTop(buf) : packTop(buf);
writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out);
