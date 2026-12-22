import { c, note, flow, table, cap, tree, mkTree, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function levelOrder(root, trace) {
  const result = [];
  if (root === null) return result;
  const queue = [root];
  while (queue.length) {
    const size = queue.length;
    const level = [];
    const before = queue.map((n) => n.val);
    for (let i = 0; i < size; i++) {
      const current = queue.shift();
      level.push(current.val);
      if (current.left !== null) queue.push(current.left);
      if (current.right !== null) queue.push(current.right);
    }
    trace && trace.push({ size, before, level: [...level], after: queue.map((n) => n.val) });
    result.push(level);
  }
  return result;
}

// Independent reference: DFS that drops each value into its depth bucket.
function ref(root) {
  const out = [];
  (function go(n, d) { if (!n) return; (out[d] ||= []).push(n.val); go(n.left, d + 1); go(n.right, d + 1); })(root, 0);
  return out;
}

function randomTree(maxN) {
  const n = Math.floor(Math.random() * (maxN + 1));
  if (!n) return [];
  const a = [Math.floor(Math.random() * 2001) - 1000];
  let real = 1;
  while (real < n) {
    if (Math.random() < 0.3) a.push(null);
    else { a.push(Math.floor(Math.random() * 2001) - 1000); real++; }
  }
  return a;
}

export function tests() {
  const ex = [[[3, 9, 20, null, null, 15, 7], [[3], [9, 20], [15, 7]]], [[1], [[1]]], [[], []]];
  for (const [inp, want] of ex) if (JSON.stringify(levelOrder(mkTree(inp))) !== JSON.stringify(want)) return `example failed ${JSON.stringify(inp)}`;
  for (let t = 0; t < 2000; t++) {
    const a = randomTree(50);
    const r = mkTree(a);
    if (JSON.stringify(levelOrder(r)) !== JSON.stringify(ref(r))) return `mismatch for ${JSON.stringify(a)}`;
  }
  return true;
}

function dryRun() {
  const inp = [3, 9, 20, null, null, 15, 7];
  const tr = [];
  const out = levelOrder(mkTree(inp), tr);
  const colors = ['focus', 'good', 'warn'];
  const rows = tr.map((s, i) => [
    `${i}`,
    arr(s.before, { idx: false }),
    c(`size = ${s.size}`),
    c(JSON.stringify(s.level)),
    s.after.length ? arr(s.after, { idx: false }) : '<i>empty</i>',
  ]);
  const hl = {};
  tr.forEach((s, i) => s.level.forEach((v) => (hl[v] = colors[i % 3])));
  return `
<p>Example 1: ${c(JSON.stringify(inp))}.</p>
${tree(inp, { hl, label: 'each colour is one level' })}
${table(['level', 'queue at start', 'freeze size', 'polled → level list', 'queue at end (children)'], rows)}
${note('key', `Look at the "queue at end" column. It is exactly the next row's "queue at start". Reading ${c('size')} first is what stops us from mixing the children into the current level.`)}
<p><b>Output:</b> ${c(JSON.stringify(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 102,
  pattern: ['Binary Tree', 'BFS', 'Queue'],
  explain: `
<p>Return the node values <b>level by level</b>: first the root, then all nodes at depth 1 from left to right, then depth 2, and so on.</p>
<p>The answer is a list of lists, one inner list per level.</p>
${tree([3, 9, 20, null, null, 15, 7])}
${cap(`→ ${c('[[3], [9, 20], [15, 7]]')}`)}`,

  intuition: `
<p>A <b>queue</b> visits nodes in breadth-first order: a node's children are added at the back, so they come out only after everything already waiting, which is the rest of the current level.</p>
<p>To split the output into levels, take a snapshot of ${c('queue.size()')} before processing. Exactly that many nodes belong to the current level.</p>
${flow(['size = queue.size()', 'poll size nodes', 'record values, push children', 'add level to result', 'repeat'])}
${note('tip', `This "freeze the size" loop is the template for many tree problems: right side view (199), averages per level, zigzag order, max depth (104).`)}`,

  approaches: [
    {
      name: 'BFS with a queue, one level per outer loop',
      code: '102',
      algorithm: [
        `If ${c('root')} is null, return an empty list.`,
        `Put ${c('root')} in a queue.`,
        `While the queue is not empty:`,
        `&nbsp;&nbsp;Read ${c('size = queue.size()')} and make an empty ${c('level')} list.`,
        `&nbsp;&nbsp;Repeat ${c('size')} times: poll a node, add its value to ${c('level')}, offer its left child then right child if they exist.`,
        `&nbsp;&nbsp;Add ${c('level')} to ${c('result')}.`,
        `Return ${c('result')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Each node is offered and polled once. The queue holds at most one full level, which can be about n/2 nodes in a complete tree.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return node values grouped by depth, left to right inside each level.'],
    ['Approach', 'Breadth-first search with a queue, because a queue naturally processes a whole level before the next one.'],
    ['Level boundaries', 'Before each round I read the queue size. That many polls make up the current level; any children I add belong to the next level.'],
    ['Edge case', 'An empty tree returns an empty list, checked up front.'],
    ['Complexity', 'O(n) time, O(n) space for the queue and output.'],
    ['Alternative', 'DFS passing depth, appending to result[depth]. Same output, O(h) stack instead of a queue.'],
  ],
};
