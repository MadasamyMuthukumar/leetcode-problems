import { c, arr, note, flow, table, cap, A, same } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(input, trace) {
  const result = [];
  const nums = [...input].sort((a, b) => a - b);
  const n = nums.length;
  for (let i = 0; i < n - 2; i++) {
    let left = i + 1;
    let right = n - 1;
    if (i > 0 && nums[i] === nums[i - 1]) {
      trace && trace.push({ i, skip: true, nums });
      continue;
    }
    while (left < right) {
      const sum = nums[i] + nums[left] + nums[right];
      const row = { i, left, right, sum, nums };
      if (sum < 0) { row.action = 'sum &lt; 0 → left++'; left++; }
      else if (sum > 0) { row.action = 'sum &gt; 0 → right--'; right--; }
      else {
        result.push([nums[i], nums[left], nums[right]]);
        row.action = `sum = 0 → save [${nums[i]},${nums[left]},${nums[right]}], move both`;
        row.found = true;
        left++;
        right--;
        let skipped = 0;
        while (left < right && nums[left] === nums[left - 1]) { left++; skipped++; }
        while (left < right && nums[right] === nums[right + 1]) { right--; skipped++; }
        if (skipped) row.action += `, skip ${skipped} duplicate${skipped > 1 ? 's' : ''}`;
      }
      trace && trace.push(row);
    }
  }
  return { result, sorted: nums };
}

const norm = (list) => JSON.stringify(list.map((t) => [...t].sort((a, b) => a - b)).map((t) => t.join(',')).sort());

function brute(nums) {
  const s = new Set();
  const n = nums.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++)
    if (nums[i] + nums[j] + nums[k] === 0) s.add([nums[i], nums[j], nums[k]].sort((a, b) => a - b).join(','));
  return JSON.stringify([...s].sort());
}

export function tests() {
  const ex = [
    [[-1, 0, 1, 2, -1, -4], [[-1, -1, 2], [-1, 0, 1]]],
    [[0, 1, 1], []],
    [[0, 0, 0], [[0, 0, 0]]],
  ];
  for (const [inp, want] of ex) if (norm(solve(inp).result) !== norm(want)) return `example failed ${A(inp)}`;
  for (let t = 0; t < 2000; t++) {
    const n = 3 + Math.floor(Math.random() * 10);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 9) - 4);
    const r = solve(a).result;
    if (norm(r) !== brute(a)) return `random failed ${A(a)}`;
    // also check: no duplicate triplets in output
    const keys = r.map((x) => x.join(','));
    if (new Set(keys).size !== keys.length) return `duplicate triplet for ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const input = [-1, 0, 1, 2, -1, -4];
  const tr = [];
  const { result, sorted } = solve(input, tr);
  const rows = tr.map((r) =>
    r.skip
      ? [r.i, `${sorted[r.i]}`, '—', '—', '—', `nums[${r.i}] equals nums[${r.i - 1}] → skip this i (duplicate)`]
      : [r.i, `${sorted[r.i]}`, `${r.left} (${sorted[r.left]})`, `${r.right} (${sorted[r.right]})`, `<b>${r.sum}</b>`, r.action]
  );
  const hit = tr.map((r, k) => (r.found ? k : -1)).filter((k) => k >= 0);
  const f0 = tr.find((r) => r.found);
  return `
<p>Input: ${c('nums = ' + A(input))}. First we sort it:</p>
${arr(sorted, { label: 'sorted' })}
<p>Now for each ${c('i')}, we fix ${c('nums[i]')} and run two pointers on the part to its right.</p>
${table(['i', 'nums[i]', 'left (value)', 'right (value)', 'sum', 'what happens'], rows, { hlRows: hit })}
<p>Snapshot of the first hit:</p>
${arr(sorted, { ptr: { [f0.i]: 'i', [f0.left]: 'L', [f0.right]: 'R' }, hl: { [f0.i]: 'good', [f0.left]: 'good', [f0.right]: 'good' } })}
${cap(`${sorted[f0.i]} + ${sorted[f0.left]} + ${sorted[f0.right]} = 0`)}
<p><b>Output:</b> ${c(JSON.stringify(result))}. ✔ Same triplets as the expected answer (order does not matter).</p>`;
}

export default {
  id: 15,
  pattern: ['Two Pointers', 'Sorting'],
  explain: `
