import { c, grid, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (DFS sinks each island) ----
function numIslands(g, trace) {
  const rows = g.length, cols = g[0].length;
  let count = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (g[i][j] === '1') {
        count++;
        const sunk = [];
        dfs(g, i, j, sunk);
        trace && trace.push({ i, j, count, sunk, after: g.map((r) => [...r]) });
      }
    }
  }
  return count;
}
function dfs(g, i, j, sunk) {
  if (i < 0 || j < 0 || i >= g.length || j >= g[0].length || g[i][j] === '0') return;
  g[i][j] = '0';
  sunk && sunk.push([i, j]);
  dfs(g, i - 1, j, sunk);
  dfs(g, i + 1, j, sunk);
  dfs(g, i, j - 1, sunk);
  dfs(g, i, j + 1, sunk);
}

// Reference: union-find over land cells
function refIslands(g) {
  const R = g.length, C = g[0].length, p = Array.from({ length: R * C }, (_, k) => k);
  const f = (x) => (p[x] === x ? x : (p[x] = f(p[x])));
  for (let r = 0; r < R; r++) for (let q = 0; q < C; q++) {
    if (g[r][q] !== '1') continue;
    if (r + 1 < R && g[r + 1][q] === '1') p[f(r * C + q)] = f((r + 1) * C + q);
    if (q + 1 < C && g[r][q + 1] === '1') p[f(r * C + q)] = f(r * C + q + 1);
  }
  const roots = new Set();
  for (let r = 0; r < R; r++) for (let q = 0; q < C; q++) if (g[r][q] === '1') roots.add(f(r * C + q));
  return roots.size;
}

const EX1 = [['1', '1', '1', '1', '0'], ['1', '1', '0', '1', '0'], ['1', '1', '0', '0', '0'], ['0', '0', '0', '0', '0']];
const EX2 = [['1', '1', '0', '0', '0'], ['1', '1', '0', '0', '0'], ['0', '0', '1', '0', '0'], ['0', '0', '0', '1', '1']];
const copy = (g) => g.map((r) => [...r]);

export function tests() {
  if (numIslands(copy(EX1)) !== 1) return 'example 1 failed';
  if (numIslands(copy(EX2)) !== 3) return 'example 2 failed';
  for (let t = 0; t < 3000; t++) {
    const R = 1 + Math.floor(Math.random() * 7), C = 1 + Math.floor(Math.random() * 7);
    const g = Array.from({ length: R }, () => Array.from({ length: C }, () => (Math.random() < 0.5 ? '1' : '0')));
    const want = refIslands(g);
    const got = numIslands(copy(g));
    if (got !== want) return `random mismatch ${JSON.stringify(g)}: got ${got}, want ${want}`;
  }
  return true;
}

