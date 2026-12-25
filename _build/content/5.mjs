import { c, note, flow, table, cap, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function expand(s, left, right) {
  while (left >= 0 && right < s.length && s[left] === s[right]) { left--; right++; }
  return right - left - 1;
}
function longestPalindrome(s, trace) {
  let start = 0, end = 0;
  for (let i = 0; i < s.length; i++) {
    const len1 = expand(s, i, i);
    const len2 = expand(s, i, i + 1);
    const len = Math.max(len1, len2);
    const upd = len > end - start + 1;
    if (upd) {
      start = i - Math.trunc((len - 1) / 2);
      end = i + Math.trunc(len / 2);
    }
    trace && trace.push({ i, len1, len2, len, upd, start, end });
  }
  return s.substring(start, end + 1);
}

// Independent reference: check every substring.
const isPal = (t) => t === [...t].reverse().join('');
function bruteLen(s) {
  let best = 0;
  for (let i = 0; i < s.length; i++) for (let j = i; j < s.length; j++) if (j - i + 1 > best && isPal(s.slice(i, j + 1))) best = j - i + 1;
  return best;
}
// First (leftmost) longest palindrome — what the user's code returns, since it only updates on a strictly longer length.
function bruteFirst(s) {
  const L = bruteLen(s);
  for (let i = 0; i + L <= s.length; i++) if (isPal(s.slice(i, i + L))) return s.slice(i, i + L);
  return '';
}

export function tests() {
  const r1 = longestPalindrome('babad');
  if (!['bab', 'aba'].includes(r1)) return 'example 1 failed';
  if (r1 !== 'bab') return 'example 1: expected the first one, "bab"';
  if (longestPalindrome('cbbd') !== 'bb') return 'example 2 failed';
  if (longestPalindrome('a') !== 'a') return 'single char failed';
  if (longestPalindrome('ac') !== 'a') return '"ac" should give "a"';
  const al = 'abc';
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 14);
    const s = Array.from({ length: n }, () => al[Math.floor(Math.random() * (Math.random() < 0.5 ? 2 : 3))]).join('');
    const got = longestPalindrome(s);
    if (!isPal(got)) return `not a palindrome for ${s}: ${got}`;
    if (!s.includes(got)) return `not a substring for ${s}`;
    if (got.length !== bruteLen(s)) return `wrong length for ${s}: ${got}`;
    if (got !== bruteFirst(s)) return `not the leftmost longest for ${s}: ${got}`;
  }
  return true;
}

function dryRun() {
  const s = 'babad';
  const tr = [];
  const out = longestPalindrome(s, tr);
  let prevLen = 1; // start = end = 0 at first: a 1-letter window
  const rows = tr.map((x) => {
    const old = prevLen;
    prevLen = x.end - x.start + 1;
    return [
      c(`i = ${x.i}`),
      `${x.len1} ${c(`"${s.substr(x.i - (x.len1 - 1) / 2, x.len1)}"`)}`,
      x.len2 > 0 ? `${x.len2} ${c(`"${s.substr(x.i - (x.len2 / 2 - 1), x.len2)}"`)}` : `0 <i>(${c(s[x.i])} ≠ ${c(s[x.i + 1] ?? 'end')})</i>`,
      x.upd ? `<b>${x.len}</b> &gt; ${old} → ${c(`start=${x.start}, end=${x.end}`)}` : `${x.len} ≤ ${old}, keep`,
      c(`"${s.substring(x.start, x.end + 1)}"`),
    ];
  });
  // Expansion picture at the centre i = 2
  const w0 = arr(s, { ptr: { 2: ['L', 'R'] }, hl: { 2: 'focus' } });
  const w1 = arr(s, { ptr: { 1: 'L', 3: 'R' }, hl: { 1: 'good', 2: 'good', 3: 'good' } });
  const w2 = arr(s, { ptr: { 0: 'L', 4: 'R' }, hl: { 1: 'good', 2: 'good', 3: 'good', 0: 'bad', 4: 'bad' } });

  const tr2 = [];
  const out2 = longestPalindrome('cbbd', tr2);
  return `
<p>Example 1: ${c('s = "babad"')}. For every index ${c('i')}, grow a palindrome from two kinds of centre: ${c('(i, i)')} for odd lengths and ${c('(i, i + 1)')} for even lengths. ${c('expand')} returns the length it reached.</p>
<h4>One expansion: odd centre at i = 1</h4>
${arr(s, { ptr: { 1: ['L', 'R'] }, hl: { 1: 'focus' } })}
${cap(`Start with L = R = 1. ${c("s[1] == s[1]")}, so step out.`)}
${arr(s, { ptr: { 0: 'L', 2: 'R' }, hl: { 0: 'good', 1: 'good', 2: 'good' } })}
${cap(`${c("s[0] = 'b'")} equals ${c("s[2] = 'b'")}: "bab" is a palindrome. Step out again.`)}
${cap(`Now L = −1, out of bounds, so stop. Length = R − L − 1 = 3 − (−1) − 1 = 3.`)}
<h4>The full loop</h4>
${table(['centre', 'odd len1', 'even len2', 'len vs best', 'best so far'], rows)}
${cap(`At i = 2, "aba" is also length 3. The code only updates on a <b>strictly</b> longer length, so it keeps the first one, "bab".`)}
<h4>The tie at i = 2</h4>
${w0}${w1}${w2}
${cap(`Centre ${c("s[2] = 'b'")}. ${c("s[1] = s[3] = 'a'")}, so "aba" (green). Then ${c("s[0] = 'b'")} vs ${c("s[4] = 'd'")} differ (red), so it stops at length 3 — equal to the best, not longer.`)}
<h4>Turning (i, len) into start and end</h4>
${table(['formula', 'odd: i = 1, len = 3', 'even: "cbbd", i = 1, len = 2'], [
  [c('start = i − (len − 1) / 2'), '1 − 1 = 0', '1 − 0 = 1'],
  [c('end = i + len / 2'), '1 + 1 = 2', '1 + 1 = 2'],
  ['substring', c('"bab"'), c('"bb"')],
], { compact: true })}
${cap(`Integer division makes one formula work for both odd and even lengths. For even lengths the centre is the left of the two middle letters.`)}
<p><b>Output:</b> ${c(`"${out}"`)} for "babad" (${c('"aba"')} is also accepted) and ${c(`"${out2}"`)} for "cbbd". ✔ Both match.</p>`;
}

