import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function solve(nums, trace) {
  let maxSum = nums[0], minSum = nums[0], totalSum = nums[0], maxCurSum = nums[0], minCurSum = nums[0];
  trace && trace.rows.push({ i: 0, maxCurSum, minCurSum, maxSum, minSum, totalSum });
  for (let i = 1; i < nums.length; i++) {
    if (maxCurSum < 0) maxCurSum = 0;
    if (minCurSum > 0) minCurSum = 0;
    maxCurSum += nums[i];
    minCurSum += nums[i];
    maxSum = Math.max(maxSum, maxCurSum);
    minSum = Math.min(minSum, minCurSum);
    totalSum += nums[i];
    trace && trace.rows.push({ i, maxCurSum, minCurSum, maxSum, minSum, totalSum });
  }
  const CircularSum = totalSum - minSum;
  if (trace) Object.assign(trace, { CircularSum, maxSum, guard: CircularSum === 0 });
  if (CircularSum === 0) return maxSum;
  return Math.max(CircularSum, maxSum);
}

// Reference: try every start and every length 1..n on the circle.
function brute(nums) {
  const n = nums.length;
  let best = -Infinity;
  for (let s = 0; s < n; s++) { let sum = 0; for (let L = 0; L < n; L++) { sum += nums[(s + L) % n]; best = Math.max(best, sum); } }
  return best;
}

export function tests() {
  const ex = [[[1, -2, 3, -2], 3], [[5, -3, 5], 10], [[-3, -2, -3], -2]];
  for (const [a, w] of ex) if (solve(a) !== w) return `example ${A(a)} failed`;
  // edge cases for the CircularSum == 0 guard
  const edge = [[0], [0, 0, 0], [-1, 0, -1], [3, -3], [-3, 3], [1, -1, 1, -1], [2, -2, 0], [-5], [0, -1], [5, -5, 5, -5, 0]];
  for (const a of edge) if (solve(a) !== brute(a)) return `edge mismatch on ${A(a)}`;
  for (let t = 0; t < 20000; t++) {
    const n = 1 + Math.floor(Math.random() * 7);
    const lo = t % 3 === 0 ? -6 : -4, hi = t % 3 === 0 ? 0 : 4; // a third of the arrays are all ≤ 0
    const a = Array.from({ length: n }, () => lo + Math.floor(Math.random() * (hi - lo + 1)));
    if (solve(a) !== brute(a)) return `mismatch on ${A(a)}`;
  }
  return true;
}

function runTable(nums) {
  const tr = { rows: [] };
  const out = solve(nums, tr);
  const rows = tr.rows.map((r) => [c(`i = ${r.i}`), c(String(nums[r.i])), c(String(r.maxCurSum)), `<b>${r.maxSum}</b>`, c(String(r.minCurSum)), `<b>${r.minSum}</b>`, c(String(r.totalSum))]);
  return { out, tr, html: table(['i', 'nums[i]', 'maxCurSum', 'maxSum', 'minCurSum', 'minSum', 'totalSum'], rows, { compact: true }) };
}

function dryRun() {
  const a = [5, -3, 5];
  const r1 = runTable(a);
  const b = [-3, -2, -3];
  const r2 = runTable(b);
  return `
<h4>Example 2: ${c('nums = [5,-3,5]')}</h4>
${r1.html}
<p>${c('CircularSum = totalSum − minSum')} = ${r1.tr.rows.at(-1).totalSum} − (${r1.tr.rows.at(-1).minSum}) = <b>${r1.tr.CircularSum}</b>. It is not 0, so return ${c(`max(${r1.tr.CircularSum}, ${r1.tr.maxSum})`)} = <b>${r1.out}</b>.</p>
${arr(a, { hl: { 0: 'good', 1: 'bad', 2: 'good' }, ptr: { 1: 'min run' } })}
${cap(`Removing the smallest run ${c('[-3]')} from the middle leaves ${c('5 … 5')}, which wraps around the end. Its sum is 10.`)}
<h4>Example 3: ${c('nums = [-3,-2,-3]')} (all negative)</h4>
${r2.html}
<p>${c('CircularSum')} = ${r2.tr.rows.at(-1).totalSum} − (${r2.tr.rows.at(-1).minSum}) = <b>${r2.tr.CircularSum}</b>. The "smallest run" is the whole array, so the circular part would be <b>empty</b>. Your guard ${c('if (CircularSum == 0) return maxSum;')} catches this and returns <b>${r2.out}</b>.</p>
<p><b>Output:</b> ${c('10')} and ${c('-2')}. ✔ Both match the expected answers.</p>`;
}

