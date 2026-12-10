import { c, esc, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function solve(s, numRows, trace) {
  const rowArr = new Array(numRows);
  let ans = '';
  if (s.length === 1 || numRows === 1) return s;
  for (let i = 0; i < numRows; i++) rowArr[i] = '';
  let currRow = 0, direction = 1;
  for (let i = 0; i < s.length; i++) {
    const row = currRow;
    rowArr[currRow] += s[i];
    if (currRow === 0) direction = 1;
    else if (currRow === numRows - 1) direction = -1;
    currRow += direction;
    trace && trace.push({ i, ch: s[i], row, dir: direction, next: currRow, rows: [...rowArr] });
  }
  for (let i = 0; i < numRows; i++) ans += rowArr[i];
  return ans;
}

// Brute force: build the 2D grid column by column, then read row by row.
function brute(s, numRows) {
  if (numRows === 1) return s;
  const pos = gridPositions(s.length, numRows);
  const rows = Array.from({ length: numRows }, () => []);
  pos.forEach(([r, col], k) => rows[r].push([col, s[k]]));
  return rows.map((r) => r.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('')).join('');
}

// (row, column) of each character when drawn as a zigzag
function gridPositions(len, numRows) {
  const out = [];
  let r = 0, col = 0, down = true;
  for (let k = 0; k < len; k++) {
    out.push([r, col]);
    if (numRows === 1) { col++; continue; }
    if (down) {
      if (r === numRows - 1) { down = false; r--; col++; } else r++;
    } else {
      if (r === 0) { down = true; r++; } else { r--; col++; }
    }
  }
  return out;
}

// Local diagram: zigzag grid as an HTML table of cells
function zigzagGrid(s, numRows) {
  const pos = gridPositions(s.length, numRows);
  const cols = Math.max(...pos.map((p) => p[1])) + 1;
  const g = Array.from({ length: numRows }, () => Array(cols).fill(''));
  pos.forEach(([r, col], k) => (g[r][col] = s[k]));
  return `<div class="tw"><table class="zz">
${g
  .map(
    (row, r) =>
      `<tr><th>row ${r}</th>${row
        .map((ch) => `<td${ch ? ' class="on"' : ''}>${esc(ch)}</td>`)
        .join('')}</tr>`
  )
  .join('')}</table></div>`;
}

export function tests() {
  const ex = [
    ['PAYPALISHIRING', 3, 'PAHNAPLSIIGYIR'],
    ['PAYPALISHIRING', 4, 'PINALSIGYAHRPI'],
    ['A', 1, 'A'],
  ];
  for (const [s, r, out] of ex) if (solve(s, r) !== out) return `example failed ${s},${r}`;
  const ch = 'ABCDEFGHIJ,.';
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 20);
    const s = Array.from({ length: n }, () => ch[Math.floor(Math.random() * ch.length)]).join('');
    const r = 1 + Math.floor(Math.random() * 7);
    if (solve(s, r) !== brute(s, r)) return `random failed ${s},${r}`;
  }
  return true;
}

function dryRun() {
  const s = 'PAYPALISHIRING', numRows = 3;
  const tr = [];
  const out = solve(s, numRows, tr);
  const rows = tr.map((t) => [t.i, c(t.ch), t.row, t.dir === 1 ? '↓ down (+1)' : '↑ up (−1)', t.next, t.rows.map((x, k) => `${k}: ${c(x || '·')}`).join('<br>')]);
  const last = tr[tr.length - 1];
  return `
<p>Input: ${c('s = "PAYPALISHIRING"')}, ${c('numRows = 3')}. Start with ${c('currRow = 0')}, ${c('direction = 1')}.</p>
${table(['i', 'char', 'put in row', 'direction after check', 'next currRow', 'rows after this step'], rows)}
<p>After the loop the rows are:</p>
<ul>${last.rows.map((r, k) => `<li>row ${k}: ${c(r)}</li>`).join('')}</ul>
<p>Join them: ${c(last.rows.join(' + '))} = <b>${c(out)}</b>. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 6,
  pattern: ['String', 'Simulation'],
  explain: `
<p>Imagine writing the letters of ${c('s')} in a <b>zigzag</b>: go <b>down</b> through ${c('numRows')} rows, then go <b>diagonally up</b> to the top, then down again, and so on.</p>
<p>When you are done, read the drawing <b>row by row</b>, from left to right. That string is the answer.</p>
${note('info', `If ${c('numRows')} is 1, there is no zigzag. The answer is just ${c('s')}.`)}`,

  intuition: `
<p>Here is ${c('"PAYPALISHIRING"')} with 3 rows:</p>
${zigzagGrid('PAYPALISHIRING', 3)}
${cap('Reading row 0, then row 1, then row 2 gives "PAHN" + "APLSIIG" + "YIR".')}
<p>The empty spaces in the drawing do not matter. We only care <b>which row</b> each letter goes to. So we keep one string per row and walk through the letters.</p>
<p>The row number moves like a ball bouncing between a floor and a ceiling: ${c('0, 1, 2, 1, 0, 1, 2, 1, 0, …')}</p>
${flow(['row 0', 'row 1', 'row 2 (bottom: turn up)', 'row 1', 'row 0 (top: turn down)', '…'])}
${note('key', `Keep a ${c('direction')} of +1 (going down) or −1 (going up). Flip it when you reach row 0 or the last row.`)}`,

  approaches: [
    {
      name: 'Simulate the zigzag with one string per row',
      code: '6',
      algorithm: [
        `If ${c('s')} has one character or ${c('numRows == 1')}, return ${c('s')}.`,
        `Create ${c('numRows')} empty strings, one for each row.`,
        `Set ${c('currRow = 0')} and ${c('direction = 1')}.`,
        `For each character in ${c('s')}: add it to ${c('rowArr[currRow]')}. If ${c('currRow')} is 0, set direction to +1 (go down). If ${c('currRow')} is the last row, set direction to −1 (go up). Then ${c('currRow += direction')}.`,
        `Join all row strings from top to bottom and return the result.`,
      ],
      complexity: {
        time: 'O(n)',
        space: 'O(n)',
        why: `Each character is placed once. The row strings hold all n characters. (In Java, ${c('String +=')} copies the string; a ${c('StringBuilder')} per row is the safer choice for large inputs.)`,
      },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'I write the characters in a zigzag across numRows rows, then read the rows from top to bottom and return that string.'],
    ['Key observation', 'I don\'t need the 2D grid. The final string only depends on which row each character lands in, and the order inside each row stays the same as in s.'],
    ['The approach', 'I keep one buffer per row and a current row with a direction. For each character, I add it to the current row, flip the direction at the top or bottom row, and move one step.'],
    ['Edge case', 'If numRows is 1, the direction logic would break (the top row is also the bottom row), so I return s directly.'],
    ['Complexity', 'O(n) time since each character is handled once. O(n) space for the row buffers.'],
    ['Improvement', 'In Java I would use StringBuilder for each row, because += on String creates a new copy each time.'],
  ],
};
