import { c, note, flow, table, cap, tree, mkTree, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function kthSmallest(root, k, trace) {
  let count = 0;
  let ans = -1;
  let visits = 0;
  (function inorder(node, target) {
    if (node === null) return;
    inorder(node.left, target);
    count++;
    visits++;
    trace && trace.push({ val: node.val, count, hit: count === target });
    if (count === target) { ans = node.val; return; }
    inorder(node.right, target);
  })(root, k);
  if (trace) trace.visits = visits;
  return ans;
}

function randomBST() {
  const n = 1 + Math.floor(Math.random() * 30);
  const set = new Set();
  while (set.size < n) set.add(Math.floor(Math.random() * 200));
  const vals = [...set];
  let root = null;
  const ins = (node, v) => { if (!node) return { val: v, left: null, right: null }; if (v < node.val) node.left = ins(node.left, v); else node.right = ins(node.right, v); return node; };
  for (const v of vals) root = ins(root, v);
  return { root, vals };
}

export function tests() {
  if (kthSmallest(mkTree([3, 1, 4, null, 2]), 1) !== 1) return 'example 1 failed';
  if (kthSmallest(mkTree([5, 3, 6, 2, 4, null, null, 1]), 3) !== 3) return 'example 2 failed';
  for (let t = 0; t < 2000; t++) {
    const { root, vals } = randomBST();
    const sorted = [...vals].sort((a, b) => a - b);
    const k = 1 + Math.floor(Math.random() * vals.length);
    if (kthSmallest(root, k) !== sorted[k - 1]) return `mismatch k=${k} vals=${JSON.stringify(vals)}`;
  }
  return true;
}

function dryRun() {
  const inp = [5, 3, 6, 2, 4, null, null, 1];
  const tr = [];
  const out = kthSmallest(mkTree(inp), 3, tr);
  const rows = tr.map((s) => [c(String(s.val)), c(`count = ${s.count}`), s.hit ? `<b>count == k → ans = ${s.val}</b>, return` : 'not yet, go right']);
  const ptr = {};
  tr.forEach((s) => (ptr[s.val] = `#${s.count}`));
  return `
<p>Example 2: ${c(JSON.stringify(inp))}, ${c('k = 3')}.</p>
${tree(inp, { hl: { 1: 'dim', 2: 'dim', 3: 'good' }, ptr, label: 'labels = order in which count reaches each node' })}
${table(['node (in order)', 'count', 'action'], rows)}
${arr([1, 2, 3, 4, 5, 6], { label: 'sorted', hl: { 2: 'good' }, ptr: { 2: 'k=3' } })}
${cap(`Inorder visits the values smallest first, so the 3rd node counted is the 3rd smallest.`)}
<p>After the ${c('return')} at node 3, the calls for 3's parent (5) still go on to check 4 and 6, and ${c('count')} keeps growing past ${c('k')}. The answer is already saved and never overwritten, so the result is still right.</p>
<p><b>Output:</b> ${c(String(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 230,
  pattern: ['BST', 'Inorder traversal'],
  explain: `
<p>Given a <b>Binary Search Tree</b> and a number ${c('k')}, return the ${c('k')}-th smallest value (counting from 1).</p>
${tree([3, 1, 4, null, 2])}
${cap(`Sorted: 1, 2, 3, 4. With ${c('k = 1')} the answer is ${c('1')}.`)}`,

  intuition: `
<p>Inorder traversal (left, node, right) of a BST gives the values in <b>increasing order</b>. So the ${c('k')}-th node we visit in inorder is the answer.</p>
<p>No need to store the list. Keep a counter and stop when it reaches ${c('k')}.</p>
${flow(['inorder(left)', 'count++', 'count == k? save answer', 'inorder(right)'])}
${note('key', `Smallest values live on the far left, so inorder reaches them first.`)}`,

  approaches: [
    {
      name: 'Inorder traversal with a counter',
      code: '230',
      algorithm: [
        `Keep fields ${c('count = 0')} and ${c('ans = -1')}.`,
        `${c('inorder(node)')}: if ${c('node')} is null, return.`,
        `Recurse into ${c('node.left')}.`,
        `Increment ${c('count')}. If ${c('count == k')}, set ${c('ans = node.val')} and return.`,
        `Otherwise recurse into ${c('node.right')}.`,
        `Call ${c('inorder(root)')} and return ${c('ans')}.`,
      ],
      complexity: { time: 'O(n) worst case', space: 'O(h)', why: 'In the worst case every node is visited. The recursion stack is as deep as the tree height h.' },
      notes: note('warn', `The ${c('return')} only stops the <b>current</b> call. Its ancestors keep going and visit more nodes on the right, so the code does extra work after finding the answer. It is still correct because nothing changes ${c('ans')} again (${c('count')} only grows past ${c('k')}). For a true early exit, check ${c('if (count >= k) return;')} right after the left recursion, or use an iterative stack and return straight away. That gives O(h + k) time.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return the k-th smallest value in a BST, 1-indexed.'],
    ['Key fact', 'Inorder traversal of a BST visits values in sorted order.'],
    ['Approach', 'Inorder traversal with a counter; when the counter hits k, that node is the answer.'],
    ['Stopping early', 'An iterative inorder with a stack can return as soon as k nodes are popped, giving O(h + k).'],
    ['Complexity', 'O(n) worst case time, O(h) space.'],
    ['Follow-up', 'If the tree changes often, store the size of each subtree in its node. Then compare k with left size to go left, return the node, or go right with k − leftSize − 1. That is O(h) per query.'],
  ],
};
