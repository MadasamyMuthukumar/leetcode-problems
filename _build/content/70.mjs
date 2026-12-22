import { c, note, flow, table, cap, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function climbStairs(n, trace) {
  const dp = new Array(n + 1).fill(0);
  dp[0] = 1;
  for (let i = 1; i <= n; i++) {
    dp[i] += dp[i - 1];
    if (i >= 2) dp[i] += dp[i - 2];
    trace && trace.push({ i, from1: dp[i - 1], from2: i >= 2 ? dp[i - 2] : null, val: dp[i] });
  }
  return dp[n];
}

// Independent reference: count every sequence of 1s and 2s that sums to n.
function brute(n) {
  if (n < 0) return 0;
  if (n === 0) return 1;
  return brute(n - 1) + brute(n - 2);
}

export function tests() {
  if (climbStairs(2) !== 2) return 'example 1 failed';
  if (climbStairs(3) !== 3) return 'example 2 failed';
  for (let n = 1; n <= 25; n++) if (climbStairs(n) !== brute(n)) return `mismatch n=${n}`;
  if (climbStairs(45) !== 1836311903) return 'n=45 wrong';
  return true;
}

function dryRun() {
  const n = 5;
  const tr = [];
  const out = climbStairs(n, tr);
  const dp = [1, ...tr.map((s) => s.val)];
  const rows = tr.map((s) => [
    c(`i = ${s.i}`),
    c(`dp[${s.i - 1}] = ${s.from1}`),
    s.from2 === null ? '<i>i &lt; 2, skip</i>' : c(`dp[${s.i - 2}] = ${s.from2}`),
    `<b>${s.val}</b>`,
  ]);
  return `
<p>Let's run ${c('n = 5')} (bigger than the examples so the pattern is visible). ${c('dp[0] = 1')}: there is one way to "climb" zero steps, by doing nothing.</p>
${table(['step', 'last move was 1 step', 'last move was 2 steps', 'dp[i]'], rows)}
${arr(dp, { label: 'dp', hl: { 5: 'good' } })}
${cap(`Each value is the sum of the two before it: the Fibonacci numbers.`)}
<h4>Check n = 3 by hand</h4>
${table(['way', 'moves'], [['1', '1 + 1 + 1'], ['2', '1 + 2'], ['3', '2 + 1']], { compact: true })}
${cap(`dp[3] = 3 ✔ (example 2).`)}
<p><b>Output for n = 5:</b> ${c(String(out))}.</p>`;
}

export default {
  id: 70,
  pattern: ['Dynamic Programming', 'Fibonacci'],
  explain: `
<p>A staircase has ${c('n')} steps. Each move climbs ${c('1')} or ${c('2')} steps. How many different <b>sequences of moves</b> reach the top exactly?</p>
<p>Order matters: ${c('1 + 2')} and ${c('2 + 1')} are different ways.</p>
${note('info', `${c('n')} is at most 45, and the answer for 45 (1,836,311,903) still fits in an ${c('int')}.`)}`,

  intuition: `
<p>Think about the <b>last move</b> onto step ${c('i')}. It was either:</p>
<ul>
<li>a 1-step from step ${c('i − 1')}: there are ${c('dp[i − 1]')} ways to get there, or</li>
<li>a 2-step from step ${c('i − 2')}: there are ${c('dp[i − 2]')} ways to get there.</li>
</ul>
<p>These two groups never overlap, so ${c('dp[i] = dp[i − 1] + dp[i − 2]')}.</p>
${flow(['dp[0] = 1', 'dp[i] = dp[i−1] + dp[i−2]', 'answer dp[n]'])}
${note('key', `This is the Fibonacci sequence. Plain recursion would recompute the same steps again and again (exponential time). Filling a table bottom-up computes each step once.`)}`,

  approaches: [
    {
      name: 'Bottom-up DP table',
      code: '70',
      algorithm: [
        `Make ${c('dp')} of size ${c('n + 1')}. Set ${c('dp[0] = 1')}.`,
        `For ${c('i = 1 … n')}: add ${c('dp[i − 1]')} to ${c('dp[i]')}.`,
        `&nbsp;&nbsp;If ${c('i ≥ 2')}, also add ${c('dp[i − 2]')}.`,
        `Return ${c('dp[n]')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'One pass over the table, constant work per step. The table has n + 1 entries.' },
      notes: note('tip', `Starting from ${c('dp[0] = 1')} with the ${c('i ≥ 2')} check means no separate base cases for 1 and 2. Since each value only needs the previous two, you can keep two variables instead of the array for O(1) space.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Count the ordered sequences of 1-step and 2-step moves that add up to n.'],
    ['Recurrence', 'Look at the last move: it came from i − 1 or i − 2, so ways(i) = ways(i − 1) + ways(i − 2).'],
    ['Base case', 'ways(0) = 1, the empty sequence. That makes ways(1) = 1 and ways(2) = 2 come out naturally.'],
    ['Why DP', 'Naive recursion repeats subproblems and is exponential. A bottom-up table solves each once.'],
    ['Complexity', 'O(n) time, O(n) space; O(1) with two rolling variables.'],
    ['Related', 'It\'s Fibonacci. With k allowed step sizes, sum the last k entries instead.'],
  ],
};
