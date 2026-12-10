import { c, note, flow, table, cap, esc } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(strs, trace) {
  const first = strs[0];
  for (let i = 0; i < first.length; i++) {
    const current = first[i];
    for (let j = 1; j < strs.length; j++) {
      const out = i >= strs[j].length;
      const mismatch = !out && current !== strs[j][i];
      trace && trace.push({ i, current, j, word: strs[j], other: out ? '(none)' : strs[j][i], ok: !(out || mismatch), why: out ? 'word too short' : mismatch ? 'different letter' : '' });
      if (out || mismatch) return first.substring(0, i);
    }
  }
  return first;
}

function brute(strs) {
  let p = '';
  for (let len = 1; len <= Math.min(...strs.map((s) => s.length)); len++) {
    const cand = strs[0].slice(0, len);
    if (strs.every((s) => s.startsWith(cand))) p = cand; else break;
  }
  return p;
}

export function tests() {
  const ex = [[['flower', 'flow', 'flight'], 'fl'], [['dog', 'racecar', 'car'], '']];
  for (const [inp, out] of ex) if (solve(inp) !== out) return `example failed ${JSON.stringify(inp)}`;
  for (let t = 0; t < 3000; t++) {
    const k = 1 + Math.floor(Math.random() * 4);
    const strs = Array.from({ length: k }, () => Array.from({ length: Math.floor(Math.random() * 5) }, () => 'ab'[Math.floor(Math.random() * 2)]).join(''));
    if (solve(strs) !== brute(strs)) return `random failed ${JSON.stringify(strs)}`;
  }
  return true;
}

// Local helper: letter grid, one row per word, column = character index.
function grid(words, okCols, stopCol) {
  const maxL = Math.max(...words.map((w) => w.length));
  const head = ['word', ...Array.from({ length: maxL }, (_, i) => `i=${i}`)];
  const rows = words.map((w) => [c(w), ...Array.from({ length: maxL }, (_, i) => {
    const ch = w[i] === undefined ? '' : esc(w[i]);
    if (i < okCols) return `<span class="cell good">${ch}</span>`;
    if (i === stopCol) return `<span class="cell bad">${ch || '–'}</span>`;
    return ch;
  })]);
  return table(head, rows, { compact: true });
}

function dryRun() {
  const strs = ['flower', 'flow', 'flight'];
  const tr = [];
  const res = solve(strs, tr);
  const last = tr[tr.length - 1];
  return `
<p>Input: ${c(JSON.stringify(strs))}. We use ${c('first = "flower"')} as the reference word.</p>
${table(['i', 'current = first[i]', 'j', 'strs[j]', 'strs[j][i]', 'match?'],
  tr.map((r) => [r.i, c(r.current), r.j, c(r.word), r.other === '(none)' ? r.other : c(r.other), r.ok ? 'yes ✔' : `no ✘ (${r.why})`]),
  { hlRows: [tr.length - 1] })}
${grid(strs, last.i, last.i)}
${cap(`Columns 0 and 1 match in all words (green). Column ${last.i} breaks: ${c(last.current)} vs ${c(last.other)} in ${c(last.word)} (red).`)}
<p>We return ${c(`first.substring(0, ${last.i})`)} = <b>${c('"' + res + '"')}</b>. ✔ Matches the expected output.</p>`;
}

export default {
  id: 14,
  pattern: ['String', 'Vertical Scan'],
  explain: `
<p>You get a list of words. Find the <b>longest beginning part</b> (prefix) that <b>all</b> the words share.</p>
<ul>
<li>${c('["flower","flow","flight"]')}: all of them start with ${c('"fl"')}. The answer is ${c('"fl"')}.</li>
<li>${c('["dog","racecar","car"]')}: they do not even share the first letter. The answer is ${c('""')} (empty string).</li>
</ul>
${note('info', 'The common prefix can never be longer than the shortest word.')}`,

  intuition: `
<p>Write the words one under another and read <b>column by column</b>, from left to right. As long as every word has the same letter in a column, the prefix grows by one letter.</p>
${grid(['flower', 'flow', 'flight'], 2, 2)}
${cap('Column 0: all f. Column 1: all l. Column 2: o, o, i → mismatch. Stop. The prefix is the first 2 letters.')}
<p>We stop at the first column where:</p>
<ul>
<li>some word has a <b>different letter</b>, or</li>
<li>some word is <b>too short</b> (it has no letter in that column).</li>
</ul>
${flow(['Take letter i of the first word', 'Check it in every other word', 'All same? → i++', 'Mismatch or too short → return first[0..i)'])}
${note('key', 'This is called vertical scanning. It stops as soon as one difference appears, so it never reads more letters than it needs.')}`,

  approaches: [
    {
      name: 'Vertical scanning (column by column)',
      code: '14',
      algorithm: [
        `Take ${c('first = strs[0]')} as the reference.`,
        `For each index ${c('i')} in ${c('first')}: let ${c('current = first[i]')}.`,
        `&nbsp;&nbsp;For every other word ${c('strs[j]')}: if ${c('i')} is past its end, or ${c('strs[j][i] != current')}, return ${c('first.substring(0, i)')}.`,
        `If the loop finishes, every letter of ${c('first')} matched. Return ${c('first')}.`,
      ],
      complexity: { time: 'O(S)', space: 'O(1)', why: 'S is the total number of characters in all words. In the worst case (all words equal) we read each one once. We only store a couple of variables (plus the returned substring).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return the longest string that every word starts with, or an empty string if there is none.'],
    ['Key observation', 'The answer is a prefix of any one word, so I can use the first word as a reference.'],
    ['The approach', 'I compare column by column. For index i, I check that every word has the same character as first[i]. The first mismatch, or a word that is too short, ends the prefix.'],
    ['Why it is efficient', 'I stop at the first difference, so I never read beyond the answer length + 1 column.'],
    ['Other option', 'Sort the words and compare only the first and last. That also works but costs O(n log n · m) for sorting.'],
    ['Complexity', 'O(S) time where S is the total number of characters, O(1) extra space.'],
    ['Edge cases', 'One word: the inner loop never runs, so I return the word itself. An empty word anywhere: the answer is "" immediately.'],
  ],
};
