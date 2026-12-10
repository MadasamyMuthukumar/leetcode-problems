import { c, esc, arr, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function solve(haystack, needle, trace) {
  const leastIndex = haystack.length - needle.length;
  for (let i = 0; i <= leastIndex; i++) {
    let j = 0;
    while (j < needle.length) {
      if (haystack[i + j] !== needle[j]) break;
      j++;
    }
    trace && trace.push({ i, j, matched: j === needle.length, mismatchAt: j < needle.length ? j : -1 });
    if (j === needle.length) return i;
  }
  return -1;
}

export function tests() {
  const ex = [
    ['sadbutsad', 'sad', 0],
    ['leetcode', 'leeto', -1],
  ];
  for (const [h, n, out] of ex) if (solve(h, n) !== out) return `example failed ${h},${n}`;
  const ch = 'ab';
  for (let t = 0; t < 3000; t++) {
    const h = Array.from({ length: 1 + Math.floor(Math.random() * 12) }, () => ch[Math.floor(Math.random() * 2)]).join('');
    const n = Array.from({ length: 1 + Math.floor(Math.random() * 5) }, () => ch[Math.floor(Math.random() * 2)]).join('');
    if (solve(h, n) !== h.indexOf(n)) return `random failed ${h},${n}`;
  }
  return true;
}

function dryRun() {
  const h = 'leetcode', n = 'leeto';
  const tr = [];
  const out = solve(h, n, tr);
  const rows = tr.map((t) => {
    const window = h.slice(t.i, t.i + n.length);
    const res = t.matched
      ? 'all match → return ' + t.i
      : `mismatch at j=${t.j}: ${c(h[t.i + t.j])} ≠ ${c(n[t.j])}`;
    return [t.i, c(window), t.j, res];
  });
  // detailed picture of the first try (i = 0)
  const first = tr[0];
  const hl = {};
  for (let k = 0; k < first.j; k++) hl[k] = 'good';
  if (!first.matched) hl[first.j] = 'bad';
  const hlN = {};
  for (let k = 0; k < first.j; k++) hlN[k] = 'good';
  if (!first.matched) hlN[first.j] = 'bad';

  return `
<p>Input: ${c('haystack = "leetcode"')}, ${c('needle = "leeto"')}. ${c('leastIndex = 8 − 5 = 3')}, so ${c('i')} goes from 0 to 3.</p>
<p>Try at ${c('i = 0')}: the first ${first.j} letters match, then ${c('j = ' + first.j)} fails.</p>
${arr(h, { hl, ptr: { 0: 'i', [first.j]: 'i+j' }, label: 'haystack' })}
${arr(n, { hl: hlN, ptr: { [first.j]: 'j' }, label: 'needle' })}
${cap('Green = matched letters. Red = the first mismatch, which stops this try.')}
${table(['i', 'window haystack[i..i+4]', 'j when loop stops', 'result'], rows)}
<p>No start position matched all 5 letters, so the loop ends and we return <b>${out}</b>. ✔ Matches the expected answer.</p>
${note('tip', `For the first example (${c('"sadbutsad"')}, ${c('"sad"')}) the very first try at ${c('i = 0')} matches all 3 letters, so the answer is ${c('0')} right away.`)}`;
}

export default {
  id: 28,
  pattern: ['String', 'Two Pointers', 'String Matching'],
  explain: `
<p>You get two strings: a long one, ${c('haystack')}, and a short one, ${c('needle')}.</p>
<p>Find the <b>first position</b> in ${c('haystack')} where ${c('needle')} appears as a continuous piece. Return that index. If it never appears, return ${c('-1')}.</p>
${note('info', `This is what ${c('haystack.indexOf(needle)')} does. The point of the problem is to write it yourself.`)}`,

  intuition: `
<p>Slide the needle along the haystack, one position at a time. At each position, compare letter by letter.</p>
${arr('sadbutsad', { hl: { 0: 'good', 1: 'good', 2: 'good' }, ptr: { 0: 'i=0' } })}
${arr('sad', { hl: { 0: 'good', 1: 'good', 2: 'good' }, label: 'needle' })}
${cap('At i = 0, all three letters match, so we return 0.')}
<ul>
<li>${c('i')} = where we try to start the match in ${c('haystack')}.</li>
<li>${c('j')} = how many letters of ${c('needle')} have matched so far.</li>
</ul>
<p>If a letter does not match, stop early and try the next ${c('i')}. If ${c('j')} reaches the needle length, every letter matched.</p>
${flow(['pick start i', 'compare haystack[i+j] with needle[j]', 'all matched? return i', 'else i++'])}
${note('key', `The last useful start is ${c('haystack.length − needle.length')}. After that, the needle would run past the end of the haystack.`)}`,

  approaches: [
    {
      name: 'Sliding comparison (brute force)',
      code: '28',
      algorithm: [
        `Compute ${c('leastIndex = haystack.length() − needle.length()')}. This is the last start position that still fits the whole needle.`,
        `For each ${c('i')} from 0 to ${c('leastIndex')}:`,
        `&nbsp;&nbsp;Set ${c('j = 0')}. While ${c('j < needle.length()')} and ${c('haystack[i+j] == needle[j]')}, increase ${c('j')}.`,
        `&nbsp;&nbsp;If ${c('j == needle.length()')}, every letter matched. Return ${c('i')}.`,
        `If no start worked, return ${c('-1')}. (If the needle is longer than the haystack, ${c('leastIndex')} is negative and the loop never runs.)`,
      ],
      complexity: {
        time: 'O(n · m)',
        space: 'O(1)',
        why: `n = haystack length, m = needle length. In the worst case we compare up to m letters at each of about n start positions. We only use two counters. (KMP can do it in O(n + m), but this is enough for the given limits.)`,
      },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return the first index where needle appears inside haystack, or -1 if it does not appear.'],
    ['The approach', 'I try every start index i from 0 to n − m. For each one, I compare the needle letter by letter and stop at the first mismatch. If all m letters match, I return i.'],
    ['Why stop at n − m', 'Any later start would make the needle run past the end of the haystack, so it cannot match.'],
    ['Complexity', 'O(n·m) time in the worst case, O(1) extra space. With n, m ≤ 10⁴ this is fast enough.'],
    ['Better option', 'If asked for linear time, I would mention KMP. It builds a prefix table for the needle so we never re-check letters, giving O(n + m).'],
    ['Edge cases', 'Needle longer than haystack: the loop does not run and we return -1. Match at the very end: i = n − m is included because the loop uses <=.'],
  ],
};
