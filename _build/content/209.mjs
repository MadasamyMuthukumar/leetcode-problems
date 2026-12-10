import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
const INF = 2147483647; // Integer.MAX_VALUE
function solve(target, nums, trace) {
  let left = 0, sum = 0;
  let minLength = INF;
  for (let right = 0; right < nums.length; right++) {
    sum += nums[right];
    const row = { right, add: nums[right], sumAfterAdd: sum, shrinks: [] };
    while (sum >= target) {
      minLength = Math.min(minLength, right - left + 1);
      row.shrinks.push({ left, len: right - left + 1, removed: nums[left], best: minLength });
      sum -= nums[left];
      left++;
    }
    row.leftAfter = left;
    row.sumAfter = sum;
    row.best = minLength;
    trace && trace.push(row);
  }
  return minLength === INF ? 0 : minLength;
}

function brute(target, nums) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let s = 0;
    for (let j = i; j < nums.length; j++) {
      s += nums[j];
      if (s >= target) { if (!best || j - i + 1 < best) best = j - i + 1; break; }
    }
  }
  return best;
}

export function tests() {
  const ex = [
    [7, [2, 3, 1, 2, 4, 3], 2],
    [4, [1, 4, 4], 1],
    [11, [1, 1, 1, 1, 1, 1, 1, 1], 0],
  ];
  for (const [t, nums, want] of ex) if (solve(t, nums) !== want) return `example failed t=${t} ${A(nums)}`;
  for (let k = 0; k < 2000; k++) {
    const n = 1 + Math.floor(Math.random() * 12);
    const a = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));
    const t = 1 + Math.floor(Math.random() * 25);
    if (solve(t, a) !== brute(t, a)) return `random failed t=${t} ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const target = 7, nums = [2, 3, 1, 2, 4, 3];
  const tr = [];
  const out = solve(target, nums, tr);
  let left = 0;
  const rows = tr.map((r) => {
    const startLeft = left;
    const windowBefore = nums.slice(startLeft, r.right + 1);
    const what = r.shrinks.length
      ? r.shrinks.map((s) => `sum ≥ ${target}: length ${s.len} (best=${s.best}), remove ${s.removed}`).join('<br>')
      : `sum &lt; ${target}: keep growing`;
    left = r.leftAfter;
    return [r.right, `+${r.add}`, `${A(windowBefore)} = ${r.sumAfterAdd}`, what, `${A(nums.slice(r.leftAfter, r.right + 1))} = ${r.sumAfter}`, r.best === INF ? '∞' : r.best];
  });
  // Snapshot: the window that produced the best answer
  let bestL = -1, bestR = -1;
  for (const r of tr) for (const s of r.shrinks) if (s.len === out && bestL < 0) { bestL = s.left; bestR = r.right; }
  const hl = {};
  nums.forEach((_, i) => (hl[i] = i >= bestL && i <= bestR ? 'good' : 'dim'));
  return `
<p>Input: ${c('target = ' + target)}, ${c('nums = ' + A(nums))}. Start with ${c('left = 0, sum = 0, minLength = ∞')}.</p>
${table(['right', 'add', 'window after adding = sum', 'shrink step(s)', 'window after shrinking', 'best'], rows)}
<p>The smallest window found:</p>
${arr(nums, { hl, ptr: { [bestL]: 'L', [bestR]: 'R' } })}
${cap(`${A(nums.slice(bestL, bestR + 1))} sums to ${nums.slice(bestL, bestR + 1).reduce((a, b) => a + b, 0)} ≥ ${target}, with length ${out}.`)}
<p><b>Output:</b> ${c(String(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 209,
  pattern: ['Sliding Window', 'Two Pointers'],
  explain: `
<p>You get a list of <b>positive</b> numbers and a ${c('target')}. Find the <b>shortest continuous piece</b> of the array (a subarray) whose sum is <b>at least</b> ${c('target')}.</p>
<ul>
<li>Return the <b>length</b> of that piece.</li>
<li>If no piece is big enough (even the whole array), return ${c('0')}.</li>
</ul>
${note('info', `Example: target ${c('7')}, ${c('[2,3,1,2,4,3]')} → ${c('[4,3]')} sums to 7 → answer ${c('2')}.`)}`,

  intuition: `
<p>Think of a <b>window</b> (a rubber band) stretched over part of the array. We keep the window's sum.</p>
<ul>
<li><b>Grow</b>: move ${c('right')} forward and add the new number. The sum goes up.</li>
<li><b>Shrink</b>: while the sum is already ≥ target, record the length, then drop the leftmost number and move ${c('left')} forward. We try to make the window as short as possible.</li>
</ul>
${arr([2, 3, 1, 2, 4, 3], { hl: { 0: 'focus', 1: 'focus', 2: 'focus', 3: 'focus' }, ptr: { 0: 'L', 3: 'R' } })}
${cap('Window [2,3,1,2] has sum 8 ≥ 7. Length 4 is a candidate. Now shrink from the left.')}
${arr([2, 3, 1, 2, 4, 3], { hl: { 0: 'dim', 1: 'focus', 2: 'focus', 3: 'focus' }, ptr: { 1: 'L', 3: 'R' } })}
${cap('Drop 2 → window [3,1,2] has sum 6 &lt; 7. Stop shrinking, grow again.')}
${flow(['Add nums[right]', 'While sum ≥ target', 'Record length', 'Remove nums[left], left++'])}
${note('key', `This only works because every number is <b>positive</b>. Adding always raises the sum and removing always lowers it. So once a window is big enough, there is no point making it longer to the right; we only try to make it shorter from the left.`)}`,

  approaches: [
    {
      name: 'Sliding window (variable size)',
      code: '209',
      algorithm: [
        `Set ${c('left = 0')}, ${c('sum = 0')}, ${c('minLength = Integer.MAX_VALUE')}.`,
        `For ${c('right')} from ${c('0')} to ${c('n - 1')}:`,
        `&nbsp;&nbsp;Add ${c('nums[right]')} to ${c('sum')}.`,
        `&nbsp;&nbsp;While ${c('sum >= target')}: update ${c('minLength')} with ${c('right - left + 1')}, subtract ${c('nums[left]')} from ${c('sum')}, and do ${c('left++')}.`,
        `If ${c('minLength')} is still ${c('MAX_VALUE')}, no window worked: return ${c('0')}. Otherwise return ${c('minLength')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'right moves n times and left moves at most n times in total, so the inner while loop adds only O(n) work overall.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'All numbers are positive. I need the length of the shortest contiguous subarray with sum ≥ target, or 0 if none exists.'],
    ['Brute force first', 'Try every start index and extend until the sum reaches target. That is O(n²).'],
    ['Key observation', 'Since all values are positive, the window sum only grows when I extend right and only shrinks when I move left. That makes a sliding window possible.'],
    ['The approach', 'Expand right and add to the sum. While the sum is ≥ target, record the window length, then remove nums[left] and move left forward. Keep the smallest length seen.'],
    ['Why it is O(n)', 'Each index enters the window once (via right) and leaves at most once (via left). So even with the nested while, the total work is linear.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Edge cases', 'If the total sum is below target, minLength stays at MAX_VALUE and I return 0. A single element ≥ target gives 1. The follow-up asks for O(n log n); that uses prefix sums plus binary search, but the window solution is already better.'],
  ],
};
