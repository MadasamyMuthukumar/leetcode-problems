import { c, note, flow, table, cap, arr, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function coinChange(coins, amount, trace) {
  const dp = new Array(amount + 1).fill(amount + 1);
  dp[0] = 0;
  for (let i = 1; i <= amount; i++) {
    const tries = [];
    for (const coin of coins) {
      if (i >= coin) {
        const before = dp[i];
        dp[i] = Math.min(dp[i], dp[i - coin] + 1);
        tries.push({ coin, from: dp[i - coin], cand: dp[i - coin] + 1, before, after: dp[i] });
      }
    }
    trace && trace.push({ i, tries, val: dp[i] });
  }
  return dp[amount] > amount ? -1 : dp[amount];
}

// Independent reference: BFS over amounts (each edge = one coin). Fewest edges from 0 to amount.
function bfs(coins, amount) {
  if (amount === 0) return 0;
  const seen = new Set([0]);
  let level = [0], steps = 0;
  while (level.length) {
    steps++;
    const next = [];
    for (const a of level) for (const coin of coins) {
      const b = a + coin;
      if (b === amount) return steps;
      if (b < amount && !seen.has(b)) { seen.add(b); next.push(b); }
    }
    level = next;
  }
  return -1;
}

export function tests() {
  if (coinChange([1, 2, 5], 11) !== 3) return 'example 1 failed';
  if (coinChange([2], 3) !== -1) return 'example 2 failed';
  if (coinChange([1], 0) !== 0) return 'example 3 failed';
  if (coinChange([2147483647], 2) !== -1) return 'huge coin failed';
  if (coinChange([186, 419, 83, 408], 6249) !== 20) return 'known case failed';
  for (let t = 0; t < 3000; t++) {
    const coins = [...new Set(Array.from({ length: 1 + Math.floor(Math.random() * 4) }, () => 1 + Math.floor(Math.random() * 12)))];
    const amount = Math.floor(Math.random() * 60);
    const got = coinChange(coins, amount), want = bfs(coins, amount);
    if (got !== want) return `mismatch coins=${A(coins)} amount=${amount}: got ${got}, want ${want}`;
  }
  return true;
}

function dryRun() {
  const coins = [1, 2, 5], amount = 11;
  const tr = [];
  const out = coinChange(coins, amount, tr);
  const INF = amount + 1;
  const show = (v) => (v === INF ? '∞' : v);
  const rows = tr.map((x) => {
    const parts = x.tries.map((t) => {
      const better = t.after < t.before;
      return `${c(`coin ${t.coin}`)}: dp[${x.i - t.coin}] + 1 = ${show(t.from) === '∞' ? '∞' : t.cand}${better ? ' ✔' : ''}`;
    });
    return [c(`i = ${x.i}`), parts.join('<br>'), `<b>${x.val}</b>`];
  });
  const dp = [0, ...tr.map((x) => x.val)];

  const tr2 = [];
  const out2 = coinChange([2], 3, tr2);
  const dp2 = [0, ...tr2.map((x) => x.val)].map((v) => (v === 4 ? '∞(4)' : v));
  return `
<p>Example 1: ${c('coins = [1, 2, 5]')}, ${c('amount = 11')}. ${c('dp[i]')} = fewest coins that make exactly ${c('i')}. Every entry starts at ${c('amount + 1 = 12')}, shown as ∞. ${c('dp[0] = 0')}.</p>
<p>For each amount ${c('i')}, try every coin as the <b>last</b> coin: the rest is ${c('i − coin')}, which is already solved. A ✔ marks the coin that lowered ${c('dp[i]')}.</p>
${table(['amount', 'try each coin as the last one', 'dp[i]'], rows, { compact: true })}
${arr(dp, { label: 'dp', hl: { 11: 'good', 5: 'focus', 10: 'focus' } })}
${cap(`Read the answer backwards: dp[11] = dp[10] + 1 (coin 1), dp[10] = dp[5] + 1 (coin 5), dp[5] = dp[0] + 1 (coin 5). So 11 = 5 + 5 + 1, 3 coins.`)}
<h4>Example 2: when it's impossible</h4>
${arr(dp2, { label: 'dp', hl: { 3: 'bad' } })}
${cap(`With only a 2-coin, odd amounts can't be made. dp[3] = min(4, dp[1] + 1) = min(4, 5) = 4. It's still bigger than amount 3, so the code returns -1.`)}
<p><b>Output:</b> ${c(String(out))} and ${c(String(out2))}. ✔ Both match.</p>`;
}

export default {
  id: 322,
  pattern: ['Dynamic Programming', 'Unbounded Knapsack'],
  explain: `
<p>You have coins of some values, and an unlimited number of each. What is the <b>fewest coins</b> that add up to exactly ${c('amount')}? Return ${c('-1')} if it can't be done.</p>
${note('info', `Up to 12 coin types. Coin values can be huge (up to 2³¹ − 1). ${c('amount')} is at most 10,000. For ${c('amount = 0')} the answer is 0 coins.`)}`,

  intuition: `
<p>Greedy ("always take the biggest coin") is tempting but wrong. With coins ${c('[1, 3, 4]')} and amount ${c('6')}, greedy takes ${c('4 + 1 + 1')} (3 coins), but ${c('3 + 3')} is 2 coins.</p>
<p>Instead, solve every amount from ${c('0')} up to ${c('amount')}. To make ${c('i')}, the last coin is one of the coin types. If the last coin is ${c('coin')}, the rest is ${c('i − coin')}, which we already know:</p>
<p style="text-align:center">${c('dp[i] = min over coins of dp[i − coin] + 1')}</p>
${flow(['dp[0] = 0, rest = ∞', 'for i = 1 … amount', 'try each coin as the last', 'answer dp[amount] or -1'])}
${note('key', `This is an <b>unbounded knapsack</b>: each coin can be used again, so ${c('dp[i − coin]')} may already include the same coin.`)}`,

  approaches: [
    {
      name: 'Bottom-up DP over amounts',
      code: '322',
      algorithm: [
        `Make ${c('dp')} of size ${c('amount + 1')}, filled with ${c('amount + 1')} (acts as "infinity"). Set ${c('dp[0] = 0')}.`,
        `For ${c('i = 1 … amount')}, for each ${c('coin')}:`,
        `&nbsp;&nbsp;If ${c('i ≥ coin')}: ${c('dp[i] = min(dp[i], dp[i − coin] + 1)')}.`,
        `If ${c('dp[amount] > amount')}, it was never reached: return ${c('-1')}. Otherwise return ${c('dp[amount]')}.`,
      ],
      complexity: { time: 'O(amount × coins)', space: 'O(amount)', why: 'Each of the amount values tries every coin once. The table has amount + 1 entries.' },
      notes:
        note('info', `<b>Why ${c('amount + 1')} is a safe "infinity".</b> The smallest coin is at least 1, so any real answer uses at most ${c('amount')} coins. So ${c('amount + 1')} can never be a real answer. And unlike ${c('Integer.MAX_VALUE')}, adding 1 to it can't overflow. An unreachable amount stays at ${c('amount + 1')} or ${c('amount + 2')}, still above ${c('amount')}, so the final check works.`) +
        note('tip', `${c('i >= coin')} also keeps huge coins safe: a coin like 2³¹ − 1 is never subtracted, so there's no overflow.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the minimum number of coins, with unlimited copies of each type, summing to amount; -1 if impossible.'],
    ['Why not greedy', 'Greedy fails for coin systems like [1, 3, 4] with amount 6: greedy gives 3 coins, the best is 2.'],
    ['Subproblem', 'dp[i] = fewest coins for amount i, with dp[0] = 0.'],
    ['Transition', 'dp[i] = min over coins ≤ i of dp[i − coin] + 1, the coin being the last one used.'],
    ['Sentinel', 'Fill with amount + 1, which is more than any valid answer and safe from overflow; anything above amount at the end means unreachable.'],
    ['Complexity', 'O(amount × number of coins) time, O(amount) space.'],
    ['Alternative', 'BFS from 0 where each edge adds one coin also finds the fewest coins; the DP is simpler and has the same bound.'],
  ],
};
