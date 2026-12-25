import { c, note, flow, table, cap, arr, grid } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function minimumTotal(triangle, trace) {
  const row = triangle.length;
  const dp = new Array(row).fill(0);
  for (let i = 0; i < row; i++) dp[i] = triangle[row - 1][i];
  trace && trace.push({ i: row - 1, dp: dp.slice(), steps: [] });
  for (let i = row - 2; i >= 0; i--) {
    const steps = [];
    for (let cc = 0; cc <= i; cc++) {
      const below = dp[cc], diag = dp[cc + 1];
      dp[cc] = Math.min(dp[cc], dp[cc + 1]) + triangle[i][cc];
      steps.push({ cc, below, diag, v: triangle[i][cc], out: dp[cc] });
    }
    trace && trace.push({ i, dp: dp.slice(), steps });
  }
  return dp[0];
}

// Independent reference: try every top-to-bottom path (2^(n-1) of them).
function brute(t) {
  const n = t.length;
  let best = Infinity;
  for (let m = 0; m < 1 << (n - 1); m++) {
    let col = 0, s = t[0][0];
    for (let r = 1; r < n; r++) { if (m & (1 << (r - 1))) col++; s += t[r][col]; }
    best = Math.min(best, s);
  }
  return best;
}

export function tests() {
  if (minimumTotal([[2], [3, 4], [6, 5, 7], [4, 1, 8, 3]]) !== 11) return 'example 1 failed';
  if (minimumTotal([[-10]]) !== -10) return 'example 2 failed';
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 10);
    const tri = Array.from({ length: n }, (_, r) => Array.from({ length: r + 1 }, () => Math.floor(Math.random() * 41) - 20));
    if (minimumTotal(tri) !== brute(tri)) return `mismatch on ${JSON.stringify(tri)}`;
  }
  return true;
}

// Draw a triangle as a left-aligned grid (row r has r + 1 cells), blanks elsewhere.
function triGrid(t, opts = {}) {
  const n = t.length;
  const rows = t.map((r) => [...r, ...Array(n - r.length).fill(null)]);
  return grid(rows, opts);
}

function dryRun() {
  const t = [[2], [3, 4], [6, 5, 7], [4, 1, 8, 3]];
  const tr = [];
  const out = minimumTotal(t, tr);
  const n = t.length;
  const rows = [];
  for (const st of tr.slice(1)) {
    for (const s of st.steps) {
      rows.push([
        c(`row ${st.i}, c = ${s.cc}`),
        c(String(s.v)),
        `min(${s.below}, ${s.diag}) = ${Math.min(s.below, s.diag)}`,
        `<b>${s.out}</b>`,
      ]);
    }
  }
  const dpStrips = tr.map((st) => {
    const hl = {};
    for (let k = 0; k <= st.i; k++) hl[k] = 'good';
    for (let k = st.i + 1; k < n; k++) hl[k] = 'dim';
    return arr(st.dp, { label: `after row ${st.i}`, hl });
  }).join('');
  return `
<p>Example 1. The rows are drawn left-aligned, so from ${c('(row, c)')} you can go to ${c('(row + 1, c)')} (straight down) or ${c('(row + 1, c + 1)')} (down-right).</p>
${triGrid(t, { hl: { '0,0': 'good', '1,0': 'good', '2,1': 'good', '3,1': 'good' } })}
${cap(`The best path is 2 → 3 → 5 → 1 = 11 (green).`)}
<p>${c('dp')} has one slot per column. It starts as a copy of the last row. Then each row, from the second-last up to the top, overwrites ${c('dp[c]')} with "this cell + the cheaper of the two cells below".</p>
${table(['cell', 'value', 'cheaper below: dp[c], dp[c+1]', 'new dp[c]'], rows)}
${dpStrips}
${cap(`Green = slots that matter for the current row. Grey slots are leftovers from lower rows and are never read again.`)}
${note('info', `Updating ${c('dp[c]')} in place is safe because it goes left to right: ${c('dp[c]')} is overwritten only after it's been read, and ${c('dp[c + 1]')} still holds the row below when it's read.`)}
<p><b>Output:</b> ${c('dp[0]')} = ${c(String(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 120,
  pattern: ['Dynamic Programming', 'Bottom-up 1D'],
  explain: `
<p>A triangle of numbers has 1 number in the top row, 2 in the next, and so on. Start at the top and move down one row at a time. From index ${c('c')} you may step to index ${c('c')} or ${c('c + 1')} in the next row.</p>
<p>Return the <b>smallest possible sum</b> of a top-to-bottom path.</p>
${note('info', `Up to 200 rows. Values can be negative (−10⁴ to 10⁴). Follow-up: use only O(n) extra space, where n is the number of rows.`)}`,

  intuition: `
<p>Going top-down, you'd have to track every place you could be. Going <b>bottom-up</b> is cleaner:</p>
<ul>
<li>From a cell in the last row, the best remaining cost is just its value.</li>
<li>From any other cell, it's the cell's value plus the cheaper of its two children.</li>
</ul>
<p>Work up row by row. When you reach the top, that one cell holds the answer.</p>
${flow(['dp = last row', 'row = n−2 … 0', 'dp[c] = min(dp[c], dp[c+1]) + tri[row][c]', 'answer dp[0]'])}
${note('key', `Bottom-up means no edge cases: every cell above the last row always has exactly two children. Top-down, the first and last cells in each row have only one parent and need special handling.`)}`,

  approaches: [
    {
      name: 'Bottom-up DP with one row of memory',
      code: '120',
      algorithm: [
        `Let ${c('row')} = number of rows. Copy the last row into ${c('dp')} (size ${c('row')}).`,
        `For ${c('i = row − 2')} down to ${c('0')}, for ${c('c = 0 … i')}:`,
        `&nbsp;&nbsp;${c('dp[c] = min(dp[c], dp[c + 1]) + triangle[i][c]')}.`,
        `Return ${c('dp[0]')}.`,
      ],
      complexity: { time: 'O(n²)', space: 'O(n)', why: 'Every cell of the triangle (about n²/2 cells) is visited once. dp has one entry per row, n entries.' },
      notes: note('tip', `This already meets the follow-up: O(n) extra space, where n is the number of rows. A 2D dp table would use O(n²). Modifying the triangle itself would use O(1) extra space, but changing the input is usually frowned upon.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the minimum sum of a path from the top of the triangle to the bottom, moving to index c or c + 1 each row.'],
    ['Why bottom-up', 'Every cell has exactly two children, so the recurrence has no edge cases; and the answer ends up in one cell at the top.'],
    ['Recurrence', 'best(r, c) = triangle[r][c] + min(best(r + 1, c), best(r + 1, c + 1)), with best(last row, c) = its value.'],
    ['Space trick', 'Only the row below is needed, so a single array works. Updating left to right is safe because dp[c+1] is read before it\'s overwritten.'],
    ['Complexity', 'O(n²) time for about n²/2 cells, O(n) space — this answers the follow-up.'],
    ['Why not greedy', 'Picking the smaller child each step can lead into an expensive lower part; you need the full subproblem cost.'],
  ],
};
