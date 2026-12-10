import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked list helpers (local) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const build = (a) => a.reduceRight((next, v) => new ListNode(v, next), null);
const toArr = (h) => { const out = []; while (h) { out.push(h.val); h = h.next; } return out; };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(head, k, trace) {
  const dummy = new ListNode(-1);
  dummy.next = head;
  let groupPrev = dummy;
  while (true) {
    let kth = groupPrev;
    for (let i = 0; i < k; i++) {
      kth = kth.next;
      if (kth === null) {
        trace && trace.push({ stop: true, gp: groupPrev.val, left: toArr(groupPrev.next), list: toArr(dummy.next) });
        return dummy.next;
      }
    }
    const groupNext = kth.next;
    const before = { gp: groupPrev.val, first: groupPrev.next.val, kth: kth.val, gn: groupNext ? groupNext.val : null, list: toArr(dummy.next) };
    let prev = groupNext;
    let current = groupPrev.next;
    while (current !== groupNext) {
      const next = current.next;
      current.next = prev;
      prev = current;
      current = next;
    }
    const temp = groupPrev.next;
    groupPrev.next = kth;
    groupPrev = temp;
    trace && trace.push({ ...before, after: toArr(dummy.next), newGp: groupPrev.val });
  }
}

function ref(a, k) {
  const out = [];
  let i = 0;
  for (; i + k <= a.length; i += k) out.push(...a.slice(i, i + k).reverse());
  return out.concat(a.slice(i));
}

export function tests() {
  const ex = [[[1, 2, 3, 4, 5], 2, [2, 1, 4, 3, 5]], [[1, 2, 3, 4, 5], 3, [3, 2, 1, 4, 5]]];
  for (const [a, k, want] of ex) if (JSON.stringify(toArr(solve(build(a), k))) !== JSON.stringify(want)) return `example failed ${a} k=${k}`;
  if (JSON.stringify(toArr(solve(build([1, 2, 3]), 1))) !== '[1,2,3]') return 'k=1 failed';
  if (JSON.stringify(toArr(solve(build([1, 2, 3, 4]), 4))) !== '[4,3,2,1]') return 'k=n failed';
  if (JSON.stringify(toArr(solve(build([9]), 1))) !== '[9]') return 'single node failed';
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 14);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 50));
    const k = 1 + Math.floor(Math.random() * n);
    if (JSON.stringify(toArr(solve(build(a), k))) !== JSON.stringify(ref(a, k))) return `random failed ${a} k=${k}`;
  }
  return true;
}

function dryRun() {
  const a = [1, 2, 3, 4, 5, 6, 7, 8], k = 3;
  const tr = [];
  const out = toArr(solve(build(a), k, tr));
  const groups = tr.filter((g) => !g.stop);
  const stop = tr.find((g) => g.stop);
  const view = (lst, gpVal, from, to, cls) => {
    const vals = ['d', ...lst];
    const hl = { 0: 'dim' }, ptr = {};
    const gi = gpVal === -1 ? 0 : vals.indexOf(gpVal);
    ptr[gi] = 'groupPrev';
    for (let i = from; i <= to && i < vals.length; i++) hl[i] = cls;
    return list(vals, { hl, ptr });
  };
  const blocks = groups.map((g, n) => {
    const gi = g.gp === -1 ? 0 : ['d', ...g.list].indexOf(g.gp);
    return `<h4>Group ${n + 1}</h4>
<p>${c('groupPrev')} = ${g.gp === -1 ? 'dummy' : c(String(g.gp))}. Counting ${k} nodes forward finds ${c('kth = ' + g.kth)}, so there is a full group ${c(g.first + ' … ' + g.kth)}. ${c('groupNext = ' + (g.gn === null ? 'null' : g.gn))}.</p>
${view(g.list, g.gp, gi + 1, gi + k, 'warn')}
<p>Reverse the group with ${c('prev')} starting at ${c('groupNext')}, so the old first node ${c(String(g.first))} ends up pointing to ${c(g.gn === null ? 'null' : String(g.gn))}. Then ${c('groupPrev.next = kth')} (${c(String(g.kth))}) and ${c('groupPrev')} moves to the old first node ${c(String(g.first))}.</p>
${view(g.after, g.gp, gi + 1, gi + k, 'good')}
${cap(`After group ${n + 1}. The next groupPrev is ${g.newGp}.`)}`;
  });
  const rows = groups.map((g, n) => [n + 1, `${g.first} … ${g.kth}`, `[${g.after.join(',')}]`, g.newGp]);
  return `
<p>Input: ${c('head = [1,2,3,4,5,6,7,8]')}, ${c('k = 3')}. This uses a longer list than the examples so you can see two full groups and a leftover. (${c('d')} = dummy.)</p>
${blocks.join('')}
<h4>Stop</h4>
<p>${c('groupPrev')} = ${c(String(stop.gp))}. Only ${stop.left.length} nodes are left (${c('[' + stop.left.join(',') + ']')}), so while counting to ${k} we hit ${c('null')} and return ${c('dummy.next')}. The leftover stays in its original order.</p>
${table(['group', 'nodes', 'list after', 'next groupPrev'], rows)}
<p><b>Output:</b> ${c('[' + out.join(',') + ']')}. ✔ Correct: ${c('[3,2,1]')}, ${c('[6,5,4]')}, then ${c('[7,8]')} unchanged.</p>`;
}

