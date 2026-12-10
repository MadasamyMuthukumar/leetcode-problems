import { c, note, flow, table, cap, esc } from '../helpers.mjs';

// Local helper: draw intervals on a number line (reuses the .bars SVG styles).
// items: [{ iv: [s, e], cls: 'focus'|'good'|'bad'|'warn'|'dim'|'', label }]
export function lines(items, opts = {}) {
  const lo = Math.min(...items.map((x) => x.iv[0]), opts.min ?? Infinity);
  const hi = Math.max(...items.map((x) => x.iv[1]), opts.max ?? -Infinity);
  const unit = opts.unit || Math.max(14, Math.min(34, 420 / Math.max(1, hi - lo)));
  const rowH = 24, padL = 70;
  const W = padL + (hi - lo) * unit + 30, H = items.length * rowH + 34;
  const X = (v) => padL + (v - lo) * unit;
  let s = `<svg class="bars" viewBox="0 0 ${W} ${H}" width="${W}" role="img">`;
  items.forEach((it, k) => {
    const y = 8 + k * rowH;
    const [a, b] = it.iv;
    s += `<text x="4" y="${y + 13}" class="bt" style="text-anchor:start">${esc(it.label ?? `[${a},${b}]`)}</text>`;
    s += `<rect x="${X(a) - 3}" y="${y + 2}" width="${Math.max(6, (b - a) * unit + 6)}" height="14" rx="7" class="bar ${it.cls || ''}"/>`;
  });
  const base = H - 22;
  s += `<line x1="${padL - 6}" y1="${base}" x2="${W - 10}" y2="${base}" class="axis"/>`;
  for (let v = lo; v <= hi; v++) {
    const step = hi - lo > 20 ? 5 : hi - lo > 10 ? 2 : 1;
    if ((v - lo) % step === 0 || v === hi) s += `<text x="${X(v)}" y="${base + 14}" class="bt">${v}</text>`;
  }
  return s + '</svg>';
}

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(intervals, trace) {
  intervals.sort((a, b) => a[0] - b[0]);
  const result = [];
  result.push(intervals[0]);
  trace && trace.push({ cur: intervals[0], first: true, result: result.map((x) => [...x]) });
  for (let i = 1; i < intervals.length; i++) {
    const current = intervals[i];
    const lastMerged = result[result.length - 1];
    const before = [...lastMerged];
    let merged;
    if (current[0] <= lastMerged[1]) {
      lastMerged[1] = Math.max(lastMerged[1], current[1]);
      merged = true;
    } else {
      result.push(current);
      merged = false;
    }
    trace && trace.push({ cur: [...current], last: before, merged, result: result.map((x) => [...x]) });
  }
  return result;
}

// Brute force: mark covered points on a doubled number line (so [1,2],[3,4] stay apart
// while [1,4],[4,5] join), then read off the covered runs.
function brute(iv) {
  const cov = new Array(64).fill(false);
  for (const [a, b] of iv) for (let p = 2 * a; p <= 2 * b; p++) cov[p] = true;
  const out = [];
  for (let p = 0; p < cov.length; p++) {
    if (cov[p] && (p === 0 || !cov[p - 1])) out.push([p / 2, p / 2]);
    if (cov[p]) out[out.length - 1][1] = p / 2;
  }
  return out;
}
const key = (r) => JSON.stringify(r.map((x) => [...x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]));

export function tests() {
  const ex = [
    [[[1, 3], [2, 6], [8, 10], [15, 18]], [[1, 6], [8, 10], [15, 18]]],
    [[[1, 4], [4, 5]], [[1, 5]]],
    [[[4, 7], [1, 4]], [[1, 7]]],
  ];
  for (const [inp, out] of ex) if (key(solve(inp.map((x) => [...x]))) !== key(out)) return `example failed ${JSON.stringify(inp)}`;
  if (key(solve([[1, 4], [2, 3]])) !== key([[1, 4]])) return 'contained interval failed';
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 8);
    const iv = Array.from({ length: n }, () => {
      const a = Math.floor(Math.random() * 15);
      return [a, a + Math.floor(Math.random() * 5)];
    });
    if (key(solve(iv.map((x) => [...x]))) !== key(brute(iv))) return `random failed ${JSON.stringify(iv)}`;
  }
  return true;
}

const fmt = (x) => `[${x[0]},${x[1]}]`;

