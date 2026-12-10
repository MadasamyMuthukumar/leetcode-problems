import { c, arr, note, flow, table, cap, A, same } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(nums1In, m, nums2, n, trace) {
  const nums1 = [...nums1In];
  let i = m - 1, j = n - 1, k = m + n - 1;
  while (j >= 0) {
    const before = { i, j, k, a: i >= 0 ? nums1[i] : null, b: nums2[j] };
    let action;
    if (i >= 0 && nums1[i] > nums2[j]) {
      action = `nums1[i]=${nums1[i]} is bigger → put ${nums1[i]} at index ${k}`;
      nums1[k--] = nums1[i--];
    } else {
      action = i >= 0
        ? `nums2[j]=${nums2[j]} is bigger or equal → put ${nums2[j]} at index ${k}`
        : `nums1 has no values left → put ${nums2[j]} at index ${k}`;
      nums1[k--] = nums2[j--];
    }
    trace && trace.push({ ...before, action, arr: [...nums1] });
  }
  return nums1;
}

export function tests() {
  const ex = [
    [[1, 2, 3, 0, 0, 0], 3, [2, 5, 6], 3, [1, 2, 2, 3, 5, 6]],
    [[1], 1, [], 0, [1]],
    [[0], 0, [1], 1, [1]],
  ];
  for (const [a, m, b, n, exp] of ex) if (!same(solve(a, m, b, n), exp)) return `example failed ${A(a)}`;
  for (let t = 0; t < 2000; t++) {
    const m = Math.floor(Math.random() * 7), n = Math.floor(Math.random() * 7);
    const a = Array.from({ length: m }, () => Math.floor(Math.random() * 11) - 5).sort((x, y) => x - y);
    const b = Array.from({ length: n }, () => Math.floor(Math.random() * 11) - 5).sort((x, y) => x - y);
    const exp = [...a, ...b].sort((x, y) => x - y);
    if (!same(solve([...a, ...Array(n).fill(0)], m, b, n), exp)) return `random failed ${A(a)} ${A(b)}`;
  }
  return true;
}

function dryRun() {
  const a = [1, 2, 3, 0, 0, 0], b = [2, 5, 6];
  const tr = [];
  const res = solve(a, 3, b, 3, tr);
  const rows = tr.map((s) => [s.i, s.j, s.k, s.a === null ? '—' : s.a, s.b, s.action, c(A(s.arr))]);
  return `
<p>Input: ${c('nums1 = ' + A(a))}, ${c('m = 3')}, ${c('nums2 = ' + A(b))}, ${c('n = 3')}.</p>
<p>Start: ${c('i = 2')} (last real value of nums1), ${c('j = 2')} (last of nums2), ${c('k = 5')} (last slot of nums1).</p>
${table(['i', 'j', 'k', 'nums1[i]', 'nums2[j]', 'what happens', 'nums1 after'], rows)}
<p>Now ${c('j = -1')}, so the loop stops. The values ${c('1, 2')} still at the front of nums1 were already in the right place.</p>
${arr(res, { hl: Object.fromEntries(res.map((_, i) => [i, 'good'])) })}
${cap('Final nums1, fully sorted.')}
<p><b>Output:</b> ${c(A(res))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 88,
  pattern: ['Two Pointers', 'Merge from the back'],
  explain: `
<p>You get two <b>sorted</b> arrays, ${c('nums1')} and ${c('nums2')}.</p>
<ul>
<li>${c('nums1')} has ${c('m')} real numbers, followed by ${c('n')} zeros. The zeros are just empty space.</li>
<li>${c('nums2')} has ${c('n')} numbers.</li>
</ul>
<p>Your job: merge ${c('nums2')} <b>into</b> ${c('nums1')} so that ${c('nums1')} becomes one sorted array of size ${c('m + n')}. You do not return anything. You change ${c('nums1')} directly.</p>
${note('info', `Example: ${c('nums1 = [1,2,3,0,0,0]')}, ${c('nums2 = [2,5,6]')} → ${c('nums1')} becomes ${c('[1,2,2,3,5,6]')}.`)}`,

  intuition: `
<p>If we merge from the <b>front</b>, we have a problem: putting a small value from ${c('nums2')} at the front would overwrite a value of ${c('nums1')} that we have not used yet.</p>
<p>But the <b>back</b> of ${c('nums1')} is empty space. So we fill it from the back, always placing the <b>largest</b> remaining value.</p>
${arr([1, 2, 3, 0, 0, 0], { label: 'nums1', ptr: { 2: 'i', 5: 'k' }, hl: { 3: 'dim', 4: 'dim', 5: 'dim' } })}
${arr([2, 5, 6], { label: 'nums2', ptr: { 2: 'j' } })}
${cap('i = last real value of nums1, j = last value of nums2, k = the slot we fill next. Grey cells are free space.')}
${flow(['Compare nums1[i] and nums2[j]', 'Bigger one goes to nums1[k]', 'Move that pointer and k left', 'Repeat until nums2 is used up'])}
${note('key', `We stop when ${c('j < 0')}. If ${c('nums2')} is used up, whatever is left in ${c('nums1')} is already in its correct place. We never need a separate cleanup loop for ${c('nums1')}.`)}
${note('tip', `The check ${c('i >= 0')} matters. When ${c('nums1')} runs out first, we must keep copying from ${c('nums2')}.`)}`,

  approaches: [
    {
      name: 'Three pointers, fill from the back',
      code: '88',
      algorithm: [
        `Set ${c('i = m - 1')}, ${c('j = n - 1')}, ${c('k = m + n - 1')}.`,
        `While ${c('j >= 0')} (nums2 still has values):`,
        `&nbsp;&nbsp;If ${c('i >= 0')} and ${c('nums1[i] > nums2[j]')}: set ${c('nums1[k] = nums1[i]')}, then ${c('i--')}, ${c('k--')}.`,
        `&nbsp;&nbsp;Otherwise: set ${c('nums1[k] = nums2[j]')}, then ${c('j--')}, ${c('k--')}.`,
        `Done. Remaining ${c('nums1')} values are already in place.`,
      ],
      complexity: { time: 'O(m + n)', space: 'O(1)', why: 'Each value is placed exactly once. No extra array.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Two sorted arrays. nums1 has extra room at the end. I must merge nums2 into nums1 in sorted order, in place.'],
    ['Brute force first', 'Copy nums2 into the empty slots and sort: O((m+n) log(m+n)). Or merge into a new array: O(m+n) time but O(m+n) space.'],
    ['Key observation', 'The free space is at the end. If I fill from the back with the largest value first, I never overwrite anything I still need.'],
    ['The approach', 'Pointers i and j start at the last real value of each array, k at the last slot. I compare, place the bigger one at k, and move left.'],
    ['Why the loop stops at j < 0', 'Once nums2 is empty, the remaining nums1 values are already sorted and in their final position.'],
    ['Complexity', 'O(m + n) time, O(1) extra space.'],
    ['Edge cases', 'n = 0: the loop never runs. m = 0: i starts at -1, so we copy all of nums2.'],
  ],
};
