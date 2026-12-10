import { c, esc, note, flow, table, cap, grid } from '../helpers.mjs';

// ---- Port of 36a: one HashSet of description strings ----
function solveA(board, trace) {
  const seen = new Set();
  const add = (s) => (seen.has(s) ? false : (seen.add(s), true));
  for (let r = 0; r < board.length; r++) {
    for (let col = 0; col < board[0].length; col++) {
      const num = board[r][col];
      if (num === '.') continue;
      const boxIndex = Math.floor(r / 3) * 3 + Math.floor(col / 3);
      const s1 = num + 'seen in row ' + r;
      const s2 = num + 'seen in col ' + col;
      const s3 = num + 'seen in box ' + boxIndex;
      // Java's || short-circuits: s2 is only added if s1 was new, s3 only if s2 was new.
      const ok = add(s1) && add(s2) && add(s3);
      trace && trace.push({ r, col, num, boxIndex, s1, s2, s3, ok });
      if (!ok) return false;
    }
  }
  return true;
}

// ---- Port of 36b: 9 sets for rows, 9 for columns, 9 for boxes ----
function solveB(board, trace) {
  const rows = Array.from({ length: 9 }, () => new Set());
  const cols = Array.from({ length: 9 }, () => new Set());
  const boxes = Array.from({ length: 9 }, () => new Set());
  const add = (set, v) => (set.has(v) ? false : (set.add(v), true));
  for (let r = 0; r < 9; r++) {
    for (let col = 0; col < 9; col++) {
      const num = board[r][col];
      if (num === '.') continue;
      const boxIndex = Math.floor(r / 3) * 3 + Math.floor(col / 3);
      const before = trace && { row: [...rows[r]], colSet: [...cols[col]], box: [...boxes[boxIndex]] };
      const ok = add(rows[r], num) && add(cols[col], num) && add(boxes[boxIndex], num);
      if (!ok) {
        trace && Object.assign(trace, { r, col, num, boxIndex }, before);
        return false;
      }
    }
  }
  return true;
}

// Independent check: look at every row, column and box separately.
function brute(b) {
  const okGroup = (cells) => {
    const d = cells.filter((x) => x !== '.');
    return new Set(d).size === d.length;
  };
  for (let i = 0; i < 9; i++) {
    if (!okGroup(b[i])) return false;
    if (!okGroup(b.map((row) => row[i]))) return false;
    const br = Math.floor(i / 3) * 3, bc = (i % 3) * 3;
    const cells = [];
    for (let r = br; r < br + 3; r++) for (let col = bc; col < bc + 3; col++) cells.push(b[r][col]);
    if (!okGroup(cells)) return false;
  }
  return true;
}

const EX1 = [
  ['5', '3', '.', '.', '7', '.', '.', '.', '.'],
  ['6', '.', '.', '1', '9', '5', '.', '.', '.'],
  ['.', '9', '8', '.', '.', '.', '.', '6', '.'],
  ['8', '.', '.', '.', '6', '.', '.', '.', '3'],
  ['4', '.', '.', '8', '.', '3', '.', '.', '1'],
  ['7', '.', '.', '.', '2', '.', '.', '.', '6'],
  ['.', '6', '.', '.', '.', '.', '2', '8', '.'],
  ['.', '.', '.', '4', '1', '9', '.', '.', '5'],
  ['.', '.', '.', '.', '8', '.', '.', '7', '9'],
];
const EX2 = EX1.map((row, r) => row.map((v, col) => (r === 0 && col === 0 ? '8' : v)));

export function tests() {
  for (const [b, want] of [[EX1, true], [EX2, false]]) {
    if (solveA(b) !== want) return '36a example failed';
    if (solveB(b) !== want) return '36b example failed';
  }
  const empty = Array.from({ length: 9 }, () => Array(9).fill('.'));
  if (!solveA(empty) || !solveB(empty)) return 'empty board failed';
  for (let t = 0; t < 3000; t++) {
    const fill = Math.random() * 0.5;
    const b = Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => (Math.random() < fill ? String(1 + Math.floor(Math.random() * 9)) : '.')));
    const want = brute(b);
    if (solveA(b) !== want) return '36a random failed';
    if (solveB(b) !== want) return '36b random failed';
  }
  return true;
}

