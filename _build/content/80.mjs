import { c, arr, note, flow, table, cap, A, same } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(input, trace) {
  const nums = [...input];
  let j = 2;
  for (let i = 2; i < nums.length; i++) {
    const cmp = nums[j - 2];
    let action;
    if (nums[i] !== nums[j - 2]) {
      nums[j++] = nums[i];
      action = `${nums[i]} ≠ ${cmp} → write ${nums[i]} at index ${j - 1}`;
    } else {
      action = `${nums[i]} = ${cmp} → would be a 3rd copy, skip`;
    }
    trace && trace.push({ i, v: nums[i], jb: j, cmp, action, arr: [...nums] });
  }
  return { k: j, nums };
}

function brute(nums) {
  const out = [];
  for (const x of nums) if (out.filter((y) => y === x).length < 2) out.push(x);
  return out;
}

export function tests() {
  const ex = [
    [[1, 1, 1, 2, 2, 3], [1, 1, 2, 2, 3]],
    [[0, 0, 1, 1, 1, 1, 2, 3, 3], [0, 0, 1, 1, 2, 3, 3]],
  ];
  for (const [inp, exp] of ex) {
    const r = solve(inp);
    if (r.k !== exp.length || !same(r.nums.slice(0, r.k), exp)) return `example failed ${A(inp)}`;
  }
  for (let t = 0; t < 2000; t++) {
    const n = 2 + Math.floor(Math.random() * 12); // length >= 2 (see note about length 1)
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 5) - 2).sort((x, y) => x - y);
    const r = solve(a), b = brute(a);
    if (r.k !== b.length || !same(r.nums.slice(0, r.k), b)) return `random failed ${A(a)}`;
  }
  // Document the length-1 quirk: the code returns 2 for a single element.
  if (solve([5]).k !== 2) return 'length-1 behaviour changed; update the warning note';
  return true;
}

function dryRun() {
  const input = [0, 0, 1, 1, 1, 1, 2, 3, 3];
  const tr = [];
  const r = solve(input, tr);
  // trace stores j AFTER the step in jb; we want "j before" too
  let jPrev = 2;
  const rows = tr.map((s) => {
    const row = [s.i, input[s.i], jPrev, `nums[${jPrev - 2}] = ${s.cmp}`, s.action, s.jb];
    jPrev = s.jb;
    return row;
  });
  const hl = {};
  r.nums.forEach((_, i) => (hl[i] = i < r.k ? 'good' : 'dim'));
  return `
<p>Input: ${c('nums = ' + A(input))}. The first two elements are always kept, so ${c('j = 2')} and ${c('i')} starts at 2.</p>
${table(['i', 'nums[i]', 'j (before)', 'compare with', 'what happens', 'j after'], rows)}
${arr(r.nums, { hl, ptr: { [r.k]: 'j' } })}
${cap(`Final array. Green = the ${r.k} values we keep (each at most twice). Grey cells are leftovers.`)}
<p><b>Output:</b> ${c(String(r.k))}, and the first ${r.k} elements are ${c(A(r.nums.slice(0, r.k)))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 80,
  pattern: ['Two Pointers', 'In-place'],
  explain: `
<p>You get a <b>sorted</b> array. Some numbers repeat many times.</p>
<p>Your job: keep each number <b>at most two times</b>. Move the kept numbers to the <b>front</b> of the same array, in the same order, and return how many you kept (call it ${c('k')}).</p>
<ul>
<li>Work in the <b>same array</b> (in-place). No new array.</li>
<li>Anything after the first ${c('k')} positions does not matter.</li>
</ul>
${note('info', `Example: ${c('[1,1,1,2,2,3]')} → the front becomes ${c('[1,1,2,2,3,_]')} and you return ${c('5')}.`)}`,

  intuition: `
<p>The array is sorted, so copies of a number sit next to each other.</p>
<p>${c('j')} is the write position. The kept part is ${c('nums[0 .. j-1]')}. Before writing a new value, ask: <b>"Is the value two places back in the kept part the same as me?"</b></p>
<ul>
<li>If ${c('nums[i] == nums[j-2]')}, then the kept part already ends with two copies of this value (it is sorted, so ${c('nums[j-2]')} and ${c('nums[j-1]')} are both equal to it). Adding it would make three. Skip.</li>
<li>Otherwise it is safe to write.</li>
</ul>
${arr([1, 1, 1, 2, 2, 3], { ptr: { 0: 'j-2', 2: 'i,j' }, hl: { 0: 'focus', 2: 'bad' } })}
${cap('At i = 2: nums[i] = 1 and nums[j-2] = 1 are equal. The kept part already has two 1s, so this third 1 is skipped.')}
${flow(['Read nums[i]', 'Same as nums[j-2]?', 'No → write at j, j++', 'Yes → skip'])}
${note('key', `The first two elements are always allowed, because any value may appear twice. That is why both ${c('i')} and ${c('j')} start at 2.`)}
${note('warn', `Bug in this code: if the array has only <b>1</b> element, the loop never runs and it returns ${c('j = 2')}, but the right answer is 1. LeetCode allows ${c('nums.length = 1')}. A safe fix is to add ${c('if (nums.length <= 2) return nums.length;')} at the top.`)}`,

  approaches: [
    {
      name: 'Two pointers (compare with j − 2)',
      code: '80',
      algorithm: [
        `Set ${c('j = 2')}. The first two elements are always kept.`,
        `Loop ${c('i')} from 2 to the end of the array.`,
        `&nbsp;&nbsp;If ${c('nums[i] != nums[j-2]')}, write it: ${c('nums[j] = nums[i]')}, then ${c('j++')}.`,
        `&nbsp;&nbsp;Otherwise skip it (it would be a third copy).`,
        `Return ${c('j')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over the array, only two index variables.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Sorted array. Keep each value at most twice, in place, at the front, and return the new length.'],
    ['Brute force first', 'Count each value and rebuild the array with up to two copies. That needs extra space for the result.'],
    ['Key observation', 'Because the array is sorted, I only need to look two positions back in the kept part. If that value equals the current one, the kept part already has two copies.'],
    ['The approach', 'j is the write index, starting at 2. For each i from 2, if nums[i] != nums[j-2], I write nums[i] at j and move j forward.'],
    ['Why compare with nums[j-2] and not nums[i-2]', 'The rule is about the answer I am building, which lives in nums[0..j-1]. Cells near i may already have been overwritten by earlier writes, so nums[i-2] is not reliable.'],
    ['Complexity', 'O(n) time, O(1) extra space.'],
    ['Generalise', 'The same idea works for "at most k copies": start at k and compare with nums[j-k].'],
    ['Edge cases', 'Arrays of length 0, 1 or 2 should return their length. I would add a guard for that.'],
  ],
};
