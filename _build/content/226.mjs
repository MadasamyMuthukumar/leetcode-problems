import { c, note, flow, table, cap, tree, mkTree, treeArr, A } from '../helpers.mjs';

// ---- Port of the user's code ----
function invertTree(root, trace) {
  if (root === null) return null;
  const temp = root.left;
  root.left = root.right;
  root.right = temp;
  trace && trace.push({ val: root.val, l: root.left ? root.left.val : 'null', r: root.right ? root.right.val : 'null' });
  invertTree(root.left, trace);
  invertTree(root.right, trace);
  return root;
}

function randTree(n) {
  if (!n) return null;
  const nodes = [{ val: 0, left: null, right: null }];
  for (let i = 1; i < n; i++) {
    const free = [];
    for (const x of nodes) { if (!x.left) free.push([x, 'left']); if (!x.right) free.push([x, 'right']); }
    const [p, s] = free[Math.floor(Math.random() * free.length)];
    p[s] = { val: i, left: null, right: null };
    nodes.push(p[s]);
  }
  return nodes[0];
}
// Reference: build a brand new mirrored copy.
const mirror = (n) => (n === null ? null : { val: n.val, left: mirror(n.right), right: mirror(n.left) });

export function tests() {
  const ex = [[[4, 2, 7, 1, 3, 6, 9], [4, 7, 2, 9, 6, 3, 1]], [[2, 1, 3], [2, 3, 1]], [[], []]];
  for (const [a, want] of ex) if (JSON.stringify(treeArr(invertTree(mkTree(a)))) !== JSON.stringify(want)) return `example failed ${A(a)}`;
  for (let t = 0; t < 2000; t++) {
    const r = randTree(Math.floor(Math.random() * 20));
    const want = JSON.stringify(treeArr(mirror(r)));
    if (JSON.stringify(treeArr(invertTree(r))) !== want) return 'random mismatch';
  }
  return true;
}

function dryRun() {
  const ex = [4, 2, 7, 1, 3, 6, 9];
  const root = mkTree(ex);
  const tr = [];
  const snaps = [];
  // replay step by step so we can draw the tree after each swap
  (function go(n) {
    if (!n) return;
    const t = n.left; n.left = n.right; n.right = t;
    tr.push({ val: n.val, l: n.left ? n.left.val : 'null', r: n.right ? n.right.val : 'null' });
    snaps.push({ val: n.val, arr: treeArr(root) });
    go(n.left); go(n.right);
  })(root);
  const check = [];
  invertTree(mkTree(ex), check);
  return `
<p>Example 1: ${c('root = [4,2,7,1,3,6,9]')}.</p>
${tree(ex, { label: 'before' })}
${table(['call #', 'node', 'after swap: left, right'], check.map((s, i) => [String(i + 1), c(String(s.val)), `${s.l}, ${s.r}`]))}
${cap('The swap happens first (pre-order), then we recurse into the new left and the new right.')}
${snaps.slice(0, 3).map((s, i) => tree(s.arr, { label: `after swap #${i + 1} (node ${s.val})`, hl: { [s.val]: 'focus' } })).join('')}
${cap('After swapping 4, 7 is on the left. Then 7 swaps its children (9, 6), then 2 swaps (3, 1). Leaves swap two nulls, which changes nothing.')}
${tree(treeArr(root), { label: 'after', hl: Object.fromEntries(ex.map((v) => [v, 'good'])) })}
<p><b>Output:</b> ${c(A(treeArr(root)))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 226,
  pattern: ['Binary Tree', 'DFS', 'Recursion'],
  explain: `
<p>Flip the tree like a mirror: at <b>every</b> node, the left child and the right child trade places. Return the root.</p>
${note('info', `Swapping only the root's children is not enough. The whole tree must be mirrored, so every subtree is flipped too.`)}`,

  intuition: `
<p>Mirroring a tree = swap the root's two children, then mirror each child's subtree. The same small job repeats at every node, so recursion fits.</p>
${flow(['null? return', 'swap left and right', 'invert left', 'invert right', 'return root'])}
${note('key', `The order does not matter much: you can swap first (pre-order, like your code) or invert children first and swap after (post-order). Both visit each node once.`)}`,

  approaches: [
    {
      name: 'Recursive swap (pre-order)',
      code: '226',
      algorithm: [
        `If ${c('root == null')}, return ${c('null')}.`,
        `Swap ${c('root.left')} and ${c('root.right')} using a ${c('temp')} variable.`,
        `Call ${c('invertTree(root.left)')} and ${c('invertTree(root.right)')} (these are the already-swapped children).`,
        `Return ${c('root')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(h)', why: 'Each node is swapped once. The recursion stack is as deep as the tree height.' },
      notes: note('tip', `The tree is changed in place. No new nodes are created, so extra space is only the call stack.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Mirror the binary tree in place: swap left and right children at every node and return the root.'],
    ['Approach', 'Recursion. At each node swap the two child pointers, then recurse into both children.'],
    ['Base case', 'A null node has nothing to swap, so return null.'],
    ['Why it works', 'Every node gets its children swapped exactly once, which is the definition of a mirror image.'],
    ['Complexity', 'O(n) time, O(h) recursion stack.'],
    ['Iterative option', 'BFS with a queue: pop a node, swap its children, push the non-null children. Same O(n).'],
  ],
};
