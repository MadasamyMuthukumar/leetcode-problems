import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked list helpers (local) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const build = (a) => a.reduceRight((next, v) => new ListNode(v, next), null);
const toArr = (h) => { const out = []; while (h) { out.push(h.val); h = h.next; } return out; };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(head, trace) {
  let current = head;
  let prev = null;
  while (current !== null) {
    const next = current.next;
    current.next = prev;
    prev = current;
    current = next;
    trace && trace.push({ done: toArr(prev), rest: toArr(current) });
  }
  return prev;
}

export function tests() {
  const ex = [[[1, 2, 3, 4, 5], [5, 4, 3, 2, 1]], [[1, 2], [2, 1]], [[], []]];
  for (const [a, want] of ex) if (JSON.stringify(toArr(solve(build(a)))) !== JSON.stringify(want)) return `example failed ${a}`;
  if (JSON.stringify(toArr(solve(build([7])))) !== '[7]') return 'single node failed';
  for (let k = 0; k < 3000; k++) {
    const a = Array.from({ length: Math.floor(Math.random() * 15) }, () => Math.floor(Math.random() * 21) - 10);
    // also check the same node objects are reused (in-place)
    const head = build(a);
    const nodes = [];
    for (let p = head; p; p = p.next) nodes.push(p);
    const r = solve(head);
    const got = [];
    for (let p = r; p; p = p.next) got.push(p);
    if (JSON.stringify(got.map((x) => x.val)) !== JSON.stringify([...a].reverse())) return `random failed ${a}`;
    if (got.some((x, i) => x !== nodes[nodes.length - 1 - i])) return `not in-place ${a}`;
  }
  return true;
}

function dryRun() {
  const a = [1, 2, 3, 4, 5];
  const tr = [];
  const out = toArr(solve(build(a), tr));
  const rows = tr.map((r, k) => [
    k + 1,
    a[k],
    `${a[k]}.next = ${k ? a[k - 1] : 'null'}`,
    `[${r.done.join(',')}]`,
    r.rest.length ? `[${r.rest.join(',')}]` : 'null',
  ]);
  const snap = (k) => {
    const r = tr[k];
    return `<div>${list(r.done, { label: 'prev', hl: { 0: 'good' }, ptr: { 0: 'prev' } })}${r.rest.length ? list(r.rest, { label: 'current', hl: { 0: 'focus' }, ptr: { 0: 'current' } }) : `<p>${c('current = null')}</p>`}${cap(`After step ${k + 1}: two separate chains. The reversed part starts at prev, the untouched part starts at current.`)}</div>`;
  };
  return `
<p>Input: ${c('head = [1,2,3,4,5]')}. Start with ${c('prev = null')} and ${c('current = head')}.</p>
${list(a, { ptr: { 0: 'current' }, hl: { 0: 'focus' } })}
<p>Every step does the same four lines: save ${c('next')}, flip ${c('current.next')} to ${c('prev')}, move ${c('prev')} forward, move ${c('current')} forward.</p>
${table(['step', 'current', 'flip', 'reversed chain (from prev)', 'rest (from current)'], rows)}
${snap(1)}
${snap(4)}
<p>${c('current')} is ${c('null')}, so the loop stops. Return ${c('prev')}.</p>
<p><b>Output:</b> ${c('[' + out.join(',') + ']')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 206,
  pattern: ['Linked List', 'In-place Reversal'],
  explain: `
<p>You get the ${c('head')} of a singly linked list. Reverse it, so the last node becomes the first, and return the new head.</p>
${list([1, 2, 3, 4, 5])}
${list([5, 4, 3, 2, 1])}
${cap('Example 1: before and after.')}
<ul>
<li>The list can be empty (return ${c('null')}) or have one node.</li>
<li>The follow-up asks for both an iterative and a recursive version.</li>
</ul>`,

  intuition: `
<p>We do not move any values. We just turn each arrow around. Node ${c('2')} used to point to ${c('3')}; afterwards it points to ${c('1')}.</p>
<p>The danger: once you change ${c('current.next')}, you lose the way to the rest of the list. So we <b>save it first</b> in ${c('next')}.</p>
${flow(['next = current.next', 'current.next = prev', 'prev = current', 'current = next'])}
<p>Picture three pointers walking down the list together:</p>
${list(['2', '1'], { label: 'done', ptr: { 0: 'prev' }, hl: { 0: 'good' } })}
${list(['3', '4', '5'], { label: 'todo', ptr: { 0: 'current', 1: 'next' }, hl: { 0: 'focus' } })}
${cap('After two steps. Next we point 3 back to 2, then move prev to 3 and current to 4.')}
${note('key', `When ${c('current')} becomes ${c('null')}, every arrow is flipped and ${c('prev')} is sitting on the old tail, which is the new head.`)}`,

  approaches: [
    {
      name: 'Iterative, three pointers',
      code: '206',
      algorithm: [
        `Set ${c('prev = null')} and ${c('current = head')}.`,
        `While ${c('current != null')}:`,
        `&nbsp;&nbsp;Save ${c('next = current.next')}.`,
        `&nbsp;&nbsp;Flip the arrow: ${c('current.next = prev')}.`,
        `&nbsp;&nbsp;Move forward: ${c('prev = current')}, ${c('current = next')}.`,
        `Return ${c('prev')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each node is visited once and its pointer flipped once. Only three pointer variables are used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Reverse a singly linked list in place and return the new head.'],
    ['The approach', 'Walk the list with prev and current. For each node, save current.next, point current.next back at prev, then step both pointers forward.'],
    ['Why save next', 'After flipping current.next I would lose the rest of the list, so I store it in a temp variable first.'],
    ['Ending', 'When current is null, prev is the old tail, which is the new head. This also handles an empty list (returns null) and a single node.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Recursive version', 'reverse(head): if head or head.next is null return head; newHead = reverse(head.next); head.next.next = head; head.next = null; return newHead. Same O(n) time but O(n) stack space.'],
    ['Why it matters', 'This three-pointer pattern is the building block for harder problems like Reverse Linked List II and Reverse Nodes in k-Group.'],
  ],
};
