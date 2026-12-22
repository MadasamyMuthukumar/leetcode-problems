import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (Kadane) ----
function maxSubArray(nums, trace) {
  let currentSum = nums[0];
  let result = nums[0];
  trace && trace.push({ i: 0, reset: false, currentSum, result, start: 0 });
  let start = 0;
  for (let i = 1; i < nums.length; i++) {
    let reset = false;
    if (currentSum < 0) { currentSum = 0; reset = true; start = i; }
    currentSum += nums[i];
    result = Math.max(result, currentSum);
    trace && trace.push({ i, reset, currentSum, result, start });
  }
  return result;
}

// Reference: try every subarray.
function brute(nums) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) { let s = 0; for (let j = i; j < nums.length; j++) { s += nums[j]; best = Math.max(best, s); } }
  return best;
}

export function tests() {
  const ex = [[[-2, 1, -3, 4, -1, 2, 1, -5, 4], 6], [[1], 1], [[5, 4, -1, 7, 8], 23]];
  for (const [a, w] of ex) if (maxSubArray(a) !== w) return `example ${A(a)} failed`;
  for (let t = 0; t < 5000; t++) {
    const n = 1 + Math.floor(Math.random() * 9);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 21) - 10);
    if (maxSubArray(a) !== brute(a)) return `mismatch on ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4];
  const tr = [];
  maxSubArray(nums, tr);
  let bestRow = 0;
  tr.forEach((r, k) => { if (r.currentSum === r.result && (k === 0 || r.result > tr[k - 1].result)) bestRow = k; });
  const rows = tr.map((r, k) => {
    const hl = {};
    for (let j = r.start; j <= r.i; j++) hl[j] = 'focus';
    hl[r.i] = 'good';
    return [
      k === 0 ? 'start' : c(`i = ${r.i}`),
      k === 0 ? '—' : c(String(nums[r.i])),
      k === 0 ? 'both = nums[0]' : r.reset ? `<b>currentSum &lt; 0 → reset to 0</b>, then add` : 'keep running sum, add',
      c(String(r.currentSum)),
      `<b>${r.result}</b>`,
      arr(nums, { hl, idx: false }),
    ];
  });
  const hlBest = {};
  for (let j = 3; j <= 6; j++) hlBest[j] = 'good';
  return `
<p>Example 1: ${c('nums = [-2,1,-3,4,-1,2,1,-5,4]')}. Blue cells are the subarray that ${c('currentSum')} is summing right now. Green is the current element.</p>
${table(['step', 'nums[i]', 'what happens', 'currentSum', 'result', 'current run'], rows, { hlRows: [bestRow] })}
${arr(nums, { hl: hlBest, ptr: { 3: 'from', 6: 'to' } })}
${cap(`The best run is ${c('[4,-1,2,1]')} (indices 3–6). Its sum is 6. Notice the resets at i = 1, 2 and 3: every time the run before was negative, we dropped it.`)}
<p><b>Output:</b> ${c('6')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 53,
  pattern: ['Kadane’s Algorithm', 'Dynamic Programming'],
  explain: `
<p>You get an array of integers. Some are negative. Pick a <b>contiguous</b> block of at least one element so that its sum is as large as possible. Return that sum.</p>
<ul>
<li>"Contiguous" means the elements sit next to each other. You can’t skip.</li>
<li>If every number is negative, the answer is the single largest (least negative) number.</li>
</ul>
${note('info', `Brute force tries every start and end: O(n²). With up to 10<sup>5</sup> elements we want O(n).`)}`,

  intuition: `
<p>Walk left to right and keep the best sum of a subarray that <b>ends at the current index</b>. Call it ${c('currentSum')}.</p>
<p>At index ${c('i')} there are only two choices:</p>
<ul>
<li>Extend the run that ended at ${c('i - 1')}: ${c('currentSum + nums[i]')}.</li>
<li>Start fresh at ${c('i')}: just ${c('nums[i]')}.</li>
</ul>
<p>Extending only helps if the old run is not negative. A negative prefix can only drag the total down. So: <b>if currentSum &lt; 0, throw it away</b> (set it to 0) and then add ${c('nums[i]')}.</p>
${flow(['currentSum < 0 ?', 'yes → reset to 0', 'add nums[i]', 'result = max(result, currentSum)'])}
${note('key', `The best subarray ends somewhere. ${c('currentSum')} is the best sum ending at each index, and ${c('result')} remembers the best of all of them.`)}`,

  approaches: [
    {
      name: 'Kadane’s algorithm (drop a negative running sum)',
      code: '53',
      algorithm: [
        `Set ${c('currentSum = nums[0]')} and ${c('result = nums[0]')}. Starting from the first element handles an all-negative array.`,
        `For ${c('i')} from 1 to ${c('n - 1')}:`,
        `&nbsp;&nbsp;If ${c('currentSum < 0')}, set it to 0. The old run would only lower any sum that continues it.`,
        `&nbsp;&nbsp;Add ${c('nums[i]')} to ${c('currentSum')}.`,
        `&nbsp;&nbsp;${c('result = max(result, currentSum)')}.`,
        `Return ${c('result')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over the array with two variables.' },
      notes: note('info', `Your version resets <i>before</i> adding. That is the same as the textbook form ${c('currentSum = max(nums[i], currentSum + nums[i])')}. ${c('result')} starts at ${c('nums[0]')} instead of 0, which is what makes ${c('[-3,-1,-2]')} correctly return ${c('-1')}. The follow-up asks for divide and conquer: split in half, and the answer is the best of the left half, the right half, or a run crossing the middle. That is O(n log n), so Kadane is better. The follow-up is only there to practise the technique.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the contiguous subarray with the largest sum and return the sum. The array can contain negatives and has at least one element.'],
    ['Brute force', 'Try every start and end and keep a running sum: O(n²). Too slow for 10^5 elements.'],
    ['Key observation', 'For the best subarray ending at index i, either I extend the best one ending at i−1 or I start new at i. I extend only if that previous sum is not negative.'],
    ['Algorithm', 'Keep currentSum and result, both starting at nums[0]. For each next element, reset currentSum to 0 if it is negative, add the element, and update result.'],
    ['All negative', 'Starting from nums[0] rather than 0 means result is never larger than a real subarray sum, so an all-negative array returns its largest element.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Follow-up', 'Divide and conquer gives O(n log n): best of left, right, and the best sum crossing the middle (best suffix of left + best prefix of right).'],
  ],
};
