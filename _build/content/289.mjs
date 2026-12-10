import { c, grid, note, flow, cap, table } from '../helpers.mjs';

// ---- Faithful JS port of 289a (bit trick: bit 0 = now, bit 1 = next) ----
function solveA(board, trace) {
  const rows = board.length;
  const cols = board[0].length;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let live = 0;
      for (let r = -1; r <= 1; r++) {
        for (let c2 = -1; c2 <= 1; c2++) {
          if (r === 0 && c2 === 0) continue;
          const nr = i + r;
          const nc = j + c2;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) live += board[nr][nc] & 1;
        }
      }
      const before = board[i][j];
      if (board[i][j] === 1) {
        if (live === 2 || live === 3) board[i][j] |= 2;
      } else {
        if (live === 3) board[i][j] |= 2;
      }
      trace && trace.cells.push({ i, j, live, before, after: board[i][j] });
    }
  }
  trace && (trace.encoded = board.map((r) => [...r]));
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) board[i][j] >>= 1;
}

// ---- Faithful JS port of 289b (state codes: 2 = live→dead, 3 = dead→live) ----
function solveB(board, trace) {
  const rows = board.length;
  const cols = board[0].length;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let live = 0;
      for (let r = -1; r <= 1; r++) {
        for (let c2 = -1; c2 <= 1; c2++) {
          if (r === 0 && c2 === 0) continue;
          const nextRow = r + i;
          const nextCol = c2 + j;
          if (nextRow >= 0 && nextRow < rows && nextCol >= 0 && nextCol < cols) {
            if (board[nextRow][nextCol] === 2 || board[nextRow][nextCol] === 1) live++;
          }
        }
      }
      const before = board[i][j];
      if (board[i][j] === 1) {
        if (live < 2 || live > 3) board[i][j] = 2;
      } else {
        if (live === 3) board[i][j] = 3;
      }
      trace && trace.cells.push({ i, j, live, before, after: board[i][j] });
    }
  }
  trace && (trace.encoded = board.map((r) => [...r]));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (board[i][j] === 2) board[i][j] = 0;
      else if (board[i][j] === 3) board[i][j] = 1;
    }
  }
}

// Brute force with a copy of the board.
function brute(b) {
  const R = b.length, C = b[0].length;
  return b.map((row, i) =>
    row.map((v, j) => {
      let n = 0;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const x = i + di, y = j + dj;
        if (x >= 0 && x < R && y >= 0 && y < C) n += b[x][y];
      }
      return v ? (n === 2 || n === 3 ? 1 : 0) : n === 3 ? 1 : 0;
    })
  );
}

export function tests() {
  const ex = [
    [[[0, 1, 0], [0, 0, 1], [1, 1, 1], [0, 0, 0]], [[0, 0, 0], [1, 0, 1], [0, 1, 1], [0, 1, 0]]],
    [[[1, 1], [1, 0]], [[1, 1], [1, 1]]],
  ];
  for (const [m, out] of ex) {
    for (const [f, name] of [[solveA, '289a'], [solveB, '289b']]) {
      const x = m.map((r) => [...r]);
      f(x);
      if (JSON.stringify(x) !== JSON.stringify(out)) return `${name} example failed ${JSON.stringify(m)}`;
    }
  }
  for (let t = 0; t < 3000; t++) {
    const R = 1 + Math.floor(Math.random() * 6), C = 1 + Math.floor(Math.random() * 6);
    const m = Array.from({ length: R }, () => Array.from({ length: C }, () => (Math.random() < 0.45 ? 1 : 0)));
    const want = JSON.stringify(brute(m));
    for (const [f, name] of [[solveA, '289a'], [solveB, '289b']]) {
      const x = m.map((r) => [...r]);
      f(x);
      if (JSON.stringify(x) !== want) return `${name} random failed ${JSON.stringify(m)}`;
    }
  }
  return true;
}

const liveHl = (m) => {
  const h = {};
  m.forEach((r, i) => r.forEach((v, j) => { if (v === 1) h[`${i},${j}`] = 'good'; }));
  return h;
};
const codeHl = (m, map) => {
  const h = {};
  m.forEach((r, i) => r.forEach((v, j) => { if (map[v]) h[`${i},${j}`] = map[v]; }));
  return h;
};
const bin = (v) => v.toString(2).padStart(2, '0');

