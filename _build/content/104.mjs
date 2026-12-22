import { c, note, flow, table, cap, tree, mkTree, A } from '../helpers.mjs';

// ---- Port of 104a: recursive DFS ----
function maxDepthA(root, trace, d = 1) {
  if (root === null) return 0;
  const leftDepth = maxDepthA(root.left, trace, d + 1);
  const rightDepth = maxDepthA(root.right, trace, d + 1);
  const r = 1 + Math.max(leftDepth, rightDepth);
  trace && trace.push({ val: root.val, leftDepth, rightDepth, r });
  return r;
}

// ---- Port of 104b: BFS level by level ----
function maxDepthB(root, trace) {
  if (root === null) return 0;
  const queue = [root];
  let depth = 0;
  while (queue.length) {
    const size = queue.length;
    const level = [];
    for (let i = 0; i < size; i++) {
      const current = queue.shift();
      level.push(current.val);
      if (current.left !== null) queue.push(current.left);
      if (current.right !== null) queue.push(current.right);
    }
    depth++;
    trace && trace.push({ level, after: queue.map((n) => n.val), depth });
  }
  return depth;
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
// Reference: iterative DFS with an explicit (node, depth) stack.
function ref(root) {
  let best = 0;
  const st = root ? [[root, 1]] : [];
  while (st.length) {
    const [n, d] = st.pop();
    best = Math.max(best, d);
    if (n.left) st.push([n.left, d + 1]);
    if (n.right) st.push([n.right, d + 1]);
  }
  return best;
}

export function tests() {
  for (const [a, want] of [[[3, 9, 20, null, null, 15, 7], 3], [[1, null, 2], 2], [[], 0]]) {
    if (maxDepthA(mkTree(a)) !== want) return `104a example failed ${A(a)}`;
    if (maxDepthB(mkTree(a)) !== want) return `104b example failed ${A(a)}`;
  }
  for (let t = 0; t < 2000; t++) {
    const r = randTree(Math.floor(Math.random() * 25));
    const w = ref(r);
    if (maxDepthA(r) !== w || maxDepthB(r) !== w) return 'random mismatch';
  }
  return true;
}

function dryRun() {
  const ex = [3, 9, 20, null, null, 15, 7];
  const ta = [];
  maxDepthA(mkTree(ex), ta);
  const tb = [];
  maxDepthB(mkTree(ex), tb);
  return `
<p>Example 1: ${c('root = [3,9,20,null,null,15,7]')}.</p>
${tree(ex, { ptr: { 3: 'depth 1', 9: 'depth 2', 20: 'depth 2', 15: 'depth 3', 7: 'depth 3' } })}
<h4>Approach A: recursion (returns bubble up from the leaves)</h4>
<p>A node can only answer after both children have answered, so the returns happen in post-order: left, right, then the node.</p>
${table(['node returns', 'maxDepth(left)', 'maxDepth(right)', '1 + max(…)'],
  ta.map((s) => [c(String(s.val)), String(s.leftDepth), String(s.rightDepth), `<b>${s.r}</b>`]))}
${cap(`Leaves (9, 15, 7) see two null children, so they return ${c('1 + max(0,0) = 1')}.`)}
<h4>Approach B: BFS (count the levels)</h4>
${table(['round', 'size', 'nodes polled (this level)', 'queue after', 'depth'],
  tb.map((s, i) => [String(i + 1), String(s.level.length), A(s.level), s.after.length ? A(s.after) : '[ ] empty', `<b>${s.depth}</b>`]))}
<p><b>Output:</b> both return <b>3</b>. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 104,
  pattern: ['Binary Tree', 'DFS', 'BFS'],
  explain: `
<p>Given a binary tree, return how many nodes are on the <b>longest path</b> from the root down to a leaf.</p>
<ul>
<li>An empty tree has depth ${c('0')}.</li>
<li>A single node has depth ${c('1')}. We count nodes, not edges.</li>
</ul>`,

  intuition: `
<p>Two natural ways to see it:</p>
<ul>
<li><b>Recursion:</b> the depth of a tree is ${c('1')} (the root) plus the deeper of its two subtrees.</li>
<li><b>Level order:</b> the depth is simply the number of levels. Walk the tree one level at a time and count.</li>
</ul>
${flow(['null → 0', 'ask left subtree', 'ask right subtree', 'return 1 + max'])}
${note('key', `The recursive formula ${c('depth(node) = 1 + max(depth(left), depth(right))')} is the template for many tree problems: solve both children, then combine at the parent.`)}`,

  approaches: [
    {
      name: 'Recursive DFS',
      code: '104a',
      algorithm: [
        `If ${c('root == null')}, return ${c('0')}.`,
        `Recursively get ${c('leftDepth')} and ${c('rightDepth')}.`,
        `Return ${c('1 + Math.max(leftDepth, rightDepth)')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(h)', why: 'Every node is visited once. The call stack is as deep as the tree height h: O(log n) when balanced, O(n) for a chain.' },
    },
    {
      name: 'BFS level by level',
      code: '104b',
      algorithm: [
        `If ${c('root == null')}, return ${c('0')}. Otherwise put ${c('root')} in a queue and set ${c('depth = 0')}.`,
        `While the queue is not empty: read ${c('size = queue.size()')}. That is exactly the number of nodes on the current level.`,
        `&nbsp;&nbsp;Poll ${c('size')} nodes and offer their non-null children.`,
        `&nbsp;&nbsp;After the level is done, ${c('depth++')}.`,
        `Return ${c('depth')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(w)', why: 'Every node enters and leaves the queue once. The queue holds at most one full level, w ≤ n/2 + 1 nodes.' },
      notes: note('tip', `Snapshotting ${c('size')} before the inner loop is the key trick. Children added during the loop belong to the next level and are not counted now.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return the number of nodes on the longest root-to-leaf path. An empty tree has depth 0.'],
    ['Recursive idea', 'The depth of a node is one plus the larger depth of its two children. A null child has depth 0, which is the base case.'],
    ['Iterative idea', 'Depth equals the number of levels, so a BFS that processes one level per round and counts rounds gives the answer.'],
    ['Level trick', 'I read the queue size before the inner loop so I only poll nodes from the current level.'],
    ['Complexity', 'Both are O(n) time. Recursion uses O(h) stack; BFS uses O(width) queue space.'],
    ['Which to pick', 'Recursion is the shortest. For a very deep, skewed tree (10^4 nodes in a line) BFS avoids a deep call stack.'],
  ],
};
