import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked-list toolkit (local to this file) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const fromArr = (a) => { const d = new ListNode(-1); let t = d; for (const v of a) t = t.next = new ListNode(v); return d.next; };
const toArr = (h) => { const out = []; while (h) { out.push(h.val); h = h.next; } return out; };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(head, trace) {
  let current = head;
  while (current !== null && current.next !== null) {
    if (current.val === current.next.val) {
      trace && trace.push({ cur: current.val, nxt: current.next.val, act: 'skip' });
      current.next = current.next.next;
    } else {
      trace && trace.push({ cur: current.val, nxt: current.next.val, act: 'move' });
      current = current.next;
    }
    trace && trace.push({ snap: toArr(head), at: current.val, curNode: current, head });
  }
  return head;
}

const ref = (a) => a.filter((v, i) => i === 0 || v !== a[i - 1]);

export function tests() {
  const ex = [[[1, 1, 2], [1, 2]], [[1, 1, 2, 3, 3], [1, 2, 3]]];
  for (const [a, want] of ex) if (JSON.stringify(toArr(solve(fromArr(a)))) !== JSON.stringify(want)) return `example failed ${a}`;
  if (solve(null) !== null) return 'empty list failed';
  if (JSON.stringify(toArr(solve(fromArr([7])))) !== '[7]') return 'single node failed';
  if (JSON.stringify(toArr(solve(fromArr([2, 2, 2, 2])))) !== '[2]') return 'all same failed';
  for (let t = 0; t < 3000; t++) {
    const len = Math.floor(Math.random() * 20);
    const a = Array.from({ length: len }, () => Math.floor(Math.random() * 7) - 3).sort((x, y) => x - y);
    if (JSON.stringify(toArr(solve(fromArr(a)))) !== JSON.stringify(ref(a))) return `random failed ${a}`;
  }
  return true;
}

function dryRun() {
  const a = [1, 1, 2, 3, 3];
  const tr = [];
  const out = toArr(solve(fromArr(a), tr));
  const rows = [];
  const pics = [];
  for (let k = 0; k < tr.length; k += 2) {
    const step = tr[k], snap = tr[k + 1];
    // index of current inside the snapshot list
    let idx = 0, h = snap.head;
    while (h && h !== snap.curNode) { h = h.next; idx++; }
    rows.push([
      rows.length + 1,
      `${c(String(step.cur))} vs ${c(String(step.nxt))}`,
      step.act === 'skip' ? `equal → skip the next node (${c('current.next = current.next.next')})` : `different → move ${c('current')} forward`,
      list(snap.snap, { ptr: { [idx]: 'cur' }, hl: { [idx]: 'focus' } }),
    ]);
  }
  pics.push(list(a, { ptr: { 0: 'cur' }, hl: { 0: 'focus', 1: 'bad' } }));
  return `
<p>Input: ${c('head = [1,1,2,3,3]')}. ${c('cur')} starts at the head.</p>
${pics[0]}
${cap(`cur = 1 and the next node is also 1 (red), so the next node must go.`)}
${table(['step', 'compare cur with next', 'action', 'list after'], rows)}
${note('info', `Look at step 1: after skipping, ${c('cur')} does <b>not</b> move. It stays on ${c('1')} and compares again with the new next node. This is what removes long runs like ${c('[2,2,2,2]')}.`)}
<p>The loop stops when ${c('cur.next == null')} (cur is on the last node).</p>
<p><b>Output:</b> ${c(JSON.stringify(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 83,
  pattern: ['Linked List'],
  explain: `
<p>You get a <b>sorted</b> linked list. Some values appear more than once. Keep <b>one copy</b> of each value and remove the extra copies. Return the head.</p>
<ul>
<li>Because the list is sorted, equal values are always <b>next to each other</b>.</li>
<li>The list can be empty (0 nodes).</li>
</ul>
${list([1, 1, 2, 3, 3], { hl: { 1: 'bad', 4: 'bad' } })}
${cap(`The red nodes are extra copies. Result: ${c('[1,2,3]')}.`)}`,

  intuition: `
<p>Since duplicates sit side by side, we only need to compare each node with the <b>very next</b> node.</p>
<ul>
<li>If they are equal, the next node is a duplicate. Unlink it: ${c('current.next = current.next.next')}. Don't move ${c('current')} yet, because the new next node might be a duplicate too.</li>
<li>If they are different, ${c('current')} is done. Move to the next node.</li>
</ul>
${flow(['cur.val == cur.next.val ?', 'yes: unlink next (stay)', 'no: cur = cur.next'])}
${list([2, 2, 2, 5], { ptr: { 0: 'cur' }, hl: { 0: 'focus', 1: 'bad', 2: 'bad' } })}
${cap('cur stays on the first 2 and unlinks both copies one by one, then moves to 5.')}
${note('key', `The head is never removed (the first copy is always kept), so we can return ${c('head')} directly. No dummy node is needed.`)}`,

  approaches: [
    {
      name: 'One pointer, unlink equal neighbours',
      code: '83',
      algorithm: [
        `Set ${c('current = head')}.`,
        `While ${c('current != null')} and ${c('current.next != null')}:`,
        `&nbsp;&nbsp;If ${c('current.val == current.next.val')}, skip the next node: ${c('current.next = current.next.next')}.`,
        `&nbsp;&nbsp;Otherwise move on: ${c('current = current.next')}.`,
        `Return ${c('head')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each step either removes one node or moves current forward one node, so there are at most n steps. Only one pointer is used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Given a sorted linked list, remove extra copies so each value appears exactly once.'],
    ['Key observation', 'Sorted means duplicates are adjacent, so comparing each node with its next node is enough.'],
    ['The approach', 'Walk with one pointer. If the next node has the same value, unlink it and stay. Otherwise, move forward.'],
    ['Why stay after unlinking', 'There may be three or more copies in a row. Staying lets me compare with the new next node.'],
    ['Complexity', 'O(n) time, O(1) extra space. The list is changed in place.'],
    ['Edge cases', 'Empty list and single node: the loop condition handles them and returns head as is. All values equal: only the first node remains.'],
  ],
};
