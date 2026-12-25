import { c, note, flow, table, cap, kv } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
class Node {
  constructor(val, neighbors = []) { this.val = val; this.neighbors = neighbors; }
}
class Solution {
  constructor() { this.oldToNew = new Map(); this.trace = null; this.depth = 0; }
  cloneGraph(node) {
    if (node === null) return null;
    if (this.oldToNew.has(node)) {
      this.trace && this.trace.push({ d: this.depth, val: node.val, kind: 'seen', map: [...this.oldToNew.keys()].map((n) => n.val) });
      return this.oldToNew.get(node);
    }
    const copy = new Node(node.val, []);
    this.oldToNew.set(node, copy);
    this.trace && this.trace.push({ d: this.depth, val: node.val, kind: 'new', map: [...this.oldToNew.keys()].map((n) => n.val) });
    for (const neighbor of node.neighbors) {
      this.depth++;
      copy.neighbors.push(this.cloneGraph(neighbor));
      this.depth--;
    }
    this.trace && this.trace.push({ d: this.depth, val: node.val, kind: 'done', nb: copy.neighbors.map((n) => n.val) });
    return copy;
  }
}

// Build a graph from LeetCode's adjacency list (1-indexed). Returns node 1 or null.
function build(adj) {
  if (!adj.length) return { start: null, nodes: [] };
  const nodes = adj.map((_, i) => new Node(i + 1, []));
  adj.forEach((nb, i) => nb.forEach((v) => nodes[i].neighbors.push(nodes[v - 1])));
  return { start: nodes[0], nodes };
}
// Collect every node reachable from start (BFS).
function collect(start) {
  if (!start) return [];
  const seen = new Set([start]), q = [start];
  while (q.length) for (const nb of q.shift().neighbors) if (!seen.has(nb)) { seen.add(nb); q.push(nb); }
  return [...seen];
}
function toAdj(start) {
  const all = collect(start).sort((a, b) => a.val - b.val);
  return all.map((n) => n.neighbors.map((m) => m.val));
}

// Random connected undirected graph with n nodes, no self-loops or repeated edges.
function randomGraph(n) {
  const adj = Array.from({ length: n }, () => new Set());
  for (let i = 1; i < n; i++) { const j = Math.floor(Math.random() * i); adj[i].add(j + 1); adj[j].add(i + 1); }
  const extra = Math.floor(Math.random() * n * 1.5);
  for (let k = 0; k < extra; k++) {
    const a = Math.floor(Math.random() * n), b = Math.floor(Math.random() * n);
    if (a !== b) { adj[a].add(b + 1); adj[b].add(a + 1); }
  }
  return adj.map((s) => [...s].sort(() => Math.random() - 0.5));
}

function checkClone(adj) {
  const { start, nodes } = build(adj);
  const out = new Solution().cloneGraph(start);
  if (!adj.length) return out === null ? true : 'empty graph should give null';
  if (JSON.stringify(toAdj(out)) !== JSON.stringify(adj)) return `structure differs for ${JSON.stringify(adj)}`;
  const origSet = new Set(nodes);
  const cl = collect(out);
  if (cl.length !== nodes.length) return 'node count differs';
  if (cl.some((n) => origSet.has(n))) return 'clone shares a node with the original (not a deep copy)';
  if (new Set(cl.map((n) => n.val)).size !== cl.length) return 'a value was cloned twice';
  // neighbour order must be preserved too
  const byVal = new Map(cl.map((n) => [n.val, n]));
  for (const o of nodes) if (JSON.stringify(byVal.get(o.val).neighbors.map((x) => x.val)) !== JSON.stringify(o.neighbors.map((x) => x.val))) return 'neighbour order differs';
  return true;
}

export function tests() {
  for (const ex of [[[2, 4], [1, 3], [2, 4], [1, 3]], [[]], []]) { const r = checkClone(ex); if (r !== true) return 'example: ' + r; }
  for (let t = 0; t < 1500; t++) { const r = checkClone(randomGraph(1 + Math.floor(Math.random() * 20))); if (r !== true) return r; }
  // Reusing one Solution object: the map remembers the first graph.
  const s = new Solution();
  const g1 = build([[2], [1]]);
  const c1 = s.cloneGraph(g1.start);
  if (s.cloneGraph(g1.start) !== c1) return 'expected the same clone back from the persisted map';
  return true;
}

// A small SVG of the square graph 1-2-3-4-1, reusing the tree diagram styles.
function square(hl = {}, label = '') {
  const P = { 1: [30, 26], 2: [130, 26], 3: [130, 106], 4: [30, 106] };
  const E = [[1, 2], [2, 3], [3, 4], [4, 1]];
  let s = '';
  for (const [a, b] of E) s += `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}" class="te"/>`;
  for (const k of [1, 2, 3, 4]) s += `<g class="tnode ${hl[k] || ''}"><circle cx="${P[k][0]}" cy="${P[k][1]}" r="16"/><text x="${P[k][0]}" y="${P[k][1] + 4}">${k}</text></g>`;
  return `<div class="gw">${label ? `<div class="al">${label}</div>` : ''}<svg class="tree" viewBox="0 0 160 132" width="160" role="img" aria-label="square graph 1-2-3-4">${s}</svg></div>`;
}

