import { c, grid, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (level-by-level BFS over square numbers) ----
function snakesAndLadders(board, trace) {
  const n = board.length, target = n * n;
  const queue = [1];
  const visited = new Array(target + 1).fill(false);
  visited[1] = true;
  let moves = 0;
  while (queue.length) {
    const size = queue.length;
    const level = [], added = [];
    for (let i = 0; i < size; i++) {
      const curr = queue.shift();
      level.push(curr);
      if (curr === target) { trace && trace.push({ moves, level, added, done: true }); return moves; }
      for (let dice = 1; dice <= 6; dice++) {
        let next = curr + dice;
        if (next > target) break;
        const rowFromBottom = Math.floor((next - 1) / n);
        let col = (next - 1) % n;
        if (rowFromBottom % 2 === 1) col = n - 1 - col;
        const row = n - 1 - rowFromBottom;
        const land = next;
        if (board[row][col] !== -1) next = board[row][col];
        if (!visited[next]) {
          visited[next] = true;
          queue.push(next);
          added.push(land === next ? `${next}` : `${land}→${next}`);
        }
      }
    }
    trace && trace.push({ moves, level, added });
    moves++;
  }
  return -1;
}

// Reference: build the label → cell table by walking the board, then plain BFS with a distance array.
function refSL(board) {
  const n = board.length, N = n * n, dest = new Array(N + 1).fill(-1);
  let label = 1;
  for (let r = n - 1, leftToRight = true; r >= 0; r--, leftToRight = !leftToRight) {
    for (let k = 0; k < n; k++) dest[label++] = board[r][leftToRight ? k : n - 1 - k];
  }
  const dist = new Array(N + 1).fill(-1);
  dist[1] = 0;
  const q = [1];
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    for (let d = 1; d <= 6 && u + d <= N; d++) {
      const v = dest[u + d] === -1 ? u + d : dest[u + d];
      if (dist[v] === -1) { dist[v] = dist[u] + 1; q.push(v); }
    }
  }
  return dist[N];
}

const EX1 = [[-1, -1, -1, -1, -1, -1], [-1, -1, -1, -1, -1, -1], [-1, -1, -1, -1, -1, -1], [-1, 35, -1, -1, 13, -1], [-1, -1, -1, -1, -1, -1], [-1, 15, -1, -1, -1, -1]];

export function tests() {
  if (snakesAndLadders(EX1) !== 4) return 'example 1 failed';
  if (snakesAndLadders([[-1, -1], [-1, 3]]) !== 1) return 'example 2 failed';
  if (snakesAndLadders([[-1, 4], [-1, 3]]) !== 1) return 'chain example failed (must not follow a second ladder)';
  for (let t = 0; t < 3000; t++) {
    const n = 2 + Math.floor(Math.random() * 5), N = n * n;
    const b = Array.from({ length: n }, () => Array.from({ length: n }, () => (Math.random() < 0.3 ? 1 + Math.floor(Math.random() * N) : -1)));
    b[n - 1][0] = -1; // square 1
    const lastRowFromBottom = n - 1; // square N
    b[0][lastRowFromBottom % 2 === 1 ? 0 : n - 1] = -1;
    const want = refSL(b), got = snakesAndLadders(b);
    if (got !== want) return `random mismatch ${JSON.stringify(b)}: got ${got}, want ${want}`;
  }
  return true;
}

function labels(n) {
  const L = Array.from({ length: n }, () => new Array(n));
  for (let s = 1; s <= n * n; s++) {
    const rfb = Math.floor((s - 1) / n);
    let col = (s - 1) % n;
    if (rfb % 2 === 1) col = n - 1 - col;
    L[n - 1 - rfb][col] = s;
  }
  return L;
}