export default {
  id: 25,
  pattern: ['Linked List', 'In-place Reversal', 'Dummy Node'],
  explain: `
<p>You get a linked list and a number ${c('k')}. Cut the list into groups of ${c('k')} nodes from the start, and <b>reverse each full group</b>. If the last group has fewer than ${c('k')} nodes, leave it as it is.</p>
${list([1, 2, 3, 4, 5], { hl: { 0: 'warn', 1: 'warn', 2: 'focus', 3: 'focus', 4: 'dim' } })}
${list([2, 1, 4, 3, 5], { hl: { 0: 'warn', 1: 'warn', 2: 'focus', 3: 'focus', 4: 'dim' } })}
${cap('k = 2: [1,2] and [3,4] are reversed. [5] is a short group, so it stays.')}
<ul>
<li>You must change the links, not just swap the values.</li>
<li>The follow-up asks for O(1) extra memory.</li>
</ul>`,

  intuition: `
<p>Handle one group at a time with the normal "reverse a linked list" loop, then stitch the group back in.</p>
<p>For each group we need four nodes:</p>
<ul>
<li>${c('groupPrev')}: the node <b>before</b> the group (the dummy for the first group).</li>
<li>${c('kth')}: the <b>last</b> node of the group. We find it by stepping ${c('k')} times. If we hit ${c('null')}, the group is short: stop.</li>
<li>${c('groupNext')}: the node <b>after</b> the group.</li>
<li>The old first node (${c('groupPrev.next')}), which becomes the group's <b>last</b> node after reversing.</li>
</ul>
${list(['gp', 1, 2, 3, 4], { hl: { 0: 'dim', 1: 'warn', 2: 'warn', 3: 'focus' }, ptr: { 0: 'groupPrev', 2: 'kth', 3: 'groupNext' }, end: '…' })}
${list(['gp', 2, 1, 3, 4], { hl: { 0: 'dim', 1: 'good', 2: 'good', 3: 'focus' }, ptr: { 0: 'groupPrev', 2: 'next groupPrev' }, end: '…' })}
${cap('k = 2. Reverse 1→2 into 2→1, link groupPrev to 2, and 1 now points to 3. Node 1 becomes the groupPrev of the next group.')}
${flow(['Find kth (k steps)', 'Short? → return', 'Reverse group (prev starts at groupNext)', 'groupPrev.next = kth', 'groupPrev = old first'])}
${note('key', `Starting ${c('prev')} at ${c('groupNext')} (not ${c('null')}) is the neat part: the reversed group's last node is automatically linked to the rest of the list.`)}`,

  approaches: [
    {
      name: 'Group by group, in-place reversal',
      code: '25',
      algorithm: [
        `Create ${c('dummy')} with ${c('dummy.next = head')}. Set ${c('groupPrev = dummy')}.`,
        `Loop forever:`,
        `&nbsp;&nbsp;Start ${c('kth = groupPrev')} and step ${c('k')} times. If ${c('kth')} becomes ${c('null')}, return ${c('dummy.next')}.`,
        `&nbsp;&nbsp;Save ${c('groupNext = kth.next')}.`,
        `&nbsp;&nbsp;Reverse the group: ${c('prev = groupNext')}, ${c('current = groupPrev.next')}; while ${c('current != groupNext')}, flip ${c('current.next')} to ${c('prev')} and move on.`,
        `&nbsp;&nbsp;Save ${c('temp = groupPrev.next')} (old first, now last). Set ${c('groupPrev.next = kth')}. Set ${c('groupPrev = temp')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each node is visited about twice: once while finding kth and once while reversing. Only a constant number of pointers are used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Reverse the list in chunks of k nodes. A last chunk shorter than k stays in its original order.'],
    ['Plan', 'Use a dummy node and a pointer groupPrev to the node before the current chunk. For each chunk, first check that k nodes exist by walking k steps to find kth.'],
    ['Reversing a chunk', 'Standard three-pointer reversal, but I start prev at groupNext instead of null. That way the first node of the chunk ends up pointing to the next chunk automatically.'],
    ['Reconnecting', 'The old first node becomes the chunk tail. I set groupPrev.next = kth, then move groupPrev to the old first node for the next round.'],
    ['Stopping', 'When counting k steps hits null, the remaining nodes are fewer than k, so I return dummy.next and leave them untouched.'],
    ['Complexity', 'O(n) time, O(1) extra space, which meets the follow-up.'],
    ['Edge cases', 'k = 1 (each chunk reversed to itself), k = n (whole list reversed), n not a multiple of k (leftover kept).'],
  ],
};
