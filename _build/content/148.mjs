import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
const mk = (a) => { const d = { val: -1, next: null }; let t = d; for (const v of a) { t.next = { val: v, next: null }; t = t.next; } return d.next; };
const toArr = (h) => { const o = []; for (let n = h; n; n = n.next) o.push(n.val); return o; };

function sortList(head, trace, depth = 0) {
  if (head === null || head.next === null) {
    trace && trace.push({ kind: 'base', depth, a: toArr(head) });
    return head;
  }
  let slow = head, fast = head;
  while (fast.next !== null && fast.next.next !== null) { slow = slow.next; fast = fast.next.next; }
  const mid = slow.next;
  slow.next = null;
  trace && trace.push({ kind: 'split', depth, l: toArr(head), r: toArr(mid) });
  const leftList = sortList(head, trace, depth + 1);
  const rightList = sortList(mid, trace, depth + 1);
  const out = merge(leftList, rightList, trace, depth);
  return out;
}
function merge(l1, l2, trace, depth) {
  const a = toArr(l1), b = toArr(l2);
  const dummy = { val: -1, next: null };
  let tail = dummy;
  while (l1 !== null && l2 !== null) {
    if (l1.val <= l2.val) { tail.next = l1; l1 = l1.next; } else { tail.next = l2; l2 = l2.next; }
    tail = tail.next;
  }
  if (l1 !== null) tail.next = l1;
  if (l2 !== null) tail.next = l2;
  trace && trace.push({ kind: 'merge', depth, a, b, out: toArr(dummy.next) });
  return dummy.next;
}

export function tests() {
  const ex = [[[4, 2, 1, 3], [1, 2, 3, 4]], [[-1, 5, 3, 4, 0], [-1, 0, 3, 4, 5]], [[], []]];
  for (const [a, w] of ex) if (JSON.stringify(toArr(sortList(mk(a)))) !== JSON.stringify(w)) return `example ${JSON.stringify(a)} failed`;
  for (let t = 0; t < 3000; t++) {
    const n = Math.floor(Math.random() * 40);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 21) - 10);
    // every original node must be reused (no new nodes) and the result sorted
    const head = mk(a);
    const nodes = new Set(); for (let x = head; x; x = x.next) nodes.add(x);
    const out = sortList(head);
    const got = toArr(out);
    if (JSON.stringify(got) !== JSON.stringify([...a].sort((x, y) => x - y))) return `mismatch on ${JSON.stringify(a)}`;
    let cnt = 0; for (let x = out; x; x = x.next) { if (!nodes.has(x)) return 'created a new node'; cnt++; }
    if (cnt !== n) return 'lost or duplicated nodes';
  }
  return true;
}

