import { c, note, flow, table, cap, tree, mkTree, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function rightSideView(root, trace) {
  const result = [];
  if (root === null) return result;
  const queue = [root];
  while (queue.length) {
    const size = queue.length;
    const before = queue.map((n) => n.val);
    for (let i = 0; i < size; i++) {
      const current = queue.shift();
      if (i === size - 1) result.push(current.val);
      if (current.left !== null) queue.push(current.left);
      if (current.right !== null) queue.push(current.right);
    }
    trace && trace.push({ size, before, pick: result[result.length - 1] });
  }
  return result;
}

// Independent reference: DFS right-first; first node seen at each new depth is visible.
function ref(root) {
  const out = [];
  (function go(n, d) { if (!n) return; if (out.length === d) out.push(n.val); go(n.right, d + 1); go(n.left, d + 1); })(root, 0);
  return out;
}

function randomTree(maxN) {
  const n = Math.floor(Math.random() * (maxN + 1));
  if (!n) return [];
  const a = [Math.floor(Math.random() * 201) - 100];
  let real = 1;
  while (real < n) {
    if (Math.random() < 0.35) a.push(null);
    else { a.push(Math.floor(Math.random() * 201) - 100); real++; }
  }
  return a;
}

export function tests() {
  const ex = [
    [[1, 2, 3, null, 5, null, 4], [1, 3, 4]],
    [[1, 2, 3, 4, null, null, null, 5], [1, 3, 4, 5]],
    [[1, null, 3], [1, 3]],
    [[], []],
  ];
  for (const [inp, want] of ex) if (JSON.stringify(rightSideView(mkTree(inp))) !== JSON.stringify(want)) return `example failed ${JSON.stringify(inp)}`;
  for (let t = 0; t < 2000; t++) {
    const a = randomTree(40);
    const r = mkTree(a);
    if (JSON.stringify(rightSideView(r)) !== JSON.stringify(ref(r))) return `mismatch for ${JSON.stringify(a)}`;
  }
  return true;
}

function dryRun() {
  const inp = [1, 2, 3, 4, null, null, null, 5];
  const tr = [];
  const out = rightSideView(mkTree(inp), tr);
  const rows = tr.map((s, i) => [
    `${i}`,
    arr(s.before, { idx: false, hl: { [s.before.length - 1]: 'good' } }),
    c(`size = ${s.size}`),
    `i = ${s.size - 1} is the last → add <b>${s.pick}</b>`,
  ]);
  const hl = {};
  out.forEach((v) => (hl[v] = 'good'));
  return `
<p>Example 2: ${c(JSON.stringify(inp))}. This one is a trap for "just follow right children": the deepest visible node 5 hangs on the <b>left</b> side.</p>
${tree(inp, { hl, label: 'green = visible from the right' })}
${table(['level', 'queue at start (left → right)', 'size', 'last one polled'], rows)}
${cap(`Level 2 has only node 4, so it is the last (and first) in its level. 3 has no children, so it can't hide 4.`)}
<p><b>Output:</b> ${c(JSON.stringify(out))}. ✔ Matches the expected ${c('[1,3,4,5]')}.</p>`;
}

export default {
  id: 199,
  pattern: ['Binary Tree', 'BFS', 'Level order'],
  explain: `
<p>Stand on the right side of the tree and look left. At each level you see only one node: the <b>rightmost</b> node of that level.</p>
<p>Return those nodes from top to bottom.</p>
${tree([1, 2, 3, null, 5, null, 4], { hl: { 1: 'good', 3: 'good', 4: 'good' } })}
${cap(`→ ${c('[1, 3, 4]')}`)}
${note('warn', `The visible node is not always a right child. If the right side of the tree is shorter, a deeper node on the left becomes visible.`)}`,

  intuition: `
<p>"Rightmost node of each level" is a level-order question. Do the BFS from problem 102, and from each level keep only the <b>last</b> node polled.</p>
${flow(['size = queue.size()', 'poll size nodes, push children', 'node at i == size − 1', 'add to result'])}
${note('key', `Children are pushed left then right, so inside one level the queue is in left-to-right order. The last one polled is the rightmost.`)}`,

  approaches: [
    {
      name: 'BFS level by level, keep the last node of each level',
      code: '199',
      algorithm: [
        `If ${c('root')} is null, return an empty list.`,
        `Put ${c('root')} in a queue.`,
        `While the queue is not empty: read ${c('size = queue.size()')}.`,
        `&nbsp;&nbsp;For ${c('i = 0 … size−1')}: poll a node. If ${c('i == size − 1')}, add its value to ${c('result')}.`,
        `&nbsp;&nbsp;Offer its left child, then right child, if they exist.`,
        `Return ${c('result')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Every node goes through the queue once. The queue can hold a whole level (up to about n/2 nodes).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return the rightmost node value of every level, top to bottom.'],
    ['Common mistake', 'Following only right children fails when the left subtree is deeper; its nodes show through.'],
    ['Approach', 'Level-order BFS. Freeze the queue size per level, and record the node polled at index size − 1.'],
    ['Why it is rightmost', 'Children are enqueued left then right, so each level sits in the queue left to right.'],
    ['Complexity', 'O(n) time, O(n) space for the queue.'],
    ['Alternative', 'DFS visiting right before left, with depth. The first node reached at each new depth is visible. O(h) stack.'],
  ],
};
