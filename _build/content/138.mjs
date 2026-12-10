import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Node with next + random (local) ----
class Node {
  constructor(val) { this.val = val; this.next = null; this.random = null; }
}
// Build from LeetCode format [[val, randomIndex|null], ...]
function build(spec) {
  const nodes = spec.map(([v]) => new Node(v));
  nodes.forEach((n, i) => {
    n.next = nodes[i + 1] || null;
    n.random = spec[i][1] === null ? null : nodes[spec[i][1]];
  });
  return { head: nodes[0] || null, nodes };
}
// Serialize back to [[val, randomIndex|null], ...]
function serialize(head) {
  const nodes = [];
  for (let p = head; p; p = p.next) nodes.push(p);
  return nodes.map((n) => [n.val, n.random === null ? null : nodes.indexOf(n.random)]);
}

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(head, trace) {
  if (head === null) return null;
  const mp = new Map();
  let current = head;
  while (current !== null) {
    mp.set(current, new Node(current.val));
    current = current.next;
  }
  trace && (trace.pass1 = mp.size);
  current = head;
  while (current !== null) {
    const copy = mp.get(current);
    copy.next = mp.get(current.next) ?? null; // Java's map.get(null) returns null
    copy.random = mp.get(current.random) ?? null;
    trace && trace.pass2.push({ val: current.val, next: current.next ? current.next.val : null, random: current.random ? current.random.val : null });
    current = current.next;
  }
  return mp.get(head);
}

function isDeepCopy(spec) {
  const { head, nodes } = build(spec);
  const copy = solve(head);
  if (JSON.stringify(serialize(copy)) !== JSON.stringify(spec)) return false;
  // no copied node may be an original node
  const orig = new Set(nodes);
  for (let p = copy; p; p = p.next) if (orig.has(p) || (p.random && orig.has(p.random))) return false;
  // original list must be unchanged
  return JSON.stringify(serialize(head)) === JSON.stringify(spec);
}

export function tests() {
  const ex = [
    [[7, null], [13, 0], [11, 4], [10, 2], [1, 0]],
    [[1, 1], [2, 1]],
    [[3, null], [3, 0], [3, null]],
  ];
  for (const s of ex) if (!isDeepCopy(s)) return `example failed ${JSON.stringify(s)}`;
  if (solve(null) !== null) return 'empty list failed';
  if (!isDeepCopy([[5, 0]])) return 'self random failed';
  for (let k = 0; k < 2000; k++) {
    const n = 1 + Math.floor(Math.random() * 10);
    const s = Array.from({ length: n }, () => [Math.floor(Math.random() * 4), Math.random() < 0.3 ? null : Math.floor(Math.random() * n)]);
    if (!isDeepCopy(s)) return `random failed ${JSON.stringify(s)}`;
  }
  return true;
}