function dryRun() {
  const trace = [];
  const g = copy(EX2);
  const ans = numIslands(g, trace);
  let prev = copy(EX2);
  const steps = trace.map((s) => {
    const hl = {};
    for (const [r, q] of s.sunk) hl[`${r},${q}`] = 'good';
    hl[`${s.i},${s.j}`] = 'focus';
    const before = grid(prev, { hl, label: `before` });
    prev = s.after;
    return `<h4>Island ${s.count}: scan finds ${c(`'1'`)} at (${s.i}, ${s.j})</h4>
${before}
${cap(`count becomes <b>${s.count}</b>. dfs(${s.i}, ${s.j}) sinks ${s.sunk.length} cell${s.sunk.length > 1 ? 's' : ''} (green): ${s.sunk.map(([r, q]) => `(${r},${q})`).join(' → ')}. They all turn into ${c(`'0'`)}, so the scan will never count them again.`)}`;
  }).join('');
  return `
<p>Example 2. The outer loops scan row by row, left to right. Blue = where the scan found land; green = cells the DFS sinks for that island.</p>
${steps}
${grid(prev, { label: 'grid at the end (all water)' })}
<h4>Inside one DFS call</h4>
${table(['call', 'check', 'action'], [
  [c('dfs(0,0)'), `in bounds, is ${c(`'1'`)}`, `set to ${c(`'0'`)}, then go up, down, left, right`],
  [c('dfs(-1,0)'), 'i &lt; 0', 'return (out of bounds)'],
  [c('dfs(1,0)'), `in bounds, is ${c(`'1'`)}`, 'sink, recurse in 4 directions'],
  [c('dfs(0,0)'), `already ${c(`'0'`)}`, 'return. This is how the "visited" check works'],
], { compact: true })}
<p><b>Output:</b> ${c(String(ans))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 200,
  pattern: ['Graph', 'DFS flood fill', 'Matrix'],
  explain: `
<p>You get a grid of ${c(`'1'`)} (land) and ${c(`'0'`)} (water). Count the <b>islands</b>.</p>
<ul>
<li>An island is a group of land cells joined <b>up, down, left or right</b> (not diagonally).</li>
<li>Everything outside the grid counts as water.</li>
</ul>
${grid([['1', '1', '0'], ['0', '1', '0'], ['0', '0', '1']], { hl: { '0,0': 'good', '0,1': 'good', '1,1': 'good', '2,2': 'focus' }, idx: false })}
${cap('Two islands: the green group and the blue cell. The diagonal touch between (1,1) and (2,2) does not join them.')}`,

  intuition: `
<p>Think of the grid as a graph. Each land cell is a node, joined to its land neighbours. An island is a <b>connected component</b>. So the answer is the number of components.</p>
${flow(['scan every cell', `found ${c(`'1'`)}?`, 'count++', 'flood the whole island to 0', 'keep scanning'])}
<p>When the scan finds new land, it starts a DFS that visits every cell of that island and "sinks" it (sets it to ${c(`'0'`)}). Later, the scan will only stop at land from an island it has not seen yet.</p>
${note('key', `Sinking cells in place doubles as the ${c('visited')} set. No extra memory, but it changes the input. If the caller needs the grid back, use a ${c('boolean[][] visited')} instead.`)}`,

  approaches: [
    {
      name: 'DFS flood fill (sink each island)',
      code: '200',
      algorithm: [
        `Set ${c('count = 0')}. Loop over every cell ${c('(i, j)')}.`,
        `If ${c(`grid[i][j] == '1'`)}: increase ${c('count')} and call ${c('dfs(grid, i, j)')}.`,
        `${c('dfs')}: if ${c('(i, j)')} is outside the grid or is ${c(`'0'`)}, return.`,
        `&nbsp;&nbsp;Otherwise set it to ${c(`'0'`)} (visited), then call dfs on up, down, left and right.`,
        `Return ${c('count')}.`,
      ],
      complexity: { time: 'O(m · n)', space: 'O(m · n) worst case', why: 'Each cell is sunk once, and each sunk cell makes 4 calls. The recursion can go as deep as the number of land cells (for example, a grid that is all land), so the call stack is O(m · n) in the worst case.' },
      notes: note('warn', `On a 300 × 300 grid of all ${c(`'1'`)}, the DFS can recurse ~90,000 levels. LeetCode's stack handles it, but in an interview mention that BFS with a queue (or an explicit stack) avoids stack overflow.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Count groups of 1s connected horizontally or vertically.'],
    ['Model', 'The grid is a graph; islands are connected components. Counting components = counting how many times I start a new flood fill.'],
    ['Algorithm', 'Scan every cell. When I see a 1, count it and DFS from it, turning every reachable 1 into 0 so it is never counted again.'],
    ['Visited tracking', 'I overwrite the grid instead of keeping a visited array. If modifying input is not allowed, I would use a boolean matrix.'],
    ['Complexity', 'O(m·n) time since each cell is processed a constant number of times. O(m·n) worst-case recursion depth.'],
    ['Alternatives', 'BFS with a queue avoids deep recursion. Union-Find also works and is handy if land is added over time (Number of Islands II).'],
  ],
};
