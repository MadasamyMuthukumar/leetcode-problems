import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (Kahn's algorithm, record the order) ----
function findOrder(numCourses, prerequisites, trace) {
  const graph = Array.from({ length: numCourses }, () => []);
  const indegree = new Array(numCourses).fill(0);
  for (const [course, prerequisite] of prerequisites) {
    graph[prerequisite].push(course);
    indegree[course]++;
  }
  trace && (trace.graph = graph.map((g) => [...g]), trace.indeg0 = [...indegree]);
  const queue = [];
  for (let i = 0; i < numCourses; i++) if (indegree[i] === 0) queue.push(i);
  const result = new Array(numCourses).fill(0);
  let index = 0;
  while (queue.length) {
    const current = queue.shift();
    result[index++] = current;
    const freed = [];
    for (const neighbor of graph[current]) {
      indegree[neighbor]--;
      if (indegree[neighbor] === 0) { queue.push(neighbor); freed.push(neighbor); }
    }
    trace && trace.steps.push({ current, index, result: result.slice(0, index), indeg: [...indegree], queue: [...queue], freed });
  }
  if (index === numCourses) return result;
  return [];
}

// Validator: is `order` a valid topological order?
function validOrder(n, pre, order) {
  if (order.length !== n) return false;
  const pos = new Array(n).fill(-1);
  order.forEach((x, i) => { if (x >= 0 && x < n) pos[x] = i; });
  if (pos.some((p) => p === -1)) return false;
  return pre.every(([a, b]) => pos[b] < pos[a]);
}
// Reference for "is it possible": DFS cycle check
function hasCycle(n, pre) {
  const g = Array.from({ length: n }, () => []);
  for (const [a, b] of pre) g[b].push(a);
  const col = new Array(n).fill(0);
  const dfs = (u) => { col[u] = 1; for (const v of g[u]) { if (col[v] === 1 || (col[v] === 0 && dfs(v))) return true; } col[u] = 2; return false; };
  for (let u = 0; u < n; u++) if (col[u] === 0 && dfs(u)) return true;
  return false;
}

export function tests() {
  if (!validOrder(2, [[1, 0]], findOrder(2, [[1, 0]]))) return 'example 1 failed';
  const e2 = [[1, 0], [2, 0], [3, 1], [3, 2]];
  if (!validOrder(4, e2, findOrder(4, e2))) return 'example 2 failed';
  if (JSON.stringify(findOrder(1, [])) !== '[0]') return 'example 3 failed';
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 7);
    const seen = new Set(), pre = [];
    const m = Math.floor(Math.random() * n * 2);
    for (let k = 0; k < m; k++) {
      const a = Math.floor(Math.random() * n), b = Math.floor(Math.random() * n);
      if (a === b || seen.has(a + ',' + b)) continue;
      seen.add(a + ',' + b); pre.push([a, b]);
    }
    const got = findOrder(n, pre);
    if (hasCycle(n, pre)) { if (got.length !== 0) return `expected [] for cyclic n=${n} pre=${JSON.stringify(pre)}`; }
    else if (!validOrder(n, pre, got)) return `invalid order ${JSON.stringify(got)} for n=${n} pre=${JSON.stringify(pre)}`;
  }
  return true;
}

