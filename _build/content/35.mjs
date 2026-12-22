import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (linear scan) ----
function searchInsert(nums, target, trace) {
  for (let i = 0; i < nums.length; i++) {
    const stop = nums[i] === target || nums[i] > target;
    trace && trace.push({ i, v: nums[i], stop });
    if (stop) return i;
  }
  return nums.length;
}

// Independent reference: count elements strictly smaller than target.
const ref = (nums, t) => nums.filter((v) => v < t).length;

// Binary-search version described in the note (lower bound), tested too.
function lowerBound(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (nums[mid] < target) lo = mid + 1; else hi = mid - 1;
  }
  return lo;
}

export function tests() {
  const ex = [[[1, 3, 5, 6], 5, 2], [[1, 3, 5, 6], 2, 1], [[1, 3, 5, 6], 7, 4]];
  for (const [a, t, w] of ex) if (searchInsert(a, t) !== w || lowerBound(a, t) !== w) return `example ${A(a)} t=${t} failed`;
  for (let k = 0; k < 5000; k++) {
    const set = new Set();
    const n = 1 + Math.floor(Math.random() * 10);
    while (set.size < n) set.add(Math.floor(Math.random() * 41) - 20);
    const a = [...set].sort((x, y) => x - y);
    const t = Math.floor(Math.random() * 45) - 22;
    const w = ref(a, t);
    if (searchInsert(a, t) !== w) return `scan mismatch ${A(a)} t=${t}`;
    if (lowerBound(a, t) !== w) return `binary mismatch ${A(a)} t=${t}`;
  }
  return true;
}

function dryRun() {
  const nums = [1, 3, 5, 6];
  const blocks = [5, 2, 7].map((t) => {
    const tr = [];
    const out = searchInsert(nums, t, tr);
    const rows = tr.map((r) => [c(`i = ${r.i}`), c(String(r.v)), r.stop ? `<b>${r.v} ${r.v === t ? '==' : '&gt;'} ${t} → return ${r.i}</b>` : `${r.v} &lt; ${t} → keep going`]);
    if (out === nums.length) rows.push(['loop ends', '—', `nothing was ≥ ${t} → return ${c('nums.length')} = <b>${out}</b>`]);
    const ptr = { [Math.min(out, nums.length - 1)]: out === nums.length ? '' : 'here' };
    const hl = {};
    tr.forEach((r) => { hl[r.i] = r.stop ? 'good' : 'dim'; });
    return `<h4>${c(`target = ${t}`)}</h4>${table(['step', 'nums[i]', 'check'], rows, { compact: true })}${arr(out === nums.length ? [...nums, '_'] : nums, { hl: out === nums.length ? { ...hl, [nums.length]: 'good' } : hl, ptr: out === nums.length ? { [nums.length]: 'insert' } : ptr })}${cap(`Answer: <b>${out}</b>.`)}`;
  });
  // binary search trace on target 2 for contrast
  let lo = 0, hi = 3;
  const brows = [];
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    const go = nums[mid] < 2;
    brows.push([c(`lo=${lo}, hi=${hi}`), c(`mid=${mid}`), c(String(nums[mid])), go ? `${nums[mid]} &lt; 2 → lo = ${mid + 1}` : `${nums[mid]} ≥ 2 → hi = ${mid - 1}`]);
    if (go) lo = mid + 1; else hi = mid - 1;
  }
  return `
<p>${c('nums = [1,3,5,6]')}, the three official targets. Grey cells were checked and skipped. Green is where the scan stops.</p>
${blocks.join('')}
<h4>For comparison: binary search on ${c('target = 2')}</h4>
${table(['range', 'mid', 'nums[mid]', 'move'], brows, { compact: true })}
${cap(`The loop ends with ${c(`lo = ${lo}`)}, the same answer, after ${brows.length} checks instead of a scan.`)}
<p><b>Output:</b> ${c('2')}, ${c('1')}, ${c('4')}. ✔ All match the expected answers.</p>`;
}

export default {
  id: 35,
  pattern: ['Binary Search', 'Lower Bound'],
  explain: `
<p>You get a <b>sorted</b> array of <b>distinct</b> numbers and a ${c('target')}.</p>
<ul>
<li>If ${c('target')} is in the array, return its index.</li>
<li>If not, return the index where it would go so the array stays sorted.</li>
</ul>
<p>Both cases are the same question: <b>what is the first index whose value is ≥ target?</b> If there is none, the answer is ${c('nums.length')}.</p>
${note('warn', `The problem says you <b>must</b> run in O(log n). That means binary search.`)}`,

  intuition: `
<p>Because the array is sorted, it splits into two parts: values ${c('< target')} on the left, values ${c('≥ target')} on the right. We want the first index of the right part.</p>
${arr(['<', '<', '≥', '≥', '≥'], { hl: { 0: 'dim', 1: 'dim', 2: 'good', 3: 'focus', 4: 'focus' }, ptr: { 2: 'answer' }, idx: false })}
${cap('The answer is the boundary between the two parts.')}
<p>A left-to-right scan finds it by checking each value: O(n). Binary search finds it by halving the range each step: O(log n).</p>
${flow(['mid = middle', 'nums[mid] < target ?', 'yes → answer is right of mid', 'no → mid or left of it', 'loop ends: lo is the answer'])}`,

  approaches: [
    {
      name: 'Linear scan for the first value ≥ target',
      code: '35',
      algorithm: [
        `For ${c('i')} from 0 to ${c('n − 1')}: if ${c('nums[i] == target || nums[i] > target')}, return ${c('i')}.`,
        `If the loop finishes, every value is smaller, so return ${c('nums.length')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'In the worst case (target larger than everything) we look at every element.' },
      notes: note('warn', `This gives the right answers and passes on LeetCode, because n ≤ 10<sup>4</sup> is small. But the problem asks for <b>O(log n)</b>, so an interviewer will expect binary search. The condition ${c('nums[i] == target || nums[i] > target')} is just ${c('nums[i] >= target')}. Binary-search version:<br>
<pre class="code"><code>int lo = 0, hi = nums.length - 1;
while (lo &lt;= hi) {
    int mid = lo + (hi - lo) / 2;
    if (nums[mid] &lt; target) lo = mid + 1;
    else hi = mid - 1;
}
return lo;</code></pre>
When the loop stops, ${c('lo')} is the first index with ${c('nums[lo] >= target')}. This also covers "not found" and "insert at the end". It was tested against the scan on 5,000 random arrays.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Sorted distinct array and a target. Return its index, or the index where it would be inserted to keep the order.'],
    ['Reframe', 'Both cases mean: find the first index with nums[i] ≥ target, or n if there is none. That is the lower bound.'],
    ['Simple version', 'A linear scan that stops at the first value ≥ target works, but it is O(n).'],
    ['Binary search', 'lo = 0, hi = n−1. If nums[mid] < target the answer is to the right, so lo = mid + 1; otherwise hi = mid − 1. When lo passes hi, lo is the answer.'],
    ['Why lo', 'Everything left of lo is known to be < target and everything right of hi is ≥ target. When they cross, lo is the first ≥ position.'],
    ['Complexity', 'O(log n) time, O(1) space. mid = lo + (hi − lo) / 2 avoids int overflow.'],
  ],
};
