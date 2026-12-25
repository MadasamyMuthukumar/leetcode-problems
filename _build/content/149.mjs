import { c, note, flow, table, cap, esc } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (32-bit int math via | 0 and Math.imul) ----
function maxPoints(points, trace) {
  const n = points.length;
  if (n <= 2) return n;
  let ans = 2;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let temp = 2;
      const hits = [];
      for (let k = j + 1; k < n; k++) {
        const y2_y1 = (points[j][1] - points[i][1]) | 0;
        const x3_x1 = (points[k][0] - points[i][0]) | 0;
        const y3_y1 = (points[k][1] - points[i][1]) | 0;
        const x2_x1 = (points[j][0] - points[i][0]) | 0;
        const x = Math.imul(y2_y1, x3_x1);
        const y = Math.imul(y3_y1, x2_x1);
        if (x === y) { temp++; hits.push(k); }
      }
      trace && trace.push({ i, j, temp, hits });
      ans = Math.max(temp, ans);
    }
  }
  return ans;
}

// Independent reference: for each anchor, group the others by reduced slope (dy/g, dx/g)
function ref(points) {
  const n = points.length;
  if (n <= 2) return n;
  const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  let best = 1;
  for (let i = 0; i < n; i++) {
    const m = new Map();
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      let dx = points[j][0] - points[i][0], dy = points[j][1] - points[i][1];
      const g = gcd(dx, dy);
      dx /= g; dy /= g;
      if (dx < 0 || (dx === 0 && dy < 0)) { dx = -dx; dy = -dy; }
      const key = `${dx}/${dy}`;
      m.set(key, (m.get(key) || 0) + 1);
      best = Math.max(best, m.get(key) + 1);
    }
  }
  return best;
}

export function tests() {
  if (maxPoints([[1, 1], [2, 2], [3, 3]]) !== 3) return 'example 1';
  if (maxPoints([[1, 1], [3, 2], [5, 3], [4, 1], [2, 3], [1, 4]]) !== 4) return 'example 2';
  if (maxPoints([[0, 0]]) !== 1 || maxPoints([[0, 0], [5, 7]]) !== 2) return 'tiny inputs';
  const rnd = (n) => Math.floor(Math.random() * n);
  for (let t = 0; t < 2500; t++) {
    const R = 2 + rnd(6), n = 1 + rnd(12), seen = new Set(), pts = [];
    while (pts.length < n && seen.size < (2 * R + 1) ** 2) {
      const p = [rnd(2 * R + 1) - R, rnd(2 * R + 1) - R];
      if (!seen.has(p.join())) { seen.add(p.join()); pts.push(p); }
    }
    if (maxPoints(pts) !== ref(pts)) return `mismatch ${JSON.stringify(pts)}`;
  }
  // extreme coordinates: products stay within int range
  const big = [[-10000, -10000], [10000, 10000], [0, 0], [10000, -10000], [-10000, 10000], [1, 1]];
  if (maxPoints(big) !== ref(big)) return 'extreme coords';
  return true;
}

function plot(points, line, hl) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const minX = Math.min(...xs, 0), maxX = Math.max(...xs), minY = Math.min(...ys, 0), maxY = Math.max(...ys);
  const S = 38, PAD = 24;
  const W = (maxX - minX) * S + PAD * 2, H = (maxY - minY) * S + PAD * 2;
  const X = (x) => PAD + (x - minX) * S, Y = (y) => H - PAD - (y - minY) * S;
  let g = '';
  for (let x = minX; x <= maxX; x++) g += `<line x1="${X(x)}" y1="${Y(minY)}" x2="${X(x)}" y2="${Y(maxY)}" class="te" style="opacity:.35"/>`;
  for (let y = minY; y <= maxY; y++) g += `<line x1="${X(minX)}" y1="${Y(y)}" x2="${X(maxX)}" y2="${Y(y)}" class="te" style="opacity:.35"/>`;
  if (line) {
    const [a, b] = line.map((k) => points[k]);
    const dx = b[0] - a[0], dy = b[1] - a[1], L = 20;
    g += `<line x1="${X(a[0] - dx * L)}" y1="${Y(a[1] - dy * L)}" x2="${X(a[0] + dx * L)}" y2="${Y(a[1] + dy * L)}" class="te hot"/>`;
  }
  points.forEach((p, k) => {
    g += `<g class="tnode ${hl[k] || ''}"><circle cx="${X(p[0])}" cy="${Y(p[1])}" r="9"/><text x="${X(p[0])}" y="${Y(p[1]) + 4}" style="font-size:10px">${k}</text></g>`;
  });
  return `<div class="gw"><svg class="tree" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="points"><clipPath id="c149"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath><g clip-path="url(#c149)">${g}</g></svg></div>`;
}

