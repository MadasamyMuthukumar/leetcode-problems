import { c, grid, arr, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function totalNQueens(n, trace) {
  let count = 0;
  const cols = Array(n).fill(false);
  const diag1 = Array(2 * n).fill(false);
  const diag2 = Array(2 * n).fill(false);
  const pos = []; // trace only: column of the queen in each row
  (function backtrack(row) {
    if (row === n) {
      count++;
      trace && trace.push({ kind: 'count', count, pos: [...pos] });
      return;
    }
    for (let col = 0; col < n; col++) {
      const d1 = row + col;
      const d2 = row - col + n;
      if (cols[col] || diag1[d1] || diag2[d2]) {
        trace && trace.push({ kind: 'blocked', row, col, d1, d2, why: cols[col] ? 'column' : diag1[d1] ? 'diag1' : 'diag2' });
        continue;
      }
      cols[col] = true; diag1[d1] = true; diag2[d2] = true;
      pos.push(col);
      trace && trace.push({ kind: 'place', row, col, d1, d2, cols: [...cols], diag1: [...diag1], diag2: [...diag2] });
      backtrack(row + 1);
      pos.pop();
      cols[col] = false; diag1[d1] = false; diag2[d2] = false;
    }
  })(0);
  return count;
}

export function tests() {
  if (totalNQueens(4) !== 2) return 'example 1';
  if (totalNQueens(1) !== 1) return 'example 2';
  // OEIS A000170 — independent known values
  const known = [1, 0, 0, 2, 10, 4, 40, 92, 352, 724];
  for (let n = 1; n <= 10; n++) if (totalNQueens(n) !== known[n - 1]) return `n=${n}: got ${totalNQueens(n)}`;
  // every counted placement must really be non-attacking
  const tr = [];
  totalNQueens(6, tr);
  for (const s of tr.filter((x) => x.kind === 'count')) {
    const p = s.pos;
    for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++) if (p[a] === p[b] || Math.abs(p[a] - p[b]) === b - a) return 'invalid placement counted';
  }
  // d2 = row - col + n stays inside [1, 2n-1]
  for (let n = 1; n <= 9; n++) for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) { const d2 = r - col + n; if (d2 < 1 || d2 > 2 * n - 1) return 'd2 out of range'; }
  return true;
}

const T = (b) => (b ? 'T' : '·');

function dryRun() {
  const n = 4;
  const tr = [];
  const res = totalNQueens(n, tr);
  const d1g = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, col) => r + col));
  const d2g = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, col) => r - col + n));
  const firstCount = tr.findIndex((s) => s.kind === 'count');
  const rows = tr.slice(0, firstCount + 1).map((s) => {
    const ind = '&nbsp;&nbsp;'.repeat((s.row ?? n) * 2);
    if (s.kind === 'blocked') return [`${ind}(${s.row},${s.col})`, `d1=${s.d1}, d2=${s.d2}`, `<span style="opacity:.75">blocked by ${s.why}</span>`];
    if (s.kind === 'place') return [`${ind}<b>(${s.row},${s.col})</b>`, `d1=${s.d1}, d2=${s.d2}`, `free → mark all three, go to row ${s.row + 1}`];
    return [`${ind}<b>row 4</b>`, '—', `<b>row == n → count = ${s.count}</b>`];
  });
  const lastPlace = tr.slice(0, firstCount).filter((s) => s.kind === 'place').pop();
  const sol = tr[firstCount].pos;
  const solBoard = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, col) => (sol[r] === col ? 'Q' : '.')));
  const solHl = {};
  sol.forEach((col, r) => (solHl[`${r},${col}`] = 'good'));
  return `
<p>How the two diagonal indexes number the cells for ${c('n = 4')}:</p>
<div style="display:flex;gap:24px;flex-wrap:wrap">
${grid(d1g, { label: 'd1 = row + col  (↙ diagonals)' })}
${grid(d2g, { label: 'd2 = row − col + n  (↘ diagonals)' })}
</div>
${cap('Cells on the same diagonal share the same number. So "is this diagonal taken?" is a single array lookup.')}
<h4>Search until the first solution</h4>
${table(['cell (row,col)', 'indexes', 'result'], rows, { compact: true })}
<h4>Arrays at the moment of the first count</h4>
${arr(lastPlace.cols.map(T), { label: 'cols' })}
${arr(lastPlace.diag1.map(T), { label: 'diag1' })}
${arr(lastPlace.diag2.map(T), { label: 'diag2' })}
${grid(solBoard, { hl: solHl, label: 'the board those flags describe' })}
${cap(`${c('T')} = taken. Four columns, four ↙ diagonals and four ↘ diagonals are used, one per queen.`)}
<p>The search then undoes everything and keeps going. It finds one more board (the mirror image).</p>
<p><b>Output:</b> ${c(res)}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 52,
  pattern: ['Backtracking', 'Bookkeeping arrays'],
  explain: `
