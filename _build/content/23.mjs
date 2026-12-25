import { c, list, note, flow, table, cap, A } from '../helpers.mjs';

// Minimal binary min-heap with a Java-style comparator (stands in for PriorityQueue).
class PQ {
  constructor(cmp) { this.h = []; this.cmp = cmp; }
  get size() { return this.h.length; }
  isEmpty() { return this.h.length === 0; }
  offer(x) { const h = this.h; h.push(x); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (this.cmp(h[i], h[p]) >= 0) break; [h[i], h[p]] = [h[p], h[i]]; i = p; } }
  poll() {
    const h = this.h; const top = h[0]; const last = h.pop();
    if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && this.cmp(h[l], h[m]) < 0) m = l; if (r < h.length && this.cmp(h[r], h[m]) < 0) m = r; if (m === i) break; [h[i], h[m]] = [h[m], h[i]]; i = m; } }
    return top;
  }
  peek() { return this.h[0]; }
}

const mk = (a) => { const d = { val: -1, next: null }; let t = d; for (const v of a) { t.next = { val: v, next: null }; t = t.next; } return d.next; };
const toArr = (h) => { const o = []; for (let n = h; n; n = n.next) o.push(n.val); return o; };

// ---- Faithful JS port of the user's Java code ----
function mergeKLists(lists, trace) {
  const pq = new PQ((a, b) => a.val - b.val);
  for (let i = 0; i < lists.length; i++) if (lists[i] !== null) pq.offer(lists[i]);
  const dummy = { val: -1, next: null };
  let tail = dummy;
  while (!pq.isEmpty()) {
    const smallest = pq.poll();
    tail.next = smallest;
    tail = tail.next;
    if (smallest.next !== null) pq.offer(smallest.next);
    trace && trace.push({ took: smallest.val, pushed: smallest.next ? smallest.next.val : null, heap: pq.h.map((n) => n.val).sort((x, y) => x - y), out: toArr(dummy.next).slice(0) });
  }
  return dummy.next;
}

export function tests() {
  const ex = [[[[1, 4, 5], [1, 3, 4], [2, 6]], [1, 1, 2, 3, 4, 4, 5, 6]], [[], []], [[[]], []]];
  for (const [ls, w] of ex) if (JSON.stringify(toArr(mergeKLists(ls.map(mk)))) !== JSON.stringify(w)) return `example ${JSON.stringify(ls)} failed`;
  for (let t = 0; t < 3000; t++) {
    const k = Math.floor(Math.random() * 7);
    const ls = Array.from({ length: k }, () => Array.from({ length: Math.floor(Math.random() * 6) }, () => Math.floor(Math.random() * 21) - 10).sort((x, y) => x - y));
    const want = ls.flat().sort((x, y) => x - y);
    if (JSON.stringify(toArr(mergeKLists(ls.map(mk)))) !== JSON.stringify(want)) return `mismatch on ${JSON.stringify(ls)}`;
  }
  // the heap itself against sorting
  for (let t = 0; t < 500; t++) {
    const a = Array.from({ length: Math.floor(Math.random() * 30) }, () => Math.floor(Math.random() * 50));
    const pq = new PQ((x, y) => x - y); a.forEach((x) => pq.offer(x));
    const out = []; while (!pq.isEmpty()) out.push(pq.poll());
    if (JSON.stringify(out) !== JSON.stringify([...a].sort((x, y) => x - y))) return 'heap broken';
  }
  return true;
}

