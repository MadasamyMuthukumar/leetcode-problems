import { c, note, flow, table, cap, arr, A } from '../helpers.mjs';

// ---- Min-heap standing in for Java's PriorityQueue ----
class Heap {
  constructor(cmp) { this.a = []; this.cmp = cmp; }
  get size() { return this.a.length; }
  offer(x) {
    const a = this.a; a.push(x);
    let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (this.cmp(a[i], a[p]) >= 0) break; [a[i], a[p]] = [a[p], a[i]]; i = p; }
  }
  poll() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && this.cmp(a[l], a[m]) < 0) m = l;
        if (r < a.length && this.cmp(a[r], a[m]) < 0) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]]; i = m;
      }
    }
    return top;
  }
}

// ---- Faithful JS port of the user's Java code ----
function kSmallestPairs(nums1, nums2, k, trace) {
  const result = [];
  const sum = (p) => nums1[p[0]] + nums2[p[1]];
  const pq = new Heap((a, b) => sum(a) - sum(b));
  for (let i = 0; i < Math.min(nums1.length, k); i++) pq.offer([i, 0]);
  trace && trace.push({ seed: pq.a.map((p) => [...p]) });
  while (pq.size && result.length < k) {
    const current = pq.poll();
    const [i, j] = current;
    result.push([nums1[i], nums2[j]]);
    let pushed = null;
    if (j + 1 < nums2.length) { pushed = [i, j + 1]; pq.offer(pushed); }
    trace && trace.push({ i, j, s: nums1[i] + nums2[j], pushed, heap: pq.a.map((p) => [...p]) });
  }
  return result;
}

// Independent reference: every pair, sorted by sum
function ref(n1, n2, k) {
  const all = [];
  for (const a of n1) for (const b of n2) all.push([a, b]);
  all.sort((x, y) => x[0] + x[1] - (y[0] + y[1]));
  return all.slice(0, k);
}

export function tests() {
  const ex = [
    [[1, 7, 11], [2, 4, 6], 3, [[1, 2], [1, 4], [1, 6]]],
    [[1, 1, 2], [1, 2, 3], 2, [[1, 1], [1, 1]]],
  ];
  for (const [a, b, k, w] of ex) if (JSON.stringify(kSmallestPairs(a, b, k)) !== JSON.stringify(w)) return `example ${A(a)} ${A(b)} k=${k}`;
  const rnd = (n) => Math.floor(Math.random() * n);
  const sorted = (n) => Array.from({ length: n }, () => rnd(21) - 10).sort((x, y) => x - y);
  for (let t = 0; t < 3000; t++) {
    const a = sorted(1 + rnd(6)), b = sorted(1 + rnd(6));
    const k = 1 + rnd(a.length * b.length);
    const got = kSmallestPairs(a, b, k), want = ref(a, b, k);
    if (got.length !== want.length) return 'wrong count';
    // ties can come out in any order: compare the multiset of sums, and check each pair is real
    const sums = (r) => JSON.stringify(r.map((p) => p[0] + p[1]).sort((x, y) => x - y));
    if (sums(got) !== sums(want)) return `sums differ a=${A(a)} b=${A(b)} k=${k}`;
    const bag = new Map();
    for (const x of a) for (const y of b) bag.set(`${x},${y}`, (bag.get(`${x},${y}`) || 0) + 1);
    for (const [x, y] of got) { const key = `${x},${y}`; if (!bag.get(key)) return 'pair used too often / not real'; bag.set(key, bag.get(key) - 1); }
    for (let i = 1; i < got.length; i++) if (got[i][0] + got[i][1] < got[i - 1][0] + got[i - 1][1]) return 'not in sum order';
  }
  return true;
}

