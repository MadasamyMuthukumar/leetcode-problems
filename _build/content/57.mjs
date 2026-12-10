import { c, note, flow, table, cap } from '../helpers.mjs';
import { lines } from './56.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(intervals, newInterval, trace) {
  let i = 0;
  const n = intervals.length;
  const result = [];
  while (i < n && intervals[i][1] < newInterval[0]) {
    result.push(intervals[i]);
    trace && trace.push({ phase: 1, iv: intervals[i], ni: [...newInterval] });
    i++;
  }
  while (i < n && intervals[i][0] <= newInterval[1]) {
    newInterval[0] = Math.min(newInterval[0], intervals[i][0]);
    newInterval[1] = Math.max(newInterval[1], intervals[i][1]);
    trace && trace.push({ phase: 2, iv: intervals[i], ni: [...newInterval] });
    i++;
  }
  result.push(newInterval);
  trace && trace.push({ phase: 'add', ni: [...newInterval] });
  while (i < n) {
    result.push(intervals[i]);
    trace && trace.push({ phase: 3, iv: intervals[i], ni: [...newInterval] });
    i++;
  }
  return result;
}

// Brute force: add the new interval, then merge everything (sort + sweep).
function brute(intervals, ni) {
  const all = [...intervals.map((x) => [...x]), [...ni]].sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [a, b] of all) {
    const L = out[out.length - 1];
    if (L && a <= L[1]) L[1] = Math.max(L[1], b);
    else out.push([a, b]);
  }
  return out;
}

