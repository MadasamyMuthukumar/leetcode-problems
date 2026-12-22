import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (buy[t] / sell[t] for t = 1..k) ----
function maxProfit(k, prices, trace) {
  const n = prices.length;
  if (n === 0 || k === 0) return 0;
  // if (k >= n / 2) return quickSolve(prices);   ← commented out in the original
  const buy = new Array(k + 1).fill(0);
  const sell = new Array(k + 1).fill(0);
  for (let i = 1; i <= k; i++) buy[i] = -prices[0];
  trace && trace.push({ i: 0, price: prices[0], buy: [...buy], sell: [...sell] });
  for (let i = 1; i < prices.length; i++) {
    const price = prices[i];
    for (let t = 1; t <= k; t++) {
      sell[t] = Math.max(sell[t], buy[t] + price);
      buy[t] = Math.max(buy[t], sell[t - 1] - price);
    }
    trace && trace.push({ i, price, buy: [...buy], sell: [...sell] });
  }
  return sell[k];
}
// Unused helper in the original (kept for reference): sum of every upward step = unlimited transactions.
function quickSolve(prices) {
  let profit = 0;
  for (let i = 1; i < prices.length; i++) if (prices[i] > prices[i - 1]) profit += prices[i] - prices[i - 1];
  return profit;
}

// Reference: classic dp[t][i] = max(dp[t][i-1], max_j(prices[i] - prices[j] + dp[t-1][j])), O(k·n²)
function refProfit(k, p) {
  const n = p.length;
  let prev = new Array(n).fill(0);
  for (let t = 1; t <= k; t++) {
    const cur = new Array(n).fill(0);
    for (let i = 1; i < n; i++) {
      cur[i] = cur[i - 1];
      for (let j = 0; j < i; j++) cur[i] = Math.max(cur[i], p[i] - p[j] + prev[j]);
    }
    prev = cur;
  }
  return n ? prev[n - 1] : 0;
}

export function tests() {
  if (maxProfit(2, [2, 4, 1]) !== 2) return 'example 1 failed';
  if (maxProfit(2, [3, 2, 6, 5, 0, 3]) !== 7) return 'example 2 failed';
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 9);
    const k = 1 + Math.floor(Math.random() * 5);
    const p = Array.from({ length: n }, () => Math.floor(Math.random() * 10));
    const want = refProfit(k, p), got = maxProfit(k, p);
    if (got !== want) return `mismatch k=${k} ${A(p)}: got ${got}, want ${want}`;
    if (k >= Math.floor(n / 2) && got !== quickSolve(p)) return `quickSolve disagrees k=${k} ${A(p)}`;
  }
  return true;
}

