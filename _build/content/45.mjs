import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(nums, trace) {
  let jumps = 0, curEnd = 0, maxReach = 0;
  const n = nums.length - 1;
  for (let i = 0; i < n; i++) {
    const before = { maxReach, curEnd, jumps };
    maxReach = Math.max(maxReach, i + nums[i]);
    let hit = false, brk = false;
    if (i === curEnd) {
      hit = true;
      jumps++;
      curEnd = maxReach;
      if (curEnd >= n) brk = true;
    }
    trace && trace.push({ i, v: nums[i], reachHere: i + nums[i], maxReach, hit, jumps, curEnd, brk, before });
    if (brk) break;
  }
  return jumps;
}

// Brute force: BFS shortest path (problem guarantees the end is reachable)
function brute(nums) {
  const n = nums.length;
  const dist = Array(n).fill(Infinity);
  dist[0] = 0;
  for (let i = 0; i < n; i++) {
    if (dist[i] === Infinity) continue;
    for (let s = 1; s <= nums[i] && i + s < n; s++) dist[i + s] = Math.min(dist[i + s], dist[i] + 1);
  }
  return dist[n - 1];
}

export function tests() {
  const ex = [
    [[2, 3, 1, 1, 4], 2],
    [[2, 3, 0, 1, 4], 2],
  ];
  for (const [inp, out] of ex) if (solve(inp) !== out) return `example failed ${A(inp)}`;
  let done = 0;
  while (done < 2000) {
    const n = 1 + Math.floor(Math.random() * 10);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 4));
    const b = brute(a);
    if (b === Infinity) continue; // LeetCode guarantees the end is reachable
    done++;
    if (solve(a) !== b) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const input = [2, 3, 1, 1, 4];
  const tr = [];
  const res = solve(input, tr);
  const n = input.length - 1;
  const rows = tr.map((r) => [
    r.i,
    r.v,
    `max(${r.before.maxReach}, ${r.i}+${r.v}) = ${r.maxReach}`,
    r.before.curEnd,
    r.hit
      ? `<b>i == curEnd → jump! jumps = ${r.jumps}, curEnd = ${r.curEnd}</b>${r.brk ? ` (${r.curEnd} ≥ ${n} → break)` : ''}`
      : 'not at the edge yet → keep scanning',
    r.jumps,
  ]);
  return `
<p>Input: ${c('nums = ' + A(input))}. Start with ${c('jumps = 0, curEnd = 0, maxReach = 0')}. The last index is ${c('n = ' + n)}, so ${c('i')} runs from 0 to ${n - 1}.</p>
${table(['i', 'nums[i]', 'maxReach', 'curEnd (before)', 'what happens', 'jumps'], rows, { hlRows: tr.map((r, k) => (r.hit ? k : -1)).filter((k) => k >= 0) })}
${arr(input, { hl: { 0: 'focus', 1: 'good', 2: 'good', 3: 'warn', 4: 'warn' }, ptr: { 0: 'jump 0', 1: 'zone 1', 2: 'zone 1', 3: 'zone 2', 4: 'zone 2' } })}
${cap('Zone 0 = index 0. One jump reaches zone 1 (indices 1–2). From zone 1, the farthest reach is 4, so zone 2 covers indices 3–4, which includes the end.')}
<p><b>Output:</b> ${c(String(res))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 45,
  pattern: ['Greedy', 'BFS by levels'],
  explain: `
<p>Same setup as Jump Game: each number is the <b>maximum</b> jump length from that spot, and you start at index 0.</p>
<p>This time the problem <b>promises</b> you can reach the last index. Your job: return the <b>smallest number of jumps</b> needed to get there.</p>`,

  intuition: `
<p>Think of the array in <b>zones</b> (like levels in a tree):</p>
<ul>
<li>Zone 0: where you are with 0 jumps (just index 0).</li>
<li>Zone 1: all indices you can reach with exactly 1 jump.</li>
<li>Zone 2: all indices you can reach with 2 jumps, and so on.</li>
</ul>
${arr([2, 3, 1, 1, 4], { hl: { 0: 'focus', 1: 'good', 2: 'good', 3: 'warn', 4: 'warn' }, ptr: { 0: 'Z0', 1: 'Z1', 2: 'Z1', 3: 'Z2', 4: 'Z2' } })}
${cap('Each zone is a continuous block. The answer is the number of the zone that contains the last index.')}
<p>While walking through the current zone, we keep track of ${c('maxReach')}: the farthest index any spot in this zone can reach. That is where the <b>next zone ends</b>.</p>
<p>When ${c('i')} reaches ${c('curEnd')} (the end of the current zone), we must take one more jump. The new zone ends at ${c('maxReach')}.</p>
${flow(['Scan i through the zone', 'Update maxReach', 'i == curEnd?', 'jumps++, curEnd = maxReach', 'curEnd ≥ last? stop'])}
${note('key', `We don't decide <i>where</i> to land. We only count how many zones we pass through. This is BFS without a queue.`)}
${note('tip', `The loop stops at ${c('n - 1')} (one before the last index). If ${c('i')} reached the last index we would already be at the goal, and counting a jump there would be wrong.`)}`,

  approaches: [
    {
      name: 'Greedy zones (implicit BFS)',
      code: '45',
      algorithm: [
        `Set ${c('jumps = 0')}, ${c('curEnd = 0')} (end of the current zone), ${c('maxReach = 0')}.`,
        `Let ${c('n = nums.length - 1')}. For ${c('i')} from 0 to ${c('n - 1')}:`,
        `&nbsp;&nbsp;Update ${c('maxReach = max(maxReach, i + nums[i])')}.`,
        `&nbsp;&nbsp;If ${c('i == curEnd')}: increase ${c('jumps')}, set ${c('curEnd = maxReach')}. If ${c('curEnd >= n')}, stop early.`,
        `Return ${c('jumps')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each index is visited at most once. Only three variables.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Each value is my max jump. The end is always reachable. I want the minimum number of jumps from index 0 to the last index.'],
    ['Brute force first', 'A DP where dp[i] is the min jumps to reach i, trying all jumps from each index, is O(n²).'],
    ['Key observation', 'Indices reachable with k jumps form one continuous block. So this is BFS where each level is a range of indices.'],
    ['The approach', 'I scan left to right, tracking maxReach (farthest index the current level can reach) and curEnd (end of the current level). When i hits curEnd, I jump: jumps++ and curEnd = maxReach.'],
    ['Why loop to n-1', 'If I count a jump when standing on the last index, I would add one extra jump. Stopping before it avoids that.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Edge cases', 'Length 1: the loop never runs, answer is 0. Big first value: one jump reaches the end and we break early.'],
  ],
};
