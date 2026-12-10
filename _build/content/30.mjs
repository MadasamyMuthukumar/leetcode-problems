import { c, arr, note, flow, table, cap, A, same, esc, kv } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(s, words, trace) {
  const result = [];
  if (words.length === 0) return result;
  const n = s.length;
  const wordLength = words[0].length;
  const totalWords = words.length;
  if (n < wordLength * totalWords) return result;

  const wordCount = new Map();
  for (const w of words) wordCount.set(w, (wordCount.get(w) || 0) + 1);

  for (let offset = 0; offset < wordLength; offset++) {
    const seen = new Map();
    let left = offset;
    let count = 0;
    for (let right = offset; right + wordLength <= n; right += wordLength) {
      const word = s.substring(right, right + wordLength);
      const row = { offset, right, word, notes: [] };
      if (!wordCount.has(word)) {
        seen.clear();
        count = 0;
        left = right + wordLength;
        row.notes.push(`"${word}" is not in words → reset window`);
      } else {
        seen.set(word, (seen.get(word) || 0) + 1);
        count++;
        row.notes.push(`add "${word}"`);
        while (seen.get(word) > wordCount.get(word)) {
          const leftWord = s.substring(left, left + wordLength);
          seen.set(leftWord, seen.get(leftWord) - 1);
          left += wordLength;
          count--;
          row.notes.push(`too many "${word}" → drop "${leftWord}" from left`);
        }
        if (count === totalWords) {
          result.push(left);
          row.found = left;
          row.notes.push(`<b>all ${totalWords} words matched → save index ${left}</b>`);
          const leftWord = s.substring(left, left + wordLength);
          seen.set(leftWord, seen.get(leftWord) - 1);
          left += wordLength;
          count--;
          row.notes.push(`drop "${leftWord}" to keep sliding`);
        }
      }
      row.left = left;
      row.count = count;
      row.seen = new Map([...seen].filter(([, v]) => v > 0));
      trace && trace.push(row);
    }
  }
  return result;
}

function brute(s, words) {
  const res = [];
  const W = words[0].length, k = words.length;
  const want = [...words].sort().join('|');
  for (let i = 0; i + W * k <= s.length; i++) {
    const parts = [];
    for (let j = 0; j < k; j++) parts.push(s.substr(i + j * W, W));
    if (parts.sort().join('|') === want) res.push(i);
  }
  return res;
}

const sortNum = (a) => [...a].sort((x, y) => x - y);

export function tests() {
  const ex = [
    ['barfoothefoobarman', ['foo', 'bar'], [0, 9]],
    ['wordgoodgoodgoodbestword', ['word', 'good', 'best', 'word'], []],
    ['barfoofoobarthefoobarman', ['bar', 'foo', 'the'], [6, 9, 12]],
  ];
  for (const [s, w, want] of ex) if (!same(sortNum(solve(s, w)), sortNum(want))) return `example failed ${s}`;
  for (let t = 0; t < 2000; t++) {
    const W = 1 + Math.floor(Math.random() * 3);
    const k = 1 + Math.floor(Math.random() * 3);
    const rnd = (len) => Array.from({ length: len }, () => 'ab'[Math.floor(Math.random() * 2)]).join('');
    const words = Array.from({ length: k }, () => rnd(W));
    const s = rnd(Math.floor(Math.random() * 16));
    if (!same(sortNum(solve(s, words)), brute(s, words))) return `random failed s=${s} words=${words}`;
  }
  return true;
}

function dryRun() {
  const s = 'barfoothefoobarman', words = ['foo', 'bar'];
  const tr = [];
  const out = solve(s, words, tr);
  const W = 3;
  const chunkView = (off) => {
    const cells = [];
    for (let i = off; i + W <= s.length; i += W) cells.push(s.substring(i, i + W));
    return cells;
  };
  const off0 = tr.filter((r) => r.offset === 0);
  const rows = off0.map((r) => [
    r.right,
    `"${r.word}"`,
    r.notes.join('<br>'),
    r.left,
    r.count,
    kv(r.seen),
  ]);
  const others = [1, 2].map((off) => {
    const rs = tr.filter((r) => r.offset === off);
    const anyFound = rs.some((r) => r.found !== undefined);
    return `<li><b>offset ${off}</b>: chunks ${rs.map((r) => `"${r.word}"`).join(', ')}. ${anyFound ? 'Found a match.' : 'None of them is "foo" or "bar", so every chunk resets the window. No match.'}</li>`;
  }).join('');
  const chunks0 = chunkView(0);
  const hl0 = {};
  chunks0.forEach((w, i) => (hl0[i] = w === 'foo' || w === 'bar' ? 'good' : 'bad'));
  return `
<p>Input: ${c('s = "' + s + '"')}, ${c('words = ["foo","bar"]')}. So ${c('wordLength = 3')}, ${c('totalWords = 2')}, and ${c('wordCount = {foo:1, bar:1}')}.</p>
<p>With ${c('offset = 0')}, the string is cut into 3-letter chunks:</p>
${arr(chunks0, { hl: hl0, idx: false })}
${cap('Green chunks are in words, red chunks are not. A red chunk breaks any window.')}
<p><b>Offset 0</b>, step by step (${c('right')} jumps by 3):</p>
${table(['right', 'chunk', 'what happens', 'left after', 'count', 'seen'], rows, { hlRows: off0.map((r, i) => (r.found !== undefined ? i : -1)).filter((i) => i >= 0) })}
<ul>${others}</ul>
<p><b>Output:</b> ${c(A(out))}. ✔ Matches the expected answer (${c('"barfoo"')} at 0, ${c('"foobar"')} at 9).</p>`;
}