function dryRun() {
  const tr = [];
  const outA = solveA(EX2, tr);
  const tb = {};
  const outB = solveB(EX2, tb);
  const last = tr[tr.length - 1];
  const q = (s) => c(`"${s}"`);

  const firstRows = tr.slice(0, 4).map((t) => [`(${t.r},${t.col})`, `'${t.num}'`, t.boxIndex, `${q(t.s1)}<br>${q(t.s2)}<br>${q(t.s3)}`, 'all 3 new → added']);
  const failRow = [`(${last.r},${last.col})`, `'${last.num}'`, last.boxIndex, `${q(last.s1)}<br>${q(last.s2)}<br>${q(last.s3)}`, `<b>one key already in the set → return false</b>`];

  // find the earlier cell that clashes with the failing cell
  const clash = tr.slice(0, -1).find((t) => t.num === last.num && (t.r === last.r || t.col === last.col || t.boxIndex === last.boxIndex));
  const hl = {};
  for (let r = 0; r < 9; r++) for (let col = 0; col < 9; col++) {
    const bi = Math.floor(r / 3) * 3 + Math.floor(col / 3);
    if (bi === last.boxIndex) hl[`${r},${col}`] = 'focus';
  }
  hl[`${clash.r},${clash.col}`] = 'bad';
  hl[`${last.r},${last.col}`] = 'warn';

  return `
<p>Input: Example 2 — the same board as Example 1, but the top-left cell is ${c("'8'")} instead of ${c("'5'")}. Expected output: ${c('false')}.</p>
<h4>Approach 1: one set of text keys</h4>
<p>We scan row by row, left to right, skipping ${c("'.'")}. For each digit we build 3 strings and try to add them. The first few filled cells:</p>
${table(['cell (r,c)', 'num', 'box', 'keys we try to add', 'result'], [...firstRows, ['…', '…', '…', `${tr.length - 5} more cells, all new`, '…'], failRow])}
<p>Cell ${c(`(${last.r},${last.col})`)} holds ${c(`'${last.num}'`)}. Its box key ${q(last.s3)} was already added by the ${c(`'${clash.num}'`)} at ${c(`(${clash.r},${clash.col})`)}. So ${c('seen.add(...)')} returns ${c('false')} and the method returns <b>${c(String(outA))}</b>. ✔</p>
${grid(EX2.map((row) => row.map((v) => (v === '.' ? '' : v))), { box: 3, hl })}
${cap(`Blue: box ${last.boxIndex} (top-left). Red: the first 8 at (${clash.r},${clash.col}). Orange: the second 8 at (${last.r},${last.col}), which breaks the box rule. Empty cells are shown blank.`)}
<h4>Approach 2: 27 small sets</h4>
<p>Same scan. At cell ${c(`(${tb.r},${tb.col})`)} we try to add ${c(`'${tb.num}'`)}:</p>
${table(['set', 'contents before', 'add returns'], [
    [`rows[${tb.r}]`, esc(`{ ${tb.row.join(', ')} }`), tb.row.includes(tb.num) ? '<b>false</b>' : 'true'],
    [`cols[${tb.col}]`, esc(`{ ${tb.colSet.join(', ')} }`), tb.colSet.includes(tb.num) ? '<b>false</b>' : 'true'],
    [`boxes[${tb.boxIndex}]`, esc(`{ ${tb.box.join(', ')} }`), `<b>false</b> — ${tb.num} is already there`],
  ])}
<p>The box set already has 8, so we return <b>${c(String(outB))}</b>. ✔ Both approaches match the expected answer.</p>
${note('info', `Because of ${c('||')}, Java stops at the first failing ${c('add')}. That is fine: once any rule is broken, the answer is ${c('false')} anyway.`)}`;
}

