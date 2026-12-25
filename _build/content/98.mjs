import { c, note, flow, table, cap, tree, mkTree } from '../helpers.mjs';

const INT_MIN = -2147483648, INT_MAX = 2147483647;

// ---- Faithful JS port of the user's Java code ----
function isValidBST(root, trace) {
  return validate(root, INT_MIN, INT_MAX, trace);
}
function validate(root, min, max, trace) {
  if (root === null) return true;
  if (root.val <= min || root.val >= max) { trace && trace.push({ val: root.val, min, max, ok: false }); return false; }
  trace && trace.push({ val: root.val, min, max, ok: true });
  const left = validate(root.left, min, root.val, trace);
  const right = validate(root.right, root.val, max, trace);
  return left && right;
}

// Independent reference: in-order traversal must be strictly increasing.
function ref(root) {
  const v = [];
  (function go(n) { if (!n) return; go(n.left); v.push(n.val); go(n.right); })(root);
  for (let i = 1; i < v.length; i++) if (v[i] <= v[i - 1]) return false;
  return true;
}

// Random trees: half are built as real BSTs (so "true" is common), half are random shapes/values.
function randomBST(n, lo, hi) {
  let root = null;
  const ins = (node, x) => { if (!node) return { val: x, left: null, right: null }; if (x < node.val) node.left = ins(node.left, x); else if (x > node.val) node.right = ins(node.right, x); return node; };
  for (let i = 0; i < n; i++) root = ins(root, lo + Math.floor(Math.random() * (hi - lo + 1)));
  return root;
}
function randomTree(n) {
  const a = [Math.floor(Math.random() * 41) - 20];
  let real = 1;
  while (real < n) { if (Math.random() < 0.3) a.push(null); else { a.push(Math.floor(Math.random() * 41) - 20); real++; } }
  return mkTree(a);
}
function mutate(root) { // change one random node's value, often breaking the BST
  const all = [];
  (function go(n) { if (!n) return; all.push(n); go(n.left); go(n.right); })(root);
  all[Math.floor(Math.random() * all.length)].val = Math.floor(Math.random() * 101) - 50;
  return root;
}

export function tests() {
  if (isValidBST(mkTree([2, 1, 3])) !== true) return 'example 1 failed';
  if (isValidBST(mkTree([5, 1, 4, null, null, 3, 6])) !== false) return 'example 2 failed';
  if (isValidBST(mkTree([5, 4, 6, null, null, 3, 7])) !== false) return 'deep violation not caught';
  if (isValidBST(mkTree([2, 2, 2])) !== false) return 'duplicates must be invalid';
  // Known limitation of int sentinels: these ARE valid BSTs, but the code returns false.
  const edge = [[INT_MAX], [INT_MIN], [INT_MIN, null, INT_MAX], [0, INT_MIN, INT_MAX]];
  for (const e of edge) {
    if (ref(mkTree(e)) !== true) return 'reference wrong on edge';
    if (isValidBST(mkTree(e)) !== false) return `expected the int-sentinel bug on ${JSON.stringify(e)}`;
  }
  // The long-bounds fix (shown on the page) gets them right.
  for (const e of edge) if (fixed(mkTree(e)) !== true) return 'fixed version failed edge';
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 25);
    let r = t % 3 === 0 ? randomTree(n) : randomBST(n, -50, 50);
    if (t % 3 === 2) r = mutate(r);
    const want = ref(r);
    if (isValidBST(r) !== want) return `mismatch on random tree (expected ${want})`;
    if (fixed(r) !== want) return 'fixed version mismatch';
  }
  return true;
}

// The fix: bounds that are wider than any int (long in Java; null = "no bound" also works).
function fixed(root) {
  return (function v(n, lo, hi) { if (!n) return true; if (n.val <= lo || n.val >= hi) return false; return v(n.left, lo, n.val) && v(n.right, n.val, hi); })(root, -Infinity, Infinity);
}

const show = (x) => (x === INT_MIN ? 'MIN' : x === INT_MAX ? 'MAX' : String(x));

function traceTable(inp) {
  const tr = [];
  const res = isValidBST(mkTree(inp), tr);
  const rows = tr.map((s) => [
    `<b>${s.val}</b>`,
    c(`(${show(s.min)}, ${show(s.max)})`),
    s.ok ? `${show(s.min)} &lt; ${s.val} &lt; ${show(s.max)} ✔` : `<b>${s.val} is outside → return false</b>`,
  ]);
  const hl = {};
  tr.forEach((s) => (hl[s.val] = s.ok ? 'good' : 'bad'));
  return { res, rows, hl };
}

