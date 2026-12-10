import { c, arr, note, flow, table, cap, esc } from '../helpers.mjs';

// ---- Port of 452a: sort by start, keep the smallest end of the current group ----
function solveA(pointsIn, trace) {
  const points = pointsIn.map((p) => [...p]);
  points.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  trace && (trace.sorted = points.map((p) => [...p]));
  let arrows = 1;
  let pointer = points[0][1];
  trace && trace.steps.push({ i: 0, cur: points[0], what: 'first balloon', arrows, pointer });
  for (let i = 1; i < points.length; i++) {
    const current = points[i];
    let what;
    if (current[0] > pointer) {
      arrows++;
      pointer = current[1];
      what = 'new';
    } else if (current[1] < pointer) {
      pointer = current[1];
      what = 'shrink';
    } else what = 'fits';
    trace && trace.steps.push({ i, cur: current, what, arrows, pointer });
  }
  return arrows;
}

// ---- Port of 452b: sort by end, shoot at the end of each uncovered balloon ----
function solveB(pointsIn, trace) {
  const points = pointsIn.map((p) => [...p]);
  points.sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  trace && (trace.sorted = points.map((p) => [...p]));
  let arrows = 1;
  let arrowPosition = points[0][1];
  trace && trace.steps.push({ i: 0, cur: points[0], hit: false, arrows, pos: arrowPosition });
  for (let i = 1; i < points.length; i++) {
    let hit = true;
    if (points[i][0] > arrowPosition) {
      arrows++;
      arrowPosition = points[i][1];
      hit = false;
    }
    trace && trace.steps.push({ i, cur: points[i], hit, arrows, pos: arrowPosition });
  }
  return arrows;
}

// Reference (independent of the greedy): try every subset of balloon end points as arrow
// positions and keep the smallest one that pops everything. Small n only.
function brute(points) {
  const cand = [...new Set(points.map((p) => p[1]))];
  const n = cand.length;
  let best = Infinity;
  for (let mask = 1; mask < 1 << n; mask++) {
    const xs = cand.filter((_, k) => mask & (1 << k));
    if (xs.length >= best) continue;
    if (points.every(([s, e]) => xs.some((x) => s <= x && x <= e))) best = xs.length;
  }
  return best;
}

export function tests() {
  const ex = [
    [[[10, 16], [2, 8], [1, 6], [7, 12]], 2],
    [[[1, 2], [3, 4], [5, 6], [7, 8]], 4],
    [[[1, 2], [2, 3], [3, 4], [4, 5]], 2],
  ];
  for (const [p, want] of ex) {
    if (solveA(p) !== want) return `452a example failed ${JSON.stringify(p)}`;
    if (solveB(p) !== want) return `452b example failed ${JSON.stringify(p)}`;
  }
  // Extreme values: Integer.compare does not overflow, unlike a[0] - b[0]
  const big = [[-2147483646, -2147483645], [2147483646, 2147483647]];
  if (solveA(big) !== 2 || solveB(big) !== 2) return 'extreme values failed';
  if (solveA([[5, 5]]) !== 1 || solveB([[5, 5]]) !== 1) return 'single balloon failed';
  for (let t = 0; t < 2000; t++) {
    const n = 1 + Math.floor(Math.random() * 9);
    const p = Array.from({ length: n }, () => {
      const s = Math.floor(Math.random() * 15) - 5;
      return [s, s + Math.floor(Math.random() * 6)];
    });
    const want = brute(p);
    if (solveA(p) !== want) return `452a random failed ${JSON.stringify(p)}`;
    if (solveB(p) !== want) return `452b random failed ${JSON.stringify(p)}`;
  }
  return true;
}

const iv = (p) => c(`[${p[0]},${p[1]}]`);