export default {
  id: 918,
  pattern: ['Kadane’s Algorithm', 'Prefix / Total Sum Trick'],
  explain: `
<p>Same as Maximum Subarray (#53), but the array is a <b>circle</b>: after the last element comes the first one again.</p>
<ul>
<li>A subarray may wrap around the end, like ${c('[last, first]')}.</li>
<li>Each position can be used at most once, so a subarray has at most ${c('n')} elements.</li>
<li>The subarray must not be empty.</li>
</ul>
${note('info', `Example 2: ${c('[5,-3,5]')}. Wrapping gives ${c('5 + 5 = 10')}, better than any normal subarray.`)}`,

  intuition: `
<p>The best subarray is one of two shapes:</p>
${table(['shape', 'picture', 'how to get its sum'], [
  ['normal (no wrap)', '. . [ X X X ] . .', `Kadane max → ${c('maxSum')}`],
  ['wraps around', 'X X ] . . . [ X X', `${c('total − (the part left out)')}`],
], { compact: true })}
<p>A wrapping subarray leaves out a normal block in the middle. To make the wrapping sum as big as possible, leave out the block with the <b>smallest</b> sum. That is Kadane again, but for the minimum: ${c('minSum')}.</p>
${flow(['Kadane max → maxSum', 'Kadane min → minSum', 'total − minSum = best wrap', 'answer = max of the two'])}
${note('warn', `One trap: if every number is negative, the smallest block is the <b>whole array</b>. Then ${c('total − minSum = 0')}, which is the sum of an <b>empty</b> subarray. That is not allowed. In that case answer with ${c('maxSum')}.`)}`,

  approaches: [
    {
      name: 'Kadane for max and min in one pass + total − min',
      code: '918',
      algorithm: [
        `Start ${c('maxSum, minSum, totalSum, maxCurSum, minCurSum')} at ${c('nums[0]')}.`,
        `For each ${c('i')} from 1:`,
        `&nbsp;&nbsp;Max side: if ${c('maxCurSum < 0')} reset it to 0, add ${c('nums[i]')}, update ${c('maxSum')}.`,
        `&nbsp;&nbsp;Min side: if ${c('minCurSum > 0')} reset it to 0, add ${c('nums[i]')}, update ${c('minSum')}.`,
        `&nbsp;&nbsp;Add ${c('nums[i]')} to ${c('totalSum')}.`,
        `${c('CircularSum = totalSum − minSum')}.`,
        `If ${c('CircularSum == 0')}, return ${c('maxSum')}. Otherwise return ${c('max(CircularSum, maxSum)')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass that runs both Kadanes and the total together.' },
      notes: note('key', `<b>Is the ${c('CircularSum == 0')} guard right?</b> Yes. It was checked against brute force on 20,000 random small arrays, including all-negative and zero-heavy ones. Most solutions write ${c('if (maxSum < 0) return maxSum;')} instead. Yours also works:
<ul>
<li>When the min block is the whole array, ${c('CircularSum')} is exactly 0, so the guard fires. ✔</li>
<li>It can also fire when the part left over is a real, non-empty block whose sum is 0. Example: ${c('[0,-1]')} gives ${c('total = -1')}, ${c('minSum = -1')}, so ${c('CircularSum = 0')}. Returning ${c('maxSum')} is still safe there. That leftover block is a prefix plus a suffix with sum 0, so at least one of the two parts is ≥ 0. That part is a normal subarray, so ${c('maxSum ≥ 0 = CircularSum')} already. (Here ${c('maxSum = 0')}.)</li>
</ul>`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Maximum subarray sum, but the array is circular, so a subarray may wrap from the end to the start. It must be non-empty and use each index at most once.'],
    ['Two cases', 'The answer either doesn’t wrap, which is plain Kadane, or it wraps, which means it leaves out one contiguous block in the middle.'],
    ['Wrap case', 'The wrapping sum is total minus the left-out block. To maximise it, leave out the minimum-sum block, found with Kadane for the minimum.'],
    ['Edge case', 'If all numbers are negative, the minimum block is the whole array and total − min = 0 means an empty subarray. Then return the Kadane max instead.'],
    ['My guard', 'I check CircularSum == 0. When the whole array is the min block this is exactly 0. If a real wrapping subarray sums to 0, the normal max is already at least 0, so returning maxSum is still correct.'],
    ['Complexity', 'One pass: O(n) time, O(1) space.'],
  ],
};
