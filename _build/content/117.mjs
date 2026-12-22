import { c, note, flow, table, cap, tree, mkTree, list } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function connect(root, trace) {
  if (root === null) return null;
  let level = root;
  while (level !== null) {
    const dummy = { val: 0, left: null, right: null, next: null };
    let tail = dummy;
    let current = level;
    const walked = [], linked = [];
    while (current !== null) {
      walked.push(current.val);
      if (current.left !== null) { tail.next = current.left; tail = tail.next; linked.push(tail.val); }
      if (current.right !== null) { tail.next = current.right; tail = tail.next; linked.push(tail.val); }
      current = current.next;
    }
    trace && trace.push({ walked, linked });
    level = dummy.next;
  }
  return root;
}

function build(a) {
  const root = mkTree(a);
  (function add(n) { if (!n) return; n.next = null; add(n.left); add(n.right); })(root);
  return root;
}

// LeetCode serialization: start of each level = first node found by BFS of that depth.
function serialize(root) {
  const out = [];
  let level = root ? [root] : [];
  while (level.length) {
    for (let n = level[0]; n; n = n.next) out.push(n.val);
    out.push('#');
    level = level.flatMap((n) => [n.left, n.right].filter(Boolean));
  }
  return out;
}

// Independent reference: plain BFS levels; each node's next must be its right neighbour.
function checkNexts(root) {
  let level = root ? [root] : [];
  while (level.length) {
    for (let i = 0; i < level.length; i++) if (level[i].next !== (level[i + 1] || null)) return false;
    level = level.flatMap((n) => [n.left, n.right].filter(Boolean));
  }
  return true;
}

function randomTree(maxN) {
  const n = Math.floor(Math.random() * (maxN + 1));
  if (!n) return [];
  const a = [Math.floor(Math.random() * 201) - 100];
  let real = 1;
  while (real < n) {
    if (Math.random() < 0.3) a.push(null);
    else { a.push(Math.floor(Math.random() * 201) - 100); real++; }
  }
  return a;
}

export function tests() {
  const r = connect(build([1, 2, 3, 4, 5, null, 7]));
  if (serialize(r).join(',') !== '1,#,2,3,#,4,5,7,#') return 'example 1 failed: ' + serialize(r).join(',');
  if (connect(build([])) !== null) return 'example 2 failed';
  for (let t = 0; t < 2000; t++) {
    const a = randomTree(40);
    const root = connect(build(a));
    if (!checkNexts(root)) return `next pointers wrong for ${JSON.stringify(a)}`;
  }
  return true;
}

function dryRun() {
  const root = build([1, 2, 3, 4, 5, null, 7]);
  const tr = [];
  connect(root, tr);
  const rows = tr.map((s, i) => [
    `${i}`,
    list(s.walked, { end: 'null' }),
    s.linked.length ? list(['dummy', ...s.linked], { end: 'null', hl: { 0: 'dim' } }) : '<i>none</i>',
    s.linked.length ? c(`level = ${s.linked[0]}`) : c('level = null') + ' → stop',
  ]);
  return `
<p>Example 1: ${c('[1,2,3,4,5,null,7]')}. Node 3 has no left child, so 5 must jump over the gap and point to 7.</p>
${tree([1, 2, 3, 4, 5, null, 7], { label: 'input' })}
<p>Each pass of the outer loop walks one level <b>through its next pointers</b> and builds the next level's chain behind a ${c('dummy')} node.</p>
${table(['pass', 'walk current level (via next)', 'chain built for the level below', 'move down'], rows)}
<h4>Zoom in: pass 1 (walking 2 → 3)</h4>
${table(['current', 'left child?', 'right child?', 'tail after'], [
  ['2', 'yes, 4: ' + c('tail.next = 4'), 'yes, 5: ' + c('tail.next = 5'), '5'],
  ['3', 'no, skip', 'yes, 7: ' + c('tail.next = 7') + ' (this is 5 → 7)', '7'],
], { compact: true })}
${cap(`The tail just remembers the last child we linked, so missing children don't matter.`)}
${tree(root, { hl: { 5: 'good', 7: 'good' }, next: [[1, null], [2, 3], [3, null], [4, 5], [5, 7], [7, null]], label: 'result' })}
<p><b>Output:</b> ${c(serialize(root).join(','))}. ✔ Matches the expected ${c('[1,#,2,3,#,4,5,7,#]')}.</p>`;
}

export default {
  id: 117,
  pattern: ['Binary Tree', 'Level by level', 'Dummy node'],
  explain: `
<p>Same task as problem 116: set every node's ${c('next')} to the node on its right in the same level (or ${c('null')}).</p>
<p>The difference: this tree can be <b>any</b> binary tree. Nodes may be missing, so the right neighbour can be far away or under a different parent.</p>
${tree([1, 2, 3, 4, 5, null, 7], { next: [[1, null], [2, 3], [3, null], [4, 5], [5, 7], [7, null]] })}
${cap('5 has to point to 7, skipping the missing left child of 3.')}
${note('info', `Follow-up: use only O(1) extra space. A queue (BFS) uses O(n), so we want something smarter.`)}`,

  intuition: `
<p>Once a level is linked by ${c('next')}, it is a linked list. We can walk it left to right without a queue.</p>
<p>While walking level L, we visit every child on level L+1 in left-to-right order. So we can link those children as we go, like building a linked list by appending to a ${c('tail')}.</p>
${flow(['walk level via next', 'append each child to tail', 'dummy.next = first node below', 'repeat on that level'])}
${note('key', `The ${c('dummy')} node means we never special-case "first child of the level". Afterward, ${c('dummy.next')} is exactly where the next level starts.`)}`,

  approaches: [
    {
      name: 'Walk each level by next; build the level below with dummy + tail',
      code: '117',
      algorithm: [
        `If ${c('root')} is null, return null. Set ${c('level = root')}.`,
        `While ${c('level')} is not null:`,
        `&nbsp;&nbsp;Make a new ${c('dummy')} node and set ${c('tail = dummy')}.`,
        `&nbsp;&nbsp;Walk ${c('current')} from ${c('level')} along ${c('next')}. For each child (left, then right) that exists: ${c('tail.next = child')}, ${c('tail = child')}.`,
        `&nbsp;&nbsp;Move down: ${c('level = dummy.next')} (null when there are no more children).`,
        `Return ${c('root')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1) extra', why: 'Each node is walked once as a parent and linked once as a child. Only a few pointers are kept (one dummy per level is created, but only one is alive at a time).' },
      notes: note('tip', `This code also solves problem 116, because a perfect tree is just a special case. Your source had this solution pasted twice; it's shown once here.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Link every node to its right neighbour on the same level in an arbitrary binary tree, using O(1) extra space.'],
    ['Why not 116\'s trick', 'In 116 the cousin is always parent.next.left. Here children can be missing, so the neighbour may be several parents away.'],
    ['Key idea', 'A linked level is a linked list. Walking it visits the next level\'s nodes in order, so I can chain them as I go.'],
    ['Dummy and tail', 'A dummy head per level avoids special cases. tail is the last child linked. dummy.next becomes the start of the next level.'],
    ['Termination', 'When a level has no children, dummy.next stays null and the loop ends.'],
    ['Complexity', 'O(n) time, O(1) extra space.'],
    ['Alternative', 'BFS with a queue, linking nodes within each level. Easy to write but O(n) space, which misses the follow-up.'],
  ],
};