function dryRun() {
  const n = 6, L = labels(n);
  const hlL = {};
  const shown = L.map((row, r) => row.map((s, q) => {
    const v = EX1[r][q];
    if (v !== -1) { hlL[`${r},${q}`] = v > s ? 'good' : 'bad'; return `${s}→${v}`; }
    return s;
  }));
  hlL['5,0'] = 'focus';
  hlL['0,0'] = 'warn';
  const trace = [];
  const ans = snakesAndLadders(EX1, trace);
  const rows = trace.map((t) => [
    `<b>${t.moves}</b>`,
    A(t.level),
    t.done ? `found ${c('36 == target')} → return <b>${t.moves}</b>` : (t.added.length ? t.added.join(', ') : '—'),
  ]);
  return `
<h4>Step 0: square numbers on the board</h4>
<p>Squares go left→right on the bottom row, then right→left on the next row up, and so on (a "snake" path). Each cell shows its square number; ${c('a→b')} means a ladder (green) or snake (red).</p>
${grid(shown, { hl: hlL, label: 'Example 1 board (6 × 6), square 1 in blue, target 36 in orange' })}
<h4>Square → (row, col), as in the code</h4>
${table(['square', 'rowFromBottom = (s−1)/n', 'col = (s−1)%n', 'odd row? flip', 'row = n−1−rowFromBottom', 'cell value'], [
  ['2', '0', '1', 'no → 1', '5', `${c('board[5][1] = 15')} ladder`],
  ['17', '2', '4', 'no → 4', '3', `${c('board[3][4] = 13')} snake`],
  ['14', '2', '1', 'no → 1', '3', `${c('board[3][1] = 35')} ladder`],
  ['9', '1', '2', 'yes → 3', '4', `${c('board[4][3] = -1')} plain`],
], { compact: true })}
<h4>BFS, one level per dice roll</h4>
${table(['moves', 'queue at this level', 'newly visited (landing→final)'], rows)}
${cap(`Level 1 holds 15 (via the ladder at 2) plus 3–7. Level 2 reaches 13 by the snake at 17. Level 3 reaches 35 by the ladder at 14, and level 4 polls 36.`)}
${flow(['1', '2 → 15', '17 → 13', '14 → 35', '36'])}
<p><b>Output:</b> ${c(String(ans))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 909,
  pattern: ['Graph', 'BFS (shortest path)', 'Matrix'],
  explain: `
<p>An ${c('n × n')} board has squares numbered 1 to ${c('n²')}, starting at the <b>bottom-left</b> and snaking back and forth row by row.</p>
<ul>
<li>Start on square 1. Each move, roll a die: go to any square from ${c('curr+1')} to ${c('curr+6')} (not past ${c('n²')}).</li>
<li>If that square has a snake or ladder (${c('board[r][c] != -1')}), you <b>must</b> jump to ${c('board[r][c]')}. Only one jump per move, even if you land on another ladder.</li>
<li>Return the fewest moves to reach ${c('n²')}, or ${c('-1')} if you can't.</li>
</ul>`,

  intuition: `
<p>Every move costs exactly 1, and from each square there are at most 6 places to go. That is an unweighted graph, and the shortest path in an unweighted graph is <b>BFS</b>.</p>
${flow(['node = square number', 'edges = 6 dice rolls', 'jump snake/ladder', 'BFS level = moves'])}
<p>The only tricky part is turning a square number into ${c('(row, col)')}:</p>
<ul>
<li>${c('rowFromBottom = (s − 1) / n')} and ${c('col = (s − 1) % n')}.</li>
<li>On odd rows (counting from the bottom), the row runs right to left, so ${c('col = n − 1 − col')}.</li>
<li>The array's row 0 is the top, so ${c('row = n − 1 − rowFromBottom')}.</li>
</ul>
${note('key', `Mark the <b>final</b> square (after the snake/ladder) as visited, not the square you rolled to. You never "stand" on a ladder's bottom square, so it is not a state.`)}`,

  approaches: [
    {
      name: 'BFS over square numbers, level by level',
      code: '909',
      algorithm: [
        `${c('target = n * n')}. Put square 1 in the queue and mark it visited. ${c('moves = 0')}.`,
        `While the queue is not empty, take ${c('size = queue.size()')} squares (one BFS level).`,
        `&nbsp;&nbsp;Poll ${c('curr')}. If ${c('curr == target')}, return ${c('moves')}.`,
        `&nbsp;&nbsp;For ${c('dice = 1..6')}: ${c('next = curr + dice')}; stop if it passes ${c('target')}.`,
        `&nbsp;&nbsp;Convert ${c('next')} to ${c('(row, col)')}. If ${c('board[row][col] != -1')}, set ${c('next = board[row][col]')}.`,
        `&nbsp;&nbsp;If ${c('next')} is not visited, mark it and add it to the queue.`,
        `After the level, ${c('moves++')}. If the queue empties, return ${c('-1')}.`,
      ],
      complexity: { time: 'O(n²)', space: 'O(n²)', why: 'There are n² squares. Each is added to the queue at most once and tries 6 rolls.' },
      notes: note('info', `Using ${c('break')} (not ${c('continue')}) when ${c('next > target')} is correct: bigger dice values only go further past the end.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the minimum number of dice rolls from square 1 to square n², where snakes and ladders force jumps.'],
    ['Why BFS', 'Every roll costs one move, so it is a shortest path in an unweighted graph with up to 6 edges per node. BFS explores by number of moves.'],
    ['Coordinate mapping', 'rowFromBottom = (s−1)/n, col = (s−1)%n, flip col on odd rows, then row = n−1−rowFromBottom.'],
    ['Visited', 'I mark the square after applying the snake or ladder, because that is where the player actually ends up.'],
    ['Level counting', 'I process one queue level per iteration and increment moves after it, so the moment I poll n² I return the current move count.'],
    ['Complexity', 'O(n²) time and space.'],
    ['Edge cases', 'Unreachable target (for example, every next square is a snake back) → queue empties → -1. A ladder landing on another ladder is not followed twice.'],
  ],
};
