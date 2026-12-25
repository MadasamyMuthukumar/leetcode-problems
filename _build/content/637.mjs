import { c, note, flow, table, cap, tree, mkTree, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function averageOfLevels(root, trace) {
  const result = [];
  const q = [root];
  while (q.length) {
    const size = q.length;
    let sum = 0;
    const vals = [];
    for (let i = 0; i < size; i++) {
      const node = q.shift();
      sum += node.val;
      vals.push(node.val);
      if (node.left !== null) q.push(node.left);
      if (node.right !== null) q.push(node.right);
    }
    trace && trace.push({ size, vals, sum, avg: sum / size, next: q.map((n) => n.val) });
    result.push(sum / size);
  }
  return result;
}

// Independent reference: DFS collecting (sum, count) per depth.
function ref(root) {
  const s = [], k = [];
  (function go(n, d) { if (!n) return; s[d] = (s[d] || 0) + n.val; k[d] = (k[d] || 0) + 1; go(n.left, d + 1); go(n.right, d + 1); })(root, 0);
  return s.map((v, i) => v / k[i]);
}

function randomTree(maxN, big) {
  const n = 1 + Math.floor(Math.random() * maxN);
  const rv = () => big ? Math.floor(Math.random() * 4294967296) - 2147483648 : Math.floor(Math.random() * 201) - 100;
  const a = [rv()];
  let real = 1;
  while (real < n) {
    if (Math.random() < 0.3) a.push(null);
    else { a.push(rv()); real++; }
  }
  return a;
}

const close = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= 1e-5 * Math.max(1, Math.abs(b[i])));

export function tests() {
  const ex = [[[3, 9, 20, null, null, 15, 7], [3, 14.5, 11]], [[3, 9, 20, 15, 7], [3, 14.5, 11]]];
  for (const [inp, want] of ex) if (!close(averageOfLevels(mkTree(inp)), want)) return `example failed ${JSON.stringify(inp)}`;
  // extreme values: a double sum never overflows like an int sum would
  if (!close(averageOfLevels(mkTree([2147483647, 2147483647, 2147483647])), [2147483647, 2147483647])) return 'int-max level failed';
  for (let t = 0; t < 2000; t++) {
    const a = randomTree(60, t % 2 === 0);
    const r = mkTree(a);
    if (!close(averageOfLevels(r), ref(r))) return `mismatch for ${JSON.stringify(a)}`;
  }
  return true;
}

const fmt = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(+x.toFixed(5)));

function dryRun() {
  const inp = [3, 9, 20, null, null, 15, 7];
  const tr = [];
  const out = averageOfLevels(mkTree(inp), tr);
  const colors = ['focus', 'good', 'warn'];
  const hl = {};
  tr.forEach((s, i) => s.vals.forEach((v) => (hl[v] = colors[i % 3])));
  const rows = tr.map((s, i) => [
    `${i}`,
    c(`size = ${s.size}`),
    arr(s.vals, { idx: false }),
    c(`sum = ${s.vals.join(' + ')} = ${s.sum}`),
    `<b>${c(`${s.sum} / ${s.size} = ${fmt(s.avg)}`)}</b>`,
    s.next.length ? arr(s.next, { idx: false }) : '<i>empty</i>',
  ]);
  return `
<p>Example 1: ${c(JSON.stringify(inp))}.</p>
${tree(inp, { hl, label: 'each colour is one level' })}
${table(['level', 'freeze size', 'polled nodes', 'sum (a double)', 'average added', 'queue after (next level)'], rows)}
${note('info', `Because ${c('sum')} is a ${c('double')}, ${c('sum / size')} is real division. With an ${c('int')} sum, level 1 would give ${c('29 / 2 = 14')} instead of ${c('14.5')}.`)}
<p><b>Output:</b> ${c(`[${out.map(fmt).join(', ')}]`)}. ✔ Matches the expected ${c('[3.00000, 14.50000, 11.00000]')}.</p>`;
}

export default {
  id: 637,
  pattern: ['Binary Tree', 'BFS', 'Queue'],
  explain: `
<p>For each level of the tree (root level, then depth 1, depth 2, …) return the <b>average</b> of the node values on that level.</p>
<p>The answer is one number per level, top to bottom. Answers within ${c('10⁻⁵')} are accepted, so normal floating-point division is fine.</p>
${tree([3, 9, 20, null, null, 15, 7])}
${cap(`Level 0: 3. Level 1: (9 + 20) / 2 = 14.5. Level 2: (15 + 7) / 2 = 11. → ${c('[3.0, 14.5, 11.0]')}`)}`,

  intuition: `
<p>This is the same "one level at a time" BFS as Level Order Traversal (102). The only change: instead of storing the values of a level, we add them up and divide by how many there were.</p>
${flow(['size = queue.size()', 'poll size nodes, add to sum', 'push children', 'add sum / size', 'repeat'])}
${note('key', `Read ${c('size')} <b>before</b> the inner loop. That number is exactly how many nodes are on the current level; children pushed during the loop belong to the next level.`)}
${note('warn', `Values go up to ${c('2³¹ − 1')} and a level can have thousands of nodes. An ${c('int')} sum could overflow. Your ${c('double sum')} avoids that (a ${c('long')} would also work).`)}`,

  approaches: [
    {
      name: 'BFS level by level, sum then divide',
      code: '637',
      algorithm: [
        `Put ${c('root')} in a queue.`,
        `While the queue is not empty:`,
        `&nbsp;&nbsp;Read ${c('size = q.size()')} and set ${c('sum = 0')} (a ${c('double')}).`,
        `&nbsp;&nbsp;Repeat ${c('size')} times: poll a node, add ${c('node.val')} to ${c('sum')}, offer its left and right children if they exist.`,
        `&nbsp;&nbsp;Add ${c('sum / size')} to ${c('result')}.`,
        `Return ${c('result')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Each node is offered and polled once. The queue holds at most one full level, which can be about n/2 nodes.' },
      notes: note('info', `There is no ${c('root == null')} check. With an empty tree, ${c('q.offer(null)')} would queue a null and ${c('node.val')} would throw. That's fine here because the constraints promise at least 1 node, but add the check in an interview to be safe.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return the average node value of every level of a binary tree, top to bottom.'],
    ['Approach', 'Breadth-first search with a queue, processing one level per round, the same template as level order traversal.'],
    ['Level boundaries', 'Before each round I read the queue size; that many polls form the current level. I add their values and divide by the size.'],
    ['Overflow', 'Values can be near 2^31 and a level can have many nodes, so I keep the sum in a double (or long), never an int.'],
    ['Edge case', 'Constraints say at least one node, but I would still guard against a null root.'],
    ['Complexity', 'O(n) time, O(n) space for the queue in the worst case.'],
    ['Alternative', 'DFS passing the depth, keeping sum[depth] and count[depth] arrays, then dividing at the end. Same O(n) time, O(h) stack.'],
  ],
};
