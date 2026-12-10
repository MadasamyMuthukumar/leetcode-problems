import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(gas, cost, trace) {
  let total = 0, tank = 0, start = 0;
  const n = gas.length;
  for (let i = 0; i < n; i++) {
    const usage = gas[i] - cost[i];
    total += usage;
    tank += usage;
    let reset = false;
    const tankBefore = tank;
    if (tank < 0) {
      start = i + 1;
      tank = 0;
      reset = true;
    }
    trace && trace.push({ i, g: gas[i], cst: cost[i], usage, total, tankBefore, reset, tank, start });
  }
  if (total < 0) return -1;
  return start;
}

// Brute force: simulate every start
function brute(gas, cost) {
  const n = gas.length;
  for (let s = 0; s < n; s++) {
    let tank = 0, ok = true;
    for (let k = 0; k < n; k++) {
      const i = (s + k) % n;
      tank += gas[i] - cost[i];
      if (tank < 0) { ok = false; break; }
    }
    if (ok) return s;
  }
  return -1;
}

export function tests() {
  const ex = [
    [[1, 2, 3, 4, 5], [3, 4, 5, 1, 2], 3],
    [[2, 3, 4], [3, 4, 3], -1],
  ];
  for (const [g, co, out] of ex) if (solve(g, co) !== out) return `example failed ${A(g)} ${A(co)}`;
  let done = 0;
  while (done < 3000) {
    const n = 1 + Math.floor(Math.random() * 7);
    const g = Array.from({ length: n }, () => Math.floor(Math.random() * 6));
    const co = Array.from({ length: n }, () => Math.floor(Math.random() * 6));
    const b = brute(g, co);
    // LeetCode guarantees the answer is unique when it exists; skip inputs with multiple valid starts
    if (b !== -1) {
      let cnt = 0;
      for (let s = 0; s < n; s++) {
        let tank = 0, ok = true;
        for (let k = 0; k < n; k++) { const i = (s + k) % n; tank += g[i] - co[i]; if (tank < 0) { ok = false; break; } }
        if (ok) cnt++;
      }
      if (cnt > 1) continue;
    }
    done++;
    if (solve(g, co) !== b) return `random failed ${A(g)} ${A(co)}`;
  }
  return true;
}

function dryRun() {
  const gas = [1, 2, 3, 4, 5], cost = [3, 4, 5, 1, 2];
  const tr = [];
  const res = solve(gas, cost, tr);
  const rows = tr.map((r) => [
    r.i,
    `${r.g} − ${r.cst} = ${r.usage}`,
    r.total,
    r.tankBefore,
    r.reset ? `<b>tank &lt; 0 → start = ${r.start}, tank = 0</b>` : 'tank ≥ 0 → keep going',
    r.start,
  ]);
  const diff = gas.map((g, i) => g - cost[i]);
  return `
<p>Input: ${c('gas = ' + A(gas))}, ${c('cost = ' + A(cost))}. Start with ${c('total = 0, tank = 0, start = 0')}.</p>
${arr(diff, { label: 'gas−cost', hl: Object.fromEntries(diff.map((d, i) => [i, d < 0 ? 'bad' : 'good'])) })}
${cap('Net gas gained at each station. Red = you lose gas there, green = you gain gas.')}
${table(['i', 'gas[i] − cost[i]', 'total', 'tank', 'what happens', 'start'], rows, { hlRows: tr.map((r, k) => (r.reset ? k : -1)).filter((k) => k >= 0) })}
<p>After the loop ${c('total = ' + tr[tr.length - 1].total)}, which is not negative, so a full trip is possible. Return ${c('start = ' + res)}.</p>
<p><b>Output:</b> ${c(String(res))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 134,
  pattern: ['Greedy', 'Running Sum'],
  explain: `
<p>There are ${c('n')} gas stations on a <b>circle</b>. At station ${c('i')} you can fill ${c('gas[i]')} units. Driving from station ${c('i')} to the next one uses ${c('cost[i]')} units.</p>
<p>You start with an <b>empty tank</b> at a station of your choice. Your job: find the station from which you can drive all the way around the circle once. If no station works, return ${c('-1')}.</p>
${note('info', `The problem promises that if an answer exists, it is <b>unique</b>.`)}`,

  intuition: `
<p>At each station the only thing that matters is the <b>net change</b>: ${c('gas[i] - cost[i]')}.</p>
<p><b>Fact 1:</b> If the sum of all net changes (${c('total')}) is negative, there is not enough gas in the whole circle. Answer is ${c('-1')}.</p>
<p><b>Fact 2:</b> If you start at ${c('start')} and your tank goes negative at station ${c('i')}, then <b>no station between ${c('start')} and ${c('i')}</b> can be the answer either. Why? You arrived at each of those stations with a tank ≥ 0. Starting there with an empty tank can only be worse. So jump straight to ${c('i + 1')}.</p>
${arr([-2, -2, -2, 3, 3], { hl: { 0: 'bad', 1: 'bad', 2: 'bad', 3: 'good', 4: 'good' }, ptr: { 3: 'start' } })}
${cap('Net gas for Example 1. Starting at 0, 1 or 2 fails right away. From 3 the tank never drops below 0.')}
${flow(['tank += gas[i] − cost[i]', 'tank < 0?', 'start = i + 1, tank = 0', 'end: total < 0 → -1 else start'])}
${note('key', `One pass is enough. We never need to wrap around, because when ${c('total ≥ 0')} the gas surplus from ${c('start')} to the end covers the deficit before ${c('start')}.`)}`,

  approaches: [
    {
      name: 'Greedy one pass',
      code: '134',
      algorithm: [
        `Set ${c('total = 0')}, ${c('tank = 0')}, ${c('start = 0')}.`,
        `For each station ${c('i')}: compute ${c('usage = gas[i] - cost[i]')}, add it to both ${c('total')} and ${c('tank')}.`,
        `&nbsp;&nbsp;If ${c('tank < 0')}, we can't get past station ${c('i')} from ${c('start')}. Set ${c('start = i + 1')} and reset ${c('tank = 0')}.`,
        `After the loop, if ${c('total < 0')} return ${c('-1')}. Otherwise return ${c('start')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over the stations with three variables.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Stations on a circle, each gives gas and costs gas to leave. Find the unique start index that lets me complete a loop, or -1.'],
    ['Brute force first', 'Try every start and simulate the full loop: O(n²).'],
    ['Key observation 1', 'If total gas minus total cost is negative, no start works.'],
    ['Key observation 2', 'If I start at s and fail at i, every station between s and i also fails, since I reached each of them with a non-negative tank. So the next candidate is i + 1.'],
    ['The approach', 'One pass: track total and the current tank. When tank goes below 0, move start to i + 1 and reset tank. At the end, return -1 if total < 0, else start.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Edge cases', 'One station: works if gas[0] ≥ cost[0]. If the last station resets start to n, total must be negative, so we return -1 and never return an invalid index.'],
  ],
};
