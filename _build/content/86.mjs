import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked-list toolkit (local to this file) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const fromArr = (a) => { const d = new ListNode(-1); let t = d; for (const v of a) t = t.next = new ListNode(v); return d.next; };
const toArr = (h) => { const out = []; let guard = 0; while (h) { out.push(h.val); h = h.next; if (++guard > 1e5) throw new Error('cycle left in list'); } return out; };
const chain = (d, stop) => { const out = []; let h = d.next; while (h) { out.push(h.val); if (h === stop) break; h = h.next; } return out; };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(head, x, trace) {
  const small = new ListNode(-1);
  const large = new ListNode(-1);
  let smallTail = small;
  let largeTail = large;
  let current = head;
  while (current !== null) {
    const v = current.val;
    if (current.val < x) {
      smallTail.next = current;
      smallTail = smallTail.next;
    } else {
      largeTail.next = current;
      largeTail = largeTail.next;
    }
    current = current.next;
    // chain() stops at each tail, because the tail's old next pointer is still set
    trace && trace.push({ v, side: v < x ? 'small' : 'large', small: chain(small, smallTail), large: chain(large, largeTail) });
  }
  smallTail.next = large.next;
  largeTail.next = null;
  return small.next;
}

const ref = (a, x) => [...a.filter((v) => v < x), ...a.filter((v) => v >= x)];

export function tests() {
  const ex = [[[1, 4, 3, 2, 5, 2], 3, [1, 2, 2, 4, 3, 5]], [[2, 1], 2, [1, 2]]];
  for (const [a, x, want] of ex) if (JSON.stringify(toArr(solve(fromArr(a), x))) !== JSON.stringify(want)) return `example failed ${a} x=${x}`;
  if (solve(null, 0) !== null) return 'empty list failed';
  if (JSON.stringify(toArr(solve(fromArr([5, 6]), 1))) !== '[5,6]') return 'all large failed';
  if (JSON.stringify(toArr(solve(fromArr([5, 6]), 10))) !== '[5,6]') return 'all small failed';
  for (let t = 0; t < 3000; t++) {
    const len = Math.floor(Math.random() * 15);
    const a = Array.from({ length: len }, () => Math.floor(Math.random() * 11) - 5);
    const x = Math.floor(Math.random() * 15) - 7;
    if (JSON.stringify(toArr(solve(fromArr(a), x))) !== JSON.stringify(ref(a, x))) return `random failed ${a} x=${x}`;
  }
  return true;
}

function dryRun() {
  const a = [1, 4, 3, 2, 5, 2], x = 3;
  const tr = [];
  const out = toArr(solve(fromArr(a), x, tr));
  const rows = tr.map((r, k) => [
    k + 1,
    c(String(r.v)),
    r.side === 'small' ? `${r.v} &lt; ${x} → small list` : `${r.v} ≥ ${x} → large list`,
    list(['S', ...r.small], { end: '', hl: { [r.small.length]: r.side === 'small' ? 'good' : '', 0: 'dim' } }),
    list(['L', ...r.large], { end: '', hl: { [r.large.length]: r.side === 'large' ? 'warn' : '', 0: 'dim' } }),
  ]);
  const last = tr[tr.length - 1];
  return `
<p>Input: ${c('head = [1,4,3,2,5,2]')}, ${c('x = 3')}. ${c('S')} and ${c('L')} are the two dummy heads (${c('small')} and ${c('large')}).</p>
${list(a, { hl: Object.fromEntries(a.map((v, i) => [i, v < x ? 'good' : 'warn'])) })}
${cap(`Green nodes are &lt; 3, orange nodes are ≥ 3.`)}
${table(['step', 'node', 'goes to', 'small list', 'large list'], rows)}
<h4>Join the two lists</h4>
<p>${c('smallTail.next = large.next')} attaches the large list after the last small node. ${c('largeTail.next = null')} ends the list.</p>
${list(['S', ...last.small, ...last.large], { hl: { 0: 'dim', ...Object.fromEntries(out.map((v, i) => [i + 1, v < x ? 'good' : 'warn'])) }, ptr: { [last.small.length]: 'smallTail', [out.length]: 'largeTail' } })}
${note('warn', `Why ${c('largeTail.next = null')} is needed: the last large node here is ${c('5')}, and its old ${c('next')} still points to the final ${c('2')}, which is now in the small list. Without the cut, the result would loop forever.`)}
<p>Return ${c('small.next')}. <b>Output:</b> ${c(JSON.stringify(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 86,
  pattern: ['Linked List', 'Dummy Node'],
  explain: `
<p>You get a linked list and a number ${c('x')}. Rearrange the list so that all nodes with value <b>less than</b> ${c('x')} come first, then all nodes with value <b>greater than or equal to</b> ${c('x')}.</p>
<ul>
<li>Inside each group, keep the <b>original order</b>. (This is called a stable partition.)</li>
<li>${c('x')} does not have to be in the list.</li>
</ul>
${list([1, 4, 3, 2, 5, 2], { hl: { 0: 'good', 3: 'good', 5: 'good', 1: 'warn', 2: 'warn', 4: 'warn' } })}
${list([1, 2, 2, 4, 3, 5], { hl: { 0: 'good', 1: 'good', 2: 'good', 3: 'warn', 4: 'warn', 5: 'warn' } })}
${cap(`With ${c('x = 3')}: small values 1, 2, 2 (in order), then 4, 3, 5 (in order).`)}`,

  intuition: `
<p>Think of two queues at a counter: one for "small" people and one for "large" people. Walk down the list and send each node to the end of the right queue. At the end, put the large queue behind the small queue.</p>
${flow(['walk the list', 'val < x → append to small', 'else → append to large', 'small tail → large head', 'large tail → null'])}
<p>We use two <b>dummy heads</b> so we never need "is this list empty?" checks when appending. Appending to the end keeps the original order inside each group.</p>
${note('key', `No new nodes are created. We only re-link the existing nodes, so extra space is O(1).`)}`,

  approaches: [
    {
      name: 'Two dummy lists (small / large), then join',
      code: '86',
      algorithm: [
        `Create two dummy nodes ${c('small')} and ${c('large')}. Set ${c('smallTail = small')}, ${c('largeTail = large')}.`,
        `Walk ${c('current')} through the list:`,
        `&nbsp;&nbsp;If ${c('current.val < x')}, attach it after ${c('smallTail')} and move ${c('smallTail')} forward.`,
        `&nbsp;&nbsp;Otherwise attach it after ${c('largeTail')} and move ${c('largeTail')} forward.`,
        `Join: ${c('smallTail.next = large.next')}.`,
        `End the list: ${c('largeTail.next = null')}.`,
        `Return ${c('small.next')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over the list. Only two dummy nodes and a few pointers are added.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Partition a linked list around x: nodes less than x first, then the rest, keeping the original order inside each part.'],
    ['The approach', 'Build two lists while walking once: one for values < x, one for values ≥ x. Append each node to the tail of the right list. Then connect the small list to the large list.'],
    ['Why dummy heads', 'They remove the special case of appending to an empty list, and make the final join one line.'],
    ['Important detail', 'Set largeTail.next = null at the end. The last large node may still point to a node that went to the small list, which would create a cycle.'],
    ['Complexity', 'O(n) time, O(1) extra space, since nodes are re-linked, not copied.'],
    ['Edge cases', 'Empty list, all nodes small, all nodes large. The dummies make all of them work without special code.'],
  ],
};
