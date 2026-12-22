import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function binarySearch(nums, target, isSearchLeft, trace) {
  let left = 0, right = nums.length - 1, index = -1;
  while (left <= right) {
    const mid = left + Math.trunc((right - left) / 2);
    let act;
    if (nums[mid] > target) { right = mid - 1; act = `${nums[mid]} &gt; ${target} → right = ${mid - 1}`; }
    else if (nums[mid] < target) { left = mid + 1; act = `${nums[mid]} &lt; ${target} → left = ${mid + 1}`; }
    else {
      index = mid;
      if (isSearchLeft) { right = mid - 1; act = `<b>found</b>, index = ${mid}; keep looking left → right = ${mid - 1}`; }
      else { left = mid + 1; act = `<b>found</b>, index = ${mid}; keep looking right → left = ${mid + 1}`; }
    }
    trace && trace.push({ mid, act, index, left, right });
  }
  return index;
}
function searchRange(nums, target) {
  return [binarySearch(nums, target, true), binarySearch(nums, target, false)];
}

const ref = (nums, t) => [nums.indexOf(t), nums.lastIndexOf(t)];

export function tests() {
  const ex = [[[5, 7, 7, 8, 8, 10], 8, [3, 4]], [[5, 7, 7, 8, 8, 10], 6, [-1, -1]], [[], 0, [-1, -1]]];
  for (const [a, t, w] of ex) if (JSON.stringify(searchRange(a, t)) !== JSON.stringify(w)) return `example ${A(a)} t=${t} failed`;
  for (let k = 0; k < 6000; k++) {
    const n = Math.floor(Math.random() * 12);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 7)).sort((x, y) => x - y);
    const t = Math.floor(Math.random() * 9) - 1;
    if (JSON.stringify(searchRange(a, t)) !== JSON.stringify(ref(a, t))) return `mismatch ${A(a)} t=${t}`;
  }
  return true;
}

function dryRun() {
  const nums = [5, 7, 7, 8, 8, 10];
  const part = (left) => {
    const tr = [];
    const out = binarySearch(nums, 8, left, tr);
    let L = 0, R = nums.length - 1;
    const rows = tr.map((r) => {
      const hl = {};
      for (let k = 0; k < nums.length; k++) hl[k] = k < L || k > R ? 'dim' : '';
      hl[r.mid] = nums[r.mid] === 8 ? 'good' : 'focus';
      const ptr = { [r.mid]: 'mid' };
      const row = [c(`[${L}, ${R}]`), arr(nums, { hl, ptr, idx: false }), r.act, c(String(r.index))];
      L = r.left; R = r.right;
      return row;
    });
    return { out, html: table(['left, right', 'range (grey = thrown away)', 'what happens', 'index'], rows) };
  };
  const a = part(true), b = part(false);
  return `
<p>Example 1: ${c('nums = [5,7,7,8,8,10]')}, ${c('target = 8')}. We run the same binary search twice.</p>
<h4>Search 1: ${c('isSearchLeft = true')} (first position)</h4>
${a.html}
${cap(`Loop ends because left &gt; right. Returns <b>${a.out}</b>.`)}
<h4>Search 2: ${c('isSearchLeft = false')} (last position)</h4>
${b.html}
${cap(`Returns <b>${b.out}</b>.`)}
${arr(nums, { hl: { 3: 'good', 4: 'good' }, ptr: { 3: 'first', 4: 'last' } })}
<p><b>Output:</b> ${c(`[${a.out},${b.out}]`)}. ✔ Matches the expected answer. For ${c('target = 6')} neither search ever hits the ${c('else')} branch, so both return ${c('-1')}.</p>`;
}

export default {
  id: 34,
  pattern: ['Binary Search', 'Lower / Upper Bound'],
  explain: `
<p>You get an array sorted in non-decreasing order. Values can repeat. Find the <b>first</b> and <b>last</b> index of ${c('target')}.</p>
<ul>
<li>If ${c('target')} is not there, return ${c('[-1, -1]')}.</li>
<li>The array can be empty.</li>
<li>It must run in <b>O(log n)</b>.</li>
</ul>`,

  intuition: `
<p>A normal binary search stops at <i>some</i> copy of the target. With duplicates, it might land in the middle of a run of 8s.</p>
${arr([5, 7, 7, 8, 8, 8, 8, 10], { hl: { 3: 'good', 4: 'good', 5: 'focus', 6: 'good' }, ptr: { 5: 'hit', 3: 'want', 6: 'want' }, idx: false })}
<p>The trick: when you find the target, <b>remember the index but don’t stop</b>.</p>
<ul>
<li>To find the first copy, keep searching the <b>left</b> half (${c('right = mid − 1')}).</li>
<li>To find the last copy, keep searching the <b>right</b> half (${c('left = mid + 1')}).</li>
</ul>
<p>The last index you saved is the edge of the run.</p>
${flow(['nums[mid] == target', 'index = mid', 'first? go left', 'last? go right', 'loop ends → index'])}`,

  approaches: [
    {
      name: 'Two binary searches with a direction flag',
      code: '34',
      algorithm: [
        `Write ${c('binarySearch(nums, target, isSearchLeft)')} with ${c('left = 0')}, ${c('right = n − 1')}, ${c('index = -1')}.`,
        `While ${c('left <= right')}: ${c('mid = left + (right − left) / 2')}.`,
        `&nbsp;&nbsp;If ${c('nums[mid] > target')}: ${c('right = mid − 1')}. If ${c('nums[mid] < target')}: ${c('left = mid + 1')}.`,
        `&nbsp;&nbsp;If equal: save ${c('index = mid')}. Then go left if ${c('isSearchLeft')}, else go right.`,
        `Return ${c('index')}.`,
        `${c('searchRange')} calls it with ${c('true')} for the start and ${c('false')} for the end.`,
      ],
      complexity: { time: 'O(log n)', space: 'O(1)', why: 'Two binary searches, each halves the range every step.' },
      notes: note('tip', `Nice touches: ${c('left + (right − left) / 2')} avoids int overflow, and an empty array works because ${c('right = -1')} skips the loop. If the first search returns ${c('-1')} you could return early and skip the second search. It doesn’t change the big-O.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Sorted array with duplicates. Return the first and last index of target, or [-1, -1]. Needs O(log n).'],
    ['Why not one search', 'A normal binary search lands on any copy. Expanding left and right from it would be O(n) if the whole array is the target.'],
    ['Idea', 'Run binary search twice. When I find the target I record the index and keep going: left for the first copy, right for the last.'],
    ['One helper', 'A boolean flag picks the direction, so the same function finds both ends.'],
    ['Edge cases', 'Empty array: right is −1, loop never runs, returns −1. Missing target: the equal branch never runs.'],
    ['Complexity', 'Two O(log n) searches: O(log n) time, O(1) space.'],
  ],
};
