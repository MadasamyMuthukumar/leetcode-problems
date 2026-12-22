import { c, grid, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function exist(board, word, trace) {
  const R = board.length, C = board[0].length;
  function dfs(row, col, index, depth) {
    if (index === word.length) return true;
    if (row < 0 || col < 0 || row >= R || col >= C || board[row][col] !== word[index]) {
      trace && trace.fails !== undefined && trace.fails++;
      return false;
    }
    const temp = board[row][col];
    board[row][col] = '#';
    trace && trace.steps.push({ kind: 'match', row, col, index, ch: temp, board: board.map((r) => [...r]) });
    const found = dfs(row + 1, col, index + 1) || dfs(row - 1, col, index + 1) || dfs(row, col + 1, index + 1) || dfs(row, col - 1, index + 1);
    board[row][col] = temp;
    if (!found && trace) trace.steps.push({ kind: 'undo', row, col, index, ch: temp });
    return found;
  }
  for (let i = 0; i < R; i++)
    for (let j = 0; j < C; j++)
      if (board[i][j] === word[0]) {
        trace && trace.steps.push({ kind: 'start', row: i, col: j });
        if (dfs(i, j, 0)) return true;
      }
  return false;
}

// Independent reference: explicit stack of (cell, index, usedSet) paths
function ref(board, word) {
  const R = board.length, C = board[0].length;
  const stack = [];
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (board[i][j] === word[0]) stack.push([i, j, 1, new Set([i * C + j])]);
  while (stack.length) {
    const [r, cc, k, used] = stack.pop();
    if (k === word.length) return true;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr, nc = cc + dc;
      if (nr < 0 || nc < 0 || nr >= R || nc >= C || used.has(nr * C + nc) || board[nr][nc] !== word[k]) continue;
      stack.push([nr, nc, k + 1, new Set([...used, nr * C + nc])]);
    }
  }
  return false;
}

const B = () => [['A', 'B', 'C', 'E'], ['S', 'F', 'C', 'S'], ['A', 'D', 'E', 'E']];

export function tests() {
  if (exist(B(), 'ABCCED') !== true) return 'example 1';
  if (exist(B(), 'SEE') !== true) return 'example 2';
  if (exist(B(), 'ABCB') !== false) return 'example 3';
  for (let t = 0; t < 3000; t++) {
    const R = 1 + Math.floor(Math.random() * 4), C = 1 + Math.floor(Math.random() * 4);
    const letters = 'ABC'.slice(0, 1 + Math.floor(Math.random() * 3));
    const board = Array.from({ length: R }, () => Array.from({ length: C }, () => letters[Math.floor(Math.random() * letters.length)]));
    const len = 1 + Math.floor(Math.random() * 7);
    let w = '';
    for (let k = 0; k < len; k++) w += letters[Math.floor(Math.random() * letters.length)];
    const before = JSON.stringify(board);
    const got = exist(board, w);
    if (got !== ref(board, w)) return `mismatch ${before} "${w}"`;
    if (JSON.stringify(board) !== before) return 'board not restored';
  }
  return true;
}