function dryRun() {
  const a = [5, 4, 6, null, null, 3, 7];
  const A = traceTable(a);
  const b = [5, 1, 4, null, null, 3, 6];
  const B = traceTable(b);
  return `
<p>The tricky case first: ${c(JSON.stringify(a))}. Every parent–child pair looks fine (4 &lt; 5, 6 &gt; 5, 3 &lt; 6, 7 &gt; 6), but 3 sits in the <b>right</b> subtree of 5.</p>
${tree(a, { hl: A.hl, ptr: { 3: 'must be > 5' } })}
${table(['node', 'allowed range (min, max)', 'check'], A.rows)}
${cap(`Going right from 5 raises the lower bound to 5. Going left from 6 lowers the upper bound to 6. So 3 must be in (5, 6) and it isn't.`)}
<p><b>Output:</b> ${c(String(A.res))}. ✔ Correct. A "compare with parent only" solution would wrongly say true here.</p>
<h4>Official example 2: ${c(JSON.stringify(b))}</h4>
${tree(b, { hl: B.hl })}
${table(['node', 'allowed range (min, max)', 'check'], B.rows)}
${cap(`MIN / MAX mean ${c('Integer.MIN_VALUE')} / ${c('Integer.MAX_VALUE')}. The left side (1) is checked first and passes; then 4 fails right away, so its children are never visited.`)}
<p><b>Output:</b> ${c(String(B.res))}. ✔ Matches.</p>`;
}

export default {
  id: 98,
  pattern: ['Binary Tree', 'BST', 'DFS with bounds'],
  explain: `
<p>Check whether a binary tree is a valid <b>binary search tree</b>. For <b>every</b> node:</p>
<ul>
<li>all values in its left subtree are <b>strictly smaller</b>,</li>
<li>all values in its right subtree are <b>strictly larger</b>,</li>
<li>and both subtrees are valid BSTs too.</li>
</ul>
${note('warn', `"Strictly" means duplicates are not allowed: ${c('[2,2,2]')} is <b>not</b> a valid BST.`)}
${tree([2, 1, 3])}
${cap(`${c('[2,1,3]')} → true.`)}`,

  intuition: `
<p>Checking only a node against its parent is not enough. A node must respect <b>every ancestor</b> above it. That gives each node an allowed range ${c('(min, max)')}:</p>
${table(['move', 'new range for the child'], [
  ['start at the root', c('(-∞, +∞)')],
  ['go left from node v', c('(min, v)'), ],
  ['go right from node v', c('(v, max)')],
], { compact: true })}
${tree([8, 3, 10, 1, 6], { ptr: { 8: '(-∞,∞)', 3: '(-∞,8)', 10: '(8,∞)', 1: '(-∞,3)', 6: '(3,8)' } })}
${cap('Each node carries the range it must fall inside. 6 must be greater than 3 (its parent) and less than 8 (its grandparent).')}
${flow(['null → true', 'val outside (min,max)? → false', 'left with (min, val)', 'right with (val, max)', 'both true?'])}`,

  approaches: [
    {
      name: 'DFS passing (min, max) bounds',
      code: '98',
      algorithm: [
        `Call ${c('validate(root, Integer.MIN_VALUE, Integer.MAX_VALUE)')}.`,
        `In ${c('validate(node, min, max)')}: a null node is valid, return ${c('true')}.`,
        `If ${c('node.val <= min')} or ${c('node.val >= max')}, return ${c('false')}.`,
        `Check the left subtree with range ${c('(min, node.val)')} and the right subtree with ${c('(node.val, max)')}.`,
        `Return ${c('left && right')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(h)', why: 'Each node is visited at most once. The recursion stack is as deep as the tree height h (n in the worst case for a skewed tree).' },
      notes: note('warn', `<b>Edge-case bug: the bounds are ${c('int')}s.</b> The constraints allow node values of exactly ${c('-2³¹')} and ${c('2³¹ − 1')}. For the single-node tree ${c('[2147483647]')}, the check ${c('root.val >= max')} is ${c('2147483647 >= 2147483647')}, so your code returns <b>false</b>, but the answer is <b>true</b>. ${c('[-2147483648]')} fails the same way. LeetCode has these test cases, so this submission gets Wrong Answer.<br><b>Fix:</b> make the bounds wider than any int: ${c('validate(TreeNode root, long min, long max)')} called with ${c('Long.MIN_VALUE, Long.MAX_VALUE')}. Or use ${c('Integer min, Integer max')} with ${c('null')} meaning "no bound" and check ${c('(min != null && root.val <= min)')}. The rest of your logic stays the same.`)
        + note('info', `Small speed-up: ${c('boolean left = …; boolean right = …;')} always checks both sides. Writing ${c('return validate(left…) && validate(right…);')} stops as soon as the left side fails.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Decide whether a binary tree is a valid BST: every node is strictly greater than everything in its left subtree and strictly smaller than everything in its right subtree.'],
    ['Common trap', 'Comparing only with the parent is wrong. A node deep in the right subtree must still be greater than the root, so each node needs bounds from all its ancestors.'],
    ['Approach', 'DFS that carries an allowed range. Going left tightens the upper bound to the parent value, going right tightens the lower bound.'],
    ['Bounds type', 'Node values can be Integer.MIN_VALUE or MAX_VALUE, so I use long bounds (or nullable Integers). Int sentinels would wrongly reject a node equal to them.'],
    ['Duplicates', 'Strict inequalities, so any equal value makes the tree invalid.'],
    ['Complexity', 'O(n) time, O(h) recursion space.'],
    ['Alternative', 'In-order traversal of a BST is strictly increasing. Walk in order and compare each value with the previous one; a nullable prev avoids the same sentinel problem.'],
  ],
};