function dryRun() {
  const ls = [[1, 4, 5], [1, 3, 4], [2, 6]];
  const tr = [];
  const out = toArr(mergeKLists(ls.map(mk), tr));
  const rows = tr.map((s, i) => [
    `${i + 1}`,
    `poll <b>${s.took}</b>`,
    s.pushed === null ? 'its list is finished → nothing to add' : `add its next node <b>${s.pushed}</b>`,
    s.heap.length ? c(A(s.heap)) : c('[ ]'),
    list(s.out, { end: '', hl: { [s.out.length - 1]: 'good' } }),
  ]);
  return `
${ls.map((l, i) => list(l, { label: `lists[${i}]` })).join('')}
<p>First, the head of every non-empty list goes into the min-heap: ${c('[1, 1, 2]')}. The heap holds at most one node per list, so at most k nodes.</p>
${table(['#', 'take smallest', 'refill from the same list', 'heap values after', 'result so far'], rows)}
<p><b>Output:</b> ${c(A(out))}. ✔ Matches the expected answer.</p>
${note('info', `The heap is shown sorted for reading. Inside, it is only partly ordered: the smallest is always on top, which is all we need.`)}`;
}

export default {
  id: 23,
  pattern: ['Linked List', 'Heap (Priority Queue)', 'K-way merge'],
  explain: `
<p>You get an array of ${c('k')} linked lists. Each list is already sorted ascending. Merge them all into <b>one</b> sorted list and return its head.</p>
<ul>
<li>${c('k')} can be 0, and some lists can be empty.</li>
<li>Up to 10<sup>4</sup> lists and 10<sup>4</sup> nodes in total.</li>
</ul>
${list([1, 4, 5], { label: 'list 0' })}${list([1, 3, 4], { label: 'list 1' })}${list([2, 6], { label: 'list 2' })}
${list([1, 1, 2, 3, 4, 4, 5, 6], { label: 'merged', hl: Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i, 'good'])) })}`,

  intuition: `
<p>The next node of the answer is always one of the <b>current heads</b>: the smallest one. With two lists that's one comparison (LeetCode 21). With k lists, scanning all heads each time costs O(k) per node.</p>
<p>A <b>min-heap</b> of the current heads gives the smallest in O(log k). After taking a node, its ${c('next')} becomes that list's new head, so push it.</p>
${flow(['push all non-null heads', 'poll smallest → append to result', 'push its next (if any)', 'repeat until heap empty'])}
${note('key', `The heap never holds more than k nodes, one per list. That's why each step costs O(log k) rather than O(log N).`)}`,

  approaches: [
    {
      name: 'Min-heap of list heads',
      code: '23',
      algorithm: [
        `Create a ${c('PriorityQueue<ListNode>')} ordered by ${c('val')}.`,
        `Push the head of every non-null list.`,
        `Make a ${c('dummy')} node and a ${c('tail')} pointer.`,
        `While the heap is not empty: poll the smallest node, attach it at ${c('tail.next')}, move ${c('tail')}.`,
        `&nbsp;&nbsp;If that node has a ${c('next')}, push it.`,
        `Return ${c('dummy.next')}.`,
      ],
      complexity: { time: 'O(N log k)', space: 'O(k)', why: 'N = total nodes. Every node is pushed and polled once, and each heap operation costs O(log k) because the heap has at most k nodes. The nodes are reused; only the heap takes extra space.' },
      notes: note('info', `The comparator ${c('a.val - b.val')} can overflow in general (for example ${c('Integer.MIN_VALUE - 1')}). Here values are between −10<sup>4</sup> and 10<sup>4</sup>, so the difference is at most 2 × 10<sup>4</sup> and it's safe. ${c('Integer.compare(a.val, b.val)')} is the always-safe habit to show in an interview.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Merge k sorted linked lists into one sorted list.'],
    ['Key observation', 'The next answer node is always the smallest among the current heads of the k lists.'],
    ['Data structure', 'A min-heap of the heads gives that smallest in O(log k). After polling a node, push its next so that list stays represented.'],
    ['Edge cases', 'Empty array, or empty lists inside it: only non-null heads are pushed, and an empty heap returns dummy.next = null.'],
    ['Complexity', 'O(N log k) time for N total nodes, O(k) heap space.'],
    ['Alternative', 'Divide and conquer: merge lists in pairs (like merge sort). Also O(N log k), with O(1) extra space apart from recursion.'],
    ['Comparator detail', 'a.val - b.val is fine for these bounds, but Integer.compare avoids overflow in general.'],
  ],
};
