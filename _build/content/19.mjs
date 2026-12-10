import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked-list toolkit (local to this file) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const fromArr = (a) => { const d = new ListNode(-1); let t = d; for (const v of a) t = t.next = new ListNode(v); return d.next; };
const toArr = (h) => { const out = []; while (h) { out.push(h.val); h = h.next; } return out; };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(head, n, trace) {
  const dummy = new ListNode(-1);
  dummy.next = head;
  let slow = dummy;
  let fast = dummy;
  for (let i = 0; i < n; i++) {
    fast = fast.next;
    trace && trace.push({ phase: 'gap', i, slow: slow.val, fast: fast.val });
  }
  while (fast.next !== null) {
    slow = slow.next;
    fast = fast.next;
    trace && trace.push({ phase: 'walk', slow: slow.val, fast: fast.val });
  }
  trace && (trace.removed = slow.next.val, trace.slowAt = slow.val);
  slow.next = slow.next.next;
  return dummy.next;
}

const ref = (a, n) => a.filter((_, i) => i !== a.length - n);

export function tests() {
  const ex = [[[1, 2, 3, 4, 5], 2, [1, 2, 3, 5]], [[1], 1, []], [[1, 2], 1, [1]]];
  for (const [a, n, want] of ex) if (JSON.stringify(toArr(solve(fromArr(a), n))) !== JSON.stringify(want)) return `example failed ${a} n=${n}`;
  if (JSON.stringify(toArr(solve(fromArr([1, 2]), 2))) !== '[2]') return 'remove head failed';
  for (let t = 0; t < 3000; t++) {
    const len = 1 + Math.floor(Math.random() * 30);
    const a = Array.from({ length: len }, () => Math.floor(Math.random() * 101));
    const n = 1 + Math.floor(Math.random() * len);
    if (JSON.stringify(toArr(solve(fromArr(a), n))) !== JSON.stringify(ref(a, n))) return `random failed ${a} n=${n}`;
  }
  return true;
}

// Draw dummy + list with slow/fast labels. Positions: 0 = dummy, k = k-th node.
function view(a, s, f, extra = {}) {
  const vals = ['D', ...a];
  const ptr = {};
  const add = (i, l) => { ptr[i] = ptr[i] ? [].concat(ptr[i], l) : l; };
  add(s, 'slow');
  add(f, 'fast');
  const hl = { 0: 'dim', ...extra };
  if (!(s in extra)) hl[s] = s === 0 ? 'dim' : 'focus';
  if (!(f in extra)) hl[f] = 'warn';
  return list(vals, { ptr, hl });
}

function dryRun() {
  const a = [1, 2, 3, 4, 5], n = 2;
  const tr = [];
  const out = toArr(solve(fromArr(a), n, tr));
  // positions: dummy=0, node with value v at index i -> i+1
  const pos = (v) => (v === -1 ? 0 : a.indexOf(v) + 1);
  const rows = tr.map((r, k) => [
    k + 1,
    r.phase === 'gap' ? `gap step i=${r.i}: move only fast` : 'move both one step',
    r.slow === -1 ? 'dummy' : r.slow,
    r.fast,
    r.phase === 'walk' ? (tr[k + 1] ? 'fast.next exists → keep going' : '<b>fast.next == null → stop</b>') : '',
  ]);
  const afterGap = tr[n - 1];
  const last = tr[tr.length - 1];
  return `
<p>Input: ${c('head = [1,2,3,4,5]')}, ${c('n = 2')}. We want to remove the 2nd node from the end, which is ${c('4')}. In the pictures, ${c('D')} is the dummy node.</p>
<h4>Start: both pointers on the dummy</h4>
${view(a, 0, 0)}
<h4>Phase 1: move fast ${n} steps ahead</h4>
${view(a, pos(afterGap.slow), pos(afterGap.fast))}
${cap(`Now there are exactly ${n} nodes between slow (exclusive) and fast (inclusive).`)}
<h4>Phase 2: move both until fast is on the last node</h4>
${table(['step', 'action', 'slow', 'fast', 'check'], rows)}
${view(a, pos(last.slow), pos(last.fast), { [pos(tr.removed)]: 'bad' })}
${cap(`fast is on the last node. slow is on ${c(String(tr.slowAt))}, the node <b>right before</b> the one to delete (red).`)}
<h4>Phase 3: unlink</h4>
<p>${c('slow.next = slow.next.next')} makes ${c(String(tr.slowAt))} point to ${c('5')}, skipping ${c(String(tr.removed))}.</p>
${list(out, { hl: { 2: 'good' } })}
<p><b>Output:</b> ${c(JSON.stringify(out))}. ✔ Matches the expected answer.</p>
${note('info', `Why the dummy matters: with ${c('head = [1]')}, ${c('n = 1')}, fast moves to ${c('1')}, fast.next is null at once, so slow stays on the dummy. ${c('dummy.next = null')} removes the head and we return ${c('[]')}. No special case needed.`)}`;
}

