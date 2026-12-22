import { c, grid, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function solveNQueens(n, trace) {
  const result = [];
  const board = Array.from({ length: n }, () => Array(n).fill('.'));
  function isSafe(row, col) {
    for (let i = 0; i < row; i++) if (board[i][col] === 'Q') return false;
    let i = row - 1, j = col - 1;
    while (i >= 0 && j >= 0) { if (board[i][j] === 'Q') return false; i--; j--; }
    i = row - 1; j = col + 1;
    while (i >= 0 && j < n) { if (board[i][j] === 'Q') return false; i--; j++; }
    return true;
  }
  (function backtrack(row) {
    if (row === n) {
      result.push(board.map((r) => r.join('')));
      trace && trace.push({ kind: 'save', board: board.map((r) => [...r]) });
      return;
    }
    let placed = false;
    for (let col = 0; col < n; col++) {
      if (isSafe(row, col)) {
        placed = true;
        board[row][col] = 'Q';
        trace && trace.push({ kind: 'place', row, col, board: board.map((r) => [...r]) });
        backtrack(row + 1);
        board[row][col] = '.';
        trace && trace.push({ kind: 'remove', row, col });
      }
    }
    if (!placed && trace) trace.push({ kind: 'dead', row, board: board.map((r) => [...r]) });
  })(0);
  return result;
}

// Independent reference: permutations of columns, check diagonals
function ref(n) {
  const out = [];
  const perm = [];
  const used = Array(n).fill(false);
  (function go() {
    if (perm.length === n) {
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (Math.abs(perm[a] - perm[b]) === b - a) return;
      out.push(perm.map((col) => '.'.repeat(col) + 'Q' + '.'.repeat(n - col - 1)));
      return;
    }
    for (let col = 0; col < n; col++) if (!used[col]) { used[col] = true; perm.push(col); go(); perm.pop(); used[col] = false; }
  })();
  return out;
}

export function tests() {
  const norm = (r) => JSON.stringify(r.map((b) => b.join('|')).sort());
  if (norm(solveNQueens(4)) !== norm([['.Q..', '...Q', 'Q...', '..Q.'], ['..Q.', 'Q...', '...Q', '.Q..']])) return 'example 1';
  if (norm(solveNQueens(1)) !== norm([['Q']])) return 'example 2';
  const counts = [1, 0, 0, 2, 10, 4, 40, 92, 352];
  for (let n = 1; n <= 9; n++) {
    const a = solveNQueens(n);
    if (a.length !== counts[n - 1]) return `count n=${n}: ${a.length}`;
    if (n <= 7 && norm(a) !== norm(ref(n))) return `boards differ n=${n}`;
  }
  return true;
}

const hlQ = (b, extra = {}) => {
  const hl = { ...extra };
  b.forEach((r, i) => r.forEach((v, j) => { if (v === 'Q') hl[`${i},${j}`] = 'good'; }));
  return hl;
};
// cells attacked by queens in rows above `row`
function attacked(b, row) {
  const n = b.length, hl = {};
  for (let col = 0; col < n; col++) {
    for (let i = 0; i < row; i++) {
      const q = b[i].indexOf('Q');
      if (q === col || Math.abs(q - col) === row - i) hl[`${row},${col}`] = 'bad';
    }
  }
  return hl;
}

function dryRun() {
  const tr = [];
  const res = solveNQueens(4, tr);
  const rows = tr.filter((s) => s.kind !== 'save').map((s) => {
    const ind = '&nbsp;&nbsp;'.repeat((s.row || 0) * 2);
    if (s.kind === 'place') return [`${ind}place`, `row ${s.row}, col ${s.col}`, `safe → recurse to row ${s.row + 1}`];
    if (s.kind === 'remove') return [`${ind}remove`, `row ${s.row}, col ${s.col}`, 'back up, try the next column'];
    return [`${ind}<b>dead end</b>`, `row ${s.row}`, 'no safe column → return'];
  });
  const saves = tr.filter((s) => s.kind === 'save');
  const upto = tr.slice(0, tr.findIndex((s) => s.kind === 'save')).filter((s) => s.kind !== 'save').length;
  const dead1 = tr.find((s) => s.kind === 'dead');
  return `
<p>Input ${c('n = 4')}. We fill one row at a time, top to bottom. ${c('isSafe')} only looks <b>up</b> (column, upper-left, upper-right), because rows below are still empty.</p>
<h4>First dead end</h4>
${grid(dead1.board, { hl: hlQ(dead1.board, attacked(dead1.board, dead1.row)), label: `queens at (0,0) and (1,2): every cell in row ${dead1.row} is attacked` })}
${cap('Green = queen. Red = attacked by a queen above (same column or diagonal). No free cell → backtrack.')}
<h4>Every place / remove step</h4>
${table(['action', 'cell', 'why'], rows.slice(0, upto), { compact: true })}
${cap(`The first ${upto} of ${rows.length} steps: everything up to the first full solution (the row-3 queen completes it). The search then continues and finds the mirror solution.`)}
<h4>The two solutions</h4>
<div style="display:flex;gap:24px;flex-wrap:wrap">${saves.map((s, k) => grid(s.board, { hl: hlQ(s.board), label: `solution ${k + 1}` })).join('')}</div>
<p><b>Output:</b> ${c(JSON.stringify(res))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 51,
  pattern: ['Backtracking', 'Constraint search'],
  explain: `
<p>Place ${c('n')} queens on an ${c('n × n')} board so that <b>no two attack each other</b>. A queen attacks along its row, column and both diagonals.</p>
<ul>
<li>Return <b>every</b> valid board, drawn as strings: ${c("'Q'")} for a queen, ${c("'.'")} for empty.</li>
<li>${c('n')} is at most 9.</li>
</ul>
${note('info', `Since there are ${c('n')} queens and ${c('n')} rows, and two queens can't share a row, every row has <b>exactly one</b> queen. That's why we can go row by row.`)}`,

  intuition: `
<p>Try to put a queen in row 0, then row 1, and so on. If a row has no safe cell, the choice above was wrong: undo it and try the next column there.</p>
${flow(['row r: try each column', 'safe? place Q', 'solve row r + 1', 'remove Q (undo)'])}
${table(['check', 'how (only rows above)'], [
  ['same column', `${c('board[i][col]')} for ${c('i < row')}`],
  ['upper-left diagonal', `step ${c('i--, j--')}`],
  ['upper-right diagonal', `step ${c('i--, j++')}`],
], { compact: true })}
${note('key', `We never need to check the same row (one queen per row) or the rows below (still empty).`)}`,

  approaches: [
    {
      name: 'Row-by-row backtracking with a board scan',
      code: '51',
      algorithm: [
        `Make an ${c('n × n')} ${c('char')} board filled with ${c("'.'")} and call ${c('backtrack(board, 0)')}.`,
        `If ${c('row == n')}, every row has a queen: turn each row into a ${c('String')}, add the board to the result.`,
        `Otherwise, for each ${c('col')}: if ${c('isSafe(board, row, col)')}, put ${c("'Q'")}, call ${c('backtrack(row + 1)')}, then put ${c("'.'")} back.`,
        `${c('isSafe')} scans the column above, the upper-left diagonal and the upper-right diagonal for a ${c("'Q'")}.`,
      ],
      complexity: { time: 'O(n! · n)', space: 'O(n²)', why: 'Row r has at most n − r free columns, so the search visits about n! placements, and each isSafe check costs O(n). The board is n², the recursion depth is n.' },
      notes: note('tip', `${c('isSafe')} costs O(n) per check. Problem 52 shows the faster way: keep three boolean arrays (columns and two diagonal kinds), so each check is O(1).`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Place n non-attacking queens on an n×n board and return every valid board.'],
    ['Key observation', 'There must be exactly one queen in each row, so we choose a column for row 0, then row 1, and so on.'],
    ['Backtracking', 'Place a queen if it is safe, recurse to the next row, then remove it and try the next column.'],
    ['Safety check', 'Only look upward: the same column and the two upper diagonals. Rows below are still empty.'],
    ['Complexity', 'About O(n!) placements with an O(n) check each; O(n²) space for the board.'],
    ['Optimization', 'Track used columns and diagonals in boolean arrays (r + c and r − c identify the diagonals) for O(1) checks.'],
  ],
};
