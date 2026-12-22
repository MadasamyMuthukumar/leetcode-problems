import { c, arr, note, flow, table, cap, tree, treeArr, A } from '../helpers.mjs';

// ---- Port of the user's code ----
function buildTree(inorder, postorder, trace) {
  const mp = new Map();
  let postIndex = postorder.length - 1;
  for (let i = 0; i < inorder.length; i++) mp.set(inorder[i], i);
  function build(left, right, depth) {
    if (left > right) { trace && trace.push({ depth, left, right, empty: true }); return null; }
    const pi = postIndex;
    const rootValue = postorder[postIndex--];
    const root = { val: rootValue, left: null, right: null };
    const mid = mp.get(rootValue);
    trace && trace.push({ depth, left, right, pi, rootValue, mid });
    root.right = build(mid + 1, right, depth + 1);
    root.left = build(left, mid - 1, depth + 1);
    return root;
  }
  return build(0, inorder.length - 1, 0);
}

function randTree(n) {
  if (!n) return null;
  const vals = [...Array(n * 3).keys()].map((v) => v - n).sort(() => Math.random() - 0.5);
  const nodes = [{ val: vals[0], left: null, right: null }];
  for (let i = 1; i < n; i++) {
    const free = [];
    for (const x of nodes) { if (!x.left) free.push([x, 'left']); if (!x.right) free.push([x, 'right']); }
    const [p, s] = free[Math.floor(Math.random() * free.length)];
    p[s] = { val: vals[i], left: null, right: null };
    nodes.push(p[s]);
  }
  return nodes[0];
}
const post = (n, o = []) => (n ? (post(n.left, o), post(n.right, o), o.push(n.val), o) : o);
const ino = (n, o = []) => (n ? (ino(n.left, o), o.push(n.val), ino(n.right, o), o) : o);

export function tests() {
  const ex = [[[9, 3, 15, 20, 7], [9, 15, 7, 20, 3], [3, 9, 20, null, null, 15, 7]], [[-1], [-1], [-1]]];
  for (const [i, p, want] of ex) if (JSON.stringify(treeArr(buildTree(i, p))) !== JSON.stringify(want)) return `example failed ${A(p)}`;
  for (let t = 0; t < 2000; t++) {
    const r = randTree(1 + Math.floor(Math.random() * 15));
    if (JSON.stringify(treeArr(buildTree(ino(r), post(r)))) !== JSON.stringify(treeArr(r))) return 'random mismatch';
  }
  return true;
}

function dryRun() {
  const I = [9, 3, 15, 20, 7], P = [9, 15, 7, 20, 3];
  const tr = [];
  buildTree(I, P, tr);
  const rows = tr.map((s) => {
    const ind = '&nbsp;&nbsp;'.repeat(s.depth);
    if (s.empty) return [`${ind}${c(`build(${s.left}, ${s.right})`)}`, '—', `left &gt; right → ${c('null')}`, ''];
    const hl = {};
    for (let k = 0; k < I.length; k++) hl[k] = k < s.left || k > s.right ? 'dim' : k === s.mid ? 'good' : '';
    return [`${ind}${c(`build(${s.left}, ${s.right})`)}`, `${c(`postorder[${s.pi}]`)} = <b>${s.rootValue}</b>`, `mid = ${s.mid}: build right [${s.mid + 1}..${s.right}] first, then left [${s.left}..${s.mid - 1}]`, arr(I, { hl, idx: false })];
  });
  return `
<p>Example 1: ${c('inorder = [9,3,15,20,7]')}, ${c('postorder = [9,15,7,20,3]')}.</p>
${arr(P, { label: 'postorder', hl: { 4: 'good' } })}
${arr(I, { label: 'inorder', hl: { 1: 'good', 0: 'focus', 2: 'warn', 3: 'warn', 4: 'warn' } })}
${cap('The last postorder value (3) is the root. Inorder splits the rest: 9 on the left (blue), 15, 20, 7 on the right (amber).')}
<p>${c('mp')} = ${c('{9:0, 3:1, 15:2, 20:3, 7:4}')}. ${c('postIndex')} starts at 4 and only moves backward.</p>
${table(['call (left, right)', 'root taken', 'split', 'inorder window (green = root)'], rows)}
${cap(`Reading postorder backwards gives 3, 20, 7, 15, 9: root, then the <b>right</b> side, then the left. That is why the right subtree is built first.`)}
${tree([3, 9, 20, null, null, 15, 7], { hl: { 3: 'good', 9: 'focus', 20: 'warn', 15: 'warn', 7: 'warn' } })}
<p><b>Output:</b> ${c('[3,9,20,null,null,15,7]')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 106,
  pattern: ['Binary Tree', 'Divide and Conquer', 'HashMap'],
  explain: `
<p>Same as #105, but with ${c('postorder')} instead of preorder:</p>
<ul>
<li>${c('inorder')}: left subtree, root, right subtree.</li>
<li>${c('postorder')}: left subtree, right subtree, root.</li>
</ul>
<p>Rebuild the tree. All values are unique.</p>`,

  intuition: `
<p>In postorder the root is the <b>last</b> value. So walk postorder from the end. Inorder still tells us which values go left and which go right of each root.</p>
${table(['postorder read…', 'gives'], [
  ['left → right', 'left, right, root'],
  ['right → left (backwards)', 'root, right, left'],
], { compact: true })}
${flow(['take postorder[postIndex--] = root', 'find it in inorder', 'build RIGHT part', 'build LEFT part'])}
${note('key', `Reading postorder backwards visits root, then the whole right subtree, then the whole left subtree. So the recursion must build <b>right before left</b>. That is the one real difference from #105.`)}`,

  approaches: [
    {
      name: 'Recursion on inorder ranges, postorder read backwards',
      code: '106',
      algorithm: [
        `Store every ${c('inorder[i] → i')} in ${c('mp')}. Set ${c('postIndex = n - 1')}.`,
        `Call ${c('build(postorder, 0, n - 1)')} over an inorder window ${c('[left, right]')}.`,
        `In ${c('build')}: if ${c('left > right')}, return ${c('null')}.`,
        `Take ${c('rootValue = postorder[postIndex--]')} and make a node. Find ${c('mid = mp.get(rootValue)')}.`,
        `Build ${c('root.right')} from ${c('[mid + 1, right]')} <b>first</b>, then ${c('root.left')} from ${c('[left, mid - 1]')}. Return ${c('root')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Each node is created once with an O(1) map lookup. The map is O(n); the recursion stack is O(h).' },
      notes: note('warn', `If you build left first here, the next value taken from postorder would be a right-side node, and the tree comes out wrong. Your code has the order right.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Rebuild a binary tree with unique values from its inorder and postorder traversals.'],
    ['Key facts', 'The last postorder value is the root. Its position in inorder splits left and right subtrees.'],
    ['Approach', 'Walk postorder from the end with a pointer; recursively build over inorder windows using a value→index map.'],
    ['Order of calls', 'Backwards postorder is root, right, left, so I build the right subtree before the left.'],
    ['Complexity', 'O(n) time, O(n) space.'],
    ['Comparison', 'With preorder (#105) the pointer goes forward and left is built first. Preorder + postorder alone cannot always rebuild a tree uniquely.'],
  ],
};
