import { c, note, flow, table, cap, tree, mkTree, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function getMinimumDifference(root, trace) {
  let minDiff = 2147483647; // Integer.MAX_VALUE
  let prev = 0;
  let hasPrev = false;
  (function inorder(node) {
    if (node === null) return;
    inorder(node.left);
    let diff = null;
    if (hasPrev) { diff = node.val - prev; minDiff = Math.min(minDiff, diff); }
    trace && trace.push({ val: node.val, prev: hasPrev ? prev : null, diff, minDiff });
    prev = node.val;
    hasPrev = true;
    inorder(node.right);
  })(root);
  return minDiff;
}

// Independent reference: compare every pair.
function ref(vals) {
  let best = Infinity;
  for (let i = 0; i < vals.length; i++) for (let j = i + 1; j < vals.length; j++) best = Math.min(best, Math.abs(vals[i] - vals[j]));
  return best;
}

// Random BST from distinct values, inserted in random order. Returns root and the values.
function randomBST() {
  const n = 2 + Math.floor(Math.random() * 30);
  const set = new Set();
  while (set.size < n) set.add(Math.floor(Math.random() * 200));
  const vals = [...set];
  let root = null;
  const ins = (node, v) => { if (!node) return { val: v, left: null, right: null }; if (v < node.val) node.left = ins(node.left, v); else node.right = ins(node.right, v); return node; };
  for (const v of vals) root = ins(root, v);
  return { root, vals };
}

export function tests() {
  if (getMinimumDifference(mkTree([4, 2, 6, 1, 3])) !== 1) return 'example 1 failed';
  if (getMinimumDifference(mkTree([1, 0, 48, null, null, 12, 49])) !== 1) return 'example 2 failed';
  for (let t = 0; t < 2000; t++) {
    const { root, vals } = randomBST();
    if (getMinimumDifference(root) !== ref(vals)) return `mismatch for ${JSON.stringify(vals)}`;
  }
  return true;
}

function dryRun() {
  const inp = [1, 0, 48, null, null, 12, 49];
  const tr = [];
  const out = getMinimumDifference(mkTree(inp), tr);
  const rows = tr.map((s) => [
    c(String(s.val)),
    s.prev === null ? '—' : c(String(s.prev)),
    s.diff === null ? '<i>no prev yet</i>' : c(`${s.val} − ${s.prev} = ${s.diff}`),
    `<b>${s.minDiff === 2147483647 ? 'MAX' : s.minDiff}</b>`,
  ]);
  return `
<p>Example 2: ${c(JSON.stringify(inp))}. Inorder visits a BST in sorted order.</p>
${tree(inp, { ptr: { 0: '1st', 1: '2nd', 12: '3rd', 48: '4th', 49: '5th' } })}
${arr(tr.map((s) => s.val), { label: 'inorder', hl: { 3: 'good', 4: 'good' } })}
${table(['node (in order)', 'prev', 'diff', 'minDiff after'], rows)}
${cap(`0→1 gives 1 early. 48→49 also gives 1. The big gaps (11, 36) don't matter.`)}
<p><b>Output:</b> ${c(String(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 530,
  pattern: ['BST', 'Inorder traversal'],
  explain: `
<p>The tree is a <b>Binary Search Tree</b>: everything in a node's left subtree is smaller, everything in its right subtree is bigger.</p>
<p>Return the smallest difference between the values of <b>any two</b> nodes (not only parent and child).</p>
${tree([4, 2, 6, 1, 3])}
${cap(`Sorted values are 1, 2, 3, 4, 6. The closest pair is 1 apart (for example 1 and 2), so the answer is ${c('1')}.`)}`,

  intuition: `
<p>In a sorted list, the closest two numbers are always <b>next to each other</b>. If a ≤ b ≤ c, then c − a is at least c − b.</p>
<p>And an <b>inorder</b> traversal (left, node, right) of a BST visits the values in sorted order. So we only need to compare each node with the one visited just before it.</p>
${flow(['inorder(left)', 'diff = val − prev', 'update minDiff', 'prev = val', 'inorder(right)'])}
${note('key', `We never build the sorted list. One variable ${c('prev')} is enough because we only compare neighbours.`)}`,

  approaches: [
    {
      name: 'Inorder traversal comparing each value with the previous one',
      code: '530',
      algorithm: [
        `Keep fields ${c('minDiff = MAX')}, ${c('prev')}, and ${c('hasPrev = false')}.`,
        `Inorder: go left first.`,
        `At the node: if ${c('hasPrev')}, set ${c('minDiff = min(minDiff, root.val − prev)')}.`,
        `Set ${c('prev = root.val')} and ${c('hasPrev = true')}.`,
        `Go right. After the traversal, return ${c('minDiff')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(h)', why: 'Each node is visited once. The recursion goes as deep as the tree height h (log n if balanced, n if it is a chain).' },
      notes: note('info', `${c('root.val − prev')} is never negative because inorder values only increase, so no ${c('Math.abs')} is needed. The ${c('hasPrev')} flag avoids comparing the first node with the default ${c('prev = 0')}, which would give a wrong answer when the smallest value is far from 0.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the minimum difference between any two node values in a BST.'],
    ['Key fact 1', 'In sorted order, the minimum gap is always between two neighbours.'],
    ['Key fact 2', 'Inorder traversal of a BST yields values in sorted order.'],
    ['Approach', 'Inorder traversal tracking the previous value; at each node compare with prev and update the minimum.'],
    ['First node', 'A hasPrev flag skips the comparison for the very first node.'],
    ['Complexity', 'O(n) time, O(h) recursion stack.'],
    ['Alternative', 'Collect all values into a list, sort, and scan neighbours. O(n log n) and O(n) space, and it ignores the BST property.'],
  ],
};