function dryRun() {
  const n = 6, pre = [[1, 0], [2, 0], [3, 1], [3, 2], [4, 3], [5, 3], [5, 2]];
  const trace = { steps: [] };
  const ans = findOrder(n, pre, trace);
  const adj = trace.graph.map((g, i) => `${i} → ${g.length ? g.join(', ') : '∅'}`).join('<br>');
  const rows = trace.steps.map((s) => [
    `<b>${s.current}</b>`,
    A(s.result),
    s.freed.length ? `${s.freed.join(', ')} reach 0 → enqueue` : '—',
    arr(s.indeg, { hl: Object.fromEntries(s.freed.map((f) => [f, 'good'])) }),
    A(s.queue),
  ]);
  return `
<p>${c(`numCourses = ${n}`)}, ${c(`prerequisites = ${JSON.stringify(pre)}`)}. Course 3 needs 1 and 2; course 5 needs 3 and 2.</p>
${table(['adjacency list (b → courses it unlocks)', 'starting indegree'], [[`<span style="font-family:var(--f-mono)">${adj}</span>`, arr(trace.indeg0, { hl: { 0: 'good' } })]], { compact: true })}
${cap('Only course 0 has no prerequisites, so the queue starts as [0].')}
${table(['poll', 'result so far', 'neighbours freed', 'indegree after', 'queue after'], rows)}
<p>${c(`index = ${trace.steps.length} == numCourses`)} → return <b>${c(A(ans))}</b>.</p>
${note('info', `Other orders like ${c('[0,2,1,3,5,4]')} are also correct. LeetCode accepts any valid order. The tests on this page check that every prerequisite comes before its course instead of comparing to one fixed answer.`)}
<h4>When it fails</h4>
<p>With ${c('prerequisites = [[1,0],[0,1]]')} both courses start at indegree 1, the queue is empty, ${c('index')} stays 0, and the code returns ${c(A(findOrder(2, [[1, 0], [0, 1]])))}.</p>`;
}

export default {
  id: 210,
  pattern: ['Graph', 'Topological sort (Kahn / BFS)'],
  explain: `
<p>Same setup as Course Schedule: ${c('[a, b]')} means "take ${c('b')} before ${c('a')}".</p>
<ul>
<li>Return <b>an order</b> in which you can take all courses.</li>
<li>If several orders work, return any of them.</li>
<li>If it's impossible (there is a cycle), return an empty array.</li>
</ul>`,

  intuition: `
<p>Run the same Kahn's algorithm as in #207, but <b>write down</b> each course as it leaves the queue. A course only enters the queue after all its prerequisites have been taken, so the order you write down is valid.</p>
${flow(['build graph + indegree', 'queue indegree-0 courses', 'poll → append to result', 'free neighbours', 'all taken? return result : []'])}
${note('key', `The order of polling is a <b>topological order</b>. If fewer than ${c('numCourses')} courses get polled, some courses are stuck in a cycle.`)}`,

  approaches: [
    {
      name: "BFS topological sort (Kahn's algorithm) with an output array",
      code: '210',
      algorithm: [
        `Build ${c('graph[prerequisite] → course')} lists and ${c('indegree[course]')} counts.`,
        `Put every course with indegree 0 in the queue.`,
        `Create ${c('result[numCourses]')} and ${c('index = 0')}.`,
        `While the queue is not empty: poll ${c('current')}, set ${c('result[index++] = current')}.`,
        `&nbsp;&nbsp;For each ${c('neighbor')}: ${c('indegree[neighbor]--')}; if it hits 0, enqueue it.`,
        `If ${c('index == numCourses')} return ${c('result')}, else return ${c('new int[0]')}.`,
      ],
      complexity: { time: 'O(V + E)', space: 'O(V + E)', why: 'Each course is polled once and each prerequisite edge is processed once. The graph, indegree array, queue and result use O(V + E).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return any ordering of courses that respects all prerequisites, or an empty array if none exists.'],
    ['Approach', "Topological sort with Kahn's algorithm. The order in which courses leave the queue is the answer."],
    ['Correctness', 'A course enters the queue only when its indegree is 0, meaning every prerequisite has already been placed earlier in the result.'],
    ['Cycle handling', 'If a cycle exists, its courses never reach indegree 0, so fewer than numCourses get placed. Then I return an empty array.'],
    ['Complexity', 'O(V + E) time and space.'],
    ['Alternative', 'DFS post-order: push a course after all its dependants are finished, then reverse. Needs three colours to detect cycles.'],
  ],
};
