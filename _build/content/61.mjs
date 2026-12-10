import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked-list toolkit (local to this file) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const fromArr = (a) => { const d = new ListNode(-1); let t = d; for (const v of a) t = t.next = new ListNode(v); return d.next; };
const toArr = (h) => { const out = []; let guard = 0; while (h) { out.push(h.val); h = h.next; if (++guard > 1e5) throw new Error('cycle left in list'); } return out; };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(head, k, trace) {
  let tail = head;
  let len = 1;
  if (head === null || k === 0) return head;
  while (tail.next !== null) {
    tail = tail.next;
    len++;
  }
  trace && (trace.len = len, trace.kIn = k);
  k = k % len;
  trace && (trace.k = k);
  tail.next = head;
  let newTail = head;
  trace && (trace.walk = [newTail.val]);
  for (let i = 1; i < len - k; i++) {
    newTail = newTail.next;
    trace && trace.walk.push(newTail.val);
  }
  const newHead = newTail.next;
  newTail.next = null;
  return newHead;
}

const ref = (a, k) => {
  if (!a.length) return [];
  const s = k % a.length;
  return [...a.slice(a.length - s), ...a.slice(0, a.length - s)];
};

export function tests() {
  const ex = [[[1, 2, 3, 4, 5], 2, [4, 5, 1, 2, 3]], [[0, 1, 2], 4, [2, 0, 1]]];
  for (const [a, k, want] of ex) if (JSON.stringify(toArr(solve(fromArr(a), k))) !== JSON.stringify(want)) return `example failed ${a} k=${k}`;
  if (solve(null, 5) !== null) return 'empty list failed';
  if (JSON.stringify(toArr(solve(fromArr([1, 2, 3]), 0))) !== '[1,2,3]') return 'k=0 failed';
  if (JSON.stringify(toArr(solve(fromArr([1, 2, 3]), 3))) !== '[1,2,3]') return 'k = len failed';
  if (JSON.stringify(toArr(solve(fromArr([1, 2, 3]), 6))) !== '[1,2,3]') return 'k multiple of len failed';
  if (JSON.stringify(toArr(solve(fromArr([9]), 2000000000))) !== '[9]') return 'single node huge k failed';
  for (let t = 0; t < 3000; t++) {
    const len = Math.floor(Math.random() * 12);
    const a = Array.from({ length: len }, () => Math.floor(Math.random() * 201) - 100);
    const k = Math.random() < 0.1 ? Math.floor(Math.random() * 2e9) : Math.floor(Math.random() * 30);
    if (JSON.stringify(toArr(solve(fromArr(a), k))) !== JSON.stringify(ref(a, k))) return `random failed ${a} k=${k}`;
  }
  return true;
}

