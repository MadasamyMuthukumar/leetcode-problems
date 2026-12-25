import { c, grid, note, flow, table, cap, A, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function searchMatrix(matrix, target, trace) {
  const rows = matrix.length, cols = matrix[0].length;
  let left = 0, right = rows * cols - 1;
  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    const row = Math.floor(mid / cols), col = mid % cols;
    const value = matrix[row][col];
    trace && trace.push({ left, right, mid, row, col, value });
    if (value === target) return true;
    else if (value < target) left = mid + 1;
    else right = mid - 1;
  }
  trace && trace.push({ left, right, done: true });
  return false;
}

export function tests() {
  const m = [[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]];
  if (searchMatrix(m, 3) !== true) return 'example 1 failed';
  if (searchMatrix(m, 13) !== false) return 'example 2 failed';
  for (let t = 0; t < 3000; t++) {
    const R = 1 + Math.floor(Math.random() * 6), C = 1 + Math.floor(Math.random() * 6);
    const vals = []; let v = Math.floor(Math.random() * 5) - 20;
    for (let i = 0; i < R * C; i++) { v += 1 + Math.floor(Math.random() * 3); vals.push(v); }
    const mat = Array.from({ length: R }, (_, r) => vals.slice(r * C, r * C + C));
    for (let q = 0; q < 5; q++) {
      const target = vals[0] - 2 + Math.floor(Math.random() * (vals[vals.length - 1] - vals[0] + 5));
      if (searchMatrix(mat, target) !== vals.includes(target)) return `mismatch target=${target} on ${JSON.stringify(mat)}`;
    }
  }
  return true;
}

function dryRun() {
  const m = [[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]];
  const cols = 4;
  const run = (target) => {
    const tr = [];
    const out = searchMatrix(m, target, tr);
    const rows = tr.map((s) => {
      if (s.done) return [c(`left=${s.left}, right=${s.right}`), '—', '—', 'left &gt; right → not found', ''];
      const hl = {};
      for (let x = 0; x < 12; x++) { const k = `${Math.floor(x / cols)},${x % cols}`; if (x < s.left || x > s.right) hl[k] = 'dim'; }
      hl[`${s.row},${s.col}`] = s.value === target ? 'good' : 'focus';
      return [
        c(`[${s.left}, ${s.right}]`),
        c(`mid=${s.mid}`),
        `${c(`${s.mid} / 4 = ${s.row}`)}, ${c(`${s.mid} % 4 = ${s.col}`)} → <b>${s.value}</b>`,
        s.value === target ? 'equal → <b>return true</b>' : s.value < target ? `${s.value} &lt; ${target} → ${c(`left = ${s.mid + 1}`)}` : `${s.value} &gt; ${target} → ${c(`right = ${s.mid - 1}`)}`,
        grid(m, { hl, idx: false }),
      ];
    });
    return { rows, out };
  };
  const a = run(3), b = run(13);
  return `
<p>Read the matrix row by row and it's one sorted list of 12 numbers. Index ${c('mid')} in that list is cell ${c('(mid / cols, mid % cols)')}.</p>
${arr([1, 3, 5, 7, 10, 11, 16, 20, 23, 30, 34, 60], { label: 'flat' })}
<h4>Example 1: target = 3</h4>
${table(['range', 'mid', 'cell', 'decision', 'matrix'], a.rows)}
<p>Output: ${c(String(a.out))}. ✔</p>
<h4>Example 2: target = 13</h4>
${table(['range', 'mid', 'cell', 'decision', 'matrix'], b.rows)}
<p>Output: ${c(String(b.out))}. ✔ 13 would sit between 11 and 16, but it isn't there.</p>`;
}

export default {
  id: 74,
  pattern: ['Binary Search', 'Matrix'],
  explain: `
<p>You get an ${c('m × n')} matrix where:</p>
<ul>
<li>each row is sorted in increasing order, and</li>
<li>the first number of each row is greater than the last number of the row before it.</li>
</ul>
<p>Return ${c('true')} if ${c('target')} is in the matrix. It must run in <b>O(log(m × n))</b> time.</p>
${grid([[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]], { hl: { '0,1': 'good' } })}
${cap('Example 1: target 3 is found at row 0, column 1.')}`,

  intuition: `
<p>The two rules together mean: reading row by row gives <b>one fully sorted list</b>. So binary search over indices ${c('0 … m·n − 1')} as if the matrix were flat. No need to build the list.</p>
${table(['flat index', 'row = idx / cols', 'col = idx % cols', 'value'], [
  ['0', '0', '0', '1'], ['5', '1', '1', '11'], ['6', '1', '2', '16'], ['11', '2', '3', '60'],
], { compact: true })}
${flow(['left = 0, right = m·n − 1', 'mid → (mid / cols, mid % cols)', 'compare with target', 'move left or right'])}
${note('key', `This is plain binary search; only the "read element at index mid" step changes. It's O(log(m·n)) = O(log m + log n).`)}`,

  approaches: [
    {
      name: 'Binary search on a virtual flattened array',
      code: '74',
      algorithm: [
        `${c('left = 0')}, ${c('right = rows * cols - 1')}.`,
        `While ${c('left <= right')}: ${c('mid = left + (right - left) / 2')}.`,
        `&nbsp;&nbsp;Convert: ${c('row = mid / cols')}, ${c('col = mid % cols')}, ${c('value = matrix[row][col]')}.`,
        `&nbsp;&nbsp;Equal → return ${c('true')}. Smaller → ${c('left = mid + 1')}. Bigger → ${c('right = mid - 1')}.`,
        `Return ${c('false')}.`,
      ],
      complexity: { time: 'O(log(m·n))', space: 'O(1)', why: 'Standard binary search over m·n positions; the index conversion is O(1).' },
      notes: note('info', `Divide by ${c('cols')}, not ${c('rows')}: each row holds ${c('cols')} numbers, so ${c('mid / cols')} counts full rows before ${c('mid')}. With m, n ≤ 100, ${c('rows * cols')} is at most 10<sup>4</sup>, so there's no overflow. Another valid approach is two binary searches: first find the row, then search inside it. Same complexity.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Search a matrix whose rows are sorted and each row starts after the previous row ends; must be O(log(m·n)).'],
    ['Key observation', 'Row-major order is one sorted list of m·n values.'],
    ['Index mapping', 'Flat index i is matrix[i / cols][i % cols], so I can binary search without copying.'],
    ['Loop', 'Standard left <= right binary search: equal returns true, smaller moves left up, bigger moves right down.'],
    ['Complexity', 'O(log(m·n)) time, O(1) space.'],
    ['Alternative', 'Binary search the first column to pick the row, then binary search that row. Same complexity.'],
    ['Contrast', 'For LeetCode 240 (rows and columns sorted, but rows overlap), this trick fails; start from the top-right corner and walk instead.'],
  ],
};