function dryRun() {
  const k = 2, prices = [3, 2, 6, 5, 0, 3];
  const trace = [];
  const ans = maxProfit(k, prices, trace);
  const rows = trace.map((s, idx) => {
    const pr = trace[idx - 1];
    const ch = (a, b, t) => (pr && a[t] !== b[t] ? 'good' : '');
    return [
      c(`day ${s.i}`),
      `${s.price}`,
      arr(s.buy.slice(1), { idx: false, hl: pr ? { 0: ch(s.buy, pr.buy, 1), 1: ch(s.buy, pr.buy, 2) } : {} }),
      arr(s.sell.slice(1), { idx: false, hl: pr ? { 0: ch(s.sell, pr.sell, 1), 1: ch(s.sell, pr.sell, 2) } : {} }),
    ];
  });
  return `
<p>${c('k = 2')}, ${arr(prices, { label: 'prices' })}</p>
${cap('Best: buy 2 → sell 6 (+4), buy 0 → sell 3 (+3) = 7.')}
<p>Each row shows ${c('[buy[1], buy[2]]')} and ${c('[sell[1], sell[2]]')} after the day (index 0 is always 0 and is hidden). Green = changed that day.</p>
${table(['day', 'price', 'buy[1..2]', 'sell[1..2]'], rows)}
<ul>
<li>Day 1 (price 2): ${c('buy[1] = max(−3, 0 − 2) = −2')}. Buying at 2 is better than at 3.</li>
<li>Day 2 (price 6): ${c('sell[1] = −2 + 6 = 4')}, and ${c('sell[2]')} also becomes 4.</li>
<li>Day 4 (price 0): ${c('buy[2] = sell[1] − 0 = 4')}. We keep the 4 profit and hold a free share.</li>
<li>Day 5 (price 3): ${c('sell[2] = 4 + 3 = 7')}.</li>
</ul>
<p><b>Output:</b> ${c(String(ans))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 188,
  pattern: ['Dynamic Programming', 'State machine'],
  explain: `
<p>Same as #123, but now you may make <b>at most ${c('k')}</b> transactions instead of two.</p>
<ul>
<li>One share at a time: you must sell before buying again.</li>
<li>Return the maximum profit.</li>
</ul>`,

  intuition: `
<p>Extend #123's four variables to two arrays:</p>
<ul>
<li>${c('buy[t]')} = best balance while holding the share of the ${c('t')}-th transaction.</li>
<li>${c('sell[t]')} = best balance after finishing ${c('t')} transactions.</li>
</ul>
${flow([`${c('sell[t−1]')}`, `buy: − price`, `${c('buy[t]')}`, `sell: + price`, `${c('sell[t]')}`])}
<p>Every day, for each ${c('t')}, either do nothing or take one step along this chain. ${c('sell[0]')} stays 0 (no trades yet).</p>
${note('key', `If ${c('k ≥ n/2')}, the limit never bites (you can't make more than n/2 useful trades). Then the answer is simply the sum of every price increase, as in #122.`)}`,

  approaches: [
    {
      name: 'buy[t] / sell[t] state arrays',
      code: '188',
      algorithm: [
        `If there are no prices or ${c('k == 0')}, return 0.`,
        `Create ${c('buy[k+1]')} and ${c('sell[k+1]')}. Set ${c('buy[t] = -prices[0]')} for ${c('t = 1..k')}.`,
        `For each day from 1, with price ${c('p')}, for ${c('t = 1..k')}:`,
        `&nbsp;&nbsp;${c('sell[t] = max(sell[t], buy[t] + p)')}`,
        `&nbsp;&nbsp;${c('buy[t] = max(buy[t], sell[t-1] - p)')}`,
        `Return ${c('sell[k]')}.`,
      ],
      complexity: { time: 'O(n · k)', space: 'O(k)', why: 'For each of the n days we update k pairs of states. With the commented-out shortcut enabled, large k would drop to O(n).' },
      notes: note('info', `Quirks in your code: the ${c('k >= n/2')} shortcut is commented out, so ${c('quickSolve')} and the ${c('profit')} field are never used. The answer is still correct (and with k ≤ 100, n ≤ 1000 it is fast enough). If you turn the shortcut back on, note that ${c('profit')} is an instance field, so it would keep growing if the same object were reused. A local variable is safer. Also here ${c('sell[t]')} is updated before ${c('buy[t]')}; that order uses the previous day's ${c('buy[t]')}, which is the textbook form, and it gives the same result.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Maximize profit with at most k non-overlapping stock transactions.'],
    ['State', 'buy[t] is the best balance while holding the t-th share; sell[t] is the best balance after t complete trades.'],
    ['Transitions', 'sell[t] = max(sell[t], buy[t] + price); buy[t] = max(buy[t], sell[t-1] - price).'],
    ['Initialisation', 'buy[t] = -prices[0] for all t, sells start at 0. sell[0] is always 0.'],
    ['Large k optimisation', 'If k ≥ n/2 the constraint never limits us, so add up every positive day-to-day difference in O(n).'],
    ['Complexity', 'O(n·k) time and O(k) space.'],
    ['Connection', 'k = 1 is #121, k = 2 is #123, k = ∞ is #122.'],
  ],
};