function dryRun() {
  const tr = [];
  const out = toArr(sortList(mk([4, 2, 1, 3]), tr));
  const ind = (d) => '&nbsp;&nbsp;&nbsp;&nbsp;'.repeat(d);
  const rows = tr.map((s) => {
    if (s.kind === 'split') return [`${ind(s.depth)}split`, `slow stops at the end of the first half → cut after it`, list(s.l, { hl: Object.fromEntries(s.l.map((_, i) => [i, 'focus'])) }) + list(s.r, { hl: Object.fromEntries(s.r.map((_, i) => [i, 'warn'])) })];
    if (s.kind === 'base') return [`${ind(s.depth)}base`, `0 or 1 node → already sorted, return it`, list(s.a)];
    return [`${ind(s.depth)}merge`, `merge ${c(JSON.stringify(s.a))} and ${c(JSON.stringify(s.b))}: repeatedly take the smaller head`, list(s.out, { hl: Object.fromEntries(s.out.map((_, i) => [i, 'good'])) })];
  });
  return `
<p>Example 1: ${c('head = [4,2,1,3]')}. Indentation shows recursion depth.</p>
${list([4, 2, 1, 3], { label: 'head' })}
<h4>Finding the middle on ${c('[4,2,1,3]')}</h4>
${table(['step', 'slow', 'fast', 'fast.next && fast.next.next?'], [
  ['start', '4', '4', 'yes (2 and 1 exist)'],
  ['move', '2', '1', 'no (1.next = 3, 3.next = null) → stop'],
], { compact: true })}
${list([4, 2, 1, 3], { ptr: { 1: 'slow', 2: 'fast' }, hl: { 1: 'focus' } })}
${cap(`${c('mid = slow.next')} = 3rd node, then ${c('slow.next = null')} cuts the list into [4,2] and [1,3].`)}
${note('info', `Starting ${c('fast')} at ${c('head')} and checking ${c('fast.next.next')} makes ${c('slow')} stop at the <b>end of the first half</b>. For 2 nodes, slow stays on node 1, so the split is 1 + 1. If slow went one step further, a 2-node list would never shrink and the recursion would never end.`)}
<h4>Whole recursion</h4>
${table(['call', 'what happens', 'list(s)'], rows)}
<p><b>Output:</b> ${c(JSON.stringify(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 148,
  pattern: ['Linked List', 'Merge Sort', 'Fast & Slow Pointers'],
  explain: `
<p>You get the ${c('head')} of a singly linked list. Return the list sorted in <b>ascending</b> order.</p>
<ul>
<li>Up to 5 × 10<sup>4</sup> nodes, so O(n²) sorts are too slow.</li>
<li>Follow-up: O(n log n) time and O(1) extra memory.</li>
</ul>
${list([4, 2, 1, 3], { label: 'in' })}${list([1, 2, 3, 4], { label: 'out', hl: { 0: 'good', 1: 'good', 2: 'good', 3: 'good' } })}`,

  intuition: `
<p>Which O(n log n) sort fits a linked list?</p>
${table(['sort', 'needs', 'good for lists?'], [
  ['quick sort', 'random access for pivot / partition swaps', 'awkward'],
  ['heap sort', 'random access by index', 'no'],
  ['<b>merge sort</b>', 'split in half + merge two sorted sequences', '<b>yes</b>: merging lists is just relinking nodes'],
], { compact: true })}
${flow(['find middle (slow/fast)', 'cut into two halves', 'sort each half (recursion)', 'merge the two sorted halves'])}
${note('key', `Merging two sorted lists is exactly LeetCode 21. It needs no extra array: you just move ${c('next')} pointers. So the only extra memory is the recursion stack.`)}`,

  approaches: [
    {
      name: 'Top-down merge sort (slow/fast split + merge)',
      code: '148',
      algorithm: [
        `If the list has 0 or 1 node, return it.`,
        `Find the middle: ${c('slow')} and ${c('fast')} start at ${c('head')}. While ${c('fast.next')} and ${c('fast.next.next')} exist, move slow 1 step and fast 2 steps.`,
        `${c('mid = slow.next')}, then ${c('slow.next = null')} to cut the list in two.`,
        `Sort both halves recursively.`,
        `Merge them: a dummy node and a ${c('tail')} pointer; always attach the smaller head (${c('<=')} keeps it stable), then attach whatever is left.`,
      ],
      complexity: { time: 'O(n log n)', space: 'O(log n)', why: 'Each level of recursion does O(n) work splitting and merging, and halving gives log n levels. No arrays are allocated; the call stack is log n deep.' },
      notes: note('info', `Two small notes. (1) In the source file this solution had no "148." heading and an extra closing ${c('}')} after the class; the code shown here leaves that stray brace out. (2) The follow-up asks for O(1) memory. The recursion uses O(log n) stack, so a strict O(1) answer is the <b>bottom-up</b> version: merge runs of size 1, 2, 4, … in a loop. Most interviewers accept the top-down version and are happy if you mention bottom-up.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Sort a singly linked list ascending, ideally in O(n log n) time.'],
    ['Pick the algorithm', 'Merge sort fits lists best: splitting needs only a middle pointer, and merging two sorted lists just relinks nodes with no extra array.'],
    ['Find the middle', 'Slow and fast pointers from head; stop when fast.next or fast.next.next is null, so slow ends at the end of the first half. Then cut with slow.next = null.'],
    ['Recurse and merge', 'Sort each half, then merge with a dummy head, always taking the smaller node.'],
    ['Why it terminates', 'Each split leaves both halves non-empty and strictly smaller; for 2 nodes it splits 1 + 1.'],
    ['Complexity', 'O(n log n) time, O(log n) stack space.'],
    ['Follow-up', 'For true O(1) space, do bottom-up merge sort: repeatedly merge sublists of size 1, 2, 4 … by walking the list.'],
  ],
};
