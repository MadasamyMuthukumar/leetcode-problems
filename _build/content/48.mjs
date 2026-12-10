import { c, grid, note, flow, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace snapshots) ----
function solve(matrix, trace) {
  const n = matrix.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const temp = matrix[i][j];
      matrix[i][j] = matrix[j][i];
      matrix[j][i] = temp;
      trace && trace.swaps.push([i, j]);
    }
  }
  trace && (trace.transposed = matrix.map((r) => [...r]));
  for (let i = 0; i < n; i++) {
    let left = 0;
    let right = n - 1;
    while (left < right) {
      const temp = matrix[i][left];
      matrix[i][left] = matrix[i][right];
      matrix[i][right] = temp;
      left++;
      right--;
    }
  }
}

// Brute force: new[j][n-1-i] = old[i][j]
function brute(m) {
  const n = m.length;
  const out = Array.from({ length: n }, () => new Array(n));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out[j][n - 1 - i] = m[i][j];
  return out;
}

export function tests() {
  const ex = [
    [[[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[7, 4, 1], [8, 5, 2], [9, 6, 3]]],
    [[[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]], [[15, 13, 2, 5], [14, 3, 4, 1], [12, 6, 8, 9], [16, 7, 10, 11]]],
  ];
  for (const [m, out] of ex) {
    const x = m.map((r) => [...r]);
    solve(x);
    if (JSON.stringify(x) !== JSON.stringify(out)) return `example failed ${JSON.stringify(m)}`;
  }
  for (let t = 0; t < 2000; t++) {
    const n = 1 + Math.floor(Math.random() * 6);
    const m = Array.from({ length: n }, () => Array.from({ length: n }, () => Math.floor(Math.random() * 2001) - 1000));
    const x = m.map((r) => [...r]);
    solve(x);
    if (JSON.stringify(x) !== JSON.stringify(brute(m))) return `random failed ${JSON.stringify(m)}`;
  }
  return true;
}

const diagHl = (n, cls) => {
  const h = {};
  for (let i = 0; i < n; i++) h[`${i},${i}`] = 'dim';
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) h[`${i},${j}`] = cls;
  return h;
};

