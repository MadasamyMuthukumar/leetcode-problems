import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (4-state DP: buy1, sell1, buy2, sell2) ----
function maxProfit(prices, trace) {
  let buy1 = -prices[0], sell1 = 0, buy2 = -prices[0], sell2 = 0;
  trace && trace.push({ i: 0, p: prices[0], buy1, sell1, buy2, sell2 });
  for (let i = 1; i < prices.length; i++) {
    buy1 = Math.max(buy1, -prices[i]);
    sell1 = Math.max(sell1, buy1 + prices[i]);
    buy2 = Math.max(buy2, sell1 - prices[i]);
    sell2 = Math.max(sell2, buy2 + prices[i]);
    trace && trace.push({ i, p: prices[i], buy1, sell1, buy2, sell2 });
  }
  return sell2;
}

// Reference: best single trade on each side of every split point (prefix/suffix), O(n²) brute force
function refProfit(p) {
  const one = (l, r) => { let best = 0; for (let i = l; i <= r; i++) for (let j = i + 1; j <= r; j++) best = Math.max(best, p[j] - p[i]); return best; };
  let best = one(0, p.length - 1);
  for (let s = 0; s < p.length; s++) best = Math.max(best, one(0, s) + one(s, p.length - 1));
  return best;
}

export function tests() {
  const ex = [[[3, 3, 5, 0, 0, 3, 1, 4], 6], [[1, 2, 3, 4, 5], 4], [[7, 6, 4, 3, 1], 0]];
  for (const [p, w] of ex) if (maxProfit(p) !== w) return `example ${A(p)} failed`;
  if (maxProfit([5]) !== 0) return 'single day failed';
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 9);
    const p = Array.from({ length: n }, () => Math.floor(Math.random() * 10));
    const want = refProfit(p), got = maxProfit(p);
    if (got !== want) return `mismatch on ${A(p)}: got ${got}, want ${want}`;
  }
  return true;
}

function dryRun() {
  const prices = [3, 3, 5, 0, 0, 3, 1, 4];
  const trace = [];
  const ans = maxProfit(prices, trace);
  const fmt = (v, prev) => (prev !== undefined && v !== prev ? `<b>${v}</b>` : `${v}`);
  const rows = trace.map((s, k) => {
    const pr = trace[k - 1] || {};
    return [c(`day ${s.i}`), `${s.p}`, fmt(s.buy1, pr.buy1), fmt(s.sell1, pr.sell1), fmt(s.buy2, pr.buy2), fmt(s.sell2, pr.sell2)];
  });
  return `
${arr(prices, { label: 'prices', hl: { 3: 'good', 5: 'warn', 6: 'good', 7: 'warn' } })}
${cap('Best plan: buy at 0 (day 3), sell at 3 (day 5); buy at 1 (day 6), sell at 4 (day 7). Profit 3 + 3 = 6.')}
<p>Day 0 sets ${c('buy1 = buy2 = -3')} (we bought at 3). After that each day updates the four states in order. Bold = value changed that day.</p>
${table(['day', 'price', 'buy1 = max(buy1, −p)', 'sell1 = max(sell1, buy1 + p)', 'buy2 = max(buy2, sell1 − p)', 'sell2 = max(sell2, buy2 + p)'], rows)}
<ul>
<li>Day 3 (price 0): ${c('buy1')} becomes 0 (buy at 0 instead of 3). ${c('buy2')} becomes ${c('sell1 − 0 = 2')}: we already made 2 from 3→5 and bought again for free.</li>
<li>Day 5 (price 3): ${c('sell1 = 3')} (0→3). ${c('sell2 = 2 + 3 = 5')}.</li>
<li>Day 6 (price 1): ${c('buy2 = 3 − 1 = 2')}. It ties the old value, but now it means "3 profit, then buy at 1".</li>
<li>Day 7 (price 4): ${c('sell2 = 2 + 4 = 6')}.</li>
</ul>
<p><b>Output:</b> ${c(String(ans))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 123,
  pattern: ['Dynamic Programming', 'State machine'],
  explain: `
<p>${c('prices[i]')} is the stock price on day ${c('i')}. You may make <b>at most two</b> transactions (buy then sell, twice).</p>
<ul>
<li>You can hold at most one share: sell before you buy again.</li>
<li>Return the maximum profit; 0 if no trade helps.</li>
</ul>
${note('info', `Compare with #121 (one transaction) and #122 (unlimited). Two transactions sits in between and needs a bit more state.`)}`,

  intuition: `
<p>At any moment you are in one of four stages. Track the <b>best money in hand</b> for each:</p>
${table(['state', 'meaning', 'comes from'], [
  [c('buy1'), 'have bought once (holding)', 'keep, or buy today: −price'],
  [c('sell1'), 'finished one trade', 'keep, or sell today: buy1 + price'],
  [c('buy2'), 'bought the second time', 'keep, or buy today: sell1 − price'],
  [c('sell2'), 'finished two trades', 'keep, or sell today: buy2 + price'],
], { compact: true })}
${flow(['start', 'buy1', 'sell1', 'buy2', 'sell2'])}
<p>Each day, every state either stays as it is or takes one step forward. Take the max of the two.</p>
${note('key', `Updating in the order buy1 → sell1 → buy2 → sell2 within the same day may use today's new value. That is like buying and selling on the same day, which earns 0, so it never gives a wrong answer.`)}`,

  approaches: [
    {
      name: 'Four running states (buy1, sell1, buy2, sell2)',
      code: '123',
      algorithm: [
        `Start with ${c('buy1 = buy2 = -prices[0]')}, ${c('sell1 = sell2 = 0')}.`,
        `For each later day with price ${c('p')}:`,
        `&nbsp;&nbsp;${c('buy1 = max(buy1, -p)')}`,
        `&nbsp;&nbsp;${c('sell1 = max(sell1, buy1 + p)')}`,
        `&nbsp;&nbsp;${c('buy2 = max(buy2, sell1 - p)')}`,
        `&nbsp;&nbsp;${c('sell2 = max(sell2, buy2 + p)')}`,
        `Return ${c('sell2')}. (It already covers using only one trade, or none.)`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over prices with four variables.' },
      notes: note('info', `Why is ${c('sell2')} at least ${c('sell1')}? Because ${c('buy2')} can buy and ${c('sell2')} can sell on the same day as a zero-profit "second trade". So one good trade is never lost.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Maximize stock profit with at most two non-overlapping buy/sell transactions.'],
    ['States', 'Four states: after first buy, after first sell, after second buy, after second sell. Each stores the best balance so far.'],
    ['Transitions', 'Each day, a state either stays or advances by one action: buy subtracts the price, sell adds it.'],
    ['Initialisation', 'buy1 and buy2 start at -prices[0]; sells start at 0.'],
    ['Why the in-place order is fine', 'Using today’s updated value in the next state equals a same-day buy and sell, which adds 0 profit.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Generalisation', 'For k transactions use arrays buy[1..k] and sell[1..k], which is exactly problem #188.'],
  ],
};
