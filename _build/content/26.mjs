import { c, arr, note, flow, table, cap, A, same } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(input, trace) {
  const nums = [...input];
  let i = 0, j = 0, k = 0;
  while (j < nums.length) {
    const before = { i, j, k, ni: nums[i], nj: nums[j] };
    let action = 'same value → skip';
    if (nums[i] !== nums[j]) {
      nums[k++] = nums[i];
      action = `new value → write ${nums[i]} at index ${k - 1}, move i to ${j}`;
      i = j;
    }
    trace && trace.push({ ...before, action, arr: [...nums] });
    j++;
  }
  nums[k++] = nums[i];
  trace && trace.push({ final: true, k, arr: [...nums] });
  return { k, nums };
}

function brute(nums) {
  const u = [...new Set(nums)];
  return { k: u.length, first: u };
}

export function tests() {
  const ex = [
    [[1, 1, 2], 2, [1, 2]],
    [[0, 0, 1, 1, 1, 2, 2, 3, 3, 4], 5, [0, 1, 2, 3, 4]],
  ];
  for (const [inp, k, first] of ex) {
    const r = solve(inp);
    if (r.k !== k || !same(r.nums.slice(0, k), first)) return `example failed ${A(inp)}`;
  }
  for (let t = 0; t < 2000; t++) {
    const n = 1 + Math.floor(Math.random() * 12);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 7) - 3).sort((x, y) => x - y);
    const r = solve(a), b = brute(a);
    if (r.k !== b.k || !same(r.nums.slice(0, r.k), b.first)) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const input = [0, 0, 1, 1, 1, 2, 2, 3, 3, 4];
  const tr = [];
  solve(input, tr);
  const rows = tr.filter((r) => !r.final).map((r) => [r.j, r.i, `${r.ni} vs ${r.nj}`, r.action, r.k === undefined ? '' : r.k]);
  // k shown is k BEFORE the step; recompute "k after"
  let kk = 0;
  const rows2 = tr.filter((r) => !r.final).map((r) => {
    if (r.ni !== r.nj) kk++;
    return [r.j, r.i, `nums[i]=${r.ni}, nums[j]=${r.nj}`, r.action, kk];
  });
  const last = tr[tr.length - 1];
  return `
<p>Input: ${c('nums = ' + A(input))}. Start with ${c('i = 0, j = 0, k = 0')}.</p>
${table(['j', 'i (before)', 'compare', 'what happens', 'k after'], rows2)}
<p>The loop ends with ${c('i = 9')} (the start of the last group, value 4). The last group is never written inside the loop, so the line after the loop writes it: ${c('nums[4] = 4')}, and ${c('k')} becomes <b>${last.k}</b>.</p>
${arr(last.arr, { hl: { 0: 'good', 1: 'good', 2: 'good', 3: 'good', 4: 'good', 5: 'dim', 6: 'dim', 7: 'dim', 8: 'dim', 9: 'dim' }, ptr: { 4: 'k-1' } })}
${cap(`Final array. Green = the ${last.k} unique values we return. Grey cells are leftovers; LeetCode ignores them.`)}
<p><b>Output:</b> ${c(String(last.k))}, and the first ${last.k} elements are ${c(A(last.arr.slice(0, last.k)))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 26,
  pattern: ['Two Pointers', 'In-place'],
  explain: `
<p>You get a list of numbers that is already <b>sorted</b>, so equal numbers always sit next to each other. Some numbers repeat.</p>
<p>Your job: keep only <b>one copy</b> of each number and move these unique numbers to the <b>front</b> of the same array, in the same order. Then return how many unique numbers there are (call it ${c('k')}).</p>
<ul>
<li>You must change the <b>same array</b>. You cannot create a new one (this is what "in-place" means).</li>
<li>Whatever is left after the first ${c('k')} positions does not matter.</li>
</ul>
${note('info', `Example: ${c('[1,1,2]')} → the front becomes ${c('[1,2,_]')} and you return ${c('2')}.`)}`,

  intuition: `
<p>Because the array is sorted, all copies of a number form one <b>group</b> of neighbours. So the question becomes: "where does each group start?"</p>
${arr([0, 0, 1, 1, 1, 2, 2, 3, 3, 4], { hl: { 0: 'focus', 2: 'focus', 5: 'focus', 7: 'focus', 9: 'focus' } })}
${cap('Highlighted cells are the first element of each group. Those are exactly the values we want to keep.')}
<p>We use three pointers:</p>
<ul>
<li>${c('i')}: points to the <b>start of the current group</b>.</li>
<li>${c('j')}: the <b>scanner</b>. It walks over every element.</li>
<li>${c('k')}: the <b>write position</b>, the next slot in the "unique" part at the front.</li>
</ul>
<p>When ${c('nums[j]')} is different from ${c('nums[i]')}, the group that started at ${c('i')} has ended. We write its value at ${c('k')}, then the new group starts at ${c('j')}.</p>
${flow(['Scan with j', 'nums[j] ≠ nums[i]?', 'Write nums[i] at k, k++', 'i = j (new group)'])}
${note('key', `Writing is always safe: ${c('k')} never gets ahead of ${c('j')}, so we only overwrite cells we have already read.`)}`,

  approaches: [
    {
      name: 'Two pointers (group start + writer)',
      code: '26',
      algorithm: [
        `Set ${c('i = 0')} (group start), ${c('j = 0')} (scanner), ${c('k = 0')} (write position).`,
        `While ${c('j')} is inside the array:`,
        `&nbsp;&nbsp;If ${c('nums[i] != nums[j]')}, the group at ${c('i')} is finished. Write ${c('nums[i]')} at ${c('nums[k]')}, increase ${c('k')}, and set ${c('i = j')}.`,
        `&nbsp;&nbsp;Move ${c('j')} forward by one.`,
        `After the loop, the last group has not been written yet. Write ${c('nums[i]')} at ${c('nums[k]')} and increase ${c('k')}.`,
        `Return ${c('k')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each element is visited once by j. We only use three integer variables.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'The array is sorted, so duplicates are next to each other. I need to keep one copy of each value at the front, in place, and return the count.'],
    ['Brute force first', 'I could copy unique values into a new list and copy them back. That is O(n) time but O(n) extra space, and the problem asks for in-place.'],
    ['Key observation', 'Sorted means each value forms one continuous group. I only need to keep the first element of every group.'],
    ['The approach', 'I use a scanner j, a pointer i at the start of the current group, and a write index k. When nums[j] differs from nums[i], the group ended, so I write nums[i] at k. After the loop I write the last group.'],
    ['Why it is safe', 'k is always ≤ j, so I never overwrite a value I still need to read.'],
    ['Complexity', 'O(n) time, single pass. O(1) extra space.'],
    ['Edge cases', 'One element: the loop never finds a difference, and the line after the loop writes it, so we return 1. All same values: we return 1.'],
  ],
};
