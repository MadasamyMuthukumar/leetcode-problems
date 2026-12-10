import { c, arr, bars, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(prices, trace) {
  let profit = 0;
  // eslint-disable-next-line no-unused-vars
  const buyPrice = prices[0]; // declared in the Java code but never used
  for (let i = 1; i < prices.length; i++) {
    const gain = prices[i] - prices[i - 1];
    const take = prices[i] > prices[i - 1];
    if (take) profit += gain;
    trace && trace.push({ i, prev: prices[i - 1], cur: prices[i], gain, take, profit });
  }
  return profit;
}

// Brute force: DP over (day, holding) — try every buy/sell choice.
function brute(p) {
  let cash = 0, hold = -Infinity;
  for (const x of p) {
    const nc = Math.max(cash, hold + x);
    const nh = Math.max(hold, cash - x);
    cash = nc; hold = nh;
  }
  return cash;
}

// Exhaustive brute force for tiny arrays (independent of DP)
function exhaustive(p, d = 0, holding = null) {
  if (d === p.length) return 0;
  let best = exhaustive(p, d + 1, holding); // do nothing
  if (holding === null) best = Math.max(best, exhaustive(p, d + 1, p[d])); // buy
  else best = Math.max(best, p[d] - holding + exhaustive(p, d + 1, null)); // sell
  // sell and buy the same day equals doing nothing, already covered
  return best;
}

export function tests() {
  const ex = [
    [[7, 1, 5, 3, 6, 4], 7],
    [[1, 2, 3, 4, 5], 4],
    [[7, 6, 4, 3, 1], 0],
  ];
  for (const [inp, out] of ex) if (solve(inp) !== out) return `example failed ${A(inp)}`;
  for (let t = 0; t < 2000; t++) {
    const n = 1 + Math.floor(Math.random() * 9);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 10));
    const r = solve(a);
    if (r !== brute(a) || r !== exhaustive(a)) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const input = [7, 1, 5, 3, 6, 4];
  const tr = [];
  const res = solve(input, tr);
  const rows = tr.map((r) => [
    r.i,
    `${r.prev} → ${r.cur}`,
    r.gain > 0 ? `+${r.gain}` : String(r.gain),
    r.take ? `<b>price went up → add ${r.gain}</b>` : 'price did not go up → skip',
    r.profit,
  ]);
  const hl = {};
  tr.forEach((r) => { if (r.take) { hl[r.i] = 'good'; } });
  return `
<p>Input: ${c('prices = ' + A(input))}. Start with ${c('profit = 0')}.</p>
${table(['i', 'prices[i-1] → prices[i]', 'difference', 'what happens', 'profit'], rows, { hlRows: tr.map((r, k) => (r.take ? k : -1)).filter((k) => k >= 0) })}
${bars(input, { hl, ptr: Object.fromEntries(input.map((_, i) => [i, 'day ' + (i + 1)])) })}
${cap('Green bars are the days where the price rose from the day before. We collect each of those rises.')}
<p><b>Output:</b> ${c(String(res))}. ✔ Matches the expected answer (4 + 3 = 7).</p>`;
}

export default {
  id: 122,
  pattern: ['Greedy', 'Array'],
  explain: `
<p>You get the stock price for each day. You may buy and sell <b>as many times as you like</b>, but you can hold <b>at most one share</b> at a time. You can even sell and buy again on the same day.</p>
<p>Your job: return the <b>largest total profit</b> you can make. If you can't make any profit, return ${c('0')}.</p>
${note('info', `This is different from problem 121. In 121 you can do only <b>one</b> buy and one sell. Here you can trade many times.`)}`,

  intuition: `
<p>Picture the prices as a line that goes up and down. Every time the line goes <b>up</b> from one day to the next, you could have bought the day before and sold today.</p>
${bars([7, 1, 5, 3, 6, 4], { hl: { 2: 'good', 4: 'good' }, ptr: { 1: 'buy', 2: 'sell', 3: 'buy', 4: 'sell' } })}
${cap('Two climbs: 1 → 5 (+4) and 3 → 6 (+3). Total 7.')}
<p>A long climb like ${c('1 → 2 → 3 → 4 → 5')} gives the same profit whether you hold for the whole climb (5 − 1 = 4) or trade every day (1 + 1 + 1 + 1 = 4). So we never need to find the exact buy and sell days. We just <b>add up every daily increase</b>.</p>
${flow(['Look at today vs yesterday', 'Price went up?', 'Add the difference to profit'])}
${note('key', `Every positive daily step is profit you can always collect. Negative steps are losses you can always avoid by not holding the stock. So the sum of all positive steps is the best possible answer.`)}`,

  approaches: [
    {
      name: 'Greedy: add every price increase',
      code: '122',
      algorithm: [
        `Set ${c('profit = 0')}.`,
        `For each day ${c('i')} from 1 to the last day:`,
        `&nbsp;&nbsp;If ${c('prices[i] > prices[i-1]')}, add ${c('prices[i] - prices[i-1]')} to ${c('profit')}.`,
        `Return ${c('profit')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over the prices, with only a couple of variables.' },
      notes: note('warn', `Small quirk: the code declares ${c('buyPrice = prices[0]')} but never uses it. It is harmless, but you can delete it to keep the code clean.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'I can buy and sell many times but hold only one share at a time. I want the maximum total profit.'],
    ['Brute force first', 'I could try every buy/sell combination with recursion, but that is exponential.'],
    ['Key observation', 'Any profitable trade from day a to day b equals the sum of the daily changes between them. So collecting every positive daily change gives the maximum.'],
    ['The approach', 'Loop from day 1. If today’s price is higher than yesterday’s, add the difference to the profit.'],
    ['Why it is correct', 'Positive steps can always be captured, negative steps can always be skipped. No strategy can do better than taking all the up-moves.'],
    ['Complexity', 'O(n) time and O(1) space.'],
    ['Edge cases', 'Only one day, or prices always falling: no increases, so we return 0.'],
  ],
};
