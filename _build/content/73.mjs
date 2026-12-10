import { c, grid, note, flow, cap, table } from '../helpers.mjs';

// ---- Faithful JS port of 73a (HashSet of zero rows / cols) ----
function solveA(matrix, trace) {
  const rows = new Set();
  const cols = new Set();
  for (let i = 0; i < matrix.length; i++) {
    for (let j = 0; j < matrix[0].length; j++) {
      if (matrix[i][j] === 0) {
        rows.add(i);
        cols.add(j);
      }
    }
  }
  trace && (trace.rows = [...rows], trace.cols = [...cols]);
  for (let i = 0; i < matrix.length; i++) {
    for (let j = 0; j < matrix[0].length; j++) {
      if (rows.has(i) || cols.has(j)) matrix[i][j] = 0;
    }
  }
}

// ---- Faithful JS port of 73b (first row / first column as markers) ----
function solveB(matrix, trace) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  let firstRowZero = false;
  let firstColZero = false;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (matrix[i][j] === 0) {
        if (i === 0) firstRowZero = true;
        if (j === 0) firstColZero = true;
        matrix[0][j] = 0;
        matrix[i][0] = 0;
        trace && trace.zeros.push([i, j]);
      }
    }
  }
  trace && (trace.marked = matrix.map((r) => [...r]), trace.firstRowZero = firstRowZero, trace.firstColZero = firstColZero);
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      if (matrix[0][j] === 0 || matrix[i][0] === 0) matrix[i][j] = 0;
    }
  }
  trace && (trace.inner = matrix.map((r) => [...r]));
  if (firstRowZero) for (let i = 0; i < cols; i++) matrix[0][i] = 0;
  if (firstColZero) for (let i = 0; i < rows; i++) matrix[i][0] = 0;
}

function brute(m) {
  const R = new Set(), C = new Set();
  m.forEach((r, i) => r.forEach((v, j) => { if (v === 0) { R.add(i); C.add(j); } }));
  return m.map((r, i) => r.map((v, j) => (R.has(i) || C.has(j) ? 0 : v)));
}

export function tests() {
  const ex = [
    [[[1, 1, 1], [1, 0, 1], [1, 1, 1]], [[1, 0, 1], [0, 0, 0], [1, 0, 1]]],
    [[[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]], [[0, 0, 0, 0], [0, 4, 5, 0], [0, 3, 1, 0]]],
  ];
  for (const [m, out] of ex) {
    for (const [f, name] of [[solveA, '73a'], [solveB, '73b']]) {
      const x = m.map((r) => [...r]);
      f(x);
      if (JSON.stringify(x) !== JSON.stringify(out)) return `${name} example failed ${JSON.stringify(m)}`;
    }
  }
  for (let t = 0; t < 4000; t++) {
    const R = 1 + Math.floor(Math.random() * 5), C = 1 + Math.floor(Math.random() * 5);
    const m = Array.from({ length: R }, () => Array.from({ length: C }, () => (Math.random() < 0.2 ? 0 : 1 + Math.floor(Math.random() * 5) - (Math.random() < 0.3 ? 4 : 0))));
    const want = JSON.stringify(brute(m));
    for (const [f, name] of [[solveA, '73a'], [solveB, '73b']]) {
      const x = m.map((r) => [...r]);
      f(x);
      if (JSON.stringify(x) !== want) return `${name} random failed ${JSON.stringify(m)}`;
    }
  }
  return true;
}

const zeroHl = (m, cls) => {
  const h = {};
  m.forEach((r, i) => r.forEach((v, j) => { if (v === 0) h[`${i},${j}`] = cls; }));
  return h;
};

