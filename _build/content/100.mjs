import { c, note, flow, table, cap, tree, mkTree, treeArr, A } from '../helpers.mjs';

// ---- Port of the user's code ----
function isSameTree(p, q, trace, depth = 0) {
  const show = (n) => (n === null ? 'null' : String(n.val));
  if (p === null && q === null) { trace && trace.push({ depth, p: show(p), q: show(q), why: 'both null → true', r: true }); return true; }
  if (p === null || q === null) { trace && trace.push({ depth, p: show(p), q: show(q), why: 'one is null → false', r: false }); return false; }
  if (p.val !== q.val) { trace && trace.push({ depth, p: show(p), q: show(q), why: 'values differ → false', r: false }); return false; }
  trace && trace.push({ depth, p: show(p), q: show(q), why: 'values match → check left, then right', r: null });
  return isSameTree(p.left, q.left, trace, depth + 1) && isSameTree(p.right, q.right, trace, depth + 1);
}

function randTree(n, maxV) {
  if (!n) return null;
  const nodes = [{ val: Math.floor(Math.random() * maxV), left: null, right: null }];
  for (let i = 1; i < n; i++) {
    const free = [];
    for (const x of nodes) { if (!x.left) free.push([x, 'left']); if (!x.right) free.push([x, 'right']); }
    const [pp, s] = free[Math.floor(Math.random() * free.length)];
    pp[s] = { val: Math.floor(Math.random() * maxV), left: null, right: null };
    nodes.push(pp[s]);
  }
  return nodes[0];
}
// Reference: compare full serializations (null markers keep the shape).
const ser = (n) => (n === null ? '#' : `(${n.val} ${ser(n.left)} ${ser(n.right)})`);

export function tests() {
  const ex = [[[1, 2, 3], [1, 2, 3], true], [[1, 2], [1, null, 2], false], [[1, 2, 1], [1, 1, 2], false], [[], [], true]];
  for (const [a, b, want] of ex) if (isSameTree(mkTree(a), mkTree(b)) !== want) return `example failed ${A(a)} vs ${A(b)}`;
  for (let t = 0; t < 3000; t++) {
    const p = randTree(Math.floor(Math.random() * 7), 3);
    // half the time compare with a copy (with an occasional tweak) so "true" cases are common
    let q = Math.random() < 0.5 ? mkTree(treeArr(p)) : randTree(Math.floor(Math.random() * 7), 3);
    if (q && Math.random() < 0.3) q.val = Math.floor(Math.random() * 3);
    if (isSameTree(p, q) !== (ser(p) === ser(q))) return 'random mismatch';
  }
  return true;
}

function dryRun() {
  const t1 = [];
  isSameTree(mkTree([1, 2, 3]), mkTree([1, 2, 3]), t1);
  const t2 = [];
  isSameTree(mkTree([1, 2]), mkTree([1, null, 2]), t2);
  const rows = (t) => t.map((s) => [`${'&nbsp;&nbsp;'.repeat(s.depth)}${c(`(${s.p}, ${s.q})`)}`, s.why, s.r === null ? '…' : `<b>${s.r}</b>`]);
  return `
<h4>Example 1: ${c('p = [1,2,3]')}, ${c('q = [1,2,3]')}</h4>
<div style="display:flex;gap:24px;flex-wrap:wrap">${tree([1, 2, 3], { label: 'p', hl: { 1: 'good', 2: 'good', 3: 'good' } })}${tree([1, 2, 3], { label: 'q', hl: { 1: 'good', 2: 'good', 3: 'good' } })}</div>
${table(['call (indent = depth)', 'what happens', 'returns'], rows(t1))}
${cap('Every pair matches and every null lines up with a null, so the answer is true.')}
<h4>Example 2: ${c('p = [1,2]')}, ${c('q = [1,null,2]')}</h4>
<div style="display:flex;gap:24px;flex-wrap:wrap">${tree([1, 2], { label: 'p', hl: { 1: 'good', 2: 'bad' } })}${tree([1, null, 2], { label: 'q', hl: { 1: 'good', 2: 'bad' } })}</div>
${table(['call (indent = depth)', 'what happens', 'returns'], rows(t2))}
${cap(`The values are the same, but 2 is a left child in ${c('p')} and a right child in ${c('q')}. The left pair is ${c('(2, null)')}, so we stop with false. The ${c('&&')} short-circuits: the right side is never checked.`)}
<p><b>Output:</b> ${c('true')}, ${c('false')}. ✔ Matches the expected answers.</p>`;
}

export default {
  id: 100,
  pattern: ['Binary Tree', 'DFS', 'Recursion'],
  explain: `
<p>You get two trees ${c('p')} and ${c('q')}. Return ${c('true')} only if they have <b>the same shape</b> and <b>the same value at every position</b>.</p>
${note('info', `Same values in a different shape is not enough. ${c('[1,2]')} (2 on the left) and ${c('[1,null,2]')} (2 on the right) are different trees.`)}`,

  intuition: `
<p>Walk both trees at the same time, node by node, in lockstep.</p>
${table(['p node', 'q node', 'decision'], [
  ['null', 'null', 'same (empty = empty) → true'],
  ['null', 'node', 'shape differs → false'],
  ['node', 'node, different value', 'value differs → false'],
  ['node', 'node, same value', 'recurse: left with left, right with right'],
], { compact: true })}
${flow(['both null? true', 'one null? false', 'values differ? false', 'left same && right same'])}
${note('key', `The order of the null checks matters: first "both null", then "either null". After that, both are real nodes, so reading ${c('.val')} is safe.`)}`,

  approaches: [
    {
      name: 'Recursive lockstep DFS',
      code: '100',
      algorithm: [
        `If both ${c('p')} and ${c('q')} are null, return ${c('true')}.`,
        `If only one of them is null, return ${c('false')}.`,
        `If ${c('p.val != q.val')}, return ${c('false')}.`,
        `Return ${c('isSameTree(p.left, q.left) && isSameTree(p.right, q.right)')}.`,
      ],
      complexity: { time: 'O(min(n, m))', space: 'O(h)', why: 'Each pair of nodes is compared at most once, and we stop at the first difference. The recursion depth is at most the height of the smaller tree.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Two trees are the same if they have identical structure and identical values at each position.'],
    ['Approach', 'Recurse on both trees together. Compare the current pair, then compare left with left and right with right.'],
    ['Base cases', 'Both null is a match. Exactly one null is a mismatch. Then compare values.'],
    ['Short-circuit', 'The && stops early: if the left subtrees differ, the right ones are never visited.'],
    ['Complexity', 'O(n) time in the worst case (identical trees), O(h) stack space.'],
    ['Iterative option', 'Use a queue of pairs (p, q) and run the same checks for each pair. Useful if the tree could be very deep.'],
  ],
};
