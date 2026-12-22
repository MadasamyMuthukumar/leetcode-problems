import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (Kahn's algorithm / BFS topological sort) ----
function canFinish(numCourses, prerequisites, trace) {
  const graph = Array.from({ length: numCourses }, () => []);
  const indegree = new Array(numCourses).fill(0);
  for (const [course, prerequisite] of prerequisites) {
    graph[prerequisite].push(course);
    indegree[course]++;
  }
  trace && (trace.graph = graph.map((g) => [...g]), trace.indeg0 = [...indegree]);
  const queue = [];
  for (let i = 0; i < numCourses; i++) if (indegree[i] === 0) queue.push(i);
  let count = 0;
  while (queue.length) {
    const current = queue.shift();
    count++;
    const freed = [];
    for (const next of graph[current]) {
      indegree[next]--;
      if (indegree[next] === 0) { queue.push(next); freed.push(next); }
    }
    trace && trace.steps.push({ current, count, indeg: [...indegree], queue: [...queue], freed });
  }
  return count === numCourses;
}

// Reference: DFS three-colour cycle detection
function refCan(n, pre) {
  const g = Array.from({ length: n }, () => []);
  for (const [a, b] of pre) g[b].push(a);
  const color = new Array(n).fill(0);
  const dfs = (u) => {
    color[u] = 1;
    for (const v of g[u]) { if (color[v] === 1) return false; if (color[v] === 0 && !dfs(v)) return false; }
    color[u] = 2;
    return true;
  };
  for (let u = 0; u < n; u++) if (color[u] === 0 && !dfs(u)) return false;
  return true;
}

export function tests() {
  if (canFinish(2, [[1, 0]]) !== true) return 'example 1 failed';
  if (canFinish(2, [[1, 0], [0, 1]]) !== false) return 'example 2 failed';
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 7);
    const seen = new Set(), pre = [];
    const m = Math.floor(Math.random() * n * 2);
    for (let k = 0; k < m; k++) {
      const a = Math.floor(Math.random() * n), b = Math.floor(Math.random() * n);
      if (a === b || seen.has(a + ',' + b)) continue;
      seen.add(a + ',' + b); pre.push([a, b]);
    }
    if (canFinish(n, pre) !== refCan(n, pre)) return `random mismatch n=${n} pre=${JSON.stringify(pre)}`;
  }
  return true;
}

function run(n, pre, title) {
  const trace = { steps: [] };
  const ans = canFinish(n, pre, trace);
  const adj = trace.graph.map((g, i) => `${i} → ${g.length ? g.join(', ') : '∅'}`).join('<br>');
  const start = trace.indeg0.map((d, i) => (d === 0 ? i : null)).filter((x) => x !== null);
  const rows = trace.steps.map((s) => [
    `<b>${s.current}</b>`,
    s.freed.length ? `indegree hits 0 for ${s.freed.join(', ')} → enqueue` : 'nothing new reaches 0',
    arr(s.indeg, { hl: Object.fromEntries(s.freed.map((f) => [f, 'good'])) }),
    A(s.queue),
    `${s.count}`,
  ]);
  return `<h4>${title}</h4>
<p>${c(`numCourses = ${n}`)}, ${c(`prerequisites = ${JSON.stringify(pre)}`)}. Each pair ${c('[a, b]')} becomes an edge ${c('b → a')} ("b unlocks a").</p>
${table(['adjacency list', 'indegree'], [[`<span style="font-family:var(--f-mono)">${adj}</span>`, arr(trace.indeg0, { hl: Object.fromEntries(start.map((s) => [s, 'good'])) })]], { compact: true })}
${cap(`Start queue (indegree 0): ${A(start)}.`)}
${rows.length ? table(['poll', 'decrease its neighbours', 'indegree after', 'queue after', 'count'], rows) : `<p>The queue starts empty, so the loop never runs.</p>`}
<p>${c(`count = ${trace.steps.length}`)}, ${c(`numCourses = ${n}`)} → <b>${ans}</b>.</p>`;
}

