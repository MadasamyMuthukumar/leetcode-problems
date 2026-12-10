import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked-list toolkit (local to this file) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const fromArr = (a) => { const d = new ListNode(-1); let t = d; for (const v of a) t = t.next = new ListNode(v); return d.next; };
const toArr = (h) => { const out = []; while (h) { out.push(h.val); h = h.next; } return out; };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(head, trace) {
  const dummy = new ListNode(-1);
  dummy.next = head;
  let current = head;
  let prev = dummy;
  while (current !== null) {
    const start = current.val;
    if (current.next !== null && current.val === current.next.val) {
      let run = 1;
      while (current.next !== null && current.val === current.next.val) {
        current = current.next;
        run++;
      }
      prev.next = current.next;
      trace && trace.push({ val: start, dup: run, prev: prev.val, link: current.next ? current.next.val : null, res: toArr(dummy.next) });
    } else {
      prev = current;
      trace && trace.push({ val: start, dup: 0, prev: prev.val, res: toArr(dummy.next) });
    }
    current = current.next;
  }
  return dummy.next;
}

function ref(a) {
  const cnt = new Map();
  for (const v of a) cnt.set(v, (cnt.get(v) || 0) + 1);
  return a.filter((v) => cnt.get(v) === 1);
}

export function tests() {
  const ex = [[[1, 2, 3, 3, 4, 4, 5], [1, 2, 5]], [[1, 1, 1, 2, 3], [2, 3]]];
  for (const [a, want] of ex) if (JSON.stringify(toArr(solve(fromArr(a)))) !== JSON.stringify(want)) return `example failed ${a}`;
  if (solve(null) !== null) return 'empty list failed';
  if (JSON.stringify(toArr(solve(fromArr([4])))) !== '[4]') return 'single node failed';
  if (solve(fromArr([3, 3, 3])) !== null) return 'all duplicates failed';
  if (JSON.stringify(toArr(solve(fromArr([1, 2, 2])))) !== '[1]') return 'duplicates at tail failed';
  for (let t = 0; t < 3000; t++) {
    const len = Math.floor(Math.random() * 20);
    const a = Array.from({ length: len }, () => Math.floor(Math.random() * 7) - 3).sort((x, y) => x - y);
    if (JSON.stringify(toArr(solve(fromArr(a)))) !== JSON.stringify(ref(a))) return `random failed ${a}`;
  }
  return true;
}

function dryRun() {
  const a = [1, 2, 3, 3, 4, 4, 5];
  const tr = [];
  const out = toArr(solve(fromArr(a), tr));
  const rows = tr.map((r, k) => [
    k + 1,
    c(String(r.val)),
    r.dup
      ? `next is also ${r.val} → skip the whole run of ${r.dup} × ${c(String(r.val))}, then ${c('prev.next = ' + (r.link === null ? 'null' : r.link))}`
      : `next is different → ${c(String(r.val))} is unique, ${c('prev')} moves onto it`,
    r.prev === -1 ? 'dummy' : r.prev,
    list(r.res),
  ]);
  return `
<p>Input: ${c('head = [1,2,3,3,4,4,5]')}. ${c('D')} is the dummy, ${c('prev')} starts on it, ${c('cur')} starts on the head.</p>
${list(['D', ...a], { ptr: { 0: 'prev', 1: 'cur' }, hl: { 0: 'dim', 1: 'focus' } })}
${table(['step', 'cur.val', 'what happens', 'prev after', 'list after (from dummy.next)'], rows, { hlRows: tr.map((r, k) => (r.dup ? k : -1)).filter((k) => k >= 0) })}
<p>Zoom in on step 3 (the run of 3s):</p>
${list(['D', 1, 2, 3, 3, 4, 4, 5], { ptr: { 2: 'prev', 4: 'cur' }, hl: { 0: 'dim', 2: 'focus', 3: 'bad', 4: 'bad', 5: 'good' } })}
${cap(`The inner loop moved cur to the <b>last</b> 3. Now ${c('prev.next = cur.next')} links 2 straight to 4 (green). Both 3s are gone, and prev stays on 2.`)}
${note('info', `prev only moves onto a node when we are sure it is unique. That is why after removing 3s, prev is still on 2, ready to cut out the 4s too.`)}
<p><b>Output:</b> ${c(JSON.stringify(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 82,
  pattern: ['Linked List', 'Dummy Node'],
  explain: `
<p>You get a <b>sorted</b> linked list. If a value appears more than once, remove <b>every</b> node with that value (not just the extra copies). Keep only values that appear exactly once.</p>
<ul>
<li>This is harder than #83. There we kept one copy; here <b>all</b> copies go.</li>
<li>The head itself can be removed, e.g. ${c('[1,1,1,2,3]')} → ${c('[2,3]')}.</li>
</ul>
${list([1, 2, 3, 3, 4, 4, 5], { hl: { 2: 'bad', 3: 'bad', 4: 'bad', 5: 'bad' } })}
${cap(`All 3s and 4s go away. Result: ${c('[1,2,5]')}.`)}`,

  intuition: `
<p>To delete a whole group, we must link the node <b>before</b> the group to the node <b>after</b> it. So we keep two pointers:</p>
<ul>
<li>${c('prev')}: the last node we know is unique (kept in the answer).</li>
<li>${c('current')}: the node we are checking now.</li>
</ul>
<p>If ${c('current')} has the same value as the next node, walk ${c('current')} to the last copy, then cut the whole group with ${c('prev.next = current.next')}. Otherwise ${c('current')} is unique, so ${c('prev')} moves onto it.</p>
${flow(['cur.val == cur.next.val ?', 'yes: skip to last copy, prev.next = cur.next', 'no: prev = cur', 'cur = cur.next'])}
${note('key', `Start ${c('prev')} on a <b>dummy</b> node before the head. If the head's value is duplicated, ${c('dummy.next')} simply changes, and we return ${c('dummy.next')}.`)}`,

  approaches: [
    {
      name: 'Dummy node + prev / current pointers',
      code: '82',
      algorithm: [
        `Create ${c('dummy')} with ${c('dummy.next = head')}. Set ${c('prev = dummy')}, ${c('current = head')}.`,
        `While ${c('current != null')}:`,
        `&nbsp;&nbsp;If ${c('current.next')} exists and has the same value: move ${c('current')} forward while the next value is the same (now it is on the last copy). Then set ${c('prev.next = current.next')} to cut out the whole group.`,
        `&nbsp;&nbsp;Otherwise ${c('current')} is unique: set ${c('prev = current')}.`,
        `&nbsp;&nbsp;Move ${c('current = current.next')}.`,
        `Return ${c('dummy.next')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'current visits each node once (the inner loop just moves it faster). Only a few pointers are used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Given a sorted list, remove every value that occurs more than once, keeping only values that occur exactly once.'],
    ['Key observation', 'Sorted means each value forms one contiguous group. I either keep a group (size 1) or delete it completely.'],
    ['The approach', 'Keep prev on the last confirmed unique node and current scanning ahead. If current starts a group of duplicates, move current to its end and link prev.next past the group. Otherwise advance prev.'],
    ['Why a dummy node', 'The head can be part of a duplicate group. With a dummy in front, deleting the head is the same as deleting any other group.'],
    ['Complexity', 'O(n) time, one pass. O(1) extra space.'],
    ['Edge cases', 'Empty list, all nodes equal (result is empty), duplicates at the very end (prev.next becomes null).'],
  ],
};
