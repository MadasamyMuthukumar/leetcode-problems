import { c, arr, note, flow, table, cap, A, same } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(ratings, trace) {
  const n = ratings.length;
  const ans = new Array(n).fill(1);
  trace && trace.push({ phase: 'init', ans: [...ans] });
  for (let i = 1; i < n; i++) {
    const old = ans[i];
    if (ratings[i] > ratings[i - 1]) ans[i] = ans[i - 1] + 1;
    trace && trace.push({ phase: 'L', i, cmp: `${ratings[i]} > ${ratings[i - 1]}`, yes: ratings[i] > ratings[i - 1], old, now: ans[i], ans: [...ans] });
  }
  let total = 0;
  for (let i = n - 2; i >= 0; i--) {
    const old = ans[i];
    const yes = ratings[i] > ratings[i + 1];
    if (yes) ans[i] = Math.max(ans[i], ans[i + 1] + 1);
    total += ans[i + 1];
    trace && trace.push({ phase: 'R', i, cmp: `${ratings[i]} > ${ratings[i + 1]}`, yes, old, now: ans[i], added: ans[i + 1], total, ans: [...ans] });
  }
  return total + ans[0];
}

// Brute force: keep fixing violations until stable (always converges to the minimum).
function brute(r) {
  const n = r.length, a = new Array(n).fill(1);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n; i++) {
      if (i > 0 && r[i] > r[i - 1] && a[i] <= a[i - 1]) { a[i] = a[i - 1] + 1; changed = true; }
      if (i < n - 1 && r[i] > r[i + 1] && a[i] <= a[i + 1]) { a[i] = a[i + 1] + 1; changed = true; }
    }
  }
  return a.reduce((x, y) => x + y, 0);
}

export function tests() {
  const ex = [[[1, 0, 2], 5], [[1, 2, 2], 4]];
  for (const [inp, out] of ex) if (solve(inp) !== out) return `example failed ${A(inp)}`;
  for (let t = 0; t < 2000; t++) {
    const n = 1 + Math.floor(Math.random() * 10);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 5));
    if (solve(a) !== brute(a)) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const input = [1, 0, 2];
  const tr = [];
  const res = solve(input, tr);
  const L = tr.filter((r) => r.phase === 'L');
  const R = tr.filter((r) => r.phase === 'R');
  const afterL = L.length ? L[L.length - 1].ans : tr[0].ans;
  const finalAns = R.length ? R[R.length - 1].ans : afterL;
  const lastTotal = R.length ? R[R.length - 1].total : 0;
  return `
<p>Input: ${c('ratings = ' + A(input))}. Every child starts with 1 candy: ${c('ans = ' + A(tr[0].ans))}.</p>
<h4>Pass 1: left → right (look at the left neighbour)</h4>
${table(['i', 'ratings[i] > ratings[i-1]?', 'ans[i] before', 'ans[i] after', 'ans'],
  L.map((r) => [r.i, `${r.cmp} → ${r.yes ? 'yes' : 'no'}`, r.old, r.now, c(A(r.ans))]))}
<h4>Pass 2: right → left (look at the right neighbour) and add up</h4>
${table(['i', 'ratings[i] > ratings[i+1]?', 'ans[i] before', 'ans[i] after', 'add ans[i+1]', 'total'],
  R.map((r) => [r.i, `${r.cmp} → ${r.yes ? 'yes' : 'no'}`, r.old, r.now, r.added, r.total]))}
${arr(finalAns, { label: 'candies', hl: Object.fromEntries(finalAns.map((_, i) => [i, 'good'])) })}
${arr(input, { label: 'ratings', idx: false })}
${cap('Final candies under each child.')}
<p>The loop added every ${c('ans[i+1]')}, so ${c('ans[0]')} is still missing. Return ${c(`total + ans[0] = ${lastTotal} + ${finalAns[0]}`)} = <b>${res}</b>. ✔ Matches the expected output.</p>`;
}

