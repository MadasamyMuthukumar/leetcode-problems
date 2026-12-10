import { c, bars, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(prices, trace) {
  let profit = 0, buyPrice = prices[0];
  for (let i = 1; i < prices.length; i++) {
    let action = '';
    if (buyPrice > prices[i]) {
      buyPrice = prices[i];
      action = `cheaper day → buyPrice = ${prices[i]}`;
    }
    const today = prices[i] - buyPrice;
    const old = profit;
    profit = Math.max(profit, prices[i] - buyPrice);
    if (!action) action = profit > old ? `sell today: ${prices[i]} − ${buyPrice} = ${today} → new best` : `sell today: ${prices[i]} − ${buyPrice} = ${today}, not better`;
    else action += `; sell today gives 0`;
    trace && trace.push({ i, p: prices[i], action, buyPrice, profit });
  }
  return profit;
}

function brute(p) {
  let best = 0;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) best = Math.max(best, p[j] - p[i]);
  return best;
}

export function tests() {
  if (solve([7, 1, 5, 3, 6, 4]) !== 5) return 'example 1 failed';
  if (solve([7, 6, 4, 3, 1]) !== 0) return 'example 2 failed';
  for (let t = 0; t < 2000; t++) {
    const n = 1 + Math.floor(Math.random() * 12);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 15));
    if (solve(a) !== brute(a)) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const input = [7, 1, 5, 3, 6, 4];
  const tr = [];
  const res = solve(input, tr);
  const rows = tr.map((s) => [s.i, s.p, s.action, s.buyPrice, s.profit]);
  return `
<p>Input: ${c('prices = ' + A(input))}. Start with ${c('buyPrice = prices[0] = 7')}, ${c('profit = 0')}.</p>
${table(['day i', 'prices[i]', 'what happens', 'buyPrice', 'profit'], rows)}
${bars(input, { hl: { 1: 'good', 4: 'focus' }, ptr: { 1: 'buy', 4: 'sell' } })}
${cap('Buy on day 1 at price 1, sell on day 4 at price 6.')}
<p><b>Output:</b> ${c(String(res))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 121,
  pattern: ['Greedy', 'Running minimum'],
  explain: `
<p>${c('prices[i]')} is the price of one stock on day ${c('i')}.</p>
<p>You may <b>buy once</b> and <b>sell once</b>. You must buy <b>before</b> you sell. Return the biggest profit you can make. If no profit is possible, return ${c('0')}.</p>
${note('info', `Example: ${c('[7,1,5,3,6,4]')}. Buy on day 1 (price 1), sell on day 4 (price 6). Profit = 6 − 1 = ${c('5')}.`)}
${note('warn', `You cannot buy on day 1 at price 1 and "sell" on day 0 at price 7. Selling must come after buying.`)}`,

  intuition: `
<p>Imagine you are walking through the days one by one. On each day ask: <b>"If I sell today, what is the best profit?"</b></p>
<p>The best profit for selling today = today's price − <b>the lowest price seen before today</b>.</p>
<p>So we only need to remember one number while walking: the cheapest price so far (${c('buyPrice')}). And the best answer so far (${c('profit')}).</p>
${bars([7, 1, 5, 3, 6, 4], { hl: { 1: 'good' }, ptr: { 1: 'min' } })}
${cap('After day 1, the cheapest price is 1. Every later day compares itself with 1.')}
${flow(['Walk to next day', 'Cheaper than buyPrice? → update it', 'profit = max(profit, price − buyPrice)'])}
${note('key', `We never need to look back at all earlier days. The minimum so far already holds everything we need.`)}`,

  approaches: [
    {
      name: 'One pass, track the lowest price',
      code: '121',
      algorithm: [
        `Set ${c('buyPrice = prices[0]')} and ${c('profit = 0')}.`,
        `For each day ${c('i')} from 1 to the end:`,
        `&nbsp;&nbsp;If ${c('prices[i] < buyPrice')}, set ${c('buyPrice = prices[i]')}.`,
        `&nbsp;&nbsp;Set ${c('profit = max(profit, prices[i] - buyPrice)')}.`,
        `Return ${c('profit')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over the prices. Two variables.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Pick one buy day and one later sell day to maximise sell − buy. Return 0 if prices only go down.'],
    ['Brute force first', 'Try every pair (i, j) with i < j. That is O(n²), too slow for n up to 10⁵.'],
    ['Key observation', 'For a fixed sell day, the best buy day is simply the cheapest day before it.'],
    ['The approach', 'Walk left to right. Keep the minimum price so far. On each day, profit if sold today is price − min. Keep the maximum of those.'],
    ['Why order is respected', 'buyPrice only ever comes from days we have already passed, so we always buy before we sell.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Edge cases', 'Prices always falling: profit stays 0. One day: the loop does not run, answer 0.'],
  ],
};
