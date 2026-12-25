import { c, note, flow, table, cap, grid } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function minPathSum(g, trace) {
  const row = g.length, col = g[0].length;
  const dp = Array.from({ length: row }, () => new Array(col).fill(0));
  const snap = (what) => trace && trace.push({ what, dp: dp.map((r) => r.slice()) });
  dp[0][0] = g[0][0];
  for (let i = 1; i < col; i++) dp[0][i] = dp[0][i - 1] + g[0][i];
  for (let i = 1; i < row; i++) dp[i][0] = dp[i - 1][0] + g[i][0];
  snap('edges');
  for (let i = 1; i < row; i++) {
    for (let j = 1; j < col; j++) {
      dp[i][j] = g[i][j] + Math.min(dp[i - 1][j], dp[i][j - 1]);
      trace && trace.push({ what: 'cell', i, j, up: dp[i - 1][j], left: dp[i][j - 1], v: g[i][j], out: dp[i][j] });
    }
  }
  snap('done');
  return dp[row - 1][col - 1];
}

// Independent reference: try every right/down path recursively.
function brute(g) {
  const m = g.length, n = g[0].length;
  let best = Infinity;
  (function go(r, cc, s) {
    s += g[r][cc];
    if (r === m - 1 && cc === n - 1) { best = Math.min(best, s); return; }
    if (r + 1 < m) go(r + 1, cc, s);
    if (cc + 1 < n) go(r, cc + 1, s);
  })(0, 0, 0);
  return best;
}

export function tests() {
  if (minPathSum([[1, 3, 1], [1, 5, 1], [4, 2, 1]]) !== 7) return 'example 1 failed';
  if (minPathSum([[1, 2, 3], [4, 5, 6]]) !== 12) return 'example 2 failed';
  if (minPathSum([[5]]) !== 5) return '1x1 failed';
  for (let t = 0; t < 3000; t++) {
    const m = 1 + Math.floor(Math.random() * 6), n = 1 + Math.floor(Math.random() * 6);
    const g = Array.from({ length: m }, () => Array.from({ length: n }, () => Math.floor(Math.random() * 201)));
    if (minPathSum(g) !== brute(g)) return `mismatch on ${JSON.stringify(g)}`;
  }
  return true;
}

function dryRun() {
  const g = [[1, 3, 1], [1, 5, 1], [4, 2, 1]];
  const tr = [];
  const out = minPathSum(g, tr);
  const edges = tr.find((x) => x.what === 'edges').dp;
  const done = tr.find((x) => x.what === 'done').dp;
  const edgeShow = edges.map((r, i) => r.map((v, j) => (i === 0 || j === 0 ? v : null)));
  const ehl = {};
  edges.forEach((r, i) => r.forEach((_, j) => { if (i === 0 || j === 0) ehl[`${i},${j}`] = 'focus'; }));
  const rows = tr.filter((x) => x.what === 'cell').map((x) => [
    c(`(${x.i}, ${x.j})`),
    c(String(x.v)),
    `up ${x.up}, left ${x.left}`,
    `${x.v} + ${Math.min(x.up, x.left)} = <b>${x.out}</b>`,
  ]);
  // walk the path back from the bottom-right
  const path = [];
  let i = g.length - 1, j = g[0].length - 1;
  path.push(`${i},${j}`);
  while (i > 0 || j > 0) {
    if (i === 0) j--; else if (j === 0) i--; else if (done[i - 1][j] <= done[i][j - 1]) i--; else j--;
    path.push(`${i},${j}`);
  }
  const phl = {};
  path.forEach((k) => (phl[k] = 'good'));
  return `
<p>Example 1. ${c('dp[i][j]')} = the cheapest sum of a path from the top-left to cell ${c('(i, j)')}. You can only move right or down.</p>
${grid(g, { label: 'grid' })}
<h4>Step 1: the first row and first column</h4>
${grid(edgeShow, { label: 'dp', hl: ehl })}
${cap(`A cell in the top row can only be reached from the left; a cell in the left column only from above. So these are running sums: 1, 4, 5 and 1, 2, 6.`)}
<h4>Step 2: every other cell</h4>
${table(['cell', 'grid value', 'dp above / left', 'dp[i][j]'], rows, { compact: true })}
${grid(done, { label: 'dp', hl: phl })}
${cap(`Walking back from the bottom-right, always to the smaller neighbour (above or left), gives the green path: 1 → 3 → 1 → 1 → 1 = 7.`)}
<p><b>Output:</b> ${c(String(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 64,
  pattern: ['Dynamic Programming', '2D Grid DP'],
  explain: `
<p>A grid of non-negative numbers. Start at the top-left and walk to the bottom-right, moving only <b>right</b> or <b>down</b>. Return the smallest possible sum of the numbers on your path.</p>
${note('info', `Up to 200 × 200 cells, each value 0 to 200.`)}`,

  intuition: `
<p>You can only arrive at ${c('(i, j)')} from above ${c('(i − 1, j)')} or from the left ${c('(i, j − 1)')}. So the cheapest way to get there is the cheaper of those two, plus this cell:</p>
<p style="text-align:center">${c('dp[i][j] = grid[i][j] + min(dp[i − 1][j], dp[i][j − 1])')}</p>
<p>The top row and left column have only one way in, so they're running sums. Then fill the rest row by row, left to right, so both neighbours are ready.</p>
${flow(['dp[0][0] = grid[0][0]', 'fill first row and column', 'fill the rest', 'answer dp[m−1][n−1]'])}
${note('key', `Brute force would try every path: there are C(m + n − 2, m − 1) of them, which is astronomically many for 200 × 200. DP computes each cell once.`)}`,

  approaches: [
    {
      name: '2D DP table',
      code: '64',
      algorithm: [
        `Make ${c('dp')} the same size as the grid. ${c('dp[0][0] = grid[0][0]')}.`,
        `First row: ${c('dp[0][j] = dp[0][j − 1] + grid[0][j]')}.`,
        `First column: ${c('dp[i][0] = dp[i − 1][0] + grid[i][0]')}.`,
        `For every other cell, row by row: ${c('dp[i][j] = grid[i][j] + min(dp[i − 1][j], dp[i][j − 1])')}.`,
        `Return ${c('dp[m − 1][n − 1]')}.`,
      ],
      complexity: { time: 'O(m × n)', space: 'O(m × n)', why: 'Each cell is computed once with constant work. The dp table is the same size as the grid.' },
      notes: note('tip', `Each row only needs the row above it, so one array of size ${c('n')} is enough: ${c('dp[j] = grid[i][j] + min(dp[j], dp[j − 1])')}, where the old ${c('dp[j]')} is "above" and ${c('dp[j − 1]')} (already updated) is "left". That's O(n) space. You could also write into the grid itself for O(1) extra space, if changing the input is allowed.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the minimum-sum path from the top-left to the bottom-right of a grid, moving only right or down.'],
    ['Subproblem', 'dp[i][j] = cheapest cost to reach (i, j).'],
    ['Transition', 'You enter (i, j) from above or from the left, so dp[i][j] = grid[i][j] + min(dp[i−1][j], dp[i][j−1]).'],
    ['Base cases', 'The first row and first column have one way in, so they are prefix sums.'],
    ['Order', 'Row by row, left to right, so both neighbours are computed before they\'re needed.'],
    ['Complexity', 'O(m·n) time and space; O(n) space with a single rolling row.'],
    ['Why not Dijkstra', 'Moves only go right or down, so there are no cycles; plain DP in order is enough. Dijkstra is for grids where you can move in all four directions.'],
  ],
};
