import { c, note, flow, table, cap, arr, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function rob(nums, trace) {
  if (nums.length === 1) return nums[0];
  const dp = new Array(nums.length).fill(0);
  dp[0] = nums[0];
  dp[1] = Math.max(nums[0], nums[1]);
  for (let i = 2; i < nums.length; i++) {
    const skip = dp[i - 1], take = nums[i] + dp[i - 2];
    dp[i] = Math.max(skip, take);
    trace && trace.push({ i, skip, take, val: dp[i], dp: dp.slice() });
  }
  return dp[nums.length - 1];
}

// Independent reference: try every subset of houses with no two neighbours.
function brute(nums) {
  const n = nums.length;
  let best = 0;
  for (let m = 0; m < 1 << n; m++) {
    if (m & (m >> 1)) continue;
    let s = 0;
    for (let i = 0; i < n; i++) if (m & (1 << i)) s += nums[i];
    best = Math.max(best, s);
  }
  return best;
}

export function tests() {
  if (rob([1, 2, 3, 1]) !== 4) return 'example 1 failed';
  if (rob([2, 7, 9, 3, 1]) !== 12) return 'example 2 failed';
  if (rob([5]) !== 5) return 'single house failed';
  if (rob([0]) !== 0) return 'single zero failed';
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 14);
    const nums = Array.from({ length: n }, () => Math.floor(Math.random() * (Math.random() < 0.2 ? 3 : 401)));
    if (rob(nums) !== brute(nums)) return `mismatch on ${A(nums)}`;
  }
  return true;
}

function dryRun() {
  const nums = [2, 7, 9, 3, 1];
  const tr = [];
  const out = rob(nums, tr);
  const rows = [
    [c('i = 0'), '—', '—', c('dp[0] = nums[0]'), '<b>2</b>'],
    [c('i = 1'), '—', '—', c('dp[1] = max(2, 7)'), '<b>7</b>'],
    ...tr.map((s) => [
      c(`i = ${s.i}`),
      `${c(`dp[${s.i - 1}]`)} = ${s.skip}`,
      `${c(`nums[${s.i}] + dp[${s.i - 2}]`)} = ${nums[s.i]} + ${s.take - nums[s.i]} = ${s.take}`,
      s.take > s.skip ? '<b>rob</b> house ' + s.i : s.take === s.skip ? 'tie' : '<b>skip</b> house ' + s.i,
      `<b>${s.val}</b>`,
    ]),
  ];
  const dp = tr[tr.length - 1].dp;
  return `
<p>Example 2: ${c('nums = [2, 7, 9, 3, 1]')}. ${c('dp[i]')} = the most money from houses ${c('0 … i')}.</p>
${arr(nums, { label: 'nums' })}
${table(['step', 'skip house i', 'rob house i', 'choice', 'dp[i]'], rows)}
${arr(dp, { label: 'dp', hl: { 4: 'good' } })}
${cap(`dp only goes up or stays the same: more houses can never mean less money.`)}
<h4>Which houses?</h4>
${arr(nums, { label: 'nums', hl: { 0: 'good', 2: 'good', 4: 'good', 1: 'dim', 3: 'dim' } })}
${cap(`Walking back: dp[4] = 12 came from "rob 4" (1 + dp[2]), dp[2] = 11 came from "rob 2" (9 + dp[0]). So houses 0, 2, 4: 2 + 9 + 1 = 12.`)}
<p><b>Output:</b> ${c(String(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 198,
  pattern: ['Dynamic Programming', '1D DP'],
  explain: `
<p>Houses stand in a row. ${c('nums[i]')} is the money in house ${c('i')}. You can't rob <b>two neighbouring houses</b> (the alarm goes off). What is the most money you can take?</p>
${note('info', `At least 1 house, at most 100. Every amount is 0 to 400, so nothing is negative.`)}`,

  intuition: `
<p>Stand at house ${c('i')}. There are only two choices:</p>
<ul>
<li><b>Skip it.</b> The best you can have is whatever was best up to house ${c('i − 1')}: ${c('dp[i − 1]')}.</li>
<li><b>Rob it.</b> Then house ${c('i − 1')} is off limits, so add its money to the best up to ${c('i − 2')}: ${c('nums[i] + dp[i − 2]')}.</li>
</ul>
<p>Take the larger: ${c('dp[i] = max(dp[i − 1], nums[i] + dp[i − 2])')}.</p>
${flow(['dp[0] = nums[0]', 'dp[1] = max(nums[0], nums[1])', 'dp[i] = max(skip, rob)', 'answer dp[n − 1]'])}
${note('key', `Greedy ideas like "take every other house" fail: in ${c('[2, 1, 1, 2]')} the best is houses 0 and 3 (= 4), which aren't every other one. DP tries both choices at every house.`)}`,

  approaches: [
    {
      name: 'Bottom-up DP table',
      code: '198',
      algorithm: [
        `If there is one house, return ${c('nums[0]')}.`,
        `Make ${c('dp')} of size ${c('n')}. ${c('dp[0] = nums[0]')}, ${c('dp[1] = max(nums[0], nums[1])')}.`,
        `For ${c('i = 2 … n − 1')}: ${c('dp[i] = max(dp[i − 1], nums[i] + dp[i − 2])')}.`,
        `Return ${c('dp[n − 1]')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'One pass with constant work per house. The table has n entries.' },
      notes:
        note('info', `Why the ${c('nums.length == 1')} check? The next lines read ${c('nums[1]')} and write ${c('dp[1]')}. With one house, index 1 doesn't exist, so Java would throw ${c('ArrayIndexOutOfBoundsException')}. The early return avoids that.`) +
        note('tip', `Each step only uses the last two dp values, so two variables (${c('prev2')}, ${c('prev1')}) are enough for O(1) space.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Pick a set of houses with no two adjacent, maximizing the total money.'],
    ['Choice at each house', 'Either skip house i and keep the best up to i − 1, or rob it and add its money to the best up to i − 2.'],
    ['Recurrence', 'dp[i] = max(dp[i − 1], nums[i] + dp[i − 2]), with dp[0] = nums[0] and dp[1] = max(nums[0], nums[1]).'],
    ['Edge case', 'One house: return nums[0] directly, because dp[1] would be out of bounds.'],
    ['Why not greedy', 'Taking all even or all odd houses misses answers like [2, 1, 1, 2], where the best is the two ends.'],
    ['Complexity', 'O(n) time, O(n) space; O(1) with two rolling variables.'],
    ['Follow-up', 'House Robber II puts the houses in a circle: run this twice, once without the first house and once without the last.'],
  ],
};
