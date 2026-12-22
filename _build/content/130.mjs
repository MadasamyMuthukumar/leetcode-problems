import { c, grid, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (mark border-connected O as T, then flip) ----
function solve(board, trace) {
  const m = board.length, n = board[0].length;
  for (let i = 0; i < m; i++) {
    if (board[i][0] === 'O') dfs(board, i, 0, trace);
    if (board[i][n - 1] === 'O') dfs(board, i, n - 1, trace);
  }
  for (let j = 0; j < n; j++) {
    if (board[0][j] === 'O') dfs(board, 0, j, trace);
    if (board[m - 1][j] === 'O') dfs(board, m - 1, j, trace);
  }
  trace && (trace.marked = board.map((r) => [...r]));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (board[i][j] === 'O') board[i][j] = 'X';
      else if (board[i][j] === 'T') board[i][j] = 'O';
    }
  }
}
function dfs(board, r, col, trace) {
  const m = board.length, n = board[0].length;
  if (r < 0 || col < 0 || r >= m || col >= n) return;
  if (board[r][col] !== 'O') return;
  board[r][col] = 'T';
  trace && trace.safe.push([r, col]);
  dfs(board, r - 1, col, trace);
  dfs(board, r + 1, col, trace);
  dfs(board, r, col - 1, trace);
  dfs(board, r, col + 1, trace);
}

// Reference: for each O region (BFS), flip it if no cell touches the border
function refSolve(b) {
  const m = b.length, n = b[0].length, seen = b.map((r) => r.map(() => false)), out = b.map((r) => [...r]);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    if (b[i][j] !== 'O' || seen[i][j]) continue;
    const comp = [], q = [[i, j]];
    seen[i][j] = true;
    let edge = false;
    while (q.length) {
      const [r, s] = q.pop();
      comp.push([r, s]);
      if (r === 0 || s === 0 || r === m - 1 || s === n - 1) edge = true;
      for (const [dr, ds] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = r + dr, z = s + ds;
        if (a >= 0 && z >= 0 && a < m && z < n && !seen[a][z] && b[a][z] === 'O') { seen[a][z] = true; q.push([a, z]); }
      }
    }
    if (!edge) for (const [r, s] of comp) out[r][s] = 'X';
  }
  return out;
}

const EX1 = [['X', 'X', 'X', 'X'], ['X', 'O', 'O', 'X'], ['X', 'X', 'O', 'X'], ['X', 'O', 'X', 'X']];
const copy = (g) => g.map((r) => [...r]);

export function tests() {
  const b = copy(EX1);
  solve(b);
  if (JSON.stringify(b) !== JSON.stringify([['X', 'X', 'X', 'X'], ['X', 'X', 'X', 'X'], ['X', 'X', 'X', 'X'], ['X', 'O', 'X', 'X']])) return 'example 1 failed';
  const b2 = [['X']];
  solve(b2);
  if (b2[0][0] !== 'X') return 'example 2 failed';
  for (let t = 0; t < 3000; t++) {
    const m = 1 + Math.floor(Math.random() * 7), n = 1 + Math.floor(Math.random() * 7);
    const g = Array.from({ length: m }, () => Array.from({ length: n }, () => (Math.random() < 0.55 ? 'O' : 'X')));
    const want = refSolve(g);
    const got = copy(g);
    solve(got);
    if (JSON.stringify(got) !== JSON.stringify(want)) return `random mismatch ${JSON.stringify(g)}`;
  }
  return true;
}

