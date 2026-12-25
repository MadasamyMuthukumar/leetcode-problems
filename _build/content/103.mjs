import { c, note, flow, table, cap, tree, mkTree, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function zigzagLevelOrder(root, trace) {
  const result = [];
  if (root === null) return result;
  const q = [root];
  let leftToRight = true;
  while (q.length) {
    const size = q.length;
    const l = []; // LinkedList<Integer>: addLast = push, addFirst = unshift
    const polled = [], steps = [];
    for (let i = 0; i < size; i++) {
      const node = q.shift();
      polled.push(node.val);
      if (leftToRight) l.push(node.val);
      else l.unshift(node.val);
      steps.push([...l]);
      if (node.left !== null) q.push(node.left);
      if (node.right !== null) q.push(node.right);
    }
    trace && trace.push({ dir: leftToRight, polled, steps, list: [...l] });
    leftToRight = !leftToRight;
    result.push(l);
  }
  return result;
}

// Independent reference: DFS into depth buckets, then reverse every odd level.
function ref(root) {
  const out = [];
  (function go(n, d) { if (!n) return; (out[d] ||= []).push(n.val); go(n.left, d + 1); go(n.right, d + 1); })(root, 0);
  return out.map((lv, i) => (i % 2 ? [...lv].reverse() : lv));
}

function randomTree(maxN) {
  const n = Math.floor(Math.random() * (maxN + 1));
  if (!n) return [];
  const rv = () => Math.floor(Math.random() * 201) - 100;
  const a = [rv()];
  let real = 1;
  while (real < n) {
    if (Math.random() < 0.3) a.push(null);
    else { a.push(rv()); real++; }
  }
  return a;
}

export function tests() {
  const ex = [[[3, 9, 20, null, null, 15, 7], [[3], [20, 9], [15, 7]]], [[1], [[1]]], [[], []]];
  for (const [inp, want] of ex) if (JSON.stringify(zigzagLevelOrder(mkTree(inp))) !== JSON.stringify(want)) return `example failed ${JSON.stringify(inp)}`;
  for (let t = 0; t < 2000; t++) {
    const a = randomTree(60);
    const r = mkTree(a);
    if (JSON.stringify(zigzagLevelOrder(r)) !== JSON.stringify(ref(r))) return `mismatch for ${JSON.stringify(a)}`;
  }
  return true;
}

function dryRun() {
  const inp = [1, 2, 3, 4, 5, 6, 7];
  const tr = [];
  const out = zigzagLevelOrder(mkTree(inp), tr);
  const rows = [];
  tr.forEach((s, lv) => {
    s.polled.forEach((v, i) => rows.push([
      i === 0 ? `<b>${lv}</b>` : '',
      i === 0 ? (s.dir ? 'left → right' : '<b>right → left</b>') : '',
      c(`poll ${v}`),
      c(s.dir ? `addLast(${v})` : `addFirst(${v})`),
      arr(s.steps[i], { idx: false }),
    ]));
  });
  const colors = ['focus', 'good', 'warn'];
  const hl = {};
  tr.forEach((s, i) => s.polled.forEach((v) => (hl[v] = colors[i % 3])));
  return `
<p>A full tree makes the direction change easy to see: ${c(JSON.stringify(inp))}.</p>
${tree(inp, { hl, label: 'levels: 1 | 2 3 | 4 5 6 7' })}
${table(['level', 'direction', 'queue order', 'list operation', 'level list so far'], rows)}
${cap(`The queue always gives nodes left to right. On odd levels ${c('addFirst')} pushes each new value to the front, so the list ends up reversed.`)}
${note('key', `Children are always offered left, then right, on every level. Only <b>where the value is written</b> changes. Never flip the order you push children; that breaks the next level.`)}
<p><b>Output:</b> ${c(JSON.stringify(out))}. Now the official example ${c('[3,9,20,null,null,15,7]')} gives ${c(JSON.stringify(zigzagLevelOrder(mkTree([3, 9, 20, null, null, 15, 7]))))}. ✔ Matches.</p>`;
}

export default {
  id: 103,
  pattern: ['Binary Tree', 'BFS', 'Deque'],
  explain: `
<p>Return the node values level by level, like Level Order Traversal (102), but the direction <b>alternates</b>:</p>
<ul>
<li>level 0: left → right</li>
<li>level 1: right → left</li>
<li>level 2: left → right again, and so on.</li>
</ul>
${tree([3, 9, 20, null, null, 15, 7])}
${cap(`→ ${c('[[3], [20, 9], [15, 7]]')}. Level 1 is read right to left.`)}`,

  intuition: `
<p>Do the normal level-by-level BFS. The queue still hands out each level left to right. To reverse a level, don't change the BFS; change <b>how you build the level's list</b>:</p>
${table(['direction', 'list operation', 'effect'], [
  ['left → right', c('addLast(val)'), 'values keep queue order'],
  ['right → left', c('addFirst(val)'), 'each new value goes in front, so the level comes out reversed'],
], { compact: true })}
${flow(['size = queue.size()', 'poll size nodes', 'addLast or addFirst', 'push children (always left, right)', 'flip direction'])}
${note('tip', `A ${c('LinkedList')} (deque) makes ${c('addFirst')} O(1). With an ${c('ArrayList')} you would add normally and call ${c('Collections.reverse')} on odd levels.`)}`,

  approaches: [
    {
      name: 'BFS by level + deque, add to back or front',
      code: '103',
      algorithm: [
        `If ${c('root')} is null, return an empty list.`,
        `Put ${c('root')} in a queue and set ${c('leftToRight = true')}.`,
        `While the queue is not empty:`,
        `&nbsp;&nbsp;Read ${c('size')}, create an empty ${c('LinkedList l')}.`,
        `&nbsp;&nbsp;Repeat ${c('size')} times: poll a node. If ${c('leftToRight')}, ${c('l.addLast(val)')}; else ${c('l.addFirst(val)')}. Offer its left then right child.`,
        `&nbsp;&nbsp;Flip ${c('leftToRight')} and add ${c('l')} to ${c('result')}.`,
        `Return ${c('result')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Each node is offered, polled and added to a list once; addFirst and addLast are O(1) on a LinkedList. The queue holds at most one level.' },
      notes: note('info', `Adding ${c('l')} (a ${c('LinkedList<Integer>')}) straight into ${c('List<List<Integer>>')} works because ${c('LinkedList')} is a ${c('List')}.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Level order traversal, but every other level is read right to left.'],
    ['Approach', 'Standard BFS with a queue, one level per round, plus a boolean that flips after each level.'],
    ['Reversing a level', 'I never change the order I push children. I only change where I write each value: addLast for left-to-right, addFirst for right-to-left, using a LinkedList.'],
    ['Why not flip the child order', 'Pushing right child first would change the queue order for the next level and give wrong results on deeper levels.'],
    ['Edge case', 'Empty tree returns an empty list.'],
    ['Complexity', 'O(n) time and O(n) space.'],
    ['Alternative', 'Two stacks, or a normal level list reversed with Collections.reverse on odd levels. Same O(n) overall.'],
  ],
};
