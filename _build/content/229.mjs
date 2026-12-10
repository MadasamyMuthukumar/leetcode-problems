import { c, arr, note, flow, table, cap, A, same } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(nums, trace) {
  let count1 = 0, count2 = 0;
  let candidate1 = 0, candidate2 = 0;
  for (let i = 0; i < nums.length; i++) {
    let action;
    if (count1 === 0 && nums[i] !== candidate2) {
      count1 = 1;
      candidate1 = nums[i];
      action = `count1 is 0 → candidate1 = ${nums[i]}`;
    } else if (count2 === 0 && nums[i] !== candidate1) {
      count2 = 1;
      candidate2 = nums[i];
      action = `count2 is 0 → candidate2 = ${nums[i]}`;
    } else if (candidate1 === nums[i]) {
      count1++;
      action = `matches candidate1 → count1 + 1`;
    } else if (candidate2 === nums[i]) {
      count2++;
      action = `matches candidate2 → count2 + 1`;
    } else {
      count1--;
      count2--;
      action = `matches neither → both counts − 1`;
    }
    trace && trace.pass1.push({ i, v: nums[i], action, candidate1, count1, candidate2, count2 });
  }

  const result = [];
  const threshold = Math.floor(nums.length / 3);
  count1 = 0;
  count2 = 0;
  for (let i = 0; i < nums.length; i++) {
    if (candidate1 === nums[i]) count1++;
    else if (candidate2 === nums[i]) count2++;
  }
  if (count1 > threshold) result.push(candidate1);
  if (count2 > threshold) result.push(candidate2);
  if (trace) Object.assign(trace, { candidate1, candidate2, count1, count2, threshold });
  return result;
}

function brute(nums) {
  const m = new Map();
  for (const x of nums) m.set(x, (m.get(x) || 0) + 1);
  return [...m].filter(([, v]) => v > Math.floor(nums.length / 3)).map(([k]) => k).sort((a, b) => a - b);
}
const srt = (a) => [...a].sort((x, y) => x - y);

export function tests() {
  const ex = [[[3, 2, 3], [3]], [[1], [1]], [[1, 2], [1, 2]]];
  for (const [inp, exp] of ex) if (!same(srt(solve(inp)), srt(exp))) return `example failed ${A(inp)}`;
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 14);
    const range = 1 + Math.floor(Math.random() * 5);
    // include 0 often, since the code starts both candidates at 0
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * range) - (t % 2));
    if (!same(srt(solve(a)), brute(a))) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const input = [3, 2, 3];
  const tr = { pass1: [] };
  const res = solve(input, tr);
  const rows = tr.pass1.map((s) => [s.i, s.v, s.action, `${s.candidate1} (${s.count1})`, `${s.candidate2} (${s.count2})`]);

  // A second, richer example (not an official one) to show cancelling
  const big = [1, 1, 1, 3, 3, 2, 2, 2];
  const tr2 = { pass1: [] };
  const res2 = solve(big, tr2);
  const rows2 = tr2.pass1.map((s) => [s.i, s.v, s.action, `${s.candidate1} (${s.count1})`, `${s.candidate2} (${s.count2})`]);

  return `
<p><b>Official Example 1.</b> Input: ${c('nums = ' + A(input))}. Start with both candidates = 0 and both counts = 0.</p>
<p><b>Pass 1: find candidates</b></p>
${table(['i', 'nums[i]', 'what happens', 'candidate1 (count1)', 'candidate2 (count2)'], rows)}
<p><b>Pass 2: verify.</b> ${c('threshold = 3 / 3 = ' + tr.threshold)}. Real count of ${tr.candidate1} is <b>${tr.count1}</b> (&gt; ${tr.threshold} ✔). Real count of ${tr.candidate2} is <b>${tr.count2}</b> (not &gt; ${tr.threshold} ✘).</p>
<p><b>Output:</b> ${c(A(res))}. ✔ Matches the expected answer.</p>
<p><b>Extra example to see the cancelling.</b> Input: ${c(A(big))} (n = 8, so a value needs more than 2 copies).</p>
${table(['i', 'nums[i]', 'what happens', 'candidate1 (count1)', 'candidate2 (count2)'], rows2)}
<p>Pass 2: ${c('threshold = ' + tr2.threshold)}. Count of ${tr2.candidate1} = ${tr2.count1}, count of ${tr2.candidate2} = ${tr2.count2}. <b>Output:</b> ${c(A(res2))}. The value 3 (only 2 copies) is correctly left out.</p>`;
}

