import { c, note, flow, table, cap, tree, mkTree, treeArr, A } from '../helpers.mjs';

// ---- Port of the user's code ----
function isSymmetric(root, trace) {
  if (root === null) return false;
  return isMirror(root.left, root.right, trace, 0);
}
function isMirror(left, right, trace, depth) {
  const show = (n) => (n === null ? 'null' : String(n.val));
  const rec = (why, r) => trace && trace.push({ depth, l: show(left), r: show(right), why, res: r });
  if (left === null && right === null) { rec('both null → true', true); return true; }
  if (left === null || right === null) { rec('one is null → false', false); return false; }
  if (left.val !== right.val) { rec('values differ → false', false); return false; }
  rec('equal → check (L.left, R.right) and (L.right, R.left)', null);
  return isMirror(left.left, right.right, trace, depth + 1) && isMirror(left.right, right.left, trace, depth + 1);
}

function randTree(n, maxV) {
  if (!n) return null;
  const nodes = [{ val: Math.floor(Math.random() * maxV), left: null, right: null }];
  for (let i = 1; i < n; i++) {
    const free = [];
    for (const x of nodes) { if (!x.left) free.push([x, 'left']); if (!x.right) free.push([x, 'right']); }
    const [p, s] = free[Math.floor(Math.random() * free.length)];
    p[s] = { val: Math.floor(Math.random() * maxV), left: null, right: null };
    nodes.push(p[s]);
  }
  return nodes[0];
}
const copy = (n) => (n === null ? null : { val: n.val, left: copy(n.left), right: copy(n.right) });
const mirror = (n) => (n === null ? null : { val: n.val, left: mirror(n.right), right: mirror(n.left) });
// Reference: a tree is symmetric iff it equals its own mirror (compare serializations).
const ser = (n) => (n === null ? '#' : `(${n.val} ${ser(n.left)} ${ser(n.right)})`);
const ref = (root) => ser(root) === ser(mirror(root));

export function tests() {
  const ex = [[[1, 2, 2, 3, 4, 4, 3], true], [[1, 2, 2, null, 3, null, 3], false], [[1], true]];
  for (const [a, want] of ex) if (isSymmetric(mkTree(a)) !== want) return `example failed ${A(a)}`;
  for (let t = 0; t < 3000; t++) {
    let r;
    if (Math.random() < 0.5) {
      // build a symmetric tree: root + side + mirror(side), sometimes tweaked
      const side = randTree(Math.floor(Math.random() * 6), 3);
      r = { val: 9, left: side, right: mirror(copy(side)) };
      if (r.right && Math.random() < 0.3) r.right.val = Math.floor(Math.random() * 3);
    } else r = randTree(1 + Math.floor(Math.random() * 9), 2);
    if (isSymmetric(r) !== ref(r)) return `random mismatch ${A(treeArr(r))}`;
  }
  return true;
}

function dryRun() {
  const ex1 = [1, 2, 2, 3, 4, 4, 3];
  const ex2 = [1, 2, 2, null, 3, null, 3];
  const t1 = [], t2 = [];
  isSymmetric(mkTree(ex1), t1);
  isSymmetric(mkTree(ex2), t2);
  const rows = (t) => t.map((s) => [`${'&nbsp;&nbsp;'.repeat(s.depth)}${c(`isMirror(${s.l}, ${s.r})`)}`, s.why, s.res === null ? '…' : `<b>${s.res}</b>`]);
  // values repeat in these trees, so draw the halves with ptr labels instead of value-keyed highlights
  return `
<h4>Example 1: ${c('[1,2,2,3,4,4,3]')}</h4>
${tree(ex1)}
${table(['call (indent = depth)', 'what happens', 'returns'], rows(t1))}
${cap(`Pairs checked: (2, 2) → outer pair (3, 3) and inner pair (4, 4). Every pair matches, so the tree is symmetric.`)}
<h4>Example 2: ${c('[1,2,2,null,3,null,3]')}</h4>
${tree(mkTree([1, 'L2', 'R2', null, 'L3', null, 'R3']), { hl: { L3: 'bad', R3: 'bad' } })}
${cap(`Labels: L2/R2 are the two 2s, L3/R3 the two 3s. Both 3s are <b>right</b> children. In a mirror, one should be on the left.`)}
${table(['call (indent = depth)', 'what happens', 'returns'], rows(t2))}
${cap(`The outer pair is ${c('(L2.left, R2.right)')} = ${c('(null, 3)')}. One side is null → false. The ${c('&&')} stops there.`)}
<p><b>Output:</b> ${c('true')}, ${c('false')}. ✔ Matches the expected answers.</p>`;
}

export default {
  id: 101,
  pattern: ['Binary Tree', 'DFS', 'Recursion'],
  explain: `
<p>Is the tree a <b>mirror image of itself</b>? Fold it down the middle: the left half must land exactly on the right half, with equal values.</p>
${note('info', `Equal values are not enough. The <b>positions</b> must mirror too: a right child on the left side must match a left child on the right side.`)}`,

  intuition: `
<p>Compare the left subtree with the right subtree, but <b>crossed</b>:</p>
${table(['pair', 'must match with'], [
  ['outer: left.left', 'right.right'],
  ['inner: left.right', 'right.left'],
], { compact: true })}
${tree(mkTree(['1', 'a', 'a′', 'b', 'c', 'c′', 'b′']), { hl: { b: 'focus', 'b′': 'focus', c: 'warn', 'c′': 'warn' } })}
${cap('Blue pair (outer) and amber pair (inner) must be equal, and so on all the way down.')}
${flow(['isMirror(root.left, root.right)', 'both null → true', 'one null / values differ → false', 'outer && inner'])}
${note('key', `This is the "same tree" check from #100, with one change: compare left with <b>right</b> instead of left with left.`)}`,

  approaches: [
    {
      name: 'Recursive mirror check',
      code: '101',
      algorithm: [
        `If ${c('root == null')}, return ${c('false')} (see the note below).`,
        `Return ${c('isMirror(root.left, root.right)')}.`,
        `${c('isMirror(left, right)')}: both null → ${c('true')}; one null → ${c('false')}; values differ → ${c('false')}.`,
        `&nbsp;&nbsp;Otherwise return ${c('isMirror(left.left, right.right) && isMirror(left.right, right.left)')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(h)', why: 'Each node is part of exactly one compared pair. The recursion depth is about half the height of the tree.' },
      notes: note('info', `Your code returns ${c('false')} for an empty tree. An empty tree is usually considered symmetric (${c('true')}), but the constraints say there is at least 1 node, so this never happens on LeetCode. In an interview, ${c('return true')} is the safer choice.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Check whether a tree is symmetric around its center, i.e. its left subtree is a mirror of its right subtree.'],
    ['Key observation', 'Two subtrees are mirrors if their roots are equal, the left of one mirrors the right of the other, and vice versa.'],
    ['Recursion', 'isMirror(a, b): both null true, one null false, values differ false, else isMirror(a.left, b.right) && isMirror(a.right, b.left).'],
    ['Link to Same Tree', 'It is the same-tree comparison with crossed children.'],
    ['Complexity', 'O(n) time, O(h) stack space.'],
    ['Iterative follow-up', 'Use a queue of pairs. Push (root.left, root.right); each step pop a pair, run the same checks, and push (a.left, b.right) and (a.right, b.left).'],
  ],
};
