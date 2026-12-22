import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

const MIN = -2147483648, MAX = 2147483647;

// ---- Faithful JS port of the user's Java code ----
function findMedian(nums1, nums2, trace) {
  if (nums1.length > nums2.length) {
    trace && (trace.swapped = true);
    return findMedian(nums2, nums1, trace);
  }
  const m = nums1.length, n = nums2.length;
  let low = 0, high = m;
  const leftSize = Math.trunc((m + n + 1) / 2);
  trace && Object.assign(trace, { A: nums1, B: nums2, m, n, leftSize, rows: [] });
  while (low <= high) {
    const i = Math.trunc((low + high) / 2);
    const j = leftSize - i;
    const Aleft = i === 0 ? MIN : nums1[i - 1];
    const Aright = i === m ? MAX : nums1[i];
    const Bleft = j === 0 ? MIN : nums2[j - 1];
    const Bright = j === n ? MAX : nums2[j];
    const row = { low, high, i, j, Aleft, Aright, Bleft, Bright };
    trace && trace.rows.push(row);
    if (Aleft <= Bright && Bleft <= Aright) {
      row.ok = true;
      if ((m + n) % 2 === 1) return Math.max(Aleft, Bleft);
      return (Math.max(Aleft, Bleft) + Math.min(Aright, Bright)) / 2.0;
    } else if (Aleft > Bright) { high = i - 1; row.move = 'high'; }
    else { low = i + 1; row.move = 'low'; }
  }
  trace && (trace.reachedEnd = true);
  return 0.0;
}

function ref(a, b) {
  const s = [...a, ...b].sort((x, y) => x - y);
  const L = s.length;
  return L % 2 ? s[(L - 1) / 2] : (s[L / 2 - 1] + s[L / 2]) / 2;
}

export function tests() {
  if (findMedian([1, 3], [2]) !== 2) return 'example 1 failed';
  if (findMedian([1, 2], [3, 4]) !== 2.5) return 'example 2 failed';
  for (let k = 0; k < 8000; k++) {
    const m = Math.floor(Math.random() * 7), n = Math.floor(Math.random() * 7);
    if (m + n === 0) continue;
    const big = k % 5 === 0 ? 1000000 : 10;
    const gen = (len) => Array.from({ length: len }, () => Math.floor(Math.random() * (2 * big + 1)) - big).sort((x, y) => x - y);
    const a = gen(m), b = gen(n);
    const tr = {};
    const got = findMedian(a, b, tr);
    if (tr.reachedEnd) return `reached return 0.0 on ${A(a)} ${A(b)}`;
    if (got !== ref(a, b)) return `mismatch ${A(a)} ${A(b)}: ${got}`;
  }
  return true;
}

const show = (v) => (v === MIN ? '−∞' : v === MAX ? '+∞' : String(v));

function dryRun() {
  const nums1 = [1, 3, 8, 9, 15], nums2 = [7, 11, 18, 19, 21, 25];
  const tr = {};
  const out = findMedian(nums1, nums2, tr);
  const rows = tr.rows.map((r) => [
    c(`[${r.low}, ${r.high}]`), c(`i=${r.i}, j=${r.j}`),
    c(`${show(r.Aleft)} | ${show(r.Aright)}`), c(`${show(r.Bleft)} | ${show(r.Bright)}`),
    r.ok ? '<b>Aleft ≤ Bright and Bleft ≤ Aright ✔</b>' : r.move === 'high' ? `Aleft ${show(r.Aleft)} &gt; Bright ${show(r.Bright)} → too many from A, ${c(`high = ${r.i - 1}`)}` : `Bleft ${show(r.Bleft)} &gt; Aright ${show(r.Aright)} → too few from A, ${c(`low = ${r.i + 1}`)}`,
  ]);
  const last = tr.rows.at(-1);
  const hlA = {}, hlB = {};
  for (let k = 0; k < nums1.length; k++) hlA[k] = k < last.i ? 'good' : 'dim';
  for (let k = 0; k < nums2.length; k++) hlB[k] = k < last.j ? 'good' : 'dim';
  const ex1 = {};
  findMedian([1, 3], [2], ex1);
  return `
<p>The official examples are tiny, so here is a bigger one: ${c('nums1 = [1,3,8,9,15]')}, ${c('nums2 = [7,11,18,19,21,25]')}. Merged it would be ${c('[1,3,7,8,9,11,15,18,19,21,25]')}, median ${c('11')}.</p>
<p>${c('m = 5')}, ${c('n = 6')}, ${c(`leftSize = (5 + 6 + 1) / 2 = ${tr.leftSize}`)}. We binary-search ${c('i')} = how many elements come from ${c('nums1')}; then ${c('j = leftSize − i')} come from ${c('nums2')}.</p>
${table(['low, high', 'cut', 'A: left | right', 'B: left | right', 'decision'], rows)}
${arr(nums1, { hl: hlA, label: 'nums1', ptr: { [last.i - 1]: 'Aleft' } })}
${arr(nums2, { hl: hlB, label: 'nums2', ptr: { [last.j - 1]: 'Bleft' } })}
${cap(`Green = left half (${last.i} + ${last.j} = ${tr.leftSize} elements). Every green value ≤ every grey value.`)}
<p>Total 11 is odd, so the median is ${c(`max(Aleft, Bleft) = max(${show(last.Aleft)}, ${show(last.Bleft)})`)} = <b>${out}</b>. ✔</p>
<p>Example 1 (${c('[1,3]')}, ${c('[2]')}): the longer array is first, so the code swaps them. It finds the cut in ${ex1.rows.length} step${ex1.rows.length > 1 ? 's' : ''} and returns <b>2</b>. Example 2 returns <b>2.5</b> = (2 + 3) / 2. Both match.</p>`;
}

