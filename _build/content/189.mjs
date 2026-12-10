import { c, arr, note, flow, table, cap, A, same } from '../helpers.mjs';

// ---- Faithful JS port of approach 1a (extra array) ----
function solveA(input, kIn, trace) {
  const nums = [...input];
  const n = nums.length;
  const k = kIn % n;
  const rotated = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    rotated[(i + k) % n] = nums[i];
    trace && trace.push({ i, v: nums[i], to: (i + k) % n, rot: [...rotated] });
  }
  for (let i = 0; i < n; i++) nums[i] = rotated[i];
  return nums;
}

// ---- Faithful JS port of approach 1b (three reversals) ----
function reverse(nums, left, right) {
  while (left < right) {
    const temp = nums[left];
    nums[left] = nums[right];
    nums[right] = temp;
    left++;
    right--;
  }
}
function solveB(input, kIn, trace) {
  const nums = [...input];
  const n = nums.length;
  const k = kIn % n;
  reverse(nums, 0, n - 1);
  trace && trace.push({ step: `reverse(0, ${n - 1})  — whole array`, arr: [...nums], range: [0, n - 1] });
  reverse(nums, 0, k - 1);
  trace && trace.push({ step: `reverse(0, ${k - 1})  — first k`, arr: [...nums], range: [0, k - 1] });
  reverse(nums, k, n - 1);
  trace && trace.push({ step: `reverse(${k}, ${n - 1})  — the rest`, arr: [...nums], range: [k, n - 1] });
  return nums;
}

function brute(nums, k) {
  let a = [...nums];
  for (let s = 0; s < k; s++) a = [a[a.length - 1], ...a.slice(0, -1)];
  return a;
}

export function tests() {
  const ex = [
    [[1, 2, 3, 4, 5, 6, 7], 3, [5, 6, 7, 1, 2, 3, 4]],
    [[-1, -100, 3, 99], 2, [3, 99, -1, -100]],
  ];
  for (const [inp, k, exp] of ex) {
    if (!same(solveA(inp, k), exp)) return `1a example failed ${A(inp)}`;
    if (!same(solveB(inp, k), exp)) return `1b example failed ${A(inp)}`;
  }
  for (let t = 0; t < 2000; t++) {
    const n = 1 + Math.floor(Math.random() * 10);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 20) - 10);
    const k = Math.floor(Math.random() * 25);
    const b = brute(a, k);
    if (!same(solveA(a, k), b)) return `1a random failed ${A(a)} k=${k}`;
    if (!same(solveB(a, k), b)) return `1b random failed ${A(a)} k=${k}`;
  }
  return true;
}

