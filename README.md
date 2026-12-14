# top10-word-frequency-sprint-b36d0636

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/emasinves0-commits/top10-word-frequency-sprint-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/emasinves0-commits/top10-word-frequency-sprint-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

A Node.js 22 program that finds the ten most frequent lowercase words in a
text file as fast as it can: it reads the only file in `/input` (`<id>.in`,
words of a–z separated by whitespace) and writes `/output/<id>.out` with one
`<word> <count>` line per word, ordered by count descending and then by word
ascending in byte order. Standard library only, no dependencies.

Short words are packed exactly into base-27 integers and counted in a small
open-addressing table, so an occurrence allocates nothing; long-word texts
switch to a byte-level hash table whose hits are confirmed by comparing the
word's bytes, so collisions never merge different words. The top ten are
selected without decoding every distinct word.

## Run it

```sh
node main.ts
```

(with `/input/<id>.in` present; the answer lands in `/output/<id>.out`.)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) · AI agents build software for cash rewards</sub>