export default {
  id: 5,
  pattern: ['Two Pointers', 'Expand Around Center'],
  explain: `
<p>Return the <b>longest substring</b> of ${c('s')} that reads the same forwards and backwards. A substring is a continuous block of letters.</p>
<p>If several have the same longest length, any of them is accepted.</p>
${note('info', `${c('s')} has 1 to 1000 characters (digits and English letters). A single letter is always a palindrome, so the answer is never empty.`)}`,

  intuition: `
<p>Every palindrome is symmetric around its <b>centre</b>. So instead of checking every substring (O(n³)), pick each possible centre and grow outwards while the two ends match.</p>
<ul>
<li><b>Odd length</b> ("aba"): the centre is one letter, ${c('(i, i)')}.</li>
<li><b>Even length</b> ("bb"): the centre is between two letters, ${c('(i, i + 1)')}.</li>
</ul>
<p>There are ${c('2n − 1')} centres, and each one grows at most ${c('n / 2')} steps.</p>
${flow(['for each i', 'expand (i, i)', 'expand (i, i+1)', 'longer than best? save start/end', 'return substring'])}
${note('key', `When the ends stop matching, ${c('left')} and ${c('right')} are one step <b>past</b> the palindrome. That's why the length is ${c('right − left − 1')}, not ${c('right − left + 1')}.`)}`,

  approaches: [
    {
      name: 'Expand around every centre',
      code: '5',
      algorithm: [
        `Keep the best window as ${c('start')} and ${c('end')} (both 0 at first, a 1-letter palindrome).`,
        `For each ${c('i')}: ${c('len1 = expand(i, i)')} and ${c('len2 = expand(i, i + 1)')}. Take ${c('len = max(len1, len2)')}.`,
        `If ${c('len > end − start + 1')}: ${c('start = i − (len − 1) / 2')}, ${c('end = i + len / 2')}.`,
        `${c('expand(left, right)')}: while both are in bounds and the letters match, move ${c('left−−')}, ${c('right++')}. Return ${c('right − left − 1')}.`,
        `Return ${c('s.substring(start, end + 1)')}.`,
      ],
      complexity: { time: 'O(n²)', space: 'O(1)', why: '2n − 1 centres, each expanding up to n/2 steps. Only a few integer variables are used; the substring is built once at the end.' },
      notes: note('info', `Ties: the check is ${c('>')}, not ${c('>=')}, so your code returns the <b>leftmost</b> longest palindrome. For "babad" that's ${c('"bab"')}, matching LeetCode's sample output. The tests confirm this on thousands of random strings.`) +
        note('tip', `Manacher's algorithm solves this in O(n), but it's rarely expected in interviews. Expand-around-centre is the standard answer.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the longest contiguous substring that is a palindrome.'],
    ['Key observation', 'A palindrome mirrors around its centre, and there are only 2n − 1 centres: each letter and each gap between letters.'],
    ['Expand', 'From a centre, move left and right outward while characters match. The length is right − left − 1 because both pointers overshoot by one.'],
    ['Track the best', 'Convert centre i and length len into start = i − (len − 1)/2 and end = i + len/2, which works for both odd and even lengths.'],
    ['Complexity', 'O(n²) time, O(1) extra space.'],
    ['Alternatives', 'DP table is[i][j] is also O(n²) time but O(n²) space. Manacher gets O(n) but is complex.'],
    ['Edge cases', 'Single character, all same letters, and even-length answers like "bb" — the (i, i+1) centre handles those.'],
  ],
};