function dryRun() {
  const m = [[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]];
  // Approach A
  const xa = m.map((r) => [...r]);
  const ta = {};
  solveA(xa, ta);
  // Approach B
  const xb = m.map((r) => [...r]);
  const tb = { zeros: [] };
  solveB(xb, tb);
  const markHl = {};
  for (let j = 0; j < 4; j++) markHl[`0,${j}`] = 'warn';
  for (let i = 0; i < 3; i++) markHl[`${i},0`] = 'warn';
  const innerHl = {};
  for (let i = 1; i < 3; i++) for (let j = 1; j < 4; j++) if (tb.inner[i][j] === 0) innerHl[`${i},${j}`] = 'bad';
  return `
<p>Input: ${c('[[0,1,2,0],[3,4,5,2],[1,3,1,5]]')}. Expected: ${c('[[0,0,0,0],[0,4,5,0],[0,3,1,0]]')}.</p>
${grid(m, { hl: zeroHl(m, 'bad'), label: 'input' })}
<h4>Approach A: remember rows and columns in sets</h4>
<p><b>Pass 1.</b> Zeros are at ${c('(0,0)')} and ${c('(0,3)')}. So ${c('rows = {' + ta.rows.join(', ') + '}')} and ${c('cols = {' + ta.cols.join(', ') + '}')}.</p>
<p><b>Pass 2.</b> A cell becomes 0 if its row is in ${c('rows')} <b>or</b> its column is in ${c('cols')}. Row 0, column 0 and column 3 are wiped.</p>
${grid(xa, { hl: zeroHl(xa, 'bad'), label: 'result A' })}

<h4>Approach B: use row 0 and column 0 as the "sets"</h4>
<p><b>Pass 1 – scan and mark.</b> For each zero at ${c('(i, j)')}, write a 0 into ${c('matrix[0][j]')} (top of its column) and ${c('matrix[i][0]')} (start of its row).</p>
${table(['zero at', 'i == 0?', 'j == 0?', 'marks written'], tb.zeros.map(([i, j]) => [c(`(${i},${j})`), i === 0 ? 'yes → firstRowZero = true' : 'no', j === 0 ? 'yes → firstColZero = true' : 'no', `${c(`matrix[0][${j}] = 0`)}, ${c(`matrix[${i}][0] = 0`)}`]))}
${grid(tb.marked, { hl: markHl, label: 'after pass 1' })}
${cap(`Orange = the marker row and marker column. ${c('firstRowZero = ' + tb.firstRowZero)}, ${c('firstColZero = ' + tb.firstColZero)}.`)}
<p><b>Pass 2 – fill the inner part</b> (rows 1.., columns 1..). A cell becomes 0 if the top of its column or the start of its row is 0. Here columns 0 and 3 are marked.</p>
${grid(tb.inner, { hl: innerHl, label: 'after pass 2' })}
<p><b>Pass 3 – fix the markers themselves.</b> ${c('firstRowZero')} is true → zero the whole first row. ${c('firstColZero')} is true → zero the whole first column.</p>
${grid(xb, { hl: zeroHl(xb, 'bad'), label: 'result B' })}
<p>Both approaches return ${c(JSON.stringify(xb))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 73,
  pattern: ['Matrix', 'Hash Set', 'In-place'],
  explain: `
<p>You get an ${c('m × n')} matrix of integers. If a cell is ${c('0')}, set its <b>whole row</b> and its <b>whole column</b> to ${c('0')}.</p>
<ul>
<li>Change the matrix <b>in place</b>. Nothing is returned.</li>
<li>Only the zeros from the <b>original</b> matrix count. A cell that became 0 because of this process must not spread zeros further.</li>
<li>Follow-up: can you do it with <b>O(1)</b> extra space?</li>
</ul>
${grid([[1, 1, 1], [1, 0, 1], [1, 1, 1]], { idx: false, label: 'before', hl: { '1,1': 'bad' } })}
${grid([[1, 0, 1], [0, 0, 0], [1, 0, 1]], { idx: false, label: 'after', hl: { '0,1': 'bad', '1,0': 'bad', '1,1': 'bad', '1,2': 'bad', '2,1': 'bad' } })}`,

  intuition: `
<p>The danger: if you set zeros <b>while</b> you scan, later cells see those new zeros and wipe even more rows and columns. So first <b>record</b> where the zeros are, then <b>apply</b>.</p>
${flow(['Pass 1: find zero rows and columns', 'Pass 2: set cells in those rows / columns to 0'])}
<p><b>Idea A:</b> store the zero rows and zero columns in two HashSets. Simple and clear. Extra space O(m + n).</p>
<p><b>Idea B (O(1) space):</b> the first row and the first column are already "free storage". Write a 0 at ${c('matrix[0][j]')} to say "column j must be zeroed", and at ${c('matrix[i][0]')} to say "row i must be zeroed".</p>
${grid([[1, 1, 1], [1, 0, 1], [1, 1, 1]], { idx: true, label: 'zero at (1,1)', hl: { '1,1': 'bad', '0,1': 'warn', '1,0': 'warn' } })}
${cap('The zero at (1,1) writes markers into (0,1) and (1,0) (orange).')}
${note('warn', `The first row and first column are both storage <b>and</b> real data. So we remember separately (${c('firstRowZero')}, ${c('firstColZero')}) whether they had a real zero, and we zero them <b>last</b>. Otherwise the markers would wipe the whole matrix.`)}
${note('info', `Your 73b sets ${c('firstRowZero')} / ${c('firstColZero')} inside the main scan (when ${c('i == 0')} or ${c('j == 0')}), so the two commented-out pre-scans are not needed. This is safe: a marker is only ever written to a cell the scan has <b>already passed</b> (row 0 is finished before row 1 starts, and ${c('matrix[i][0]')} is read before ${c('matrix[i][j]')}). So a marker is never mistaken for a real zero.`)}`,

  approaches: [
    {
      name: 'Two HashSets (zero rows, zero columns)',
      code: '73a',
      algorithm: [
        `Create two sets: ${c('rows')} and ${c('cols')}.`,
        `Scan every cell. If ${c('matrix[i][j] == 0')}, add ${c('i')} to ${c('rows')} and ${c('j')} to ${c('cols')}.`,
        `Scan every cell again. If ${c('rows')} contains ${c('i')} or ${c('cols')} contains ${c('j')}, set ${c('matrix[i][j] = 0')}.`,
      ],
      complexity: { time: 'O(m · n)', space: 'O(m + n)', why: 'Two passes over the matrix. The sets hold at most m row numbers and n column numbers.' },
    },
    {
      name: 'First row and first column as markers (O(1) space)',
      code: '73b',
      algorithm: [
        `Set ${c('firstRowZero = false')}, ${c('firstColZero = false')}.`,
        `Scan every cell. If ${c('matrix[i][j] == 0')}:`,
        `&nbsp;&nbsp;If ${c('i == 0')}, set ${c('firstRowZero = true')}. If ${c('j == 0')}, set ${c('firstColZero = true')}.`,
        `&nbsp;&nbsp;Mark: ${c('matrix[0][j] = 0')} and ${c('matrix[i][0] = 0')}.`,
        `For every inner cell (${c('i ≥ 1')}, ${c('j ≥ 1')}): if ${c('matrix[0][j] == 0')} or ${c('matrix[i][0] == 0')}, set ${c('matrix[i][j] = 0')}.`,
        `If ${c('firstRowZero')}, set the whole first row to 0.`,
        `If ${c('firstColZero')}, set the whole first column to 0.`,
      ],
      complexity: { time: 'O(m · n)', space: 'O(1)', why: 'A few passes over the matrix. The markers live inside the matrix, so only two booleans are extra.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Every original zero must wipe its row and column. I must not let newly created zeros spread further, and I should do it in place.'],
    ['First approach', 'Two passes: record the zero rows and zero columns in two sets, then zero every cell whose row or column is recorded. O(mn) time, O(m + n) space.'],
    ['Follow-up: O(1) space', 'Use the first row and first column as the marker arrays. A zero at (i, j) writes 0 into matrix[0][j] and matrix[i][0].'],
    ['The tricky part', 'Row 0 and column 0 are both markers and real data. I keep two booleans for whether they originally had a zero, process the inner cells first, and zero row 0 / column 0 at the very end.'],
    ['Why the single scan is safe', 'Markers are only written to cells the scan has already visited, so they cannot be confused with original zeros.'],
    ['Complexity', 'Both are O(mn) time. The marker version uses O(1) extra space.'],
  ],
};