// Small SVG timeline of balloons with arrow positions
function timeline(points, arrowsAt) {
  const lo = Math.min(...points.map((p) => p[0])), hi = Math.max(...points.map((p) => p[1]));
  const U = 22, X0 = 30, rowH = 22;
  const W = X0 + (hi - lo) * U + 30, H = points.length * rowH + 40;
  const x = (v) => X0 + (v - lo) * U;
  let s = `<svg class="bars" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="Balloons as horizontal ranges with arrow positions">`;
  arrowsAt.forEach((a) => {
    s += `<line x1="${x(a)}" y1="4" x2="${x(a)}" y2="${H - 26}" stroke="var(--bad)" stroke-width="2" stroke-dasharray="4 3"/>`;
    s += `<text x="${x(a)}" y="${H - 14}" class="bp" style="fill:var(--bad)">↑${a}</text>`;
  });
  points.forEach((p, k) => {
    const y = 8 + k * rowH;
    s += `<rect x="${x(p[0]) - 4}" y="${y}" width="${(p[1] - p[0]) * U + 8}" height="14" rx="7" class="bar focus" style="fill:var(--focus-bg);stroke:var(--focus-c)"/>`;
    s += `<text x="${x(p[1]) + 10}" y="${y + 11}" class="bt" text-anchor="start">${esc(`[${p[0]},${p[1]}]`)}</text>`;
  });
  s += `<line x1="${X0 - 10}" y1="${H - 26}" x2="${W - 10}" y2="${H - 26}" class="axis"/>`;
  for (let v = lo; v <= hi; v += 2) s += `<text x="${x(v)}" y="${H - 2}" class="bt">${v}</text>`;
  return s + '</svg>';
}

function dryRun() {
  const p = [[10, 16], [2, 8], [1, 6], [7, 12]];
  const ta = { steps: [] }, tb = { steps: [] };
  const outA = solveA(p, ta);
  const outB = solveB(p, tb);
  const rowsA = ta.steps.map((s) => [
    s.i,
    iv(s.cur),
    s.i === 0 ? 'first balloon: one arrow, pointer = its end' :
      s.what === 'new' ? `start ${s.cur[0]} &gt; pointer → can't share, <b>new arrow</b>, pointer = ${s.cur[1]}` :
      s.what === 'shrink' ? `overlaps, and its end ${s.cur[1]} is smaller → pointer shrinks to ${s.cur[1]}` :
      'overlaps and ends later → pointer stays',
    s.pointer,
    `<b>${s.arrows}</b>`,
  ]);
  const rowsB = tb.steps.map((s) => [
    s.i,
    iv(s.cur),
    s.i === 0 ? `shoot at its end, x = ${s.pos}` : s.hit ? `start ${s.cur[0]} ≤ ${s.pos} → already popped` : `start ${s.cur[0]} &gt; arrow → <b>new arrow</b> at x = ${s.pos}`,
    s.pos,
    `<b>${s.arrows}</b>`,
  ]);
  return `
<p>Input: ${c('points = [[10,16],[2,8],[1,6],[7,12]]')}. Expected output: ${c('2')}.</p>
${timeline(tb.sorted, [6, 12])}
${cap('Balloons sorted by end. Two arrows (red dashed lines) at x = 6 and x = 12 pop all four.')}
<h4>Approach A: sort by start</h4>
<p>After sorting by start: ${ta.sorted.map(iv).join(', ')}.</p>
${table(['i', 'balloon', 'what happens', 'pointer', 'arrows'], rowsA)}
<p><b>Output:</b> ${c(String(outA))}. ✔</p>
<h4>Approach B: sort by end</h4>
<p>After sorting by end: ${tb.sorted.map(iv).join(', ')}.</p>
${table(['i', 'balloon', 'what happens', 'arrow at', 'arrows'], rowsB)}
<p><b>Output:</b> ${c(String(outB))}. ✔ Both match the expected answer.</p>`;
}