function dryRun() {
  const adj = [[2, 4], [1, 3], [2, 4], [1, 3]];
  const { start } = build(adj);
  const sol = new Solution();
  sol.trace = [];
  const out = sol.cloneGraph(start);
  const rows = sol.trace.map((s) => {
    const ind = '&nbsp;&nbsp;'.repeat(s.d * 2);
    if (s.kind === 'new') return [`${ind}${c(`cloneGraph(${s.val})`)}`, `not in map → create copy ${c(`${s.val}'`)}, store ${c(`${s.val} → ${s.val}'`)} <b>before</b> visiting neighbours`, kv(Object.fromEntries(s.map.map((v) => [v, v + "'"])))];
    if (s.kind === 'seen') return [`${ind}${c(`cloneGraph(${s.val})`)}`, `already in map → return ${c(`${s.val}'`)} (stops the cycle)`, '—'];
    return [`${ind}↩ ${c(`${s.val}'`)}`, `all neighbours done: ${c(`${s.val}'.neighbors = [${s.nb.map((v) => v + "'").join(', ')}]`)}`, '—'];
  });
  return `
<p>Example 1: ${c(JSON.stringify(adj))}, a square 1–2–3–4–1. Every edge goes both ways, so the graph is full of cycles.</p>
${square({ 1: 'focus' }, 'input: we are handed node 1')}
${table(['call (indented by depth)', 'what happens', 'map after'], rows)}
${note('key', `Look at ${c('cloneGraph(1)')} near the bottom of the deep calls: node 1 is already in the map, so it returns ${c("1'")} instead of copying again. Putting the copy in the map <b>before</b> the loop is what makes this work.`)}
<p><b>Output:</b> clone adjacency ${c(JSON.stringify(toAdj(out)))}, made of 4 brand-new nodes. ✔ Matches, and none of them is an original node.</p>`;
}

export default {
  id: 133,
  pattern: ['Graph', 'DFS', 'HashMap'],
  explain: `
<p>You get one node of a <b>connected, undirected graph</b>. Each node has a value and a list of neighbours. Return a <b>deep copy</b>: a new set of nodes with the same values and the same connections, sharing <b>no</b> node with the original.</p>
${square()}
${cap(`${c('adjList = [[2,4],[1,3],[2,4],[1,3]]')}: node 1 links to 2 and 4, node 2 to 1 and 3, and so on. The output must look identical but be made of new objects.`)}
${note('info', `Node ${c('i')} has value ${c('i')} (1-indexed). An empty input (${c('[]')}) means a null node; return null.`)}`,

  intuition: `
<p>Walk the graph and copy each node once. Two problems:</p>
<ul>
<li><b>Cycles</b>: 1 → 2 → 1 → 2 … would recurse forever.</li>
<li><b>Shared neighbours</b>: node 4 is reached from both 1 and 3. It must become <b>one</b> copy that both point to, not two.</li>
</ul>
<p>Both are solved by a ${c('HashMap<original, copy>')}. Before copying a node, check the map. If it's there, reuse that copy.</p>
${flow(['null? → null', 'in map? → return copy', 'create copy, put in map', 'clone each neighbour', 'add to copy.neighbors'])}
${note('key', `Store the copy in the map <b>before</b> cloning its neighbours. A neighbour may lead straight back to this node, and it must find the copy already waiting.`)}`,

  approaches: [
    {
      name: 'DFS with a HashMap from original node to its copy',
      code: '133',
      algorithm: [
        `If ${c('node')} is null, return null.`,
        `If ${c('oldToNew')} already has ${c('node')}, return its copy.`,
        `Create ${c('copy = new Node(node.val)')} and store ${c('oldToNew.put(node, copy)')}.`,
        `For each ${c('neighbor')} of ${c('node')}: ${c('copy.neighbors.add(cloneGraph(neighbor))')}.`,
        `Return ${c('copy')}.`,
      ],
      complexity: { time: 'O(V + E)', space: 'O(V)', why: 'Each node is copied once and each adjacency entry is followed once. The map holds V entries and the recursion can go V deep.' },
      notes: note('info', `${c('oldToNew')} is a field, so it lives as long as the ${c('Solution')} object. LeetCode makes a new object per test, so it's fine. But if the same object were used to clone the same graph twice, the second call would return the old copy from the map. In an interview you can mention this, or create the map inside a helper so every call starts fresh.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Given one node of a connected undirected graph, return a deep copy with the same values and edges and no shared nodes.'],
    ['Main difficulty', 'Cycles and shared neighbours. Without memory, DFS would loop forever and copy some nodes twice.'],
    ['Approach', 'DFS with a HashMap from each original node to its copy. If a node is already in the map, return the existing copy.'],
    ['Key detail', 'Put the new copy in the map before visiting neighbours, so a cycle back to this node finds it.'],
    ['Edge cases', 'Null input returns null; a single node with no neighbours returns one new node.'],
    ['Complexity', 'O(V + E) time, O(V) space for the map and recursion stack.'],
    ['Alternative', 'BFS with a queue and the same map: copy a node when first seen, then link copies while scanning neighbours. Avoids deep recursion.'],
  ],
};