export default {
  id: 36,
  pattern: ['Hash Set', 'Matrix'],
  explain: `
<p>You get a 9 × 9 Sudoku board. Some cells have a digit ${c("'1'")}–${c("'9'")}, the rest are empty (${c("'.'")}).</p>
<p>Return ${c('true')} if the <b>filled</b> cells follow the three Sudoku rules:</p>
<ul>
<li>No digit appears twice in the same <b>row</b>.</li>
<li>No digit appears twice in the same <b>column</b>.</li>
<li>No digit appears twice in the same <b>3 × 3 box</b> (there are 9 boxes).</li>
</ul>
${note('info', `You do <b>not</b> need to solve the Sudoku, or check that it can be solved. Only check the digits that are already on the board.`)}`,

  intuition: `
<p>For every filled cell we need to ask three questions: "have I seen this digit in this row? in this column? in this box?" A <b>HashSet</b> answers "have I seen this?" in O(1).</p>
<p>Rows and columns are easy: the row number is ${c('r')}, the column number is ${c('c')}. For the box, number the 9 boxes 0 to 8, left to right and top to bottom:</p>
${grid([[0, 0, 0, 1, 1, 1, 2, 2, 2], [0, 0, 0, 1, 1, 1, 2, 2, 2], [0, 0, 0, 1, 1, 1, 2, 2, 2], [3, 3, 3, 4, 4, 4, 5, 5, 5], [3, 3, 3, 4, 4, 4, 5, 5, 5], [3, 3, 3, 4, 4, 4, 5, 5, 5], [6, 6, 6, 7, 7, 7, 8, 8, 8], [6, 6, 6, 7, 7, 7, 8, 8, 8], [6, 6, 6, 7, 7, 7, 8, 8, 8]], { box: 3, hl: { '4,7': 'focus' } })}
${cap(`Box index = (r / 3) * 3 + (c / 3). For the blue cell (4,7): (4/3)*3 + 7/3 = 1*3 + 2 = 5.`)}
${flow(['skip \'.\'', 'compute box', 'add to row / col / box', 'any add fails? → false'])}
<p>Two ways to store "seen" facts:</p>
<ul>
<li><b>One set of strings</b>: add text like ${c('"5seen in row 0"')}, ${c('"5seen in col 0"')}, ${c('"5seen in box 0"')}. The text keeps the three rules apart.</li>
<li><b>27 small sets</b>: ${c('rows[9]')}, ${c('cols[9]')}, ${c('boxes[9]')}. Add the digit to the right set of each kind.</li>
</ul>
${note('key', `${c('Set.add')} returns ${c('false')} when the item is already there. So "check and insert" is a single call.`)}`,

  approaches: [
    {
      name: 'One HashSet with text keys',
      code: '36a',
      algorithm: [
        `Create one empty ${c('HashSet<String> seen')}.`,
        `For every cell ${c('(r, c)')}: if it is ${c("'.'")}, skip it.`,
        `&nbsp;&nbsp;Compute ${c('boxIndex = (r / 3) * 3 + (c / 3)')}.`,
        `&nbsp;&nbsp;Build three keys: ${c('num + "seen in row " + r')}, ${c('num + "seen in col " + c')}, ${c('num + "seen in box " + boxIndex')}.`,
        `&nbsp;&nbsp;If any ${c('seen.add(key)')} returns ${c('false')}, return ${c('false')}.`,
        `If the scan finishes, return ${c('true')}.`,
      ],
      complexity: {
        time: 'O(1)',
        space: 'O(1)',
        why: 'The board is always 9 × 9, so we do at most 81 × 3 set operations. In general, for an n × n board it is O(n²) time and space. Building strings is a bit slower than storing chars, but the board is tiny.',
      },
    },
    {
      name: '27 sets: one per row, column and box',
      code: '36b',
      algorithm: [
        `Create 9 sets for rows, 9 for columns, 9 for boxes.`,
        `For every cell ${c('(r, c)')}: if it is ${c("'.'")}, skip it.`,
        `&nbsp;&nbsp;Compute ${c('boxIndex = (r / 3) * 3 + (c / 3)')}.`,
        `&nbsp;&nbsp;If ${c('rows[r].add(num)')}, ${c('cols[c].add(num)')} or ${c('boxes[boxIndex].add(num)')} returns ${c('false')}, return ${c('false')}.`,
        `If the scan finishes, return ${c('true')}.`,
      ],
      complexity: {
        time: 'O(1)',
        space: 'O(1)',
        why: 'Again at most 81 cells and 27 sets of at most 9 digits each. For an n × n board: O(n²) time and space.',
      },
      notes: note('tip', `You can make this even lighter with ${c('boolean[9][9]')} arrays (or bit masks) instead of sets: ${c('rows[r][num - \'1\']')}. Same idea, no hashing.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Check that no filled digit repeats in any row, column or 3×3 box. Empty cells are ignored, and I do not need to solve the puzzle.'],
    ['Key observation', 'Each digit belongs to exactly one row, one column and one box. If I record "digit d is in row r / col c / box b" as I scan, a repeat shows up the moment I try to record the same fact twice.'],
    ['Box index', 'I number the boxes 0–8 with (r / 3) * 3 + (c / 3). Integer division groups 3 rows and 3 columns together.'],
    ['Approach 1', 'One HashSet of strings like "5 in row 0", "5 in col 0", "5 in box 0". Set.add returns false on a duplicate, so I return false right away.'],
    ['Approach 2', 'Three arrays of 9 sets each. Same check, but no string building, so it is faster in practice.'],
    ['Complexity', 'The board size is fixed, so both are O(1) time and space. For a general n×n board it is O(n²).'],
    ['Single pass', 'Both versions check all three rules in one scan of the board, instead of three separate passes.'],
  ],
};
