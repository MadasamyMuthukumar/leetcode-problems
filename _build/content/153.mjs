import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Port of 153a: linear scan for the first value <= last ----
function findMinA(nums, trace) {
  const last = nums[nums.length - 1];
  for (let i = 0; i < nums.length; i++) {
    trace && trace.push({ i, v: nums[i], hit: nums[i] <= last });
    if (nums[i] <= last) return nums[i];
  }
  return 0;
}

// ---- Port of 153b: binary search comparing mid with right ----
function findMinB(nums, trace) {
  let left = 0, right = nums.length - 1;
  while (left < right) {
    const mid = left + Math.floor((right - left) / 2);
    const goRight = nums[mid] > nums[right];
    trace && trace.push({ left, mid, right, goRight });
    if (goRight) left = mid + 1;
    else right = mid;
  }
  trace && trace.push({ left, right, done: true });
  return nums[left];
}

const rot = (sorted, r) => [...sorted.slice(r), ...sorted.slice(0, r)];

export function tests() {
  const ex = [[[3, 4, 5, 1, 2], 1], [[4, 5, 6, 7, 0, 1, 2], 0], [[11, 13, 15, 17], 11]];
  for (const [a, w] of ex) {
    if (findMinA(a) !== w) return `A failed on ${A(a)}`;
    if (findMinB(a) !== w) return `B failed on ${A(a)}`;
  }
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 30);
    const s = new Set(); while (s.size < n) s.add(Math.floor(Math.random() * 200) - 100);
    const sorted = [...s].sort((x, y) => x - y);
    const a = rot(sorted, Math.floor(Math.random() * n));
    const want = Math.min(...a);
    if (findMinA(a) !== want) return `A mismatch on ${A(a)}`;
    if (findMinB(a) !== want) return `B mismatch on ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const nums = [4, 5, 6, 7, 0, 1, 2];
  const ta = [];
  const outA = findMinA(nums, ta);
  const tb = [];
  const outB = findMinB(nums, tb);
  const rowsB = tb.map((s) => {
    if (s.done) return [c(`left=${s.left}, right=${s.right}`), '—', 'left == right → loop ends', arr(nums, { hl: { [s.left]: 'good' }, ptr: { [s.left]: 'L,R' } })];
    const hl = {};
    for (let x = 0; x < nums.length; x++) if (x < s.left || x > s.right) hl[x] = 'dim';
    hl[s.mid] = 'focus';
    const ptr = {}; ptr[s.left] = ['L']; ptr[s.right] = [].concat(ptr[s.right] || [], 'R'); ptr[s.mid] = [].concat(ptr[s.mid] || [], 'M');
    return [
      c(`L=${s.left}, M=${s.mid}, R=${s.right}`),
      `${nums[s.mid]} vs ${nums[s.right]}`,
      s.goRight ? `${nums[s.mid]} &gt; ${nums[s.right]} → the drop is to the right of mid → ${c(`left = ${s.mid + 1}`)}` : `${nums[s.mid]} ≤ ${nums[s.right]} → mid..right is sorted, min is at mid or left of it → ${c(`right = ${s.mid}`)}`,
      arr(nums, { hl, ptr }),
    ];
  });
  return `
${arr(nums, { label: 'nums' })}
<h4>Approach A: linear scan</h4>
<p>${c('last = 2')}. Return the first value that is ${c('<= last')}.</p>
${table(['i', 'nums[i]', 'nums[i] <= 2?'], ta.map((s) => [`${s.i}`, `${s.v}`, s.hit ? '<b>yes → return</b>' : 'no']), { compact: true })}
<p>Output A: ${c(String(outA))} after ${ta.length} checks.</p>
<h4>Approach B: binary search</h4>
${table(['range', 'compare', 'decision', 'array'], rowsB)}
<p>Output B: ${c(String(outB))} after only ${tb.length - 1} comparisons. ✔ Both match the expected answer 0.</p>`;
}

export default {
  id: 153,
  pattern: ['Binary Search', 'Rotated Sorted Array'],
  explain: `
