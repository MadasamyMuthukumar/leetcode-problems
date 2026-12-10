import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked list helpers (local) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
// Build a list from an array; if pos >= 0 the tail points back to node pos.
function build(vals, pos = -1) {
  const nodes = vals.map((v) => new ListNode(v));
  nodes.forEach((n, i) => (n.next = nodes[i + 1] || null));
  if (pos >= 0 && nodes.length) nodes[nodes.length - 1].next = nodes[pos];
  return { head: nodes[0] || null, nodes };
}

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(head, trace, nodes) {
  let fast = head;
  let slow = head;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
    trace && trace.push({ slow: nodes.indexOf(slow), fast: nodes.indexOf(fast), meet: slow === fast });
    if (slow === fast) return true;
  }
  return false;
}

export function tests() {
  const ex = [[[3, 2, 0, -4], 1, true], [[1, 2], 0, true], [[1], -1, false]];
  for (const [v, pos, want] of ex) if (solve(build(v, pos).head) !== want) return `example failed ${v} pos=${pos}`;
  if (solve(null) !== false) return 'empty list failed';
  if (solve(build([1], 0).head) !== true) return 'single node self-loop failed';
  for (let k = 0; k < 3000; k++) {
    const n = Math.floor(Math.random() * 12);
    const vals = Array.from({ length: n }, () => Math.floor(Math.random() * 5));
    const pos = n && Math.random() < 0.5 ? Math.floor(Math.random() * n) : -1;
    if (solve(build(vals, pos).head) !== (pos >= 0)) return `random failed ${vals} pos=${pos}`;
  }
  return true;
}

function dryRun() {
  const vals = [3, 2, 0, -4], pos = 1;
  const { head, nodes } = build(vals, pos);
  const tr = [];
  const out = solve(head, tr, nodes);
  const name = (i) => `${vals[i]} (node ${i})`;
  const rows = tr.map((r, k) => [k + 1, name(r.slow), name(r.fast), r.meet ? '<b>same node → cycle!</b>' : 'different, keep going']);
  const snap = (s, f, text) => {
    const ptr = {};
    ptr[s] = s === f ? ['slow', 'fast'] : 'slow';
    if (s !== f) ptr[f] = 'fast';
    const hl = { [s]: 'focus', [f]: s === f ? 'good' : 'warn' };
    return `${list(vals, { ptr, hl, cycle: pos, idx: true })}${cap(text)}`;
  };
  return `
<p>Input: ${c('head = [3,2,0,-4]')}, ${c('pos = 1')}. The last node ${c('-4')} points back to node 1 (${c('2')}).</p>
${snap(0, 0, 'Start: slow and fast both at the head.')}
${table(['step', 'slow (1 step)', 'fast (2 steps)', 'check'], rows, { hlRows: [rows.length - 1] })}
${tr.map((r, k) => snap(r.slow, r.fast, `After step ${k + 1}: slow at ${name(r.slow)}, fast at ${name(r.fast)}.`)).join('')}
<p><b>Output:</b> ${c(String(out))}. ✔ Matches the expected answer.</p>
${note('info', `If there were no cycle (like ${c('[1]')}), ${c('fast')} or ${c('fast.next')} would become ${c('null')}, the loop would stop, and we would return ${c('false')}.`)}`;
}

export default {
  id: 141,
  pattern: ['Linked List', 'Fast & Slow Pointers'],
  explain: `
<p>You get the ${c('head')} of a linked list. Return ${c('true')} if the list has a <b>cycle</b>: some node's ${c('next')} points back to an earlier node, so walking the list never ends.</p>
<ul>
<li>${c('pos')} is only used by LeetCode to build the test. Your function does <b>not</b> receive it.</li>
<li>${c('pos = -1')} means the last node points to ${c('null')}: no cycle.</li>
<li>The list can be empty.</li>
</ul>
${list([3, 2, 0, -4], { cycle: 1, idx: true })}
${cap('Example 1: the tail -4 points back to node 1, so the answer is true.')}`,

  intuition: `
<p>The simple idea: remember every node you visit in a ${c('HashSet')}. If you see a node twice, there is a cycle. That works, but uses O(n) memory.</p>
<p>The O(1) memory idea is <b>Floyd's tortoise and hare</b>. Use two pointers:</p>
<ul>
<li>${c('slow')} moves <b>1</b> step at a time.</li>
<li>${c('fast')} moves <b>2</b> steps at a time.</li>
</ul>
<p>If there is <b>no cycle</b>, ${c('fast')} reaches the end (${c('null')}) first. If there <b>is</b> a cycle, both pointers end up going round and round. Each step, ${c('fast')} gets one node closer to ${c('slow')}, so it must land on the same node at some point.</p>
${flow(['slow = slow.next', 'fast = fast.next.next', 'slow == fast? → true', 'fast hits null? → false'])}
${note('key', `Think of two runners on a circular track. The faster runner always catches the slower one. On a straight track (no cycle), the fast runner just finishes.`)}`,

  approaches: [
    {
      name: "Floyd's fast & slow pointers",
      code: '141',
      algorithm: [
        `Set ${c('slow = head')} and ${c('fast = head')}.`,
        `While ${c('fast != null')} and ${c('fast.next != null')}:`,
        `&nbsp;&nbsp;Move ${c('slow')} one step and ${c('fast')} two steps.`,
        `&nbsp;&nbsp;If ${c('slow == fast')} (same node object), return ${c('true')}.`,
        `If the loop ends, ${c('fast')} reached the end of the list. Return ${c('false')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Without a cycle, fast reaches the end in n/2 steps. With a cycle, slow enters it within n steps, and fast closes the gap by one node per step, so they meet within one more lap. Only two pointers are stored.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Given the head of a linked list, tell whether following next pointers ever loops back to a node we already passed.'],
    ['Simple approach', 'Walk the list and store each node in a HashSet. If a node is already in the set, there is a cycle. O(n) time and O(n) space.'],
    ['Better approach', "Floyd's cycle detection: a slow pointer moves one step, a fast pointer moves two. If fast reaches null there is no cycle. If they ever point to the same node, there is a cycle."],
    ['Why they must meet', 'Once both are inside the cycle, the distance between them shrinks by exactly one each step, so it reaches zero. Fast cannot jump over slow.'],
    ['Loop condition', 'I check fast != null and fast.next != null before moving, so fast.next.next never throws a null pointer error. This also handles an empty list and a single node.'],
    ['Complexity', 'O(n) time and O(1) extra space, which answers the follow-up.'],
  ],
};
