import { c, esc, arr, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function solve(s, t, trace) {
  let j = 0;
  for (let i = 0; i < t.length; i++) {
    const before = j;
    const match = j < s.length && t[i] === s[j];
    if (match) j++;
    trace && trace.push({ i, ti: t[i], j: before, sj: before < s.length ? s[before] : '—', match, jAfter: j });
  }
  return j >= s.length;
}

// Brute force: try all subsets of t? Too slow; use recursion on small strings.
function brute(s, t) {
  if (s.length === 0) return true;
  if (t.length === 0) return false;
  if (s[0] === t[0] && brute(s.slice(1), t.slice(1))) return true;
  return brute(s, t.slice(1));
}

export function tests() {
  const ex = [
    ['abc', 'ahbgdc', true],
    ['axc', 'ahbgdc', false],
  ];
  for (const [s, t, out] of ex) if (solve(s, t) !== out) return `example failed ${s},${t}`;
  const ch = 'abc';
  const rnd = (n) => Array.from({ length: n }, () => ch[Math.floor(Math.random() * 3)]).join('');
  for (let k = 0; k < 3000; k++) {
    const s = rnd(Math.floor(Math.random() * 5));
    const t = rnd(Math.floor(Math.random() * 9));
    if (solve(s, t) !== brute(s, t)) return `random failed ${s},${t}`;
  }
  return true;
}

function dryRun() {
  const s = 'abc', t = 'ahbgdc';
  const tr = [];
  const out = solve(s, t, tr);
  const rows = tr.map((r) => [r.i, c(r.ti), r.j, r.sj === '—' ? '—' : c(r.sj), r.match ? '<b>match → j++</b>' : 'no match', r.jAfter]);
  const hl = {};
  tr.forEach((r) => (hl[r.i] = r.match ? 'good' : 'dim'));
  return `
<p>Input: ${c('s = "abc"')}, ${c('t = "ahbgdc"')}. Start with ${c('j = 0')}.</p>
${table(['i', 't[i]', 'j (before)', 's[j]', 'action', 'j after'], rows)}
${arr(t, { hl, label: 't' })}
${cap('Green letters in t are the ones matched to "a", "b", "c" in order.')}
<p>At the end ${c('j = ' + tr[tr.length - 1].jAfter)}, which equals ${c('s.length() = 3')}. So every letter of ${c('s')} was found in order. Output: <b>${out}</b>. ✔</p>
${note('tip', `For ${c('s = "axc"')}: ${c('a')} matches, but there is no ${c('x')} in ${c('t')}, so ${c('j')} gets stuck at 1 and we return ${c('false')}.`)}`;
}

export default {
  id: 392,
  pattern: ['Two Pointers', 'String', 'Greedy'],
  explain: `
<p>You get two strings, ${c('s')} and ${c('t')}. Is ${c('s')} a <b>subsequence</b> of ${c('t')}?</p>
<p>A subsequence means: you can delete some letters from ${c('t')} (or none), <b>without changing the order</b> of the rest, and get ${c('s')}.</p>
${note('info', `${c('"ace"')} is a subsequence of ${c('"abcde"')} (delete b and d). ${c('"aec"')} is not, because the order is wrong.`)}`,

  intuition: `
<p>Read ${c('t')} from left to right. Keep a pointer ${c('j')} on the next letter of ${c('s')} we are looking for.</p>
<ul>
<li>If ${c('t[i]')} equals ${c('s[j]')}, we found it. Move ${c('j')} to the next letter of ${c('s')}.</li>
<li>If not, skip ${c('t[i]')}. It is one of the deleted letters.</li>
</ul>
${arr('ahbgdc', { hl: { 0: 'good', 2: 'good', 5: 'good' }, label: 't' })}
${arr('abc', { hl: { 0: 'good', 1: 'good', 2: 'good' }, label: 's' })}
${cap('Each letter of s is matched to the earliest possible letter in t, in order.')}
${note('key', `Matching as early as possible is always safe (greedy). It leaves the most of ${c('t')} for the remaining letters of ${c('s')}.`)}
${flow(['walk t with i', 't[i] == s[j]? → j++', 'end: j == s.length?'])}`,

  approaches: [
    {
      name: 'Two pointers (greedy matching)',
      code: '392',
      algorithm: [
        `Set ${c('j = 0')}. It points to the next letter of ${c('s')} we need.`,
        `For each index ${c('i')} in ${c('t')}: if ${c('j < s.length()')} and ${c('t[i] == s[j]')}, increase ${c('j')}.`,
        `After the loop, return ${c('true')} if ${c('j >= s.length()')} (every letter of ${c('s')} was matched), else ${c('false')}.`,
      ],
      complexity: {
        time: 'O(|t|)',
        space: 'O(1)',
        why: `We walk over ${c('t')} once. Only one counter is used. (Empty ${c('s')} works too: ${c('j = 0 >= 0')}, so we return true.)`,
      },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Check if I can delete characters from t, keeping the order, to get s.'],
    ['The approach', 'Two pointers. I walk through t, and a pointer j tracks the next character of s. Every time t[i] equals s[j], I move j forward. At the end, s is a subsequence if j reached s.length.'],
    ['Why greedy is correct', 'Matching s[j] to the earliest possible position in t never hurts. It leaves the largest remaining part of t for the rest of s.'],
    ['Complexity', 'O(|t|) time, O(1) space.'],
    ['Follow-up (many s strings)', 'If there are billions of s strings for one t, I would preprocess t: store a sorted list of positions for each character. Then for each character of s, binary search for the next position after the current one. That makes each query O(|s| · log |t|).'],
    ['Edge cases', 'Empty s is always a subsequence. If s is longer than t, j can never reach s.length, so we return false.'],
  ],
};
