import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked list helpers (local) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const build = (a) => a.reduceRight((next, v) => new ListNode(v, next), null);
const toArr = (h) => { const out = []; while (h) { out.push(h.val); h = h.next; } return out; };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(list1, list2, trace) {
  const dummy = new ListNode(-1);
  let current = dummy;
  while (list1 !== null && list2 !== null) {
    const row = { a: list1.val, b: list2.val };
    if (list1.val < list2.val) {
      current.next = list1;
      list1 = list1.next;
      row.took = 'list1';
    } else {
      current.next = list2;
      list2 = list2.next;
      row.took = 'list2';
    }
    current = current.next;
    // merged part = nodes from dummy.next up to current (current.next still points into an input list)
    if (trace) {
      row.merged = [];
      for (let p = dummy.next; ; p = p.next) { row.merged.push(p.val); if (p === current) break; }
    }
    trace && trace.push(row);
  }
  if (list1 !== null) current.next = list1;
  if (list2 !== null) current.next = list2;
  return dummy.next;
}

export function tests() {
  const ex = [[[1, 2, 4], [1, 3, 4], [1, 1, 2, 3, 4, 4]], [[], [], []], [[], [0], [0]]];
  for (const [a, b, want] of ex) if (JSON.stringify(toArr(solve(build(a), build(b)))) !== JSON.stringify(want)) return `example failed ${a} | ${b}`;
  const rnd = () => Array.from({ length: Math.floor(Math.random() * 8) }, () => Math.floor(Math.random() * 11) - 5).sort((x, y) => x - y);
  for (let k = 0; k < 3000; k++) {
    const a = rnd(), b = rnd();
    const want = [...a, ...b].sort((x, y) => x - y);
    if (JSON.stringify(toArr(solve(build(a), build(b)))) !== JSON.stringify(want)) return `random failed ${a} | ${b}`;
  }
  return true;
}

function dryRun() {
  const a = [1, 2, 4], b = [1, 3, 4];
  const tr = [];
  const out = toArr(solve(build(a), build(b), tr));
  // Rebuild a step-by-step view: what is left in each list and the merged part.
  let i = 0, j = 0;
  const snaps = [];
  const rows = tr.map((r, k) => {
    const why = r.a < r.b ? `${r.a} &lt; ${r.b} → take from list1` : `${r.a} &lt; ${r.b} is false → take from list2`;
    if (r.took === 'list1') i++; else j++;
    if (k === 0 || k === 3) {
      snaps.push(`${list(a.slice(i), { label: 'list1', ptr: a.length > i ? { 0: 'list1' } : {} })}${list(b.slice(j), { label: 'list2', ptr: b.length > j ? { 0: 'list2' } : {} })}${list(['-1', ...r.merged], { label: 'merged', end: '', hl: { 0: 'dim', [r.merged.length]: 'good' }, ptr: { 0: 'dummy', [r.merged.length]: 'current' } })}${cap(`After step ${k + 1}.`)}`);
    }
    return [k + 1, r.a, r.b, why, `[${r.merged.join(',')}]`];
  });
  return `
<p>Input: ${c('list1 = [1,2,4]')}, ${c('list2 = [1,3,4]')}. We start with a dummy node ${c('-1')} and ${c('current = dummy')}.</p>
${table(['step', 'list1.val', 'list2.val', 'decision', 'merged so far'], rows)}
${snaps.join('')}
<p>Now ${c('list1')} is ${c('null')}, so the loop stops. ${c('list2')} still has ${c('[4]')}, so we attach it: ${c('current.next = list2')}.</p>
${list(out, { hl: Object.fromEntries(out.map((_, k) => [k, 'good'])) })}
<p><b>Output:</b> ${c('[' + out.join(',') + ']')} (we return ${c('dummy.next')}). ✔ Matches the expected answer.</p>`;
}

export default {
  id: 21,
  pattern: ['Linked List', 'Two Pointers', 'Dummy Node'],
  explain: `
<p>You get the heads of two linked lists. Each list is already <b>sorted</b> from small to large.</p>
<p>Join them into <b>one sorted list</b> by re-linking the existing nodes (no need to create new ones). Return the head of the merged list.</p>
<ul>
<li>Either list (or both) can be empty.</li>
<li>Values can repeat.</li>
</ul>
${note('info', `Example: ${c('[1,2,4]')} and ${c('[1,3,4]')} → ${c('[1,1,2,3,4,4]')}.`)}`,

  intuition: `
<p>This is the "merge" step of merge sort. Look at the <b>front</b> of each list. The smaller one must come next in the answer. Take it, move that list forward, and repeat.</p>
${list([1, 2, 4], { label: 'list1', hl: { 0: 'focus' }, ptr: { 0: 'list1' } })}
${list([1, 3, 4], { label: 'list2', hl: { 0: 'focus' }, ptr: { 0: 'list2' } })}
${cap('Compare only the two front nodes. The smaller one is linked next.')}
<p>A <b>dummy</b> node at the start makes this easy. We never need a special case for "is this the first node of the answer?". We just keep a ${c('current')} pointer at the end of the answer and do ${c('current.next = smaller')}.</p>
${flow(['Compare fronts', 'Link the smaller', 'Move that list and current forward', 'One list empty → attach the rest'])}
${note('key', `When one list runs out, the other list is already sorted, so we attach the whole rest in one step.`)}`,

  approaches: [
    {
      name: 'Iterative merge with a dummy node',
      code: '21',
      algorithm: [
        `Create ${c('dummy = new ListNode(-1)')} and set ${c('current = dummy')}.`,
        `While both ${c('list1')} and ${c('list2')} are not ${c('null')}:`,
        `&nbsp;&nbsp;If ${c('list1.val < list2.val')}, link ${c('current.next = list1')} and move ${c('list1')} forward.`,
        `&nbsp;&nbsp;Otherwise (equal or bigger), link ${c('current.next = list2')} and move ${c('list2')} forward.`,
        `&nbsp;&nbsp;Move ${c('current = current.next')}.`,
        `Attach whichever list is not empty to ${c('current.next')}.`,
        `Return ${c('dummy.next')}.`,
      ],
      complexity: { time: 'O(n + m)', space: 'O(1)', why: 'Each node is linked exactly once. We only reuse existing nodes and keep a few pointers (plus one dummy node).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Merge two sorted linked lists into one sorted list by splicing the nodes together.'],
    ['Key idea', 'The next node of the answer is always the smaller of the two current heads. This is the merge step of merge sort.'],
    ['Dummy node', 'I start with a dummy node so I do not need special code for the first node or for empty inputs. At the end I return dummy.next.'],
    ['The loop', 'While both lists have nodes, link the smaller head to current and advance that list. When one runs out, link the rest of the other list in one step.'],
    ['Ties', 'When values are equal I take from list2. Either choice gives a correct sorted list.'],
    ['Complexity', 'O(n + m) time, O(1) extra space since no new nodes are created except the dummy.'],
    ['Alternative', 'A recursive version is shorter: return the smaller head with its next set to merge(rest). But it uses O(n + m) stack space.'],
  ],
};
