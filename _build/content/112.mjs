import { c, note, flow, table, cap, tree, mkTree, A } from '../helpers.mjs';

// ---- Port of the user's code ----
function hasPathSum(root, targetSum, trace, depth = 0) {
  if (root === null) { trace && trace.push({ depth, node: 'null', t: targetSum, why: 'empty → false', r: false }); return false; }
  if (root.left === null && root.right === null) {
    const r = targetSum === root.val;
    trace && trace.push({ depth, node: String(root.val), t: targetSum, why: `leaf: ${targetSum} == ${root.val}?`, r });
    return r;
  }
  const remaining = targetSum - root.val;
  trace && trace.push({ depth, node: String(root.val), t: targetSum, why: `remaining = ${targetSum} − ${root.val} = ${remaining}`, r: null });
  return hasPathSum(root.left, remaining, trace, depth + 1) || hasPathSum(root.right, remaining, trace, depth + 1);
}

function randTree(n) {
  if (!n) return null;
  const rv = () => Math.floor(Math.random() * 11) - 5;
  const nodes = [{ val: rv(), left: null, right: null }];
  for (let i = 1; i < n; i++) {
    const free = [];
    for (const x of nodes) { if (!x.left) free.push([x, 'left']); if (!x.right) free.push([x, 'right']); }
    const [p, s] = free[Math.floor(Math.random() * free.length)];
    p[s] = { val: rv(), left: null, right: null };
    nodes.push(p[s]);
  }
  return nodes[0];
}
// Reference: collect every root-to-leaf sum.
function sums(n, acc = 0, out = []) {
  if (!n) return out;
  acc += n.val;
  if (!n.left && !n.right) out.push(acc);
  sums(n.left, acc, out); sums(n.right, acc, out);
  return out;
}

export function tests() {
  const ex = [[[5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1], 22, true], [[1, 2, 3], 5, false], [[], 0, false], [[1, 2], 1, false]];
  for (const [a, t, want] of ex) if (hasPathSum(mkTree(a), t) !== want) return `example failed ${A(a)} target ${t}`;
  for (let k = 0; k < 3000; k++) {
    const r = randTree(Math.floor(Math.random() * 10));
    const s = sums(r);
    const target = s.length && Math.random() < 0.5 ? s[Math.floor(Math.random() * s.length)] : Math.floor(Math.random() * 21) - 10;
    if (hasPathSum(r, target) !== s.includes(target)) return 'random mismatch';
  }
  return true;
}

function dryRun() {
  // Example 1 has duplicate 4s; relabel the leaf 4 as "4b" for drawing only.
  const draw = [5, '4a', 8, 11, null, 13, '4b', 7, 2, null, null, null, 1];
  const tr = [];
  hasPathSum(mkTree([5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1]), 22, tr);
  return `
<p>Example 1: ${c('targetSum = 22')}. (The two 4s are labelled 4a and 4b just for the picture.)</p>
${tree(draw, { hl: { 5: 'good', '4a': 'good', 11: 'good', 2: 'good' }, hot: [[5, '4a'], ['4a', 11], [11, 2]], ptr: { 5: '22', '4a': '17', 11: '13', 7: '2', 2: '2' } })}
${cap('Small numbers under the nodes = the target that node receives. The green path 5 → 4 → 11 → 2 adds up to 22.')}
${table(['call (indent = depth)', 'target in', 'what happens', 'returns'],
  tr.map((s) => [`${'&nbsp;&nbsp;'.repeat(s.depth)}${c(s.node)}`, String(s.t), s.why, s.r === null ? '…' : `<b>${s.r}</b>`]))}
${cap(`Leaf 7 gets target 2 → ${c('2 == 7')} is false. Then leaf 2 gets target 2 → true. The ${c('||')} short-circuits, so the right half of the tree (8, 13, 4b, 1) is never visited.`)}
<p><b>Output:</b> ${c('true')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 112,
  pattern: ['Binary Tree', 'DFS', 'Recursion'],
  explain: `
<p>Is there a path from the <b>root down to a leaf</b> whose values add up to ${c('targetSum')}?</p>
<ul>
<li>A <b>leaf</b> is a node with no children. The path must end at a leaf, not in the middle.</li>
<li>Values can be negative, so you cannot stop early when the sum gets "too big".</li>
<li>An empty tree has no paths, so the answer is ${c('false')}.</li>
</ul>`,

  intuition: `
<p>Instead of adding up a running sum, <b>subtract</b> as you go down. Each node passes ${c('targetSum − node.val')} to its children. At a leaf, the remaining target must equal the leaf's value.</p>
${flow(['null → false', 'leaf → target == val?', 'else pass target − val to left || right'])}
${note('key', `Checking "is this a leaf" before recursing is what makes the path end at a leaf. If you only checked ${c('root == null && target == 0')}, a node with one child could end the path early. That is the classic bug here.`)}`,

  approaches: [
    {
      name: 'Recursive DFS with remaining target',
      code: '112',
      algorithm: [
        `If ${c('root == null')}, return ${c('false')}.`,
        `If ${c('root')} is a leaf, return ${c('targetSum == root.val')}.`,
        `Otherwise compute ${c('remaining = targetSum - root.val')}.`,
        `Return ${c('hasPathSum(root.left, remaining) || hasPathSum(root.right, remaining)')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(h)', why: 'In the worst case every node is visited once. The call stack is as deep as the tree height.' },
      notes: note('tip', `A node with only one child calls the missing side with ${c('null')}, which returns ${c('false')}. So the only way to get ${c('true')} is through a real leaf.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return true if some root-to-leaf path has values summing to targetSum.'],
    ['Approach', 'DFS that carries the remaining target. Each node subtracts its value before passing it down.'],
    ['Leaf check', 'At a leaf, the answer is whether the remaining target equals the leaf value. A null node returns false.'],
    ['Why not stop early', 'Values can be negative, so a sum that is too large can still come back down.'],
    ['Complexity', 'O(n) time, O(h) stack space.'],
    ['Follow-ups', 'Path Sum II returns all such paths (add a backtracking list). Path Sum III counts paths that can start anywhere (prefix sums).'],
  ],
};