function dryRun() {
  const input = [1, 2, 3, 4, 5, 6, 7], k = 3;
  const tA = [];
  const rA = solveA(input, k, tA);
  const rowsA = tA.map((s) => [s.i, s.v, `(${s.i} + ${k}) % 7 = ${s.to}`, c(A(s.rot))]);
  const tB = [];
  const rB = solveB(input, k, tB);
  const stepsB = tB
    .map((s) => {
      const hl = {};
      for (let x = s.range[0]; x <= s.range[1]; x++) hl[x] = 'focus';
      return `<p><b>${s.step}</b></p>${arr(s.arr, { hl })}`;
    })
    .join('');
  return `
<p>Input: ${c('nums = ' + A(input))}, ${c('k = ' + k)}. First, ${c('k = k % n = 3 % 7 = 3')}.</p>
<h4>Approach 1: extra array</h4>
${table(['i', 'nums[i]', 'new index', 'rotatedArr after'], rowsA)}
<p>Then copy ${c('rotatedArr')} back into ${c('nums')}: ${c(A(rA))}.</p>
<h4>Approach 2: three reversals</h4>
${arr(input, {})}
${cap('Start.')}
${stepsB}
${cap('Highlighted cells are the part that was just reversed.')}
<p><b>Output (both approaches):</b> ${c(A(rB))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 189,
  pattern: ['Array', 'Reversal trick', 'Modulo'],
  explain: `
<p>You get an array and a number ${c('k')}. <b>Rotate the array to the right by ${c('k')} steps.</b></p>
<p>One right rotation means: the last element jumps to the front, and every other element moves one place to the right.</p>
${note('info', `Example: ${c('[1,2,3,4,5,6,7]')}, ${c('k = 3')}. After 1 step: ${c('[7,1,2,3,4,5,6]')}. After 2: ${c('[6,7,1,2,3,4,5]')}. After 3: ${c('[5,6,7,1,2,3,4]')}.`)}
<ul>
<li>You change the array directly. Nothing is returned.</li>
<li>${c('k')} can be bigger than the array length.</li>
</ul>`,

  intuition: `
<p><b>Step 1: shrink k.</b> Rotating an array of length ${c('n')} by ${c('n')} steps gives back the same array. So only ${c('k % n')} matters. For example, rotating 7 elements by 10 is the same as rotating by 3.</p>
<p><b>Idea A: where does each element land?</b> Element at index ${c('i')} moves to index ${c('(i + k) % n')}. The ${c('% n')} makes the index "wrap around" to the front.</p>
${arr([1, 2, 3, 4, 5, 6, 7], { ptr: { 0: '→3', 1: '→4', 2: '→5', 3: '→6', 4: '→0', 5: '→1', 6: '→2' } })}
${cap('With k = 3, each element moves to (i + 3) % 7. Writing straight into nums would overwrite values, so approach A uses a second array.')}
<p><b>Idea B: reverse three times (no extra array).</b> Rotating right by k means the <b>last k</b> elements go to the front. Reversing the whole array brings them to the front, but backwards. Reversing each part again fixes the order.</p>
${arr([1, 2, 3, 4, 5, 6, 7], { hl: { 4: 'good', 5: 'good', 6: 'good' }, idx: false, label: 'start' })}
${arr([7, 6, 5, 4, 3, 2, 1], { hl: { 0: 'good', 1: 'good', 2: 'good' }, idx: false, label: 'reverse all' })}
${arr([5, 6, 7, 4, 3, 2, 1], { hl: { 0: 'good', 1: 'good', 2: 'good' }, idx: false, label: 'reverse first k' })}
${arr([5, 6, 7, 1, 2, 3, 4], { hl: { 0: 'good', 1: 'good', 2: 'good' }, idx: false, label: 'reverse rest' })}
${cap('Green = the last k elements. They end up at the front, in the right order.')}
${flow(['k = k % n', 'Reverse whole array', 'Reverse first k', 'Reverse the rest'])}
${note('key', `If ${c('k % n == 0')}, then ${c('reverse(0, -1)')} does nothing (left is not less than right), and the two other reversals cancel out. The array stays the same, which is correct.`)}`,

  approaches: [
    {
      name: 'Approach 1: extra array',
      code: '189a',
      algorithm: [
        `Let ${c('n = nums.length')}. Set ${c('k = k % n')}.`,
        `Create a new array ${c('rotatedArr')} of size ${c('n')}.`,
        `For each index ${c('i')}, put ${c('nums[i]')} at ${c('rotatedArr[(i + k) % n]')}.`,
        `Copy ${c('rotatedArr')} back into ${c('nums')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Two passes of length n, and one extra array of size n.' },
    },
    {
      name: 'Approach 2: reverse three times (in-place)',
      code: '189b',
      algorithm: [
        `Let ${c('n = nums.length')}. Set ${c('k = k % n')}.`,
        `Reverse the whole array: ${c('reverse(0, n-1)')}.`,
        `Reverse the first ${c('k')} elements: ${c('reverse(0, k-1)')}.`,
        `Reverse the remaining elements: ${c('reverse(k, n-1)')}.`,
        `${c('reverse(left, right)')} swaps ${c('nums[left]')} and ${c('nums[right]')}, then moves both inward, until they meet.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each element is swapped at most twice. Only a temp variable is used. This answers the follow-up.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Rotate the array right by k steps, in place. k can be larger than n.'],
    ['First observation', 'Rotating by n gives the same array, so I use k = k % n.'],
    ['Simple approach', 'Element i goes to (i + k) % n. I place every element into a new array and copy back. O(n) time, O(n) space.'],
    ['Better approach', 'The last k elements must move to the front. Reverse the whole array, then reverse the first k, then reverse the rest. That gives the rotated array with O(1) extra space.'],
    ['Why reversal works', 'Reversing everything puts the last k elements first, but backwards, and the first n−k elements last, also backwards. Reversing each block again restores the order inside each block.'],
    ['Complexity', 'Both are O(n) time. Extra array is O(n) space; reversal is O(1) space.'],
    ['Edge cases', 'k = 0 or k a multiple of n: nothing changes. n = 1: always unchanged.'],
  ],
};