export default {
  id: 4,
  pattern: ['Binary Search on Partition', 'Two Sorted Arrays'],
  explain: `
<p>You get two sorted arrays. Return the <b>median</b> of all their numbers together.</p>
<ul>
<li>Odd total count: the middle number. Even: the average of the two middle numbers.</li>
<li>One of the arrays may be empty (but not both).</li>
<li>It must run in <b>O(log (m+n))</b>, so you can’t merge them (that is O(m+n)).</li>
</ul>`,

  intuition: `
<p>The median splits the merged array into a <b>left half</b> and a <b>right half</b> where every left value ≤ every right value.</p>
<p>We never build the merged array. Instead, cut each array in two:</p>
${table(['', 'left part', 'right part'], [
  ['nums1 (A)', `first ${c('i')} elements … ${c('Aleft')}`, `${c('Aright')} …`],
  ['nums2 (B)', `first ${c('j')} elements … ${c('Bleft')}`, `${c('Bright')} …`],
], { compact: true })}
<p>The left half must have ${c('leftSize = (m + n + 1) / 2')} elements, so once we pick ${c('i')}, ${c('j = leftSize − i')} is fixed. Each array is sorted by itself, so the cut is valid when:</p>
${flow([`${c('Aleft ≤ Bright')}`, 'and', `${c('Bleft ≤ Aright')}`])}
<ul>
<li>${c('Aleft > Bright')}: we took too many from A → move ${c('i')} left.</li>
<li>${c('Bleft > Aright')}: we took too few from A → move ${c('i')} right.</li>
</ul>
<p>That is a binary search on ${c('i')} in ${c('[0, m]')}. Search the <b>smaller</b> array so ${c('j')} never goes out of range.</p>
${note('key', `Missing neighbours (a cut at the very start or end) use ${c('−∞')} and ${c('+∞')}, here ${c('Integer.MIN_VALUE')} / ${c('MAX_VALUE')}. Then the comparisons always work.`)}`,

  approaches: [
    {
      name: 'Binary search on the cut in the smaller array',
      code: '4',
      algorithm: [
        `If ${c('nums1')} is longer, swap by calling again with the arrays reversed.`,
        `${c('low = 0')}, ${c('high = m')}, ${c('leftSize = (m + n + 1) / 2')}.`,
        `While ${c('low <= high')}: ${c('i = (low + high) / 2')}, ${c('j = leftSize − i')}.`,
        `&nbsp;&nbsp;Read ${c('Aleft, Aright, Bleft, Bright')}, using ${c('MIN_VALUE')} / ${c('MAX_VALUE')} at the edges.`,
        `&nbsp;&nbsp;If ${c('Aleft <= Bright && Bleft <= Aright')}: odd total → ${c('max(Aleft, Bleft)')}; even → average of ${c('max(Aleft, Bleft)')} and ${c('min(Aright, Bright)')}.`,
        `&nbsp;&nbsp;Else if ${c('Aleft > Bright')}: ${c('high = i − 1')}. Else ${c('low = i + 1')}.`,
      ],
      complexity: { time: 'O(log(min(m, n)))', space: 'O(1)', why: 'Binary search over the cut positions 0..m of the smaller array. The swap call adds one stack frame.' },
      notes: note('info', `The final ${c('return 0.0;')} is <b>never reached</b> for valid input: a correct cut always exists, so the loop always returns from inside. Java needs the line only because the compiler can’t prove the loop returns. (Checked on 8,000 random cases.) Two details are right on purpose: ${c('(m + n + 1) / 2')} puts the extra element in the left half when the total is odd, so the median is ${c('max(Aleft, Bleft)')}. And the cast ${c('(double)')} happens before the addition, so two large ints don’t overflow.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Median of two sorted arrays combined, in O(log(m+n)), so no merging.'],
    ['Reframe', 'The median cuts the combined data into a left half and right half where max(left) ≤ min(right). I look for that cut without merging.'],
    ['Cut', 'Take i elements from A and j = (m+n+1)/2 − i from B. The cut is valid if Aleft ≤ Bright and Bleft ≤ Aright.'],
    ['Search', 'If Aleft > Bright, i is too big; if Bleft > Aright, i is too small. Binary search i over [0, m] on the smaller array so j stays in range.'],
    ['Edges', 'A cut at 0 or at the end uses −∞ / +∞, so the comparisons work without special cases.'],
    ['Answer', 'Odd total: max(Aleft, Bleft). Even: average of that and min(Aright, Bright).'],
    ['Complexity', 'O(log(min(m, n))) time, O(1) space.'],
  ],
};
