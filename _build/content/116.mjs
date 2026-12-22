import { c, note, flow, table, cap, tree, mkTree } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function connect(root, trace) {
  if (root === null) return null;
  if (root.left !== null) {
    root.left.next = root.right;
    trace && trace.push({ at: root.val, set: [[root.left.val, root.right.val]] });
    if (root.next !== null) {
      root.right.next = root.next.left;
      trace && trace[trace.length - 1].set.push([root.right.val, root.next.left.val]);
    }
    connect(root.left, trace);
    connect(root.right, trace);
  }
  return root;
}

// Build a tree with a `next` field on every node.
function build(a) {
  const root = mkTree(a);
  (function add(n) { if (!n) return; n.next = null; add(n.left); add(n.right); })(root);
  return root;
}

// LeetCode serialization: level order following next pointers, '#' after each level.
function serialize(root) {
  const out = [];
  for (let start = root; start; start = start.left) {
    for (let n = start; n; n = n.next) out.push(n.val);
    out.push('#');
  }
  return out;
}

// Independent reference: BFS, every node's next must be the node to its right on the same level.
function checkNexts(root) {
  if (!root) return true;
  let level = [root];
  while (level.length) {
    for (let i = 0; i < level.length; i++) if (level[i].next !== (level[i + 1] || null)) return false;
    level = level.flatMap((n) => [n.left, n.right].filter(Boolean));
  }
  return true;
}

function perfect(depth) {
  const n = 2 ** depth - 1;
  return Array.from({ length: n }, () => Math.floor(Math.random() * 2001) - 1000);
}

export function tests() {
  const r = connect(build([1, 2, 3, 4, 5, 6, 7]));
  if (serialize(r).join(',') !== '1,#,2,3,#,4,5,6,7,#') return 'example 1 failed';
  if (connect(build([])) !== null) return 'example 2 failed';
  for (let t = 0; t < 500; t++) {
    const d = Math.floor(Math.random() * 7);
    const root = connect(build(perfect(d)));
    if (!checkNexts(root)) return `next pointers wrong for depth ${d}`;
  }
  return true;
}