export function tests() {
  const ex = [
    [[[1, 3], [6, 9]], [2, 5], [[1, 5], [6, 9]]],
    [[[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8], [[1, 2], [3, 10], [12, 16]]],
  ];
  for (const [iv, ni, out] of ex) if (JSON.stringify(solve(iv.map((x) => [...x]), [...ni])) !== JSON.stringify(out)) return `example failed ${JSON.stringify(iv)}`;
  if (JSON.stringify(solve([], [5, 7])) !== '[[5,7]]') return 'empty failed';
  if (JSON.stringify(solve([[1, 5]], [6, 8])) !== '[[1,5],[6,8]]') return 'after-all failed';
  if (JSON.stringify(solve([[1, 5]], [0, 0])) !== '[[0,0],[1,5]]') return 'before-all failed';
  for (let t = 0; t < 3000; t++) {
    // random sorted, non-overlapping intervals
    const iv = [];
    let x = Math.floor(Math.random() * 3);
    const n = Math.floor(Math.random() * 6);
    for (let k = 0; k < n; k++) {
      const len = Math.floor(Math.random() * 4);
      iv.push([x, x + len]);
      x += len + 1 + Math.floor(Math.random() * 3);
    }
    const a = Math.floor(Math.random() * (x + 2));
    const ni = [a, a + Math.floor(Math.random() * 6)];
    if (JSON.stringify(solve(iv.map((y) => [...y]), [...ni])) !== JSON.stringify(brute(iv, ni))) return `random failed ${JSON.stringify(iv)} + ${JSON.stringify(ni)}`;
  }
  return true;
}

const fmt = (x) => `[${x[0]},${x[1]}]`;

function dryRun() {
  const iv = [[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]];
  const ni = [4, 8];
  const tr = [];
  const out = solve(iv.map((x) => [...x]), [...ni], tr);
  const phaseName = { 1: '1 · before', 2: '2 · overlap', add: 'insert', 3: '3 · after' };
  const rows = tr.map((r) => [
    phaseName[r.phase],
    r.iv ? c(fmt(r.iv)) : '—',
    r.phase === 1
      ? `${r.iv[1]} &lt; ${ni[0]} → ends before newInterval, copy it`
      : r.phase === 2
        ? `${r.iv[0]} ≤ newInterval end → overlap, merge`
        : r.phase === 'add'
          ? 'add the merged newInterval'
          : 'starts after newInterval, copy it',
    c(fmt(r.ni)),
  ]);
  return `
<p>Input: ${c('intervals = [[1,2],[3,5],[6,7],[8,10],[12,16]]')}, ${c('newInterval = [4,8]')}.</p>
${lines([...iv.map((x) => ({ iv: x, cls: x[1] < 4 ? 'dim' : x[0] <= 8 ? 'focus' : '' })), { iv: ni, cls: 'warn', label: 'new [4,8]' }])}
${cap('Grey: ends before the new interval. Blue: overlaps it. Plain: starts after it.')}
${table(['phase', 'interval', 'why', 'newInterval now'], rows)}
${lines(out.map((x) => ({ iv: x, cls: x[0] === 3 ? 'good' : '' })))}
<p><b>Output:</b> ${c('[' + out.map(fmt).join(',') + ']')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 57,
  pattern: ['Intervals', 'Array'],
  explain: `
<p>You get a list of intervals that is already <b>sorted by start</b> and has <b>no overlaps</b>. You also get one ${c('newInterval')}.</p>
<p>Insert ${c('newInterval')} into the list. If it overlaps some intervals, merge them into one. The final list must still be sorted and have no overlaps.</p>
${lines([{ iv: [1, 3] }, { iv: [6, 9] }, { iv: [2, 5], cls: 'warn', label: 'new [2,5]' }, { iv: [1, 5], cls: 'good', label: 'merged' }, { iv: [6, 9], cls: '', label: '[6,9]' }])}
${cap('Example 1: [2,5] overlaps [1,3], so they merge into [1,5]. [6,9] stays.')}`,

  intuition: `
<p>Because the list is sorted and has no overlaps, it splits into <b>three groups</b> in order:</p>
${flow(['1. Ends before new starts → copy', '2. Overlaps new → merge into new', '3. Starts after new ends → copy'])}
<ul>
<li>Group 1: ${c('intervals[i][1] < newInterval[0]')}.</li>
<li>Group 2: ${c('intervals[i][0] <= newInterval[1]')}. Grow ${c('newInterval')} to cover each one: start = min of starts, end = max of ends.</li>
<li>Then add the (grown) ${c('newInterval')} and copy everything else.</li>
</ul>
${note('key', `No sorting is needed. Each interval is looked at once, so it is O(n). This is the main difference from "Merge Intervals" (56).`)}
${note('info', `Your code updates ${c('newInterval')} in place. That is fine here because LeetCode does not reuse the input afterwards.`)}`,

  approaches: [
    {
      name: 'Three passes: before, overlap, after',
      code: '57',
      algorithm: [
        `Set ${c('i = 0')}, ${c('n = intervals.length')}, and an empty ${c('result')}.`,
        `While ${c('i < n')} and ${c('intervals[i][1] < newInterval[0]')}: add ${c('intervals[i]')} to ${c('result')}, ${c('i++')}.`,
        `While ${c('i < n')} and ${c('intervals[i][0] <= newInterval[1]')}: set ${c('newInterval[0] = min(newInterval[0], intervals[i][0])')} and ${c('newInterval[1] = max(newInterval[1], intervals[i][1])')}, ${c('i++')}.`,
        `Add ${c('newInterval')} to ${c('result')}.`,
        `Add all remaining intervals (${c('i')} to ${c('n − 1')}) to ${c('result')}.`,
        `Return ${c('result')} as an array.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Each interval is visited once across the three loops. The output list holds up to n + 1 intervals.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'The intervals are sorted and non-overlapping. Insert one new interval and merge where needed, keeping the list sorted and non-overlapping.'],
    ['Key observation', 'Since the list is sorted, the intervals fall into three blocks: those fully before the new one, those that overlap it, and those fully after it.'],
    ['The approach', 'Copy the "before" block. Merge the overlap block into newInterval using min of starts and max of ends. Add newInterval. Copy the rest.'],
    ['Overlap condition', 'An interval overlaps when its end ≥ new start (otherwise it is in block 1) and its start ≤ new end. Touching ends count as overlap.'],
    ['Complexity', 'O(n) time because there is no sort, and O(n) space for the output.'],
    ['Edge cases', 'Empty list returns [newInterval]. The new interval can go first, last, or swallow every interval.'],
  ],
};
