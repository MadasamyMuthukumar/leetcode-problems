import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(nums, trace) {
  let goal = nums.length - 1;
  for (let i = nums.length - 2; i >= 0; i--) {
    const reach = i + nums[i];
    const ok = reach >= goal;
    const before = goal;
    if (ok) goal = i;
    trace && trace.push({ i, v: nums[i], reach, before, ok, goal });
  }
  return goal === 0;
}

// Brute force: BFS/DP from the front
function brute(nums) {
  const n = nums.length;
  const can = Array(n).fill(false);
  can[0] = true;
  for (let i = 0; i < n; i++) {
    if (!can[i]) continue;
    for (let s = 1; s <= nums[i] && i + s < n; s++) can[i + s] = true;
  }
  return can[n - 1];
}

export function tests() {
  const ex = [
    [[2, 3, 1, 1, 4], true],
    [[3, 2, 1, 0, 4], false],
  ];
  for (const [inp, out] of ex) if (solve(inp) !== out) return `example failed ${A(inp)}`;
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 10);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 4));
    if (solve(a) !== brute(a)) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const out = [];
  for (const input of [[2, 3, 1, 1, 4], [3, 2, 1, 0, 4]]) {
    const tr = [];
    const res = solve(input, tr);
    const rows = tr.map((r) => [
      r.i,
      r.v,
      `${r.i} + ${r.v} = ${r.reach}`,
      r.before,
      r.ok ? `<b>${r.reach} ≥ ${r.before} → goal = ${r.i}</b>` : `${r.reach} &lt; ${r.before} → goal stays`,
      r.goal,
    ]);
    const hl = {};
    tr.forEach((r) => { hl[r.i] = r.ok ? 'good' : 'bad'; });
    hl[input.length - 1] = 'focus';
    out.push(`
<h4>Input: ${c('nums = ' + A(input))}</h4>
<p>Start with ${c('goal = ' + (input.length - 1))} (the last index). Walk ${c('i')} from ${c(String(input.length - 2))} down to ${c('0')}.</p>
${table(['i', 'nums[i]', 'farthest reach', 'goal (before)', 'check', 'goal (after)'], rows, { hlRows: tr.map((r, k) => (r.ok ? k : -1)).filter((k) => k >= 0) })}
${arr(input, { hl, ptr: { [input.length - 1]: 'end' } })}
${cap('Green = can reach the goal (becomes the new goal). Red = cannot reach the current goal.')}
<p>After the loop ${c('goal = ' + tr[tr.length - 1].goal)}, so the answer is <b>${res}</b>. ✔ Matches the expected answer.</p>`);
  }
  return out.join('');
}

export default {
  id: 55,
  pattern: ['Greedy', 'Array'],
  explain: `
<p>You stand at the first position (index 0) of an array. Each number tells you the <b>maximum</b> number of steps you can jump forward from that spot. You can jump fewer steps if you like.</p>
<p>Your job: say if you can reach the <b>last index</b>. Return ${c('true')} or ${c('false')}.</p>
${note('info', `A ${c('0')} is a trap: from there you cannot move at all. The question is really "can we jump over every trap?"`)}`,

  intuition: `
<p>Think <b>backwards</b>. The last index is our <b>goal</b>. Now ask for each earlier spot: "from here, can I reach the goal?"</p>
<p>If spot ${c('i')} can reach the goal (${c('i + nums[i] >= goal')}), then reaching ${c('i')} is just as good as reaching the end. So ${c('i')} becomes the <b>new goal</b>, and the goal moves left.</p>
${arr([2, 3, 1, 1, 4], { hl: { 4: 'focus', 3: 'good', 2: 'good', 1: 'good', 0: 'good' }, ptr: { 4: 'goal' } })}
${cap('The goal keeps moving left: 4 → 3 → 2 → 1 → 0. It reaches index 0, so the answer is true.')}
${flow(['goal = last index', 'Walk i from right to left', 'i + nums[i] ≥ goal?', 'goal = i', 'goal == 0 → true'])}
${note('key', `We only need the <b>closest</b> spot that can reach the goal. Any spot further left that can reach that closer spot can also reach the end.`)}`,

  approaches: [
    {
      name: 'Greedy: move the goal backwards',
      code: '55',
      algorithm: [
        `Set ${c('goal = n - 1')} (the last index).`,
        `For ${c('i')} from ${c('n - 2')} down to ${c('0')}:`,
        `&nbsp;&nbsp;If ${c('i + nums[i] >= goal')}, set ${c('goal = i')}.`,
        `After the loop, return ${c('true')} if ${c('goal == 0')}, else ${c('false')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One backward pass over the array and a single variable.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Each value is my max jump length. Starting at index 0, can I reach the last index?'],
    ['Brute force first', 'I could try every jump with recursion or DP, marking reachable indices. That is O(n²) in the worst case.'],
    ['Key observation', 'If index i can reach some index that can reach the end, then i can reach the end too. So I only track the leftmost index known to reach the end.'],
    ['The approach', 'Start with goal = last index. Walk backwards. Whenever i + nums[i] ≥ goal, move goal to i. At the end, check goal == 0.'],
    ['Why it is correct', 'goal always holds the leftmost index (seen so far) that can reach the end, so if 0 becomes the goal, the start can reach the end.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Edge cases', 'Array of length 1: the loop does not run, goal is already 0, return true. A 0 that cannot be jumped over makes the goal get stuck, so we return false.'],
  ],
};