function dryRun() {
  const m = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  const x = m.map((r) => [...r]);
  const tr = { swaps: [] };
  solve(x, tr);
  const swapList = tr.swaps.map(([i, j]) => `${c(`[${i}][${j}] ↔ [${j}][${i}]`)} (${m[i][j]} ↔ ${m[j][i]})`).join(', ');
  const T = tr.transposed;
  return `
<p>Input: ${c('[[1,2,3],[4,5,6],[7,8,9]]')}. Expected: ${c('[[7,4,1],[8,5,2],[9,6,3]]')}.</p>
${grid(m, { hl: diagHl(3, 'focus'), label: 'start' })}
${cap('Blue cells are above the diagonal. Each one swaps with its mirror below the diagonal. Grey diagonal cells stay put.')}
<p><b>Step 1 – transpose.</b> The loop ${c('j = i + 1')} visits only cells above the diagonal, so each pair is swapped once: ${swapList}.</p>
${grid(T, { hl: { '0,1': 'warn', '1,0': 'warn', '0,2': 'warn', '2,0': 'warn', '1,2': 'warn', '2,1': 'warn' }, label: 'after transpose' })}
${cap('Rows became columns: row 0 is now 1, 4, 7.')}
<p><b>Step 2 – reverse each row</b> with ${c('left')} / ${c('right')} pointers. Row 0: swap ${c('1')} and ${c('7')}, middle ${c('4')} stays. Same for the other rows.</p>
${grid(x, { hl: { '0,0': 'good', '0,1': 'good', '0,2': 'good', '1,0': 'good', '1,1': 'good', '1,2': 'good', '2,0': 'good', '2,1': 'good', '2,2': 'good' }, label: 'after reversing rows' })}
<p><b>Output:</b> ${c(JSON.stringify(x))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 48,
  pattern: ['Matrix', 'In-place'],
  explain: `
<p>You get an ${c('n × n')} square matrix (an image). Turn it <b>90° clockwise</b>.</p>
<ul>
<li>You must change the matrix <b>in place</b>. Do not create a second matrix.</li>
<li>After the turn, the first <b>row</b> becomes the last <b>column</b>, the second row becomes the second-to-last column, and so on.</li>
</ul>
${grid([[1, 2, 3], [4, 5, 6], [7, 8, 9]], { idx: false, label: 'before', hl: { '0,0': 'focus', '0,1': 'focus', '0,2': 'focus' } })}
${grid([[7, 4, 1], [8, 5, 2], [9, 6, 3]], { idx: false, label: 'after', hl: { '0,2': 'focus', '1,2': 'focus', '2,2': 'focus' } })}
${cap('The top row 1, 2, 3 becomes the right column.')}`,

  intuition: `
<p>Rotating by 90° clockwise is the same as doing two simple moves, one after another:</p>
${flow(['Transpose (swap across the main diagonal)', 'Reverse every row'])}
<ul>
<li><b>Transpose:</b> swap ${c('matrix[i][j]')} with ${c('matrix[j][i]')}. Rows turn into columns.</li>
<li><b>Reverse each row:</b> flip left ↔ right. This turns the transposed matrix into the clockwise rotation.</li>
</ul>
${grid([[1, 2, 3], [4, 5, 6], [7, 8, 9]], { idx: false, label: 'start' })}
${grid([[1, 4, 7], [2, 5, 8], [3, 6, 9]], { idx: false, label: 'transpose' })}
${grid([[7, 4, 1], [8, 5, 2], [9, 6, 3]], { idx: false, label: 'reverse rows', hl: { '0,0': 'good', '1,0': 'good', '2,0': 'good', '0,2': 'good', '1,2': 'good', '2,2': 'good' } })}
${note('key', `In the transpose, ${c('j')} starts at ${c('i + 1')}. If it started at ${c('0')}, every pair would be swapped twice and the matrix would end up unchanged.`)}
${note('tip', `For a <b>counter-clockwise</b> turn, transpose and then reverse each <b>column</b> instead (or reverse rows first, then transpose).`)}`,

  approaches: [
    {
      name: 'Transpose, then reverse each row',
      code: '48',
      algorithm: [
        `Let ${c('n = matrix.length')}.`,
        `<b>Transpose:</b> for each ${c('i')} and each ${c('j')} from ${c('i + 1')} to ${c('n − 1')}, swap ${c('matrix[i][j]')} and ${c('matrix[j][i]')}.`,
        `<b>Reverse rows:</b> for each row ${c('i')}, set ${c('left = 0')}, ${c('right = n − 1')}. While ${c('left < right')}, swap ${c('matrix[i][left]')} and ${c('matrix[i][right]')}, then ${c('left++')}, ${c('right--')}.`,
      ],
      complexity: { time: 'O(n²)', space: 'O(1)', why: 'Each cell is swapped a constant number of times (once in the transpose, once in the row reversal). Only a temp variable is used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Rotate an n×n matrix 90° clockwise, in place, without a second matrix.'],
    ['Key observation', 'Cell (i, j) moves to (j, n−1−i). That is a transpose, (i, j) → (j, i), followed by a horizontal flip, (j, i) → (j, n−1−i).'],
    ['The approach', 'First transpose by swapping matrix[i][j] with matrix[j][i] for j > i. Then reverse each row with two pointers.'],
    ['A common bug', 'Starting the inner transpose loop at j = 0 swaps each pair twice and undoes the work. It must start at i + 1.'],
    ['Complexity', 'O(n²) time since every cell is touched a constant number of times. O(1) extra space.'],
    ['Alternative', 'Rotate four cells at a time, layer by layer from the outside in. Same complexity, but the index math is easier to get wrong.'],
  ],
};