function dryRun() {
  const input = [[1, 3], [8, 10], [2, 6], [15, 18]];
  const tr = [];
  const out = solve(input.map((x) => [...x]), tr);
  const rows = tr.map((r) =>
    r.first
      ? [c(fmt(r.cur)), '—', 'first interval → put it in result', c(r.result.map(fmt).join(' '))]
      : [c(fmt(r.cur)), c(fmt(r.last)), r.merged ? `${r.cur[0]} ≤ ${r.last[1]} → <b>overlap</b>, end = max(${r.last[1]}, ${r.cur[1]})` : `${r.cur[0]} &gt; ${r.last[1]} → no overlap, add it`, c(r.result.map(fmt).join(' '))]
  );
  return `
<p>Input: ${c('[[1,3],[8,10],[2,6],[15,18]]')} (not sorted on purpose).</p>
<p><b>Step 1 – sort by start:</b> ${c('[[1,3],[2,6],[8,10],[15,18]]')}.</p>
${lines([{ iv: [1, 3], cls: 'focus' }, { iv: [2, 6], cls: 'focus' }, { iv: [8, 10] }, { iv: [15, 18] }])}
<p><b>Step 2 – scan and merge into the last result interval:</b></p>
${table(['current', 'lastMerged (before)', 'check', 'result'], rows)}
${lines(out.map((x) => ({ iv: x, cls: 'good' })))}
<p><b>Output:</b> ${c('[' + out.map(fmt).join(',') + ']')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 56,
  pattern: ['Intervals', 'Sorting'],
  explain: `
<p>You get a list of intervals ${c('[start, end]')}. Some of them <b>overlap</b>. Merge every group of overlapping intervals into one, and return the intervals that are left.</p>
<ul>
<li>Two intervals overlap when one starts before (or exactly when) the other one ends. ${c('[1,4]')} and ${c('[4,5]')} <b>touch</b>, which counts as overlap → ${c('[1,5]')}.</li>
<li>The input is <b>not</b> sorted.</li>
</ul>
${lines([{ iv: [1, 3], cls: 'focus' }, { iv: [2, 6], cls: 'focus' }, { iv: [8, 10] }, { iv: [15, 18] }, { iv: [1, 6], cls: 'good', label: 'merged' }])}
${cap('[1,3] and [2,6] overlap, so they become [1,6]. The others stay as they are.')}`,

  intuition: `
<p>If the intervals are <b>sorted by start</b>, any interval can only overlap the one we merged just before it. So:</p>
${flow(['Sort by start', 'Take first interval', 'Next starts ≤ last end? merge (extend end)', 'Else: start a new interval'])}
<p>When merging, the new end is ${c('max(last end, current end)')}, not just the current end. A short interval can sit fully inside a long one:</p>
${lines([{ iv: [1, 10], cls: 'good' }, { iv: [2, 3], cls: 'focus' }])}
${cap('[2,3] is inside [1,10]. The merged end must stay 10, so we take the max.')}
${note('key', `Your code changes ${c('lastMerged[1]')} in place. ${c('lastMerged')} is the same array object that sits in ${c('result')}, so the result updates too. No need to remove and re-add.`)}`,

  approaches: [
    {
      name: 'Sort by start, then merge in one pass',
      code: '56',
      algorithm: [
        `Sort ${c('intervals')} by start: ${c('Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]))')}.`,
        `Add the first interval to ${c('result')}.`,
        `For each next interval ${c('current')}:`,
        `&nbsp;&nbsp;Let ${c('lastMerged')} be the last interval in ${c('result')}.`,
        `&nbsp;&nbsp;If ${c('current[0] <= lastMerged[1]')}, they overlap: set ${c('lastMerged[1] = max(lastMerged[1], current[1])')}.`,
        `&nbsp;&nbsp;Otherwise, add ${c('current')} to ${c('result')}.`,
        `Convert ${c('result')} to an array and return it.`,
      ],
      complexity: { time: 'O(n log n)', space: 'O(n)', why: 'Sorting is O(n log n). The merge pass is O(n). The result list can hold up to n intervals (plus the space used by the sort).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Merge all overlapping intervals and return the non-overlapping result. Touching intervals like [1,4] and [4,5] count as overlapping.'],
    ['Key observation', 'After sorting by start, an interval can only overlap the most recent merged interval. Anything earlier already ends before it.'],
    ['The approach', 'Sort by start. Keep a result list. For each interval, if its start is ≤ the last end, extend the last end with max; otherwise append it.'],
    ['Why max', 'An interval can be fully inside the previous one, like [2,3] inside [1,10]. Taking max keeps the end at 10.'],
    ['Complexity', 'O(n log n) for sorting, O(n) for the scan. O(n) space for the output.'],
    ['Edge cases', 'One interval returns itself. Unsorted input is handled by the sort. Fully nested intervals are handled by max.'],
  ],
};