function dryRun() {
  const tr = { steps: [], fails: 0 };
  const res = exist(B(), 'ABCCED', tr);
  const word = 'ABCCED';
  const rows = tr.steps.map((s) => {
    if (s.kind === 'start') return ['scan', `(${s.row},${s.col})`, '—', `board[${s.row}][${s.col}] == ${c("'A'")} → start dfs`];
    if (s.kind === 'match') return ['match', `(${s.row},${s.col})`, c(word.slice(0, s.index + 1)), `${c(s.ch)} == word[${s.index}] → mark ${c('#')}, try down, up, right, left`];
    return ['undo', `(${s.row},${s.col})`, c(word.slice(0, s.index)), `all 4 neighbours failed → restore ${c(s.ch)}`];
  });
  const last = tr.steps.filter((s) => s.kind === 'match').pop();
  const path = tr.steps.filter((s) => s.kind === 'match');
  const hl = {};
  path.forEach((s, k) => (hl[`${s.row},${s.col}`] = k === path.length - 1 ? 'focus' : 'good'));
  const tr2 = { steps: [] };
  exist(B(), 'ABCB', tr2);
  const fail = tr2.steps.filter((s) => s.kind === 'match');
  const lastFail = fail.find((s) => s.index === 2); // C matched after A, B
  const hl2 = {};
  fail.filter((s) => s.index <= 2 && s !== fail.find((x) => x.row === 2)).forEach((s) => (hl2[`${s.row},${s.col}`] = 'good'));
  hl2['0,1'] = 'bad';
  return `
<p>Example 1: find ${c('"ABCCED"')}. The scan finds ${c("'A'")} at (0,0) and starts a DFS there. Each matched cell is replaced with ${c("'#'")} so the path can't use it again.</p>
${table(['action', 'cell', 'matched so far', 'what happens'], rows, { compact: true })}
${cap(`Every move into a wall, a ${c('#')} or a wrong letter returns false at once. There were ${tr.fails} such quick fails on the way.`)}
${grid(last.board, { hl, label: 'board when D (the last letter) is matched' })}
${cap(`The next call has ${c('index == 6 == word.length()')}, so it returns true all the way up. Each level restores its letter on the way out.`)}
<h4>Example 3: ${c('"ABCB"')} → false</h4>
${grid(lastFail.board, { hl: hl2, label: 'after matching A, B, C, the next letter B is only at (0,1)' })}
${cap(`(0,1) is now ${c('#')} (red), because it's already on the path. So the path can't reuse it. The neighbours of C (0,2) are E and C, not B. The other A at (2,0) has no B next to it, so the answer is ${c('false')}.`)}
<p><b>Output:</b> ${c(res)}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 79,
  pattern: ['Backtracking', 'DFS on a grid'],
  explain: `
<p>You get a grid of letters and a ${c('word')}. Can you spell the word by walking from cell to cell?</p>
<ul>
<li>Each step goes up, down, left or right (no diagonals).</li>
<li>A cell can be used <b>at most once</b> in the same word.</li>
<li>Return ${c('true')} or ${c('false')}.</li>
</ul>`,

  intuition: `
<p>Try every cell as a starting point. From there, walk depth-first, matching one letter of the word per step. If a path gets stuck, back up and try another direction.</p>
${flow(['cell matches word[index]?', "mark it '#'", 'try 4 neighbours with index + 1', 'restore the letter'])}
${table(['dfs returns', 'when'], [
  [c('true'), `${c('index == word.length()')}: every letter is matched`],
  [c('false'), 'outside the grid, or the letter is wrong, or the cell is already on the path (it shows #)'],
], { compact: true })}
${note('key', `Writing ${c("'#'")} into the board is the "visited" mark, so no extra ${c('visited')} array is needed. Putting the letter back afterwards is the backtracking step, and it makes the cell usable for other paths.`)}`,

  approaches: [
    {
      name: 'DFS backtracking, mark the path in place',
      code: '79',
      algorithm: [
        `For every cell whose letter equals ${c('word.charAt(0)')}, call ${c('dfs(board, i, j, 0, word)')}. If it returns true, return true.`,
        `In ${c('dfs')}: if ${c('index == word.length()')}, return true.`,
        `If the cell is outside the grid or ${c('board[row][col] != word.charAt(index)')}, return false.`,
        `Save the letter in ${c('temp')} and set the cell to ${c("'#'")}.`,
        `${c('found')} = dfs down ${c('||')} up ${c('||')} right ${c('||')} left, all with ${c('index + 1')}.`,
        `Put ${c('temp')} back and return ${c('found')}.`,
        `If no start works, return false.`,
      ],
      complexity: { time: 'O(m · n · 3ᴸ)', space: 'O(L) recursion', why: 'm·n starting cells. After the first step each cell has at most 3 new directions (it never goes straight back, because that cell is #). L = word length is also the recursion depth.' },
      notes: note('info', `The ${c('||')} chain short-circuits: as soon as one direction finds the word, the others are not tried. The letter is still restored before returning, so the board ends up unchanged.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Check if the word can be traced through adjacent cells, using each cell at most once.'],
    ['Approach', 'Try every matching start cell and run a DFS that matches one letter per step.'],
    ['Visited tracking', "Temporarily overwrite the cell with '#', and restore it after exploring. That's backtracking without an extra visited array."],
    ['Base cases', 'index == length → true. Out of bounds or mismatch → false.'],
    ['Complexity', 'O(m·n·3^L) time, O(L) space for the recursion.'],
    ['Pruning ideas', 'Return false early if the board has fewer copies of some letter than the word needs; reverse the word if its last letter is rarer than its first.'],
    ['Follow-up', 'Word Search II (212) looks for many words at once: build a Trie of the words and do one DFS per cell.'],
  ],
};