function dryRun() {
  const n1 = [1, 7, 11], n2 = [2, 4, 6], k = 3;
  const tr = [];
  const res = kSmallestPairs(n1, n2, k, tr);
  const fmt = (h) => h.map(([i, j]) => `(${i},${j})=${n1[i] + n2[j]}`).sort((x, y) => +x.split('=')[1] - +y.split('=')[1]).join(' ');
  const rows = tr.slice(1).map((s, idx) => [
    String(idx + 1),
    `${c(`(${s.i},${s.j})`)} → ${c(`[${n1[s.i]},${n2[s.j]}]`)} sum ${s.s}`,
    s.pushed ? `push ${c(`(${s.pushed[0]},${s.pushed[1]})`)} = ${n1[s.pushed[0]]}+${n2[s.pushed[1]]} = ${n1[s.pushed[0]] + n2[s.pushed[1]]}` : 'j+1 out of range, push nothing',
    c(fmt(s.heap)),
  ]);
  // grid of sums to show the shape
  const grid = n1.map((a, i) => `<tr><th>${c(`nums1[${i}]=${a}`)}</th>${n2.map((b) => `<td>${a + b}</td>`).join('')}</tr>`).join('');
  return `
<p>Example 1: ${c('nums1 = [1,7,11]')}, ${c('nums2 = [2,4,6]')}, ${c('k = 3')}. A heap entry ${c('(i,j)')} stands for the pair ${c('[nums1[i], nums2[j]]')}.</p>
<div class="tw"><table class="trace compact"><thead><tr><th>sum table</th>${n2.map((b, j) => `<th>${c(`nums2[${j}]=${b}`)}</th>`).join('')}</tr></thead><tbody>${grid}</tbody></table></div>
${cap('Each row is sorted left to right, because nums2 is sorted. So inside a row, the next candidate is always one step to the right.')}
<p><b>Seed:</b> push the first column, ${c(fmt(tr[0].seed))}.</p>
${table(['poll #', 'smallest popped → added', 'next from same row', 'heap after'], rows)}
<p><b>Output:</b> ${c(JSON.stringify(res))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 373,
  pattern: ['Heap (Priority Queue)', 'K-way merge'],
  explain: `
<p>You get two <b>sorted</b> arrays and a number ${c('k')}. A pair takes one number from each array. Return the ${c('k')} pairs with the smallest sums.</p>
<ul>
<li>There are ${c('n1 × n2')} pairs, up to 10<sup>10</sup>, so we can't list them all.</li>
<li>Pairs with equal sums can be returned in any order.</li>
</ul>`,

  intuition: `
<p>Think of all sums as a table: row ${c('i')} is ${c('nums1[i]')}, column ${c('j')} is ${c('nums2[j]')}. Every row is sorted, so this is like merging ${c('n1')} sorted lists.</p>
${flow(['seed (i, 0) for each row', 'poll the smallest sum', 'add that pair', 'push (i, j+1) from the same row', 'repeat until k pairs'])}
${note('key', `The heap only ever holds the <b>front</b> of each row. When a row's front is taken, its next element ${c('(i, j+1)')} becomes the new front. That's the same idea as #23 Merge k Sorted Lists.`)}`,

  approaches: [
    {
      name: 'Min-heap of index pairs, one cursor per row',
      code: '373',
      algorithm: [
        `Make a min-heap of ${c('int[]{i, j}')}, ordered by ${c('nums1[i] + nums2[j]')}.`,
        `Push ${c('{i, 0}')} for ${c('i = 0 … min(n1, k) - 1')}.`,
        `While the heap is not empty and the result has fewer than ${c('k')} pairs: poll ${c('{i, j}')} and add ${c('[nums1[i], nums2[j]]')}.`,
        `&nbsp;&nbsp;If ${c('j + 1 < n2')}, push ${c('{i, j + 1}')}.`,
      ],
      complexity: { time: 'O(k log min(n1, k))', space: 'O(min(n1, k))', why: 'The heap starts with at most min(n1, k) entries and each poll adds at most one, so its size never grows. We do at most k polls, each O(log size).' },
      notes: note('info', `Why seeding only ${c('min(n1, k)')} rows is safe: the first ${c('k')} answers can only use rows ${c('0 … k-1')}. Any pair from row ${c('i ≥ k')} has a sum ≥ the ${c('k')} pairs ${c('(0,0), (1,0), … (k-1,0)')}, because ${c('nums1')} is sorted.`) +
        note('tip', `${c('Integer.compare')} in the comparator is a good habit. Sums here fit in an ${c('int')} (|sum| ≤ 2·10<sup>9</sup> is just under the limit), but subtracting two sums like ${c('a - b')} could overflow.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Two sorted arrays; return the k pairs (one from each) with the smallest sums.'],
    ['Why not brute force', 'There can be 10^10 pairs. I only need the first k, so I should generate them in order.'],
    ['Key observation', 'For a fixed nums1[i], sums grow as j grows. So each i gives a sorted list, and I need the k smallest across n1 sorted lists.'],
    ['Algorithm', 'Seed the heap with (i, 0) for the first min(n1, k) rows. Poll the smallest, record it, and push (i, j+1).'],
    ['Why only min(n1, k) seeds', 'Rows beyond k can never be needed, since the k first-column pairs above them are already at least as small.'],
    ['Complexity', 'O(k log min(n1, k)) time, O(min(n1, k)) heap space.'],
    ['Edge cases', 'Duplicates are fine since we track indices. k never exceeds n1·n2 per the constraints.'],
  ],
};
