import { c, arr, note, flow, table, cap, tree, treeArr, A } from '../helpers.mjs';

// ---- Port of the user's code ----
function buildTree(preorder, inorder, trace) {
  const mapping = new Map();
  for (let i = 0; i < inorder.length; i++) mapping.set(inorder[i], i);
  let preorderIndex = 0;
  function build(left, right, depth) {
    if (left > right) { trace && trace.push({ depth, left, right, empty: true }); return null; }
    const pi = preorderIndex;
    const rootValue = preorder[preorderIndex++];
    const root = { val: rootValue, left: null, right: null };
    const mid = mapping.get(rootValue);
    trace && trace.push({ depth, left, right, pi, rootValue, mid });
    root.left = build(left, mid - 1, depth + 1);
    root.right = build(mid + 1, right, depth + 1);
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
const pre = (n, o = []) => (n ? (o.push(n.val), pre(n.left, o), pre(n.right, o), o) : o);
const ino = (n, o = []) => (n ? (ino(n.left, o), o.push(n.val), ino(n.right, o), o) : o);

export function tests() {
  const ex = [[[3, 9, 20, 15, 7], [9, 3, 15, 20, 7], [3, 9, 20, null, null, 15, 7]], [[-1], [-1], [-1]]];
  for (const [p, i, want] of ex) if (JSON.stringify(treeArr(buildTree(p, i))) !== JSON.stringify(want)) return `example failed ${A(p)}`;
  // Reference: generate a random tree, take its traversals, rebuild, compare shapes.
  for (let t = 0; t < 2000; t++) {
    const r = randTree(1 + Math.floor(Math.random() * 15));
    if (JSON.stringify(treeArr(buildTree(pre(r), ino(r)))) !== JSON.stringify(treeArr(r))) return 'random mismatch';
  }
  return true;
}

function dryRun() {
  const P = [3, 9, 20, 15, 7], I = [9, 3, 15, 20, 7];
  const tr = [];
  buildTree(P, I, tr);
  const rows = tr.map((s) => {
    const ind = '&nbsp;&nbsp;'.repeat(s.depth);
    if (s.empty) return [`${ind}${c(`build(${s.left}, ${s.right})`)}`, '—', `left &gt; right → ${c('null')}`, ''];
    const hl = {};
    for (let k = 0; k < I.length; k++) hl[k] = k < s.left || k > s.right ? 'dim' : k === s.mid ? 'good' : '';
    return [`${ind}${c(`build(${s.left}, ${s.right})`)}`, `${c(`preorder[${s.pi}]`)} = <b>${s.rootValue}</b>`, `mid = ${s.mid}: left part [${s.left}..${s.mid - 1}], right part [${s.mid + 1}..${s.right}]`, arr(I, { hl, idx: false })];
  });
  return `
<p>Example 1: ${c('preorder = [3,9,20,15,7]')}, ${c('inorder = [9,3,15,20,7]')}.</p>
${arr(P, { label: 'preorder', hl: { 0: 'good' } })}
${arr(I, { label: 'inorder', hl: { 1: 'good', 0: 'focus', 2: 'warn', 3: 'warn', 4: 'warn' } })}
${cap('The first preorder value (3) is the root. In inorder, everything left of 3 (blue) is the left subtree; everything right of it (amber) is the right subtree.')}
<p>${c('mapping')} = value → inorder index: ${c('{9:0, 3:1, 15:2, 20:3, 7:4}')}. ${c('preorderIndex')} only moves forward, one step per node created.</p>
${table(['call (left, right)', 'root taken', 'split', 'inorder window (green = root)'], rows)}
${tree([3, 9, 20, null, null, 15, 7], { hl: { 3: 'good', 9: 'focus', 20: 'warn', 15: 'warn', 7: 'warn' } })}
<p><b>Output:</b> ${c('[3,9,20,null,null,15,7]')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 105,
  pattern: ['Binary Tree', 'Divide and Conquer', 'HashMap'],
  explain: `
<p>You get two lists of the same tree's values:</p>
<ul>
<li>${c('preorder')}: root, then left subtree, then right subtree.</li>
<li>${c('inorder')}: left subtree, then root, then right subtree.</li>
</ul>
<p>Rebuild the tree. All values are unique, so each value tells us exactly one node.</p>`,

  intuition: `
<p>Each list gives half of the information:</p>
${table(['list', 'tells us'], [
  ['preorder', 'who the root is (always the first value)'],
  ['inorder', 'which values go left of the root and which go right'],
], { compact: true })}
${flow(['take next preorder value = root', 'find it in inorder (map)', 'build left from the left part', 'build right from the right part'])}
${note('key', `Preorder lists the whole left subtree before the right subtree. So if we build left first, then right, the next unused preorder value is always the root of the subtree we are about to build. One global ${c('preorderIndex')} is enough.`)}
${note('tip', `The HashMap turns "find the root in inorder" from O(n) into O(1). Without it, the solution is O(n²) on a skewed tree.`)}`,

  approaches: [
    {
      name: 'Recursion on inorder ranges + value→index map',
      code: '105',
      algorithm: [
        `Store every ${c('inorder[i] → i')} in ${c('mapping')}. Set ${c('preorderIndex = 0')}.`,
        `Call ${c('build(preorder, 0, n - 1)')}. The two numbers are a window ${c('[left, right]')} of the inorder array.`,
        `In ${c('build')}: if ${c('left > right')}, the window is empty → return ${c('null')}.`,
        `Take ${c('rootValue = preorder[preorderIndex++]')} and make a node.`,
        `Find ${c('mid = mapping.get(rootValue)')}.`,
        `Build ${c('root.left')} from ${c('[left, mid - 1]')} <b>first</b>, then ${c('root.right')} from ${c('[mid + 1, right]')}. Return ${c('root')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Each node is created once with an O(1) map lookup. The map takes O(n); the recursion stack is O(h), up to O(n) for a skewed tree.' },
      notes: note('info', `The order of the two recursive calls matters: left must come before right, because that is the order preorder lists them. Swapping them would read the wrong roots. (In #106 it is the opposite.)`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Rebuild a binary tree with unique values from its preorder and inorder traversals.'],
    ['Key facts', 'The first value in preorder is the root. In inorder, the root splits the values into the left and right subtrees.'],
    ['Approach', 'Recursively build over inorder windows. A pointer walks through preorder to pick each root; a map finds its inorder position.'],
    ['Why one pointer works', 'Preorder is root, all of left, all of right. Building left before right consumes values in exactly that order.'],
    ['Complexity', 'O(n) time and O(n) space with the map. Without the map it would be O(n²).'],
    ['Edge cases', 'Single node; skewed trees (deep recursion). Unique values are required, otherwise the split is ambiguous.'],
  ],
};