export default {
  id: 30,
  pattern: ['Sliding Window', 'Hash Map'],
  explain: `
<p>You get a string ${c('s')} and a list ${c('words')}. <b>All words have the same length.</b></p>
<p>Find every starting index in ${c('s')} where you can read <b>all the words, each used exactly once, glued together in any order</b>, with nothing in between.</p>
<ul>
<li>If ${c('words')} has a word twice, it must appear twice in the piece.</li>
<li>The piece has length ${c('wordLength × number of words')}.</li>
<li>Return the starting indices in any order.</li>
</ul>
${note('info', `Example: ${c('s = "barfoothefoobarman"')}, ${c('words = ["foo","bar"]')} → ${c('"barfoo"')} starts at 0 and ${c('"foobar"')} starts at 9 → ${c('[0,9]')}.`)}`,

  intuition: `
<p>Since every word has the same length ${c('w')}, we can cut ${c('s')} into <b>chunks of size w</b> and treat each chunk like one "letter". Then the problem looks like: find windows of exactly ${c('totalWords')} chunks that contain the right count of each word.</p>
<p>But a match can start at any index, not only multiples of ${c('w')}. So we run the chunk scan ${c('w')} times, starting at <b>offset</b> 0, 1, …, w−1. Together these cover every possible start.</p>
${arr(['bar', 'foo', 'the', 'foo', 'bar', 'man'], { idx: false, hl: { 0: 'focus', 1: 'focus' }, label: 'offset 0' })}
${arr(['arf', 'oot', 'hef', 'oob', 'arm'], { idx: false, label: 'offset 1' })}
${arr(['rfo', 'oth', 'efo', 'oba', 'rma'], { idx: false, label: 'offset 2' })}
${cap('The same string cut into 3-letter chunks at offsets 0, 1 and 2.')}
<p>For each offset, slide a window over the chunks with two maps:</p>
<ul>
<li>${c('wordCount')}: how many times each word is <b>needed</b>.</li>
<li>${c('seen')}: how many times each word is <b>in the window</b> right now.</li>
</ul>
${flow(['Read next chunk', 'Not a word? → reset', 'Too many of it? → drop from left', 'count == totalWords? → save left'])}
${note('key', `When a chunk shows up more times than needed, we drop chunks from the left until it is back to the allowed count. When a chunk is not a word at all, no window can cross it, so we start fresh right after it.`)}`,

  approaches: [
    {
      name: 'Sliding window over word-sized chunks',
      code: '30',
      algorithm: [
        `If ${c('s')} is shorter than ${c('wordLength × totalWords')}, return an empty list.`,
        `Build ${c('wordCount')}: word → how many times it appears in ${c('words')}.`,
        `For each ${c('offset')} from ${c('0')} to ${c('wordLength - 1')}:`,
        `&nbsp;&nbsp;Start with an empty ${c('seen')} map, ${c('left = offset')}, ${c('count = 0')}.`,
        `&nbsp;&nbsp;Move ${c('right')} from ${c('offset')} in steps of ${c('wordLength')}. Take ${c('word = s.substring(right, right + wordLength)')}.`,
        `&nbsp;&nbsp;If ${c('word')} is not in ${c('wordCount')}: clear ${c('seen')}, set ${c('count = 0')}, and set ${c('left = right + wordLength')}.`,
        `&nbsp;&nbsp;Otherwise: add it to ${c('seen')} and ${c('count++')}. While ${c('seen[word] > wordCount[word]')}, remove the leftmost chunk from ${c('seen')}, move ${c('left')} by ${c('wordLength')}, ${c('count--')}.`,
        `&nbsp;&nbsp;If ${c('count == totalWords')}: add ${c('left')} to the result, then drop the leftmost chunk so the window can keep sliding.`,
        `Return the result.`,
      ],
      complexity: { time: 'O(w · n)', space: 'O(m · w)', why: 'There are w offsets. In each, every chunk is added once and removed at most once, giving about n / w chunk steps, each costing O(w) for substring and hashing. So roughly O(n · w) total. The maps hold at most m words of length w.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'All words have the same length. I need every index where some ordering of all the words appears back to back, using each word exactly as many times as it appears in the list.'],
    ['Brute force first', 'For each start index, cut the next k chunks and compare their counts with the words count map. That is O(n · k · w).'],
    ['Key observation', 'Because all words have length w, I can treat s as a sequence of w-sized chunks. Every start index belongs to one of w offsets, so I run a sliding window w times.'],
    ['The approach', 'Keep a need map and a seen map. Read chunks one by one. A chunk not in the need map resets the window. If a chunk appears too many times, shrink from the left. When the window holds exactly k words, record left.'],
    ['Why shrink after a match', 'After saving left, I drop the leftmost chunk so the next chunk can extend the window without restarting. That is what finds overlapping answers like 6, 9 and 12 in example 3.'],
    ['Complexity', 'About O(n · w) time and O(m · w) space for the maps.'],
    ['Edge cases', 'Duplicate words in the list (handled by counts). s shorter than the total length (early return). wordLength of 1 means only one offset.'],
  ],
};
