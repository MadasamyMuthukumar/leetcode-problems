import { c, arr, note, flow, table, cap, tree, treeArr, A } from '../helpers.mjs';

// ---- Port of the user's code ----
function sortedArrayToBST(nums, trace) {
  const n = nums.length;
  return buildTree(nums, 0, n - 1, trace, 0);
}
function buildTree(nums, left, right, trace, depth) {
  if (left > right) return null;
  const mid = left + Math.floor((right - left) / 2);
  const root = { val: nums[mid], left: null, right: null };
  trace && trace.push({ depth, left, right, mid, val: nums[mid] });
  root.left = buildTree(nums, left, mid - 1, trace, depth + 1);
  root.right = buildTree(nums, mid + 1, right, trace, depth + 1);
  return root;
}

// Reference checks: inorder equals nums (valid BST over these values) and every node is height-balanced.
const ino = (n, o = []) => (n ? (ino(n.left, o), o.push(n.val), ino(n.right, o), o) : o);
function balancedHeight(n) {
  if (!n) return 0;
  const l = balancedHeight(n.left), r = balancedHeight(n.right);
  if (l < 0 || r < 0 || Math.abs(l - r) > 1) return -1;
  return 1 + Math.max(l, r);
}

export function tests() {
  // LeetCode accepts any balanced BST; with mid = lower middle, these are the outputs this code gives.
  const ex = [[[-10, -3, 0, 5, 9], [0, -10, 5, null, -3, null, 9]], [[1, 3], [1, null, 3]]];
  for (const [a, want] of ex) if (JSON.stringify(treeArr(sortedArrayToBST(a))) !== JSON.stringify(want)) return `example failed ${A(a)}`;
  for (let t = 0; t < 2000; t++) {
    const n = 1 + Math.floor(Math.random() * 40);
    const s = new Set();
    while (s.size < n) s.add(Math.floor(Math.random() * 200) - 100);
    const nums = [...s].sort((a, b) => a - b);
    const r = sortedArrayToBST(nums);
    if (JSON.stringify(ino(r)) !== JSON.stringify(nums)) return 'not a BST of nums';
    if (balancedHeight(r) < 0) return 'not height-balanced';
  }
  return true;
}

function dryRun() {
  const nums = [-10, -3, 0, 5, 9];
  const tr = [];
  const root = sortedArrayToBST(nums, tr);
  const rows = tr.map((s) => {
    const hl = {};
    for (let k = 0; k < nums.length; k++) hl[k] = k < s.left || k > s.right ? 'dim' : k === s.mid ? 'good' : '';
    return [`${'&nbsp;&nbsp;'.repeat(s.depth)}${c(`buildTree(${s.left}, ${s.right})`)}`, `${s.left} + (${s.right} − ${s.left}) / 2 = <b>${s.mid}</b>`, `<b>${s.val}</b>`, arr(nums, { hl, idx: false })];
  });
  return `
<p>Example 1: ${c('nums = [-10,-3,0,5,9]')}.</p>
${table(['call (left, right)', 'mid', 'node', 'window (green = mid)'], rows)}
${cap('Calls with left > right return null and are left out of the table.')}
${tree(root, { hl: { 0: 'good' }, ptr: { 0: 'root' } })}
<p><b>Output:</b> ${c(A(treeArr(root)))}.</p>
${note('info', `LeetCode shows ${c('[0,-3,9,-10,null,5]')} as the expected output, and says ${c('[0,-10,5,null,-3,null,9]')} is also accepted. Your code produces the second one, because ${c('(right - left) / 2')} rounds down and picks the <b>lower</b> middle in even-length windows. Any height-balanced BST is accepted. ✔`)}`;
}

export default {
  id: 108,
  pattern: ['Binary Search Tree', 'Divide and Conquer'],
  explain: `
<p>You get a <b>sorted</b> array of unique numbers. Build a binary search tree from them that is <b>height-balanced</b>: at every node, the left and right subtree heights differ by at most 1.</p>
<ul>
<li>BST: everything in the left subtree is smaller than the node, everything in the right is bigger.</li>
<li>More than one answer can be correct.</li>
</ul>`,

  intuition: `
<p>The middle element is the perfect root: half the values are smaller (they go left), half are bigger (they go right). Do the same for each half.</p>
${arr([-10, -3, 0, 5, 9], { hl: { 2: 'good', 0: 'focus', 1: 'focus', 3: 'warn', 4: 'warn' } })}
${cap('0 is the middle → root. [-10, -3] builds the left subtree, [5, 9] the right one.')}
${flow(['empty window → null', 'mid = middle index', 'node = nums[mid]', 'left = build(left half)', 'right = build(right half)'])}
${note('key', `Splitting at the middle keeps both halves the same size (or one apart), so the heights never differ by more than 1. And since the array is sorted, smaller values always land on the left: the BST rule holds automatically.`)}`,

  approaches: [
    {
      name: 'Recursive middle split',
      code: '108',
      algorithm: [
        `Call ${c('buildTree(nums, 0, n - 1)')}.`,
        `If ${c('left > right')}, return ${c('null')}.`,
        `${c('mid = left + (right - left) / 2')}; create a node with ${c('nums[mid]')}.`,
        `${c('root.left = buildTree(nums, left, mid - 1)')}; ${c('root.right = buildTree(nums, mid + 1, right)')}. Return ${c('root')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(log n)', why: 'Each element becomes exactly one node. The tree is balanced, so the recursion depth is O(log n) (the output tree itself is O(n)).' },
      notes: note('tip', `${c('left + (right - left) / 2')} avoids integer overflow compared to ${c('(left + right) / 2')}. It does not matter for n ≤ 10⁴, but it is a good habit.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Turn a sorted array into a height-balanced BST.'],
    ['Key idea', 'Use the middle element as the root, so both sides get about the same number of nodes.'],
    ['Recursion', 'Build the left subtree from the left half and the right subtree from the right half, using index bounds instead of copying arrays.'],
    ['Correctness', 'Sorted order gives the BST property; equal-sized halves give the balance property at every node.'],
    ['Complexity', 'O(n) time, O(log n) recursion stack.'],
    ['Multiple answers', 'In even windows I can pick the lower or the upper middle; both give valid balanced trees.'],
  ],
};