function dryRun() {
  const root = build([1, 2, 3, 4, 5, 6, 7]);
  const tr = [];
  connect(root, tr);
  const done = [];
  const rows = tr.map((s) => {
    done.push(...s.set);
    return [
      c(`connect(${s.at})`),
      s.set.map(([a, b], k) => (k === 0 ? `${c(`${s.at}.left.next = ${s.at}.right`)} → ${a} → ${b}` : `${c(`${s.at}.right.next = ${s.at}.next.left`)} → ${a} → ${b}`)).join('<br>'),
      s.set.length === 1 ? `${c(`${s.at}.next`)} is null, so no cross link` : 'cross link to the cousin',
    ];
  });
  return `
<p>Example 1: ${c('[1,2,3,4,5,6,7]')}. All ${c('next')} pointers start as null. The call order is preorder: 1, 2, 4, 5, 3, 6, 7. Leaves (4, 5, 6, 7) have no left child, so their calls do nothing.</p>
${table(['call', 'links set', 'why'], rows)}
<h4>Picture after each internal node</h4>
${tree([1, 2, 3, 4, 5, 6, 7], { hl: { 1: 'focus', 2: 'good', 3: 'good' }, next: [[2, 3]], label: 'after connect(1)' })}
${cap(`Node 1 links its own two children. 1 has no next, so nothing else.`)}
${tree([1, 2, 3, 4, 5, 6, 7], { hl: { 2: 'focus', 4: 'good', 5: 'good', 6: 'warn' }, next: [[2, 3], [4, 5], [5, 6]], label: 'after connect(2)' })}
${cap(`Node 2 links 4 → 5. Because 2.next = 3 (set one level up), it can also link 5 → 3.left = 6. That's the gap between two different parents.`)}
${tree([1, 2, 3, 4, 5, 6, 7], { hl: { 3: 'focus', 6: 'good', 7: 'good' }, next: [[1, null], [2, 3], [3, null], [4, 5], [5, 6], [6, 7], [7, null]], label: 'after connect(3): done' })}
${cap(`Node 3 links 6 → 7. 3.next is null, so 7.next stays null (shown as #).`)}
<p><b>Output:</b> ${c(serialize(root).join(','))}. ✔ Matches the expected ${c('[1,#,2,3,#,4,5,6,7,#]')}.</p>`;
}

export default {
  id: 116,
  pattern: ['Binary Tree', 'DFS', 'Next pointers'],
  explain: `
<p>The tree is <b>perfect</b>: every parent has two children and all leaves are on the same level.</p>
<p>Each node has an extra pointer ${c('next')}. Set it to the node directly to its right on the same level. The last node of each level points to ${c('null')}.</p>
${tree([1, 2, 3, 4, 5, 6, 7], { next: [[1, null], [2, 3], [3, null], [4, 5], [5, 6], [6, 7], [7, null]] })}
${cap('Dashed arrows are the next pointers we must set. # means null.')}
${note('info', `The output format ${c('[1,#,2,3,#,…]')} is just each level read through the next pointers, with # at each level end.`)}`,

  intuition: `
<p>There are only two kinds of links:</p>
${table(['link', 'example', 'how to set it'], [
  ['two children of the same parent', '4 → 5', c('node.left.next = node.right')],
  ['right child to the next parent\'s left child', '5 → 6', c('node.right.next = node.next.left')],
], { compact: true })}
<p>The second link needs ${c('node.next')}, which is on the level above. So if we always finish a parent before its children, that pointer is already set when we need it. Preorder DFS (node, then left, then right) does exactly that.</p>
${flow(['at node', 'left.next = right', 'node.next? right.next = node.next.left', 'recurse left', 'recurse right'])}
${note('key', `The level above acts like a linked list we can walk sideways. We use it to wire up the level below.`)}`,

  approaches: [
    {
      name: 'Recursive preorder: link children using the parent\'s next',
      code: '116',
      algorithm: [
        `If ${c('root')} is null, return null.`,
        `If ${c('root.left')} exists (in a perfect tree, so does ${c('root.right')}):`,
        `&nbsp;&nbsp;${c('root.left.next = root.right')}.`,
        `&nbsp;&nbsp;If ${c('root.next')} is not null: ${c('root.right.next = root.next.left')}.`,
        `&nbsp;&nbsp;Recurse on ${c('root.left')}, then ${c('root.right')}.`,
        `Return ${c('root')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(log n) recursion stack', why: 'Each node is visited once and does O(1) work. The tree is perfect, so its height is log n, and that is the deepest the recursion goes.' },
      notes: note('warn', `This code depends on the tree being <b>perfect</b>. It assumes ${c('root.right')} exists whenever ${c('root.left')} does, and that ${c('root.next.left')} exists. On a general tree (problem 117) it would crash or skip links. The follow-up asks for O(1) extra space; LeetCode counts the recursion stack as free here, so this is accepted.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'In a perfect binary tree, point every node\'s next to the node on its right in the same level, or null at the end.'],
    ['Two link types', 'Siblings: left.next = right. Cousins across parents: right.next = parent.next.left.'],
    ['Why preorder', 'The cousin link needs the parent\'s next pointer, which belongs to the level above. Preorder handles a parent before its children, so it is already set.'],
    ['Perfect tree assumption', 'Every internal node has both children, so I only check root.left and never need null checks on right or next.left.'],
    ['Complexity', 'O(n) time, O(log n) stack because the tree is balanced.'],
    ['Iterative O(1) version', 'Keep a pointer to the leftmost node of each level and walk across it with next, linking the children below. Then move to leftmost.left.'],
    ['Alternative', 'BFS with a queue, linking each node to the next one polled in the same level. Simpler, but O(n) extra space.'],
  ],
};