export default {
  id: 452,
  pattern: ['Greedy', 'Intervals', 'Sorting'],
  explain: `
<p>Each balloon is a range ${c('[xstart, xend]')} on the x-axis. An arrow shot straight up at position ${c('x')} pops <b>every</b> balloon whose range contains ${c('x')} (the ends count).</p>
<p>Return the <b>fewest arrows</b> needed to pop all balloons.</p>
<ul>
<li>Two balloons can share one arrow only if their ranges <b>overlap</b> (touching at one point is enough, like ${c('[1,2]')} and ${c('[2,3]')}).</li>
<li>A group of balloons can share one arrow only if <b>all</b> of them overlap at one common point.</li>
</ul>
${note('info', `Example: ${c('[[10,16],[2,8],[1,6],[7,12]]')} → arrow at 6 pops ${c('[1,6]')} and ${c('[2,8]')}, arrow at 12 pops ${c('[7,12]')} and ${c('[10,16]')} → ${c('2')}.`)}`,

  intuition: `
<p>Think about the balloon that <b>ends first</b>. Some arrow must hit it, at or before its end. Shooting <b>exactly at its end</b> is the best choice: it is as far right as possible, so it can also reach any other balloon that started before that point.</p>
${flow(['sort balloons', 'shoot at the end of the first one', 'skip balloons that arrow already pops', 'first balloon it misses → new arrow'])}
<p>Both of your solutions use this idea:</p>
<ul>
<li><b>A (sort by start):</b> walk balloons left to right and keep ${c('pointer')} = the <b>smallest end</b> in the current group. That is where the group's arrow must go. A balloon that starts after ${c('pointer')} cannot join → new arrow.</li>
<li><b>B (sort by end):</b> the arrow sits at the end of the first balloon of each group, and it never needs to move, because every later balloon ends at the same place or further right.</li>
</ul>
${note('key', `Sorting by end makes the greedy simpler: no "shrink" step is needed. Sorting by start works too, but then you must pull the arrow left when a shorter balloon appears inside the group.`)}`,

  approaches: [
    {
      name: 'Sort by start, shrink the arrow position',
      code: '452a',
      algorithm: [
        `Sort balloons by start with ${c('Integer.compare(a[0], b[0])')}.`,
        `Set ${c('arrows = 1')} and ${c('pointer = points[0][1]')} (end of the first balloon).`,
        `For each next balloon ${c('current')}:`,
        `&nbsp;&nbsp;If ${c('current[0] > pointer')}: it can't share the current arrow. ${c('arrows++')}, ${c('pointer = current[1]')}.`,
        `&nbsp;&nbsp;Else it overlaps. If ${c('current[1] < pointer')}, move the arrow left: ${c('pointer = current[1]')}.`,
        `Return ${c('arrows')}.`,
      ],
      complexity: { time: 'O(n log n)', space: 'O(log n)', why: 'Sorting dominates. The scan is one pass. Only the sort uses extra stack space.' },
      notes: note('tip', `Using ${c('Integer.compare')} instead of ${c('a[0] - b[0]')} is important here. Values go from −2³¹ to 2³¹−1, so subtraction can overflow and sort wrongly. The commented-out ${c('List<int[]> pointer')} lines can be deleted.`),
    },
    {
      name: 'Sort by end, shoot at each end',
      code: '452b',
      algorithm: [
        `Sort balloons by end with ${c('Integer.compare(a[1], b[1])')}.`,
        `Set ${c('arrows = 1')} and ${c('arrowPosition = points[0][1]')}.`,
        `For each next balloon: if ${c('points[i][0] > arrowPosition')}, the arrow misses it. ${c('arrows++')} and ${c('arrowPosition = points[i][1]')}. Otherwise it is already popped.`,
        `Return ${c('arrows')}.`,
      ],
      complexity: { time: 'O(n log n)', space: 'O(log n)', why: 'Sorting dominates; the scan is a single pass with O(1) extra variables.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Given ranges on a line, find the minimum number of points so that every range contains at least one point.'],
    ['Greedy choice', 'Look at the range that ends first. It needs a point somewhere inside it. Putting the point at its end is never worse, because that point reaches as far right as possible.'],
    ['Approach', 'Sort by end. Put the first arrow at the first end. Walk forward: if a balloon starts after the arrow, it needs a new arrow at its own end. Otherwise it is already popped.'],
    ['Alternative', 'Sort by start and keep the minimum end of the current group. If a balloon starts after that minimum end, start a new group. Same answer.'],
    ['Overflow detail', 'Coordinates can be close to the int limits, so I compare with Integer.compare, not by subtracting.'],
    ['Complexity', 'O(n log n) for sorting, O(1) extra besides the sort.'],
    ['Edge cases', 'Touching balloons like [1,2] and [2,3] share an arrow, because the check is strictly greater than. One balloon needs one arrow.'],
  ],
};