<p>A sorted array of <b>unique</b> numbers was rotated between 1 and n times. Rotating once moves the last element to the front. Return the <b>minimum</b> element.</p>
<ul>
<li>You must write an <b>O(log n)</b> algorithm.</li>
</ul>
${arr([0, 1, 2, 4, 5, 6, 7], { label: 'sorted' })}
${arr([4, 5, 6, 7, 0, 1, 2], { label: 'rotated 4×', hl: { 4: 'good' } })}
${cap('The minimum is where the order "drops" (7 → 0). If there is no drop, it is the first element.')}`,

  intuition: `
<p>A rotated sorted array is two increasing runs: a <b>high</b> part, then a <b>low</b> part. Every value in the low part is ≤ the last element, and every value in the high part is > it.</p>
${arr([4, 5, 6, 7, 0, 1, 2], { hl: { 0: 'warn', 1: 'warn', 2: 'warn', 3: 'warn', 4: 'good', 5: 'good', 6: 'good' } })}
${cap('Amber = high part (> last). Green = low part (≤ last). The answer is the first green cell.')}
<p>So the question becomes "find the first index where ${c('nums[i] <= last')}". That condition is false…false, true…true, which is exactly what binary search finds.</p>
${flow([`${c('nums[mid] > nums[right]')}`, 'mid is in the high part', `${c('left = mid + 1')}`])}
${flow([`${c('nums[mid] <= nums[right]')}`, 'mid is in the low part (could be the min)', `${c('right = mid')}`])}
${note('key', `Compare with ${c('nums[right]')}, not ${c('nums[left]')}. Comparing with right always tells you which part mid is in, even when the array is not rotated at all.`)}`,

  approaches: [
    {
      name: 'Linear scan: first value ≤ the last element',
      code: '153a',
      algorithm: [
        `${c('last = nums[n - 1]')}.`,
        `Walk from the left; return the first ${c('nums[i]')} with ${c('nums[i] <= last')}.`,
        `(The final ${c('return 0')} is never reached: ${c('i = n - 1')} always passes.)`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'In the worst case (min near the end) it reads almost every element.' },
      notes: note('warn', `Correct answer, but the problem says "You must write an algorithm that runs in O(log n) time". This version is O(n). It still gets accepted on LeetCode (n ≤ 5000), but in an interview use Approach B. The idea is useful though: "first value ≤ last" is exactly the condition B binary-searches for.`),
    },
    {
      name: 'Binary search against the right end',
      code: '153b',
      algorithm: [
        `${c('left = 0')}, ${c('right = n - 1')}.`,
        `While ${c('left < right')}: ${c('mid = left + (right - left) / 2')}.`,
        `&nbsp;&nbsp;If ${c('nums[mid] > nums[right]')}: the minimum is right of mid → ${c('left = mid + 1')}.`,
        `&nbsp;&nbsp;Else: mid could be the minimum → ${c('right = mid')} (keep it).`,
        `Return ${c('nums[left]')}.`,
      ],
      complexity: { time: 'O(log n)', space: 'O(1)', why: 'Each step halves the range [left, right].' },
      notes: note('info', `Why ${c('left < right')} and ${c('right = mid')} (not ${c('mid - 1')}): mid may itself be the answer, so we keep it. The loop stops when one index is left, and that index is the minimum. Because mid rounds down, ${c('mid < right')} always, so the range always shrinks.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the minimum in a rotated sorted array of unique values, in O(log n).'],
    ['Structure', 'The array is a high run followed by a low run; every low value is ≤ the last element and every high value is greater.'],
    ['Binary search rule', 'If nums[mid] > nums[right], mid is in the high run, so the min is to the right: left = mid + 1. Otherwise mid is in the low run and might be the min: right = mid.'],
    ['Termination', 'Loop while left < right; when they meet, that index is the minimum.'],
    ['Edge cases', 'Not rotated (n rotations): nums[mid] ≤ nums[right] every time, so right walks down to 0. One element: loop never runs.'],
    ['Complexity', 'O(log n) time, O(1) space. The linear scan is O(n) and doesn\'t meet the requirement.'],
    ['Follow-up', 'With duplicates (LeetCode 154), when nums[mid] == nums[right] you can only do right--, so the worst case becomes O(n).'],
  ],
};
