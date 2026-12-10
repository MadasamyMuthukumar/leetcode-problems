import { c, arr, note, flow, table, cap, A, same } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(input, val, trace) {
  const nums = [...input];
  let k = 0;
  for (let i = 0; i < nums.length; i++) {
    const v = nums[i];
    let action;
    if (nums[i] !== val) {
      nums[k++] = nums[i];
      action = `keep → write ${v} at index ${k - 1}`;
    } else {
      action = `equals val → skip`;
    }
    trace && trace.push({ i, v, action, k, arr: [...nums] });
  }
  return { k, nums };
}

const sortNum = (a) => [...a].sort((x, y) => x - y);

export function tests() {
  const ex = [
    [[3, 2, 2, 3], 3, [2, 2]],
    [[0, 1, 2, 2, 3, 0, 4, 2], 2, [0, 1, 4, 0, 3]],
  ];
  for (const [inp, val, expected] of ex) {
    const r = solve(inp, val);
    // LeetCode's judge sorts the first k elements before comparing.
    if (r.k !== expected.length || !same(sortNum(r.nums.slice(0, r.k)), sortNum(expected))) return `example failed ${A(inp)}`;
  }
  for (let t = 0; t < 2000; t++) {
    const n = Math.floor(Math.random() * 12);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 6));
    const val = Math.floor(Math.random() * 6);
    const r = solve(a, val);
    const kept = a.filter((x) => x !== val); // brute force; order is preserved by this solution
    if (r.k !== kept.length || !same(r.nums.slice(0, r.k), kept)) return `random failed ${A(a)} val=${val}`;
  }
  return true;
}

function dryRun() {
  const input = [0, 1, 2, 2, 3, 0, 4, 2];
  const val = 2;
  const tr = [];
  const r = solve(input, val, tr);
  const rows = tr.map((s) => [s.i, s.v, s.action, s.k, c(A(s.arr))]);
  const hl = {};
  r.nums.forEach((_, i) => (hl[i] = i < r.k ? 'good' : 'dim'));
  return `
<p>Input: ${c('nums = ' + A(input))}, ${c('val = ' + val)}. Start with ${c('k = 0')}.</p>
${table(['i', 'nums[i]', 'what happens', 'k after', 'array after'], rows)}
${arr(r.nums, { hl, ptr: { [r.k]: 'k' } })}
${cap(`Final array. Green = the ${r.k} values that are not ${val}. Grey cells are leftovers; LeetCode ignores them.`)}
<p><b>Output:</b> ${c(String(r.k))}, and the first ${r.k} elements are ${c(A(r.nums.slice(0, r.k)))}. LeetCode sorts these before checking, so ${c('[0,1,3,0,4]')} is accepted the same as ${c('[0,1,4,0,3]')}. ✔</p>`;
}

export default {
  id: 27,
  pattern: ['Two Pointers', 'In-place'],
  explain: `
<p>You get an array ${c('nums')} and a number ${c('val')}. Remove every copy of ${c('val')} from the array.</p>
<p>"Remove" here means: move all the numbers that are <b>not</b> ${c('val')} to the <b>front</b> of the same array, and return how many there are (call it ${c('k')}).</p>
<ul>
<li>You must work in the <b>same array</b> (in-place). No new array.</li>
<li>The order of the kept numbers can change.</li>
<li>What sits after the first ${c('k')} positions does not matter.</li>
</ul>
${note('info', `Example: ${c('[3,2,2,3]')} with ${c('val = 3')} → the front becomes ${c('[2,2,_,_]')} and you return ${c('2')}.`)}`,

  intuition: `
<p>Think of it like copying a list while crossing out the bad items. You read every item, and only write down the good ones.</p>
<p>We use two pointers on the same array:</p>
<ul>
<li>${c('i')}: the <b>reader</b>. It looks at every element.</li>
<li>${c('k')}: the <b>writer</b>. It is the next free slot in the "good" part at the front.</li>
</ul>
${arr([0, 1, 2, 2, 3, 0, 4, 2], { hl: { 2: 'bad', 3: 'bad', 7: 'bad' } })}
${cap('Red cells equal val = 2. They are skipped. Every other value gets copied to position k.')}
${flow(['Read nums[i]', 'nums[i] ≠ val?', 'Copy to nums[k], k++', 'Next i'])}
${note('key', `The writer ${c('k')} never passes the reader ${c('i')}. So we only overwrite cells we have already read. Nothing is lost.`)}
${note('tip', `Bonus: this version keeps the original order of the kept values, even though the problem does not require it.`)}`,

  approaches: [
    {
      name: 'Two pointers (reader + writer)',
      code: '27',
      algorithm: [
        `Set ${c('k = 0')}. This is where the next kept value will go.`,
        `Loop ${c('i')} from 0 to the end of the array.`,
        `&nbsp;&nbsp;If ${c('nums[i] != val')}, copy it: ${c('nums[k] = nums[i]')}, then ${c('k++')}.`,
        `&nbsp;&nbsp;If ${c('nums[i] == val')}, do nothing (skip it).`,
        `Return ${c('k')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over the array. Only one extra integer (k).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'I need to move all values that are not val to the front of the array, in place, and return how many there are.'],
    ['Brute force first', 'I could build a new list without val and copy it back. That works but uses O(n) extra space.'],
    ['Key observation', 'Kept values only ever move left, never right. So one reader pointer and one writer pointer are enough.'],
    ['The approach', 'i reads every element. k marks the next free slot. If nums[i] is not val, I write it at nums[k] and move k forward.'],
    ['Why it is safe', 'k is always ≤ i, so I never overwrite something I have not read yet.'],
    ['Complexity', 'O(n) time, one pass. O(1) extra space.'],
    ['Edge cases', 'Empty array returns 0. All elements equal val returns 0. No element equals val returns n.'],
  ],
};
