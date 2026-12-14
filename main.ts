// Fastest Top-10 Word Frequency Sprint in Node.
// Reads the only file in /input (<id>.in): lowercase a-z words separated by
// whitespace (spaces, tabs, LFs, CRs). Writes /output/<id>.out with the ten
// most frequent words, one per line as "<word> <count>", ordered by count
// descending and then by word ascending in byte order. Fewer than ten
// distinct words are all written.
//
// Checkpoint version: read the file as latin1, split on every run of
// non-letters, count in a Map (so "constructor" counts correctly), then
// keep the best ten while walking the map once. Later commits replace the
// counting core with the benchmark winner; the I/O contract stays fixed.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const name = readdirSync('/input')[0];
const text = readFileSync('/input/' + name, 'latin1');

const counts = new Map();
for (const word of text.split(/[^a-z]+/)) {
  if (word !== '') counts.set(word, (counts.get(word) || 0) + 1);
}

// Keep the best ten, sorted by count descending then word ascending.
const topWords = [];
const topCounts = [];
for (const [word, count] of counts) {
  let i = topWords.length;
  if (i === 10) {
    const lastCount = topCounts[9];
    if (count < lastCount || (count === lastCount && word > topWords[9])) continue;
    i = 9;
  }
  while (i > 0) {
    const prevCount = topCounts[i - 1];
    if (count < prevCount || (count === prevCount && word > topWords[i - 1])) break;
    topWords[i] = topWords[i - 1];
    topCounts[i] = prevCount;
    i--;
  }
  topWords[i] = word;
  topCounts[i] = count;
}

let out = '';
for (let i = 0; i < topWords.length; i++) out += topWords[i] + ' ' + topCounts[i] + '\n';
writeFileSync('/output/' + name.replace(/\.in$/, '.out'), out);
