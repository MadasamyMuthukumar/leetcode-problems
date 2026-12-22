import { c, note, flow, table, cap, tree, mkTree, treeArr, list } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function flatten(root, trace) {
  let current = root;
  while (current !== null) {
    if (current.left !== null) {
      let rightMost = current.left;
      while (rightMost.right !== null) rightMost = rightMost.right;
      trace && trace.push({ at: current.val, rightMost: rightMost.val, moved: current.left.val, attached: current.right ? current.right.val : null, snap: treeArr(root) });
      rightMost.right = current.right;
      current.right = current.left;
      current.left = null;
      trace && (trace[trace.length - 1].after = treeArr(root));
    } else trace && trace.push({ at: current.val, skip: true });
    current = current.right;
  }
}

// Independent reference: preorder values.
function preorder(n, out = []) { if (!n) return out; out.push(n.val); preorder(n.left, out); preorder(n.right, out); return out; }

function asChain(root) {
  const vals = [];
  for (let n = root; n; n = n.right) { if (n.left !== null) return null; vals.push(n.val); }
  return vals;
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
    [[1, 2, 5, 3, 4, null, 6], [1, null, 2, null, 3, null, 4, null, 5, null, 6]],
    [[], []],
    [[0], [0]],
  ];
  for (const [inp, want] of ex) {
    const r = mkTree(inp);
    flatten(r);
    if (JSON.stringify(treeArr(r)) !== JSON.stringify(want)) return `example failed ${JSON.stringify(inp)}`;
  }
  for (let t = 0; t < 2000; t++) {
    const a = randomTree(40);
    const r = mkTree(a);
    const want = preorder(r);
    flatten(r);
    const got = asChain(r);
    if (!got) return `left pointer not null for ${JSON.stringify(a)}`;
    if (JSON.stringify(got) !== JSON.stringify(want)) return `wrong order for ${JSON.stringify(a)}`;
  }
  return true;
}

function dryRun() {
  const inp = [1, 2, 5, 3, 4, null, 6];
  const r = mkTree(inp);
  const tr = [];
  flatten(r, tr);
  const rows = tr.map((s) => s.skip
    ? [c(`${s.at}`), 'no left child', '—', `move right`]
    : [
      c(`${s.at}`),
      `rightmost of left subtree = <b>${s.rightMost}</b>`,
      `${c(`${s.rightMost}.right = ${s.attached === null ? 'null' : s.attached}`)}; ${c(`${s.at}.right = ${s.moved}`)}; ${c(`${s.at}.left = null`)}`,
      c(JSON.stringify(s.after)),
    ]);
  return `
<p>Example 1: ${c(JSON.stringify(inp))}. Preorder is 1, 2, 3, 4, 5, 6, so that's the order the final chain must have.</p>
${table(['current', 'find', 'rewire', 'tree after (level order)'], rows)}
<h4>Pictures of the two important steps</h4>
${tree([1, 2, 5, 3, 4, null, 6], { hl: { 1: 'focus', 4: 'warn', 5: 'bad' }, label: 'current = 1' })}
${cap(`The left subtree of 1 is 2-3-4. Its rightmost node is 4 (orange). The right subtree 5-6 (red) will hang under 4.`)}
${tree([1, null, 2, 3, 4, null, null, null, 5, null, 6], { hl: { 1: 'focus', 2: 'good', 4: 'warn', 5: 'bad' }, label: 'after rewiring at 1' })}
${cap(`2's subtree moved to 1.right, and 5 is now 4.right. Preorder order is unchanged.`)}
${tree([1, null, 2, null, 3, null, 4, null, 5, null, 6], { hl: { 2: 'focus', 3: 'warn' }, label: 'after rewiring at 2' })}
${cap(`At 2, the left subtree is just 3, so 3 is the rightmost. 4 goes under 3. After this, no node has a left child, and the loop just walks to the end.`)}
${list(treeArr(r).filter((v) => v !== null), { end: 'null' })}
<p><b>Output:</b> ${c(JSON.stringify(treeArr(r)))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 114,
  pattern: ['Binary Tree', 'In-place rewiring', 'Morris-style'],
  explain: `
<p>Turn the tree into a "linked list" <b>in place</b>, using the same nodes:</p>
<ul>
<li>${c('right')} points to the next node, ${c('left')} is always ${c('null')}.</li>
<li>The order must be the <b>preorder</b> order (node, left subtree, right subtree).</li>
</ul>
${tree([1, 2, 5, 3, 4, null, 6], { label: 'before' })}
${list([1, 2, 3, 4, 5, 6], { label: 'after (via .right)' })}
${note('info', `Follow-up: do it with O(1) extra space. That rules out recursion stacks and lists of nodes.`)}`,

  intuition: `
<p>In preorder, after the whole left subtree comes the right subtree. The <b>last</b> node of the left subtree in preorder is its rightmost node.</p>
<p>So the right subtree should come straight after that rightmost node. We can wire it there directly:</p>
${flow(['current has a left child?', 'find rightmost in left subtree', 'rightMost.right = current.right', 'current.right = current.left, left = null', 'current = current.right'])}
<p>Each step keeps preorder order the same and removes one left link. When no left links remain, the tree is a chain.</p>
${note('key', `This is the same trick Morris traversal uses: borrow the empty ${c('right')} pointer of the rightmost node instead of using a stack.`)}`,

  approaches: [
    {
      name: 'Iterative rewiring (Morris-style), O(1) space',
      code: '114',
      algorithm: [
        `Set ${c('current = root')}.`,
        `While ${c('current')} is not null:`,
        `&nbsp;&nbsp;If ${c('current.left')} exists: walk ${c('rightMost')} from ${c('current.left')} down ${c('.right')} as far as possible.`,
        `&nbsp;&nbsp;Set ${c('rightMost.right = current.right')} (attach the old right subtree).`,
        `&nbsp;&nbsp;Set ${c('current.right = current.left')} and ${c('current.left = null')}.`,
        `&nbsp;&nbsp;Move on: ${c('current = current.right')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'The "find rightmost" walks look nested, but each edge on a right spine is walked at most once overall before it becomes part of the chain, so the total work is O(n). Only two pointers are kept.' },
      notes: note('tip', `This meets the follow-up. A simpler-to-explain version is recursive: flatten left and right, then splice. It's O(h) stack space though.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Flatten a binary tree into a right-only chain in preorder order, reusing the nodes, ideally with O(1) extra space.'],
    ['Key observation', 'In preorder, the right subtree comes right after the last node of the left subtree, which is that subtree\'s rightmost node.'],
    ['Steps', 'For each node with a left child: find the rightmost node of the left subtree, hang the right subtree there, move the left subtree to the right, clear left. Then step right.'],
    ['Why order is kept', 'Each rewire keeps the preorder sequence the same; it only removes one left edge.'],
    ['Complexity', 'O(n) time since every node is on a scanned right spine only a constant number of times. O(1) space.'],
    ['Alternative', 'Reverse postorder recursion (right, left, node) with a prev pointer: node.right = prev, node.left = null. O(h) stack.'],
  ],
};