function dryRun() {
  const B = [['X', 'X', 'X', 'X', 'X'], ['X', 'O', 'O', 'X', 'O'], ['X', 'X', 'O', 'X', 'O'], ['X', 'O', 'X', 'O', 'X'], ['X', 'O', 'X', 'X', 'X']];
  const trace = { safe: [] };
  const b = copy(B);
  solve(b, trace);
  const hlStart = {};
  B.forEach((row, r) => row.forEach((v, q) => { if (v === 'O') hlStart[`${r},${q}`] = (r === 0 || q === 0 || r === 4 || q === 4) ? 'warn' : ''; }));
  const hlMarked = {};
  trace.marked.forEach((row, r) => row.forEach((v, q) => { if (v === 'T') hlMarked[`${r},${q}`] = 'good'; else if (v === 'O') hlMarked[`${r},${q}`] = 'bad'; }));
  const hlEnd = {};
  b.forEach((row, r) => row.forEach((v, q) => { if (B[r][q] === 'O') hlEnd[`${r},${q}`] = v === 'O' ? 'good' : 'dim'; }));
  return `
<p>A 5 × 5 board with three ${c('O')} regions. Orange = ${c('O')} cells that sit on the border.</p>
${grid(B, { hl: hlStart, label: 'start' })}
<h4>Steps 1 &amp; 2: DFS from every border ${c('O')}</h4>
${table(['border scan', 'finds O at', 'cells marked T'], [
  ['first / last column (i = 1)', `${c('board[1][4]')} = O`, '(1,4) → (2,4)'],
  ['first / last row (j = 1)', `${c('board[4][1]')} = O`, '(4,1) → (3,1)'],
  ['every other border cell', 'X, or already T', '—'],
], { compact: true })}
${cap(`Cell order of all ${c(`'T'`)} marks: ${trace.safe.map(([r, q]) => `(${r},${q})`).join(', ')}.`)}
${grid(trace.marked, { hl: hlMarked, label: 'after marking: T = safe (green), O left = trapped (red)' })}
<h4>Step 3: one pass to flip</h4>
${flow([`${c('O')} → ${c('X')} (captured)`, `${c('T')} → ${c('O')} (restored)`])}
${grid(b, { hl: hlEnd, label: 'final board' })}
${cap(`The middle region (1,1),(1,2),(2,2) and the lone (3,3) never touched the border, so they became X (grey). The two border regions survive (green).`)}`;
}

export default {
  id: 130,
  pattern: ['Graph', 'DFS from border', 'Matrix'],
  explain: `
<p>The board holds ${c('X')} and ${c('O')}. A group of ${c('O')}s connected up/down/left/right is a <b>region</b>.</p>
<ul>
<li>If no cell of a region is on the <b>edge</b> of the board, it is surrounded: turn all its ${c('O')}s into ${c('X')}.</li>
<li>If any cell of a region is on the edge, leave the whole region alone.</li>
<li>Change the board in place; return nothing.</li>
</ul>`,

  intuition: `
<p>Checking every region "is it surrounded?" is awkward. Flip the question: <b>which ${c('O')}s are safe?</b></p>
<p>An ${c('O')} is safe exactly when it connects to an ${c('O')} on the border. So start a flood fill from every border ${c('O')} and mark everything it reaches as safe (${c(`'T'`)}). Whatever ${c('O')} is still unmarked must be surrounded.</p>
${flow(['DFS from border O cells', `mark reachable O as ${c('T')}`, `leftover ${c('O')} → ${c('X')}`, `${c('T')} → ${c('O')}`])}
${note('key', `"Work from the boundary inward" is a common trick for grid problems where the edge is special (see also Pacific Atlantic Water Flow, Number of Enclaves).`)}`,

  approaches: [
    {
      name: 'DFS from the border, then flip',
      code: '130',
      algorithm: [
        `For each row ${c('i')}: if ${c('board[i][0]')} or ${c('board[i][n-1]')} is ${c('O')}, run ${c('dfs')} from it.`,
        `For each column ${c('j')}: if ${c('board[0][j]')} or ${c('board[m-1][j]')} is ${c('O')}, run ${c('dfs')} from it.`,
        `${c('dfs(r, c)')}: stop if out of bounds or not ${c('O')}. Otherwise set it to ${c(`'T'`)} and recurse in 4 directions.`,
        `Final pass over every cell: ${c('O')} → ${c('X')} (surrounded), ${c('T')} → ${c('O')} (safe).`,
      ],
      complexity: { time: 'O(m · n)', space: 'O(m · n) worst case', why: 'Each cell is marked at most once and visited a constant number of times. Recursion depth can reach the size of one region.' },
      notes: note('info', `Corner cells get checked twice (once by the column loop, once by the row loop). The second ${c('dfs')} call returns at once because the cell is already ${c(`'T'`)}, so this costs nothing.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Turn every O region that does not touch the edge into X.'],
    ['Key insight', 'Instead of proving a region is surrounded, find the O cells that are NOT: anything connected to a border O.'],
    ['Algorithm', 'Flood fill from each border O and mark reachable cells with a temporary T. Then one pass: remaining O become X, T go back to O.'],
    ['Why a temporary mark', 'It acts as the visited set and lets me tell "safe O" from "trapped O" without another matrix.'],
    ['Complexity', 'O(m·n) time; O(m·n) worst-case recursion stack.'],
    ['Alternatives', 'BFS from the border avoids deep recursion. Union-Find with a virtual "border" node also works.'],
  ],
};
