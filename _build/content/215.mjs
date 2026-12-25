import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// Minimal binary min-heap (stands in for Java's PriorityQueue<Integer>).
class MinHeap {
  constructor() { this.h = []; }
  offer(x) { const h = this.h; h.push(x); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[i] >= h[p]) break; [h[i], h[p]] = [h[p], h[i]]; i = p; } }
  poll() {
    const h = this.h; const top = h[0]; const last = h.pop();
    if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l] < h[m]) m = l; if (r < h.length && h[r] < h[m]) m = r; if (m === i) break; [h[i], h[m]] = [h[m], h[i]]; i = m; } }
    return top;
  }
  peek() { return this.h[0]; }
  get size() { return this.h.length; }
}

// ---- Faithful JS port of the user's Java code ----
function findKthLargest(nums, k, trace) {
  const pq = new MinHeap();
  for (let i = 0; i < nums.length; i++) {
    pq.offer(nums[i]);
    let removed = null;
    if (i >= k) removed = pq.poll();
    trace && trace.push({ i, v: nums[i], removed, heap: [...pq.h].sort((x, y) => x - y), top: pq.peek() });
  }
  return pq.peek();
}

export function tests() {
  const ex = [[[3, 2, 1, 5, 6, 4], 2, 5], [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4, 4]];
  for (const [a, k, w] of ex) if (findKthLargest(a, k) !== w) return `example ${A(a)} k=${k} failed`;
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 40);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 21) - 10);
    const k = 1 + Math.floor(Math.random() * n);
    const want = [...a].sort((x, y) => y - x)[k - 1];
    if (findKthLargest(a, k) !== want) return `mismatch on ${A(a)} k=${k}`;
  }
  return true;
}

function dryRun() {
  const nums = [3, 2, 1, 5, 6, 4], k = 2;
  const tr = [];
  const out = findKthLargest(nums, k, tr);
  const rows = tr.map((s) => [
    c(`i=${s.i}`),
    `offer ${s.v}`,
    s.removed === null ? `i &lt; k → keep everything` : `size ${k + 1} &gt; k → poll smallest <b>${s.removed}</b>`,
    arr(s.heap, { idx: false, hl: { 0: 'focus' } }),
    `${s.top}`,
  ]);
  return `
${arr(nums, { label: 'nums' })}
<p>Example 1 with ${c('k = 2')}. The heap is shown sorted; its top (smallest, blue) is what ${c('peek()')} returns.</p>
${table(['i', 'step', 'trim', 'heap after (sorted view)', 'peek'], rows)}
${cap('The heap always holds the k largest values seen so far. Its smallest member is the k-th largest.')}
<p><b>Output:</b> ${c(String(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 215,
  pattern: ['Heap (Priority Queue)', 'Top-K', 'Quickselect'],
  explain: `
<p>Return the <b>k-th largest</b> element in ${c('nums')}.</p>
<ul>
<li>It's the k-th largest in <b>sorted order</b>, not the k-th distinct value. Duplicates count separately.</li>
<li>The problem asks: "Can you solve it without sorting?"</li>
</ul>
${arr([6, 5, 5, 4, 3, 3, 2, 2, 1], { label: 'desc', hl: { 3: 'good' } })}
${cap(`Example 2 sorted descending: with ${c('k = 4')}, the answer is 4 (the two 5s count as 2nd and 3rd).`)}`,

  intuition: `
<p>Keep only the <b>k largest</b> numbers seen so far. Among those k, the smallest one is the k-th largest overall.</p>
<p>We need to quickly find and remove the smallest of our k numbers → a <b>min-heap</b> of size k.</p>
${flow(['offer nums[i]', 'heap has k+1? poll the smallest', 'after the loop: peek = k-th largest'])}
${table(['heap kind', 'size', 'time'], [
  ['max-heap of all n, poll k times', 'n', 'O(n + k log n)'],
  ['<b>min-heap of size k</b> (your code)', 'k', 'O(n log k)'],
  ['quickselect', 'in place', 'O(n) average, O(n²) worst'],
], { compact: true })}
${note('key', `A number that gets polled can never be in the top k: there are already k larger-or-equal numbers in the heap.`)}`,

  approaches: [
    {
      name: 'Min-heap holding the k largest so far',
      code: '215',
      algorithm: [
        `Create an empty min-heap ${c('pq')}.`,
        `For each index ${c('i')}: ${c('pq.offer(nums[i])')}.`,
        `&nbsp;&nbsp;If ${c('i >= k')} (the heap now has k + 1 items), ${c('pq.poll()')} removes the smallest.`,
        `Return ${c('pq.peek()')}: the smallest of the k largest.`,
      ],
      complexity: { time: 'O(n log k)', space: 'O(k)', why: 'Each of the n numbers is offered once, and maybe polled, on a heap of at most k + 1 items.' },
      notes: note('info', `${c('i >= k')} is a neat way to say "the heap now has k + 1 items": after offering index ${c('i')}, the heap has ${c('i + 1')} items minus the ${c('i - k')} already polled. The interview follow-up is usually <b>quickselect</b>: partition around a pivot like quick sort, but recurse only into the side that holds index ${c('n - k')}. That's O(n) on average with O(1) extra space, though O(n²) in the worst case unless the pivot is random.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the k-th largest value in the array, counting duplicates.'],
    ['Brute force', 'Sort and take nums[n - k]: O(n log n). The problem asks to try without sorting.'],
    ['Heap idea', 'Keep a min-heap of the k largest values seen. When it grows to k + 1, remove the smallest. At the end, the top is the k-th largest.'],
    ['Why min-heap', 'We need to evict the smallest of the current top k quickly; a min-heap keeps it at the top.'],
    ['Complexity', 'O(n log k) time, O(k) space. Good when k is much smaller than n or the data is streaming.'],
    ['Quickselect', 'Partition around a random pivot and recurse only into the side containing index n - k: O(n) average.'],
    ['Edge cases', 'k = 1 returns the max; k = n returns the min; duplicates are fine because the heap keeps them.'],
  ],
};