function dryRun() {
  const pts = [[1, 1], [3, 2], [5, 3], [4, 1], [2, 3], [1, 4]];
  const tr = [];
  const res = maxPoints(pts, tr);
  const best = tr.reduce((b, s) => (s.temp > b.temp ? s : b), tr[0]);
  const hl = { [best.i]: 'good', [best.j]: 'good' };
  best.hits.forEach((k) => (hl[k] = 'good'));
  const rows = tr.filter((s) => s.i <= 1).map((s) => [
    c(`(${s.i},${s.j})`),
    `${c(`[${pts[s.i]}]`)} & ${c(`[${pts[s.j]}]`)}`,
    s.hits.length ? s.hits.map((k) => c(`${k}:[${pts[k]}]`)).join(' ') : '—',
    `<b>${s.temp}</b>`,
  ]);
  const [a, b] = [pts[0], pts[1]];
  const k = 2, p = pts[k];
  const lhs = (b[1] - a[1]) * (p[0] - a[0]), rhs = (p[1] - a[1]) * (b[0] - a[0]);
  return `
<p>Example 2. Points are numbered 0–5. For every pair ${c('(i, j)')} we count how many later points ${c('k > j')} lie on the line through them.</p>
${plot(pts, [best.i, best.j], hl)}
${cap(`The winning line goes through points ${[best.i, best.j, ...best.hits].join(', ')} (green): ${c('x + y = 5')}. That's 4 points.`)}
<h4>The cross-multiplication test</h4>
<p>Point ${c('k')} is on the line through ${c('i')} and ${c('j')} when the slopes match: ${c('(y2-y1)/(x2-x1) = (y3-y1)/(x3-x1)')}. Cross-multiplying avoids division (and division by zero for vertical lines):</p>
${table(['check', 'value'], [
  ['i=0 [1,1], j=1 [3,2], k=2 [5,3]', ''],
  [c('(y2-y1)·(x3-x1)'), `(2-1)·(5-1) = <b>${lhs}</b>`],
  [c('(y3-y1)·(x2-x1)'), `(3-1)·(3-1) = <b>${rhs}</b>`],
  ['equal?', lhs === rhs ? '✔ yes → on the line, temp++' : '✘ no'],
], { compact: true })}
<h4>Pairs that start at points 0 and 1</h4>
${table(['(i, j)', 'line through', 'later points on it', 'temp'], rows, { compact: true })}
${cap(`Pair (0, 1) finds the line ${c('[1,1] → [3,2] → [5,3]')} with 3 points. Pair (${best.i}, ${best.j}) finds ${best.hits.length} more points on its line, so ${c('temp = ' + best.temp)}. The code checks all 15 pairs; ${best.temp} is the best.`)}
<p><b>Output:</b> ${c(String(res))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 149,
  pattern: ['Math', 'Geometry', 'Brute force'],
  explain: `
<p>Given up to 300 distinct points on a grid, find the largest number of them that sit on one straight line.</p>
<ul>
<li>Any two points make a line, so the answer is at least ${c('min(n, 2)')}.</li>
<li>Lines can be vertical, horizontal or any slope.</li>
</ul>`,

  intuition: `
<p>Two points fix a line. So pick every pair ${c('(i, j)')}, then count the other points on that line.</p>
${flow(['pick i < j', 'for each k > j', 'same slope as i→j?', 'temp++', 'keep the max'])}
${note('key', `Compare slopes by <b>cross-multiplying</b>: ${c('(y2-y1)·(x3-x1) == (y3-y1)·(x2-x1)')}. No division means no floating-point error and no divide-by-zero for vertical lines.`)}
${note('info', `Only ${c('k > j')} is needed. If the best line's points are ${c('p1 < p2 < … < pm')} by index, the pair ${c('(p1, p2)')} sees all of ${c('p3 … pm')} as later points.`)}`,

  approaches: [
    {
      name: 'Every pair + check later points (cross-multiplication)',
      code: '149',
      algorithm: [
        `If ${c('n <= 2')}, return ${c('n')}.`,
        `Set ${c('ans = 2')}. For every ${c('i < j')}: start ${c('temp = 2')} (the two points themselves).`,
        `&nbsp;&nbsp;For every ${c('k > j')}: if ${c('(yj-yi)·(xk-xi) == (yk-yi)·(xj-xi)')}, do ${c('temp++')}.`,
        `&nbsp;&nbsp;Update ${c('ans = max(ans, temp)')}.`,
        `Return ${c('ans')}.`,
      ],
      complexity: { time: 'O(n³)', space: 'O(1)', why: 'Three nested loops over the points. With n ≤ 300 that is about 4.5 million checks, which is fast enough.' },
      notes: note('info', `Overflow check: coordinates are within ±10<sup>4</sup>, so each difference is within ±2·10<sup>4</sup> and each product within ±4·10<sup>8</sup>. That fits in an ${c('int')} (limit ≈ 2.1·10<sup>9</sup>), so the ${c('int')} math is safe. The page's port mirrors Java's 32-bit math with ${c('Math.imul')} to be sure.`) +
        note('tip', `Faster O(n²) version: for each anchor ${c('i')}, put every other point's slope into a ${c('HashMap')}. Store the slope as a reduced fraction ${c('(dy/g, dx/g)')} with ${c('g = gcd(dx, dy)')} and a fixed sign. The biggest bucket + 1 is the best line through ${c('i')}.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the most points that lie on a single straight line.'],
    ['Key fact', 'Two points define a line, so I can enumerate lines by enumerating pairs.'],
    ['Collinearity test', 'Cross-multiply the slopes: (y2-y1)(x3-x1) == (y3-y1)(x2-x1). That handles vertical lines and avoids floating point.'],
    ['Algorithm', 'For each pair i<j, count later points k>j on their line; keep the maximum. Start counts at 2.'],
    ['Complexity', 'O(n³) time, O(1) space. Fine for n ≤ 300.'],
    ['Overflow', 'Differences are at most 2·10^4, products at most 4·10^8, which fit in an int.'],
    ['Better', 'O(n²) with a slope HashMap per anchor, storing reduced (dy, dx) fractions via gcd so equal slopes share a key.'],
  ],
};