function dryRun() {
  const a = [1, 2, 3, 4, 5], k = 2;
  const tr = {};
  const out = toArr(solve(fromArr(a), k, tr));
  const rows = tr.walk.map((v, i) => [i === 0 ? 'start' : `i = ${i}`, c(String(v)), i === tr.walk.length - 1 ? `<b>stop</b> (loop runs while i &lt; len − k = ${tr.len - tr.k})` : '']);
  const ntIdx = tr.len - tr.k - 1;
  return `
<p>Input: ${c('head = [1,2,3,4,5]')}, ${c('k = 2')}. Expected: ${c('[4,5,1,2,3]')}.</p>
<h4>Step 1: find the tail and the length</h4>
${list(a, { ptr: { 0: 'head', 4: 'tail' }, hl: { 4: 'focus' } })}
${cap(`tail walks to the last node. ${c('len = ' + tr.len)}.`)}
<h4>Step 2: shrink k</h4>
<p>${c(`k = k % len = ${tr.kIn} % ${tr.len} = ${tr.k}`)}. Rotating by ${tr.len} gives the same list back, so only the remainder matters.</p>
<h4>Step 3: close the ring</h4>
<p>${c('tail.next = head')}. Now 5 points back to 1, and the list is a circle.</p>
${list(a, { ptr: { 0: 'head', 4: 'tail' }, cycle: 0 })}
<h4>Step 4: walk to the new tail</h4>
<p>The new tail is at position ${c('len − k − 1 = ' + ntIdx)} (0-based). Start ${c('newTail')} at head and move ${c(String(tr.len - tr.k - 1))} times:</p>
${table(['loop', 'newTail on'], rows.map((r) => [r[0], r[1] + (r[2] ? ' ' + r[2] : '')]), { compact: true })}
${list(a, { ptr: { [ntIdx]: 'newTail', [ntIdx + 1]: 'newHead' }, hl: { [ntIdx]: 'warn', [ntIdx + 1]: 'good' }, cycle: 0 })}
<h4>Step 5: break the ring</h4>
<p>${c('newHead = newTail.next')} (node ${c(String(a[ntIdx + 1]))}), then ${c('newTail.next = null')}.</p>
${list(out, { hl: { 0: 'good', [out.length - 1]: 'warn' } })}
<p><b>Output:</b> ${c(JSON.stringify(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 61,
  pattern: ['Linked List', 'Two Pointers'],
  explain: `
<p>You get a linked list and a number ${c('k')}. <b>Rotate right</b> by ${c('k')}: take the last node and move it to the front, ${c('k')} times. Return the new head.</p>
<ul>
<li>The list can be empty.</li>
<li>${c('k')} can be huge (up to 2 × 10⁹), much bigger than the list length.</li>
</ul>
${list([1, 2, 3, 4, 5], { hl: { 3: 'good', 4: 'good' } })}
${list([4, 5, 1, 2, 3], { hl: { 0: 'good', 1: 'good' } })}
${cap(`With ${c('k = 2')}, the last two nodes move to the front.`)}`,

  intuition: `
<p>Moving one node at a time ${c('k')} times would be far too slow for big ${c('k')}. Two observations make it easy:</p>
<ul>
<li><b>Rotating by the length changes nothing.</b> So only ${c('k % len')} matters.</li>
<li>Rotating right by ${c('k')} just means: the last ${c('k')} nodes become the front. So we only need to <b>cut</b> the list at the right place and reconnect it.</li>
</ul>
<p>A neat way to reconnect: join the tail to the head to make a <b>ring</b>, then cut the ring in the right spot.</p>
${flow(['count len, find tail', 'k = k % len', 'tail.next = head (ring)', `walk len − k − 1 steps`, 'cut: newTail.next = null'])}
${note('key', `The new tail is the node at position ${c('len − k − 1')} (0-based). The node right after it is the new head.`)}`,

  approaches: [
    {
      name: 'Make a ring, then cut it',
      code: '61',
      algorithm: [
        `If ${c('head == null')} or ${c('k == 0')}, return ${c('head')}.`,
        `Walk ${c('tail')} to the last node while counting ${c('len')}.`,
        `Set ${c('k = k % len')}.`,
        `Connect ${c('tail.next = head')} to form a ring.`,
        `Start ${c('newTail = head')} and move it ${c('len − k − 1')} times (the loop runs for ${c('i = 1 .. len − k − 1')}).`,
        `Set ${c('newHead = newTail.next')}, then break the ring with ${c('newTail.next = null')}.`,
        `Return ${c('newHead')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass to count, at most one more pass to find the new tail. Only a few pointers.' },
      notes: note('info', `Small details in your code: ${c('tail = head')} is set <b>before</b> the ${c('head == null')} check. That's harmless, because the null check returns before ${c('tail')} is used. When ${c('k % len == 0')}, the ring is made and then cut at the original tail, so the list comes back unchanged. That's correct, but you could also return ${c('head')} early when ${c('k % len == 0')}, before closing the ring.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Rotate a linked list to the right by k places: the last k nodes move to the front.'],
    ['Key observation', 'Rotating by the length gives the same list, so I reduce k to k % len. k can be up to 2 × 10⁹, so this is required.'],
    ['The approach', 'Find the tail and length in one pass. Link the tail to the head to make a ring. Walk len − k − 1 steps from the head to find the new tail. Its next is the new head. Break the ring there.'],
    ['Why a ring', 'It removes the special-case reconnection: after closing the ring, any rotation is just choosing where to cut.'],
    ['Complexity', 'O(n) time, O(1) extra space.'],
    ['Edge cases', 'Empty list, single node, k = 0, k a multiple of the length (list unchanged), very large k.'],
  ],
};