export default {
  id: 229,
  pattern: ['Boyer–Moore Voting (extended)', 'Array'],
  explain: `
<p>You get an array of size ${c('n')}. Return <b>every</b> number that appears <b>more than ${c('n / 3')}</b> times.</p>
<p>Unlike Majority Element I, there may be 0, 1 or 2 such numbers, and none is guaranteed.</p>
${note('info', `Why at most 2? If three different numbers each appeared more than n/3 times, together they would be more than n. That is impossible.`)}
${note('info', `Example: ${c('[3,2,3]')}, n = 3. A number needs more than 1 copy. Only 3 appears twice, so the answer is ${c('[3]')}.`)}`,

  intuition: `
<p>This is the same voting idea as Majority Element I, but now with <b>two</b> leaders at the same time.</p>
<p>Think of it as cancelling <b>groups of three different numbers</b>. Every time we see a number that matches neither leader, we cancel one vote from each leader plus that number. Each cancel removes 3 numbers.</p>
<p>A number with more than n/3 copies cannot be fully cancelled, because each cancel uses only one of its copies, and there can be fewer than n/3 cancels.</p>
${flow(['Matches a leader → its count++', 'A leader slot is empty → take it', 'Matches none → both counts--'])}
${note('key', `<b>Pass 1 only gives candidates</b>, not answers. A candidate can be a "survivor" without really appearing more than n/3 times. That is why <b>Pass 2 counts them again</b> and checks against ${c('n / 3')}.`)}
${arr([1, 1, 1, 3, 3, 2, 2, 2], { hl: { 0: 'good', 1: 'good', 2: 'good', 3: 'warn', 4: 'warn', 5: 'focus', 6: 'focus', 7: 'focus' } })}
${cap('n = 8, so a value needs more than 2 copies. 1 and 2 have 3 copies each. 3 has only 2, so it must be left out.')}
${note('tip', `The check ${c('nums[i] != candidate2')} in the first branch stops both candidate slots from holding the same value.`)}`,

  approaches: [
    {
      name: 'Extended Boyer–Moore (two candidates + verify)',
      code: '229',
      algorithm: [
        `Set ${c('candidate1 = candidate2 = 0')} and ${c('count1 = count2 = 0')}.`,
        `<b>Pass 1</b>, for each ${c('nums[i]')}, check in this order:`,
        `&nbsp;&nbsp;If ${c('count1 == 0')} and it is not ${c('candidate2')} → it becomes ${c('candidate1')}, ${c('count1 = 1')}.`,
        `&nbsp;&nbsp;Else if ${c('count2 == 0')} and it is not ${c('candidate1')} → it becomes ${c('candidate2')}, ${c('count2 = 1')}.`,
        `&nbsp;&nbsp;Else if it equals ${c('candidate1')} → ${c('count1++')}. Else if it equals ${c('candidate2')} → ${c('count2++')}.`,
        `&nbsp;&nbsp;Else → ${c('count1--')} and ${c('count2--')}.`,
        `<b>Pass 2</b>: reset both counts. Count how many times each candidate really appears.`,
        `Add a candidate to the result only if its count is greater than ${c('n / 3')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Two passes over the array. Only four variables (result list has at most 2 items).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return all values that appear more than n/3 times. There can be at most two such values.'],
    ['Brute force first', 'A HashMap of counts: O(n) time and O(n) space. The follow-up asks for O(1) space.'],
    ['Key observation', 'At most two answers exist. So I can run Boyer–Moore with two candidate slots instead of one.'],
    ['The approach', 'Pass 1 keeps two candidates and their counts. Matching numbers increase a count, empty slots get filled, and a number matching neither decreases both counts. Pass 2 counts the two candidates for real and keeps those above n/3.'],
    ['Why pass 2 is needed', 'Pass 1 only guarantees that real answers are among the candidates. It does not guarantee that every candidate is a real answer.'],
    ['Complexity', 'O(n) time, O(1) extra space.'],
    ['Edge cases', 'n = 1: the single value is returned. n = 2 with two different values: both are returned. In pass 2 I use else-if so one value is never counted twice.'],
  ],
};