export default {
  id: 135,
  pattern: ['Greedy', 'Two Passes'],
  explain: `
<p>Children stand in a line. Each child has a rating (a score). You hand out candies with two rules:</p>
<ul>
<li>Every child gets <b>at least 1</b> candy.</li>
<li>If a child has a <b>higher rating than a neighbour</b> (left or right), that child must get <b>more candies</b> than that neighbour.</li>
</ul>
<p>Find the <b>smallest total</b> number of candies that follows both rules.</p>
${note('info', `Equal ratings have no rule. In ${c('[1,2,2]')} the last child can get just 1 candy, even though the child next to them gets 2.`)}`,

  intuition: `
<p>Each child has two neighbours, so there are two kinds of rules: one with the <b>left</b> neighbour and one with the <b>right</b> neighbour. Handling both at once is hard. Handling them one at a time is easy.</p>
${flow(['Give everyone 1', 'Left → right: fix the left rule', 'Right → left: fix the right rule', 'Add it all up'])}
<ul>
<li><b>Pass 1 (left to right):</b> if a child beats the left neighbour, give them ${c('left + 1')}. Now every "uphill" from left is correct.</li>
<li><b>Pass 2 (right to left):</b> if a child beats the right neighbour, they need at least ${c('right + 1')}. But they may already have more from pass 1, so take the <b>max</b> of the two. Taking the max keeps the left rule true too.</li>
</ul>
${arr([1, 3, 4, 5, 2], { label: 'ratings', idx: false })}
${arr([1, 2, 3, 4, 1], { label: 'pass 1', idx: false, hl: { 1: 'focus', 2: 'focus', 3: 'focus' } })}
${arr([1, 2, 3, 4, 1], { label: 'pass 2', idx: false, hl: { 3: 'good' } })}
${cap('Child with rating 5 has 4 candies after pass 1. Pass 2 says "need at least 1 + 1 = 2". max(4, 2) = 4, so we keep 4. Using max means we never break pass 1.')}
${note('key', 'We only ever give the minimum needed: each value is the length of the longest "climb" that ends at that child, from either side.')}`,

  approaches: [
    {
      name: 'Two passes (left pass, then right pass)',
      code: '135',
      algorithm: [
        `Create ${c('ans')} of size n and fill it with 1 (every child gets 1).`,
        `Go from ${c('i = 1')} to ${c('n-1')}. If ${c('ratings[i] > ratings[i-1]')}, set ${c('ans[i] = ans[i-1] + 1')}.`,
        `Set ${c('total = 0')}. Go from ${c('i = n-2')} down to ${c('0')}.`,
        `&nbsp;&nbsp;If ${c('ratings[i] > ratings[i+1]')}, set ${c('ans[i] = max(ans[i], ans[i+1] + 1)')}.`,
        `&nbsp;&nbsp;Add ${c('ans[i+1]')} to ${c('total')} (that value is now final).`,
        `Return ${c('total + ans[0]')}, because ${c('ans[0]')} was never added inside the loop.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Two simple passes over the array. The ans array holds n values.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Each child gets at least one candy, and a child with a higher rating than a neighbour must get more than that neighbour. I want the minimum total.'],
    ['Brute force first', 'Start everyone at 1 and keep fixing broken rules until nothing changes. That works but can take O(n²) time.'],
    ['Key observation', 'The rule has two sides. If I satisfy the left-neighbour rule in one pass and the right-neighbour rule in another pass, I satisfy both.'],
    ['The approach', 'Pass 1 left to right: if rating beats left, candies = left + 1. Pass 2 right to left: if rating beats right, candies = max(current, right + 1). The max keeps pass 1 valid.'],
    ['Small trick in my code', 'I add up the total during the second pass. ans[i+1] is final once I move past it, so I add it then, and add ans[0] at the end.'],
    ['Complexity', 'O(n) time and O(n) space for the candies array.'],
    ['Edge cases', 'One child: the second loop does not run, and I return ans[0] = 1. Equal neighbours: no rule, so they can drop back to 1.'],
  ],
};