<p>Same puzzle as 51 (N-Queens): place ${c('n')} queens on an ${c('n × n')} board so no two attack each other. This time, return only <b>how many</b> valid boards exist.</p>
${table(['n', '1', '2', '3', '4', '5', '6', '7', '8', '9'], [['answer', '1', '0', '0', '2', '10', '4', '40', '92', '352']], { compact: true })}`,

  intuition: `
<p>Still one queen per row, placed row by row. The change is how we check if a cell is safe. Instead of scanning the board, we remember what is taken:</p>
${table(['line type', 'cells on it share', 'array'], [
  ['column', c('col'), c('cols[col]')],
  ['↙ anti-diagonal', c('row + col') + ' (0 … 2n−2)', c('diag1[row + col]')],
  ['↘ main diagonal', c('row − col') + ' (−(n−1) … n−1)', c('diag2[row − col + n]')],
], { compact: true })}
${flow(['check 3 flags', 'all free? set them', 'recurse to next row', 'clear the 3 flags'])}
${note('key', `${c('row − col')} can be negative, so we add ${c('n')} to shift it into a valid index. Each check is then O(1) instead of O(n).`)}`,

  approaches: [
    {
      name: 'Backtracking with column and diagonal flags',
      code: '52',
      algorithm: [
        `Make ${c('cols[n]')}, ${c('diag1[2n]')}, ${c('diag2[2n]')} (all false) and call ${c('backtrack(n, 0, …)')}.`,
        `If ${c('row == n')}, all queens are placed: ${c('count++')} and return.`,
        `For each ${c('col')}: compute ${c('d1 = row + col')} and ${c('d2 = row - col + n')}.`,
        `If ${c('cols[col]')}, ${c('diag1[d1]')} or ${c('diag2[d2]')} is true, skip this column.`,
        `Otherwise set all three to true, recurse to ${c('row + 1')}, then set them back to false.`,
      ],
      complexity: { time: 'O(n!)', space: 'O(n)', why: 'The search tree is the same as 51 (row r has at most n − r options), but each safety check is now O(1). The three arrays have about 4n booleans and the recursion is n deep.' },
      notes: note('info', `Index ranges: ${c('d1')} goes from 0 to 2n−2 and ${c('d2 = row − col + n')} goes from 1 to 2n−1. Both fit in arrays of size ${c('2n')}, so nothing overflows. (Index 0 of ${c('diag2')} is simply never used. ${c('+ n - 1')} with size ${c('2n - 1')} is the tight version.)`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Count the ways to place n non-attacking queens on an n×n board.'],
    ['Reuse N-Queens', 'Same row-by-row backtracking as problem 51, but we only count the solutions and never build boards.'],
    ['Fast safety check', 'Cells on one anti-diagonal share row + col, cells on one main diagonal share row − col. Keep a boolean array for columns and for each diagonal type.'],
    ['Negative index', 'row − col can be negative, so shift it by n. Both diagonal arrays have size 2n.'],
    ['Backtracking', 'Mark the three flags, recurse, then unmark them.'],
    ['Complexity', 'O(n!) time with O(1) checks, O(n) space.'],
    ['Faster variant', 'Bitmasks: store the three sets as ints and get all free columns with ~(cols | d1 | d2) & ((1 << n) − 1).'],
  ],
};