<p>You get a list of numbers. Find <b>all groups of three numbers</b> (from three different positions) that add up to <b>0</b>.</p>
<ul>
<li>The same triplet must not appear twice in the answer. ${c('[-1,0,1]')} and ${c('[0,1,-1]')} count as the same triplet.</li>
<li>The order of the triplets in the output does not matter.</li>
</ul>
${note('info', `Example: ${c('[-1,0,1,2,-1,-4]')} → ${c('[[-1,-1,2],[-1,0,1]]')}.`)}`,

  intuition: `
<p>If we fix one number ${c('nums[i]')}, we need two more numbers that add to ${c('-nums[i]')}. That is just <b>Two Sum on a sorted array</b> (problem 167)!</p>
<p>So the plan is:</p>
${flow(['Sort the array', 'Fix nums[i]', 'Two pointers L, R on the rest', 'Skip duplicates'])}
${arr([-4, -1, -1, 0, 1, 2], { ptr: { 1: 'i', 2: 'L', 5: 'R' }, hl: { 1: 'focus', 2: 'focus', 5: 'focus' } })}
${cap('Fix i. L starts just after i, R starts at the end. Move them like in Two Sum II.')}
<ul>
<li>sum &lt; 0 → we need a bigger number → ${c('left++')}.</li>
<li>sum &gt; 0 → we need a smaller number → ${c('right--')}.</li>
<li>sum = 0 → save the triplet, then move both pointers.</li>
</ul>
${note('key', `<b>How do we avoid duplicate triplets?</b> Sorting puts equal values side by side. (1) If ${c('nums[i]')} is the same as ${c('nums[i-1]')}, skip this ${c('i')}: we already found every triplet starting with that value. (2) After a hit, move ${c('left')} past equal values and ${c('right')} past equal values.`)}`,

  approaches: [
    {
      name: 'Sort + fix one + two pointers',
      code: '15',
      algorithm: [
        `Sort ${c('nums')}.`,
        `For each ${c('i')} from ${c('0')} to ${c('n - 3')}:`,
        `&nbsp;&nbsp;If ${c('i > 0')} and ${c('nums[i] == nums[i-1]')}, skip this ${c('i')}.`,
        `&nbsp;&nbsp;Set ${c('left = i + 1')}, ${c('right = n - 1')}.`,
        `&nbsp;&nbsp;While ${c('left < right')}: compute ${c('sum = nums[i] + nums[left] + nums[right]')}.`,
        `&nbsp;&nbsp;&nbsp;&nbsp;If ${c('sum < 0')}: ${c('left++')}. If ${c('sum > 0')}: ${c('right--')}.`,
        `&nbsp;&nbsp;&nbsp;&nbsp;If ${c('sum == 0')}: save the triplet, do ${c('left++')} and ${c('right--')}, then keep moving ${c('left')} while it equals the previous value, and ${c('right')} while it equals the next value.`,
        `Return the list of triplets.`,
      ],
      complexity: { time: 'O(n²)', space: 'O(1) extra (ignoring output and sort)', why: 'Sorting is O(n log n). For each of n values of i, the two pointers walk at most n steps, so O(n²) total. Java sorts int arrays in place.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find all unique triplets in the array whose sum is zero. Triplets with the same values count once.'],
    ['Brute force first', 'Three nested loops and a set to remove duplicates. That is O(n³), too slow for n = 3000.'],
    ['Key observation', 'If I fix one number, the other two must sum to its negative. On a sorted array, that is Two Sum with two pointers in O(n).'],
    ['The approach', 'Sort. Loop i over each value. Use left = i+1 and right = n−1. Move left up when the sum is too small and right down when it is too big. On a match, save it and move both.'],
    ['Handling duplicates', 'Because the array is sorted, duplicates are adjacent. I skip i if nums[i] equals nums[i−1], and after a match I skip equal values on both sides. That way, no triplet is added twice and I do not need a HashSet.'],
    ['Complexity', 'O(n²) time. O(1) extra space apart from the output (sorting is in place).'],
    ['Edge cases', 'All zeros gives one triplet [0,0,0]. All positive or all negative gives an empty list. Arrays of length 3 run the loop once.'],
  ],
};