function dryRun() {
  return `
${run(4, [[1, 0], [2, 0], [3, 1], [3, 2]], 'A graph without a cycle')}
${run(3, [[1, 0], [2, 1], [1, 2]], 'A graph with a cycle (1 → 2 → 1)')}
${note('info', `In the second case, courses 1 and 2 each wait for the other. Their indegree never drops to 0, so they never enter the queue, and ${c('count')} stops at 1.`)}
<p>✔ Both match the expected answers (${c('true')}, then ${c('false')}). The official examples give ${c(String(canFinish(2, [[1, 0]])))} and ${c(String(canFinish(2, [[1, 0], [0, 1]])))}.</p>`;
}

export default {
  id: 207,
  pattern: ['Graph', 'Topological sort (Kahn / BFS)'],
  explain: `
<p>There are ${c('numCourses')} courses, ${c('0')} to ${c('numCourses − 1')}. A pair ${c('[a, b]')} means "take ${c('b')} before ${c('a')}".</p>
<p>Return ${c('true')} if you can finish every course, otherwise ${c('false')}.</p>
${flow(['0', '1', '3'])}
${cap('A chain like this is fine. The only thing that makes it impossible is a cycle: a needs b, b needs a.')}
${note('info', 'So the real question is: does this directed graph have a cycle?')}`,

  intuition: `
<p>Take courses the way a student would: first, any course with <b>no remaining prerequisites</b>. Taking it removes one prerequisite from each course it unlocks. Repeat.</p>
<ul>
<li><b>Indegree</b> of a course = how many prerequisites it still waits for.</li>
<li>A queue holds courses with indegree 0 (ready to take).</li>
<li>If a cycle exists, courses on it always wait for each other. Their indegree never reaches 0, so they never get taken.</li>
</ul>
${flow(['build graph b → a', 'count indegrees', 'queue all 0s', 'take one, decrement neighbours', 'count == numCourses?'])}
${note('key', `This is <b>Kahn's algorithm</b> for topological sorting. The number of nodes it can output equals ${c('numCourses')} exactly when the graph has no cycle.`)}`,

  approaches: [
    {
      name: "BFS topological sort (Kahn's algorithm)",
      code: '207',
      algorithm: [
        `Create an empty list for every course. For each ${c('[course, prerequisite]')}: add ${c('course')} to ${c('graph[prerequisite]')} and do ${c('indegree[course]++')}.`,
        `Add every course with ${c('indegree == 0')} to a queue.`,
        `While the queue is not empty: poll ${c('current')} and do ${c('count++')}.`,
        `&nbsp;&nbsp;For each ${c('next')} in ${c('graph[current]')}: ${c('indegree[next]--')}. If it becomes 0, add ${c('next')} to the queue.`,
        `Return ${c('count == numCourses')}.`,
      ],
      complexity: { time: 'O(V + E)', space: 'O(V + E)', why: 'V = numCourses, E = prerequisites.length. Every course enters the queue at most once and every edge is relaxed once. The adjacency list stores all edges.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Given course dependencies, decide if all courses can be taken. That is the same as asking whether the directed graph is acyclic.'],
    ['Graph model', 'For [a, b] I add an edge b → a and increase indegree[a].'],
    ['Algorithm', "Kahn's algorithm: start with courses that have indegree 0, take them one by one, and decrement the indegree of what they unlock. Newly free courses join the queue."],
    ['Why it detects cycles', 'Nodes on a cycle always have at least one unprocessed prerequisite inside the cycle, so they are never enqueued. If count < numCourses, there is a cycle.'],
    ['Complexity', 'O(V + E) time and space.'],
    ['Alternative', 'DFS with three colours (unvisited, visiting, done): meeting a "visiting" node means a back edge, which is a cycle.'],
  ],
};