export default {
  id: 19,
  pattern: ['Linked List', 'Two Pointers'],
  explain: `
<p>You get a linked list and a number ${c('n')}. Remove the node that is ${c('n')}-th <b>from the end</b>, and return the head of the list.</p>
<ul>
<li>${c('n = 1')} means the last node. ${c('n = length')} means the first node (the head).</li>
<li>${c('n')} is always valid: ${c('1 <= n <= size')}.</li>
<li>The follow-up asks: can you do it in <b>one pass</b>?</li>
</ul>
${list([1, 2, 3, 4, 5], { hl: { 3: 'bad' }, ptr: { 3: '2nd from end' } })}
${cap(`With ${c('n = 2')}, node ${c('4')} goes away → ${c('[1,2,3,5]')}.`)}`,

  intuition: `
<p>In a singly linked list we can't walk backwards, and we don't know the length. The easy way is two passes: count the length ${c('L')}, then walk ${c('L - n')} steps. But we can do it in one pass.</p>
<p><b>Trick: keep a fixed gap.</b> Put ${c('fast')} ${c('n')} nodes ahead of ${c('slow')}. Then move both together. When ${c('fast')} reaches the last node, ${c('slow')} is exactly one node <b>before</b> the node to delete.</p>
${flow(['dummy → head', `fast moves n steps`, 'move both until fast.next == null', 'slow.next = slow.next.next'])}
${note('key', `Start both pointers at a <b>dummy</b> node placed before the head. Then "the node before the target" always exists, even when the target is the head itself.`)}`,

  approaches: [
    {
      name: 'Dummy node + fast/slow pointers with a gap of n',
      code: '19',
      algorithm: [
        `Create ${c('dummy')} with ${c('dummy.next = head')}. Set ${c('slow = fast = dummy')}.`,
        `Move ${c('fast')} forward ${c('n')} times.`,
        `While ${c('fast.next != null')}: move ${c('slow')} and ${c('fast')} one step each.`,
        `Now ${c('slow.next')} is the node to remove. Do ${c('slow.next = slow.next.next')}.`,
        `Return ${c('dummy.next')} (the head may have changed).`,
      ],
      complexity: { time: 'O(L)', space: 'O(1)', why: 'fast walks the list once (L = number of nodes). Only a few pointers are used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Remove the n-th node counting from the end of a singly linked list and return the new head.'],
    ['Simple approach', 'Two passes: count the length L, then walk to node L − n and unlink the next one. O(L) time, O(1) space.'],
    ['One-pass idea', 'Use two pointers with a gap of n. When the front pointer reaches the last node, the back pointer sits just before the target.'],
    ['Why a dummy node', 'If n equals the length, the head itself must go. Starting from a dummy means the "node before the target" always exists, so there is no special case.'],
    ['Complexity', 'O(L) time in a single pass, O(1) extra space.'],
    ['Edge cases', 'Single node with n = 1 (result is empty), removing the head, removing the tail. All work because of the dummy.'],
  ],
};