function dryRun() {
  const spec = [[7, null], [13, 0], [11, 4], [10, 2], [1, 0]];
  const { head } = build(spec);
  const tr = { pass2: [] };
  const out = serialize(solve(head, tr));
  const vals = spec.map(([v]) => v);
  const rnd = (r) => (r === null ? 'null' : `${vals[r]} (node ${r})`);
  const rows1 = spec.map(([v], i) => [`${v} (node ${i})`, `new Node(${v}) → call it ${v}'`]);
  const rows2 = tr.pass2.map((r, i) => [
    `${r.val}'`,
    r.next === null ? 'map.get(null) = null' : `map.get(${r.next}) = ${r.next}'`,
    spec[i][1] === null ? 'map.get(null) = null' : `map.get(${vals[spec[i][1]]}) = ${vals[spec[i][1]]}'`,
  ]);
  return `
<p>Input: ${c('[[7,null],[13,0],[11,4],[10,2],[1,0]]')}. Each pair is ${c('[value, index of the random node]')}.</p>
${list(vals, { idx: true })}
${table(['node', 'random points to'], spec.map(([v, r], i) => [`${v} (node ${i})`, rnd(r)]), { compact: true })}
<h4>Pass 1: make a copy of every node</h4>
<p>Walk the list and put ${c('original → copy')} into the map. The copies have only a value; their ${c('next')} and ${c('random')} are still ${c('null')}.</p>
${table(['original', 'map entry'], rows1, { compact: true })}
${cap(`The map now has ${tr.pass1} entries. I write the copy of 13 as 13'.`)}
<h4>Pass 2: wire up the copies</h4>
<p>Walk the list again. For each original node, look up its copy, then set the copy's pointers to the <b>copies</b> of the original's targets.</p>
${table(['copy', "copy.next = map.get(current.next)", "copy.random = map.get(current.random)"], rows2)}
${list(vals.map((v) => v + "'"), { hl: Object.fromEntries(vals.map((_, i) => [i, 'good'])), idx: true })}
${cap("The new list: same values, same shape, but every arrow points to a new (primed) node.")}
<p><b>Output:</b> ${c(JSON.stringify(out))}. ✔ Same structure as the input, made of brand-new nodes.</p>`;
}

export default {
  id: 138,
  pattern: ['Linked List', 'Hash Map'],
  explain: `
<p>Each node in this list has two pointers: the usual ${c('next')}, and a ${c('random')} pointer that can point to <b>any</b> node in the list, or to ${c('null')}.</p>
<p>Make a <b>deep copy</b>: build ${c('n')} brand-new nodes with the same values, where every ${c('next')} and ${c('random')} in the copy points to the matching <b>new</b> node. No pointer in the copy may point back into the original list.</p>
<ul>
<li>The input and output use ${c('[val, random_index]')} pairs. Your function just gets the head node.</li>
<li>The list can be empty.</li>
</ul>
${note('info', `If original ${c('X.random → Y')}, then in the copy ${c('X\'.random → Y\'')}.`)}`,

  intuition: `
<p>Copying ${c('next')} alone is easy. The problem is ${c('random')}: when you copy node 13, its ${c('random')} points to node 7. You need "the copy of 7", but how do you find it? It might not even exist yet if the random pointer goes forward.</p>
<p>Fix: do it in <b>two passes</b> with a ${c('HashMap')} from each original node to its copy.</p>
${flow(['Pass 1: map[orig] = new Node(orig.val)', 'Pass 2: copy.next = map[orig.next]', 'copy.random = map[orig.random]', 'return map[head]'])}
<p>After pass 1, every copy already exists. So in pass 2, any pointer target can be found in O(1) with ${c('map.get(...)')}.</p>
${note('key', `${c('map.get(null)')} returns ${c('null')} in Java, so the last node's ${c('next')} and any ${c('null')} random pointers need no special case.`)}`,

  approaches: [
    {
      name: 'Two passes with a HashMap (original → copy)',
      code: '138',
      algorithm: [
        `If ${c('head == null')}, return ${c('null')}.`,
        `<b>Pass 1:</b> walk the list. For each node, put ${c('map[current] = new Node(current.val)')}.`,
        `<b>Pass 2:</b> walk the list again. For each node:`,
        `&nbsp;&nbsp;${c('copy = map.get(current)')}.`,
        `&nbsp;&nbsp;${c('copy.next = map.get(current.next)')} and ${c('copy.random = map.get(current.random)')}.`,
        `Return ${c('map.get(head)')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Two passes over n nodes with O(1) map operations. The map stores n entries (not counting the output list itself).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Deep-copy a linked list where each node also has a random pointer. The copy must only point to new nodes.'],
    ['Main difficulty', 'A random pointer can point forward to a node I have not copied yet, so one pass with no lookup does not work.'],
    ['The approach', 'First pass: create a copy of every node and store original → copy in a HashMap. Second pass: for each original, set copy.next = map.get(orig.next) and copy.random = map.get(orig.random).'],
    ['Null handling', 'HashMap.get(null) returns null, so null next or random pointers map to null without extra checks.'],
    ['Complexity', 'O(n) time and O(n) extra space for the map.'],
    ['O(1) space follow-up', 'Interleave copies: A → A\' → B → B\'. Then A\'.random = A.random.next. Finally split the two lists apart. Same O(n) time, no map.'],
  ],
};
