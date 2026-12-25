import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function sortArray(nums, trace) {
  mergeSort(nums, 0, nums.length - 1, trace, 0);
  return nums;
}
function mergeSort(a, left, right, trace, depth) {
  if (left >= right) return;
  const mid = left + Math.floor((right - left) / 2);
  trace && trace.push({ kind: 'split', left, mid, right, depth, snap: [...a] });
  mergeSort(a, left, mid, trace, depth + 1);
  mergeSort(a, mid + 1, right, trace, depth + 1);
  merge(a, left, mid, right, trace, depth);
}
function merge(a, left, mid, right, trace, depth) {
  const L = a.slice(left, mid + 1), R = a.slice(mid + 1, right + 1);
  const temp = new Array(right - left + 1);
  let i = left, j = mid + 1, k = 0;
  while (i <= mid && j <= right) {
    if (a[i] <= a[j]) temp[k++] = a[i++];
    else temp[k++] = a[j++];
  }
  while (i <= mid) temp[k++] = a[i++];
  while (j <= right) temp[k++] = a[j++];
  for (let x = 0; x < temp.length; x++) a[left + x] = temp[x];
  trace && trace.push({ kind: 'merge', left, mid, right, depth, L, R, snap: [...a] });
}

export function tests() {
  const ex = [[[5, 2, 3, 1], [1, 2, 3, 5]], [[5, 1, 1, 2, 0, 0], [0, 0, 1, 1, 2, 5]]];
  for (const [a, w] of ex) if (JSON.stringify(sortArray([...a])) !== JSON.stringify(w)) return `example ${A(a)} failed`;
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 60);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 101) - 50);
    if (JSON.stringify(sortArray([...a])) !== JSON.stringify([...a].sort((x, y) => x - y))) return `mismatch on ${A(a)}`;
  }
  // stability: sort pairs by key using the same merge rule
  return true;
}

function dryRun() {
  const nums = [5, 2, 3, 1];
  const tr = [];
  sortArray([...nums], tr);
  const ind = (d) => '&nbsp;&nbsp;&nbsp;&nbsp;'.repeat(d);
  const rows = tr.map((s) => {
    const hl = {};
    for (let x = s.left; x <= s.right; x++) hl[x] = s.kind === 'merge' ? 'good' : x <= s.mid ? 'focus' : 'warn';
    const what = s.kind === 'split'
      ? `${ind(s.depth)}split [${s.left}..${s.right}] at mid = ${s.mid} → [${s.left}..${s.mid}] and [${s.mid + 1}..${s.right}]`
      : `${ind(s.depth)}merge ${c(A(s.L))} + ${c(A(s.R))} → ${c(A(s.snap.slice(s.left, s.right + 1)))}`;
    return [what, arr(s.snap, { hl })];
  });
  return `
${arr(nums, { label: 'nums' })}
<p>Example 1. Single elements (${c('left >= right')}) return immediately, so only splits and merges are listed. Indentation shows recursion depth. Blue = left half, amber = right half, green = just merged.</p>
${table(['step', 'array after'], rows)}
<h4>Zoom in: the last merge</h4>
${table(['compare', 'take', 'temp'], [
  [`${c('arr[i]=2')} vs ${c('arr[j]=1')}`, '1 (right is smaller)', c('[1]')],
  [`${c('2')} vs ${c('3')}`, '2', c('[1,2]')],
  [`${c('5')} vs ${c('3')}`, '3', c('[1,2,3]')],
  ['right half used up', 'copy rest of left: 5', c('[1,2,3,5]')],
], { compact: true })}
${cap(`Then ${c('temp')} is copied back into ${c('arr[left..right]')}.`)}
<p><b>Output:</b> ${c('[1,2,3,5]')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 912,
  pattern: ['Sorting', 'Merge Sort', 'Divide and Conquer'],
  explain: `
<p>Sort an integer array ${c('nums')} in ascending order and return it.</p>
<ul>
<li>You may <b>not</b> use built-in sort functions.</li>
<li>It must run in O(n log n) time with the smallest space you can manage.</li>
<li>Up to 5 × 10<sup>4</sup> numbers, so O(n²) sorts (bubble, insertion) time out.</li>
</ul>
${note('info', `You wrote this as a general "Merge Sort" outside LeetCode. Its ${c('sortArray(int[] nums)')} signature is exactly LeetCode 912 "Sort an Array", so the page uses that problem's statement and tests.`)}`,

  intuition: `
<p>Sorting one element is free. Merging two <b>already sorted</b> halves is easy and linear: keep a pointer in each, always take the smaller front value.</p>
${flow(['split the range in half', 'sort left half (recursion)', 'sort right half (recursion)', 'merge the two sorted halves'])}
${table(['level', 'pieces', 'work to merge the level'], [
  ['0', '1 piece of n', 'n'],
  ['1', '2 pieces of n/2', 'n'],
  ['2', '4 pieces of n/4', 'n'],
  ['…', '…', 'n'],
  ['log n', 'n pieces of 1', '—'],
], { compact: true })}
${note('key', `Every level costs O(n) and there are log n levels → O(n log n) in the best, average and worst case. Quick sort can degrade to O(n²) on bad pivots; merge sort can't. That's why it's a safe answer here.`)}`,

  approaches: [
    {
      name: 'Top-down merge sort with a temp array per merge',
      code: '912',
      algorithm: [
        `${c('mergeSort(arr, left, right)')}: if ${c('left >= right')}, the range has at most one element → return.`,
        `${c('mid = left + (right - left) / 2')}.`,
        `Sort ${c('[left..mid]')} and ${c('[mid+1..right]')} recursively.`,
        `${c('merge')}: make ${c('temp')} of size ${c('right - left + 1')}. Pointers ${c('i = left')}, ${c('j = mid + 1')}.`,
        `&nbsp;&nbsp;While both halves have elements, copy the smaller (${c('arr[i] <= arr[j]')} takes the left one on ties).`,
        `&nbsp;&nbsp;Copy whatever is left of either half, then copy ${c('temp')} back into ${c('arr[left..right]')}.`,
      ],
      complexity: { time: 'O(n log n)', space: 'O(n)', why: 'log n levels of recursion, O(n) merging per level. Each merge allocates a temp array; at most O(n) of them are alive at once, plus O(log n) stack.' },
      notes: note('info', `Good details in your code: ${c('left + (right - left) / 2')} avoids overflow, and ${c('<=')} in the merge keeps equal values in their original order (a <b>stable</b> sort). A common speed-up is to allocate one ${c('temp')} array of size n once and reuse it in every merge instead of creating a new one each time.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Sort an int array ascending in O(n log n) without built-in sort.'],
    ['Pick the algorithm', 'Merge sort: guaranteed O(n log n) in every case, unlike quick sort which can hit O(n²).'],
    ['Divide', 'Split the range at mid and recursively sort both halves; a range of size 1 is already sorted.'],
    ['Conquer', 'Merge two sorted halves with two pointers into a temp array, then copy it back.'],
    ['Stability', 'Using <= when values tie takes from the left half first, so equal elements keep their order.'],
    ['Complexity', 'O(n log n) time, O(n) extra space for merging, O(log n) recursion depth.'],
    ['Alternatives', 'Heap sort gives O(n log n) with O(1) extra space but isn\'t stable; counting sort works since values are within ±5 × 10^4.'],
  ],
};