function dryRun() {
  const m = [[0, 1, 0], [0, 0, 1], [1, 1, 1], [0, 0, 0]];
  const xa = m.map((r) => [...r]);
  const ta = { cells: [] };
  solveA(xa, ta);
  const xb = m.map((r) => [...r]);
  const tb = { cells: [] };
  solveB(xb, tb);

  const ruleA = (t) => (t.before === 1 ? (t.after === 3 ? `live, ${t.live} neighbours → survives` : `live, ${t.live} neighbours → dies`) : t.after === 2 ? `dead, 3 neighbours → born` : `dead, ${t.live} neighbours → stays dead`);
  const pick = [[0, 1], [1, 0], [1, 2], [2, 1], [3, 1]];
  const rowsA = pick.map(([i, j]) => {
    const t = ta.cells.find((x) => x.i === i && x.j === j);
    return [c(`(${i},${j})`), t.live, ruleA(t), `${t.before} → <b>${t.after}</b> (${bin(t.after)})`];
  });
  const rowsB = pick.map(([i, j]) => {
    const t = tb.cells.find((x) => x.i === i && x.j === j);
    return [c(`(${i},${j})`), t.live, `${t.before} → <b>${t.after}</b>`];
  });
  return `
<p>Input (example 1). Green = live.</p>
${grid(m, { hl: liveHl(m), label: 'board' })}
<h4>Approach A: two bits per cell</h4>
<p>Bit 0 = state <b>now</b>, bit 1 = state <b>next</b>. Neighbours are counted with ${c('board[nr][nc] & 1')}, so cells that were already updated still report their <b>old</b> state.</p>
${table(['cell', 'live neighbours', 'rule', 'value (binary)'], rowsA)}
${cap('A few interesting cells. 3 = 11 (live now, live next). 2 = 10 (dead now, live next). 1 = 01 (live now, dead next).')}
${grid(ta.encoded, { hl: codeHl(ta.encoded, { 1: 'bad', 2: 'focus', 3: 'good' }), label: 'after pass 1' })}
<p><b>Pass 2:</b> ${c('board[i][j] >>= 1')} drops bit 0 and keeps the "next" bit.</p>
${grid(xa, { hl: liveHl(xa), label: 'result A' })}

<h4>Approach B: state codes 2 and 3</h4>
<p>${c('2')} = "was live, now dies", ${c('3')} = "was dead, now born". A neighbour counts as live if it is ${c('1')} or ${c('2')} (both were live <b>before</b>).</p>
${table(['cell', 'live neighbours', 'value'], rowsB)}
${grid(tb.encoded, { hl: codeHl(tb.encoded, { 2: 'bad', 3: 'focus', 1: 'good' }), label: 'after pass 1' })}
${cap('Red 2 = dying, blue 3 = being born, green 1 = live and stays live.')}
<p><b>Pass 2:</b> ${c('2 → 0')}, ${c('3 → 1')}.</p>
${grid(xb, { hl: liveHl(xb), label: 'result B' })}
<p>Both give ${c(JSON.stringify(xb))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 289,
  pattern: ['Matrix', 'Simulation', 'In-place'],
  explain: `
<p>You get a board of cells. Each cell is <b>live</b> (${c('1')}) or <b>dead</b> (${c('0')}). Each cell has up to 8 neighbours (left, right, up, down and the 4 diagonals).</p>
<p>Compute the <b>next</b> state of the board with these rules:</p>
<ul>
<li>A live cell with <b>fewer than 2</b> live neighbours dies.</li>
<li>A live cell with <b>2 or 3</b> live neighbours stays alive.</li>
<li>A live cell with <b>more than 3</b> live neighbours dies.</li>
<li>A dead cell with <b>exactly 3</b> live neighbours becomes live.</li>
</ul>
${note('warn', `All cells change <b>at the same time</b>. When you decide cell (i, j), the neighbours must still show their <b>old</b> state, even if you already updated them. And you must update the board in place.`)}`,

  intuition: `
<p>The easy way is to copy the board and read neighbours from the copy. That needs O(m·n) extra space. To do it in place, each cell must store <b>two</b> facts: its old state (for neighbours to read) and its new state.</p>
${flow(['Pass 1: count neighbours using OLD state, store NEW state alongside', 'Pass 2: keep only the NEW state'])}
<p><b>Idea A – bits:</b> a cell's value is two bits, ${c('next now')}. Old state = ${c('value & 1')}. Set "live next" with ${c('value |= 2')}. At the end, ${c('value >>= 1')}.</p>
${table(['value', 'binary', 'now', 'next'], [['0', '00', 'dead', 'dead'], ['1', '01', 'live', 'dead'], ['2', '10', 'dead', 'live'], ['3', '11', 'live', 'live']], { compact: true })}
<p><b>Idea B – codes:</b> use ${c('2')} for "live → dead" and ${c('3')} for "dead → live". When counting, ${c('1')} and ${c('2')} were live before.</p>
${grid([[1, 1], [1, 0]], { idx: false, label: 'board', hl: { '0,0': 'good', '0,1': 'good', '1,0': 'good' } })}
${cap(`Example 2: the dead cell at the bottom right has 3 live neighbours, so it is born. Every live cell has 2 neighbours, so they all stay.`)}
${note('key', `In approach A, a cell only gets bit 1 set if it will be <b>live</b> next. Cells that die simply keep bit 1 as 0, so they need no special code.`)}`,

  approaches: [
    {
      name: 'Two bits per cell (now in bit 0, next in bit 1)',
      code: '289a',
      algorithm: [
        `For each cell ${c('(i, j)')}:`,
        `&nbsp;&nbsp;Count live neighbours: for each of the 8 directions inside the board, add ${c('board[nr][nc] & 1')} (the <b>old</b> state).`,
        `&nbsp;&nbsp;If the cell is live and has 2 or 3 live neighbours, do ${c('board[i][j] |= 2')}.`,
        `&nbsp;&nbsp;If the cell is dead and has exactly 3 live neighbours, do ${c('board[i][j] |= 2')}.`,
        `For every cell, do ${c('board[i][j] >>= 1')} to keep only the next state.`,
      ],
      complexity: { time: 'O(m · n)', space: 'O(1)', why: 'Each cell checks 8 neighbours (a constant), then one more pass to shift. No extra board is used.' },
    },
    {
      name: 'State codes (2 = dying, 3 = being born)',
      code: '289b',
      algorithm: [
        `For each cell ${c('(i, j)')}:`,
        `&nbsp;&nbsp;Count neighbours whose value is ${c('1')} or ${c('2')} (they were live before this step).`,
        `&nbsp;&nbsp;If the cell is ${c('1')} and has fewer than 2 or more than 3 live neighbours, set it to ${c('2')}.`,
        `&nbsp;&nbsp;If the cell is ${c('0')} and has exactly 3 live neighbours, set it to ${c('3')}.`,
        `Second pass: turn ${c('2')} into ${c('0')} and ${c('3')} into ${c('1')}.`,
      ],
      complexity: { time: 'O(m · n)', space: 'O(1)', why: 'Same as approach A: a constant amount of work per cell, two passes, no copy of the board.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Apply the Game of Life rules once. All cells update at the same moment, and I must do it in place.'],
    ['Simple version', 'Copy the board and read neighbours from the copy. That is O(mn) time and O(mn) extra space.'],
    ['In-place idea', 'Each cell only stores 0 or 1, so I can use extra values to hold both the old and the new state. Pass 1 computes new states without losing old ones; pass 2 finalises.'],
    ['Encoding', 'Either use bits (bit 0 = now, bit 1 = next; read with & 1, finish with >> 1), or use codes 2 = live→dead and 3 = dead→live, counting 1 and 2 as live.'],
    ['Complexity', 'O(mn) time since each cell looks at 8 neighbours. O(1) extra space.'],
    ['Follow-up: infinite board', 'Store only the live cells in a set and count neighbours from them. Then only cells near live cells need to be checked.'],
  ],
};
