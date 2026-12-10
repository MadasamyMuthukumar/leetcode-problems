import { c, arr, note, flow, table, cap, A, same } from '../helpers.mjs';

const z = (x) => (Object.is(x, -0) ? 0 : x); // avoid printing -0 in JS

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(nums, trace) {
  const n = nums.length;
  const ans = Array(n).fill(1);
  let prevEle = 1;
  for (let i = n - 1; i >= 0; i--) {
    const before = prevEle;
    ans[i] *= prevEle;
    prevEle *= nums[i];
    trace && trace.right.push({ i, v: nums[i], before, ans: z(ans[i]), after: z(prevEle) });
  }
  trace && (trace.mid = ans.map(z));
  prevEle = 1;
  for (let i = 0; i < n; i++) {
    const before = prevEle;
    const old = ans[i];
    ans[i] *= prevEle;
    prevEle *= nums[i];
    trace && trace.left.push({ i, v: nums[i], before: z(before), old: z(old), ans: z(ans[i]), after: z(prevEle) });
  }
  return ans.map(z);
}

function brute(nums) {
  return nums.map((_, i) => z(nums.reduce((p, x, j) => (j === i ? p : p * x), 1)));
}

export function tests() {
  const ex = [
    [[1, 2, 3, 4], [24, 12, 8, 6]],
    [[-1, 1, 0, -3, 3], [0, 0, 9, 0, 0]],
  ];
  for (const [inp, out] of ex) if (!same(solve(inp), out)) return `example failed ${A(inp)}`;
  for (let t = 0; t < 2000; t++) {
    const n = 2 + Math.floor(Math.random() * 8);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 9) - 4);
    if (!same(solve(a), brute(a))) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const input = [1, 2, 3, 4];
  const tr = { right: [], left: [] };
  const res = solve(input, tr);
  const r1 = tr.right.map((r) => [r.i, r.v, r.before, `ans[${r.i}] = 1 × ${r.before} = ${r.ans}`, `${r.before} × ${r.v} = ${r.after}`]);
  const r2 = tr.left.map((r) => [r.i, r.v, r.before, `ans[${r.i}] = ${r.old} × ${r.before} = ${r.ans}`, `${r.before} × ${r.v} = ${r.after}`]);
  return `
<p>Input: ${c('nums = ' + A(input))}. ${c('ans')} starts as ${c('[1,1,1,1]')}.</p>
<h4>Pass 1: right to left (put the product of everything to the RIGHT into ans)</h4>
${table(['i', 'nums[i]', 'prevEle (right product)', 'ans[i] update', 'prevEle after'], r1)}
${arr(tr.mid, { label: 'ans' })}
${cap('After pass 1, ans[i] = product of all numbers to the right of i.')}
<h4>Pass 2: left to right (multiply in the product of everything to the LEFT)</h4>
${table(['i', 'nums[i]', 'prevEle (left product)', 'ans[i] update', 'prevEle after'], r2)}
${arr(res, { label: 'ans', hl: Object.fromEntries(res.map((_, i) => [i, 'good'])) })}
<p><b>Output:</b> ${c(A(res))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 238,
  pattern: ['Prefix / Suffix Product'],
  explain: `
<p>For every position ${c('i')}, build a new array where ${c('answer[i]')} is the product of <b>all the other numbers</b> (everything except ${c('nums[i]')}).</p>
<ul>
<li>You are <b>not allowed to use division</b>.</li>
<li>It must run in <b>O(n)</b> time.</li>
</ul>
${note('info', `Example: ${c('[1,2,3,4]')} → ${c('[2·3·4, 1·3·4, 1·2·4, 1·2·3]')} = ${c('[24,12,8,6]')}.`)}`,

  intuition: `
<p>The product of "everything except me" splits into two parts:</p>
${flow(['product of everything on my LEFT', '×', 'product of everything on my RIGHT'])}
${arr([1, 2, 3, 4], { hl: { 0: 'good', 1: 'good', 2: 'focus', 3: 'warn' }, ptr: { 0: 'left', 1: 'left', 2: 'me', 3: 'right' } })}
${cap('For index 2 (value 3): left product = 1 × 2 = 2, right product = 4. Answer = 2 × 4 = 8.')}
<p>We can get all right products in one pass from the end, keeping a running product ${c('prevEle')}. We store it directly in ${c('ans')}. Then a second pass from the start keeps a running <b>left</b> product and multiplies it in.</p>
${note('key', `Store a value in ${c('ans[i]')} <b>before</b> multiplying ${c('nums[i]')} into ${c('prevEle')}. That way ${c('nums[i]')} itself is never included in its own answer.`)}
${note('tip', `Zeros work fine with this method. Division would break on zero, which is one reason the problem bans it.`)}`,

  approaches: [
    {
      name: 'Two passes: suffix then prefix product',
      code: '238',
      algorithm: [
        `Create ${c('ans')} of size ${c('n')} and fill it with 1.`,
        `Set ${c('prevEle = 1')}. For ${c('i')} from ${c('n - 1')} down to 0: do ${c('ans[i] *= prevEle')}, then ${c('prevEle *= nums[i]')}. Now ${c('ans[i]')} = product of everything to the right.`,
        `Reset ${c('prevEle = 1')}. For ${c('i')} from 0 to ${c('n - 1')}: do ${c('ans[i] *= prevEle')}, then ${c('prevEle *= nums[i]')}. Now ${c('ans[i]')} also includes everything to the left.`,
        `Return ${c('ans')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1) extra', why: 'Two passes over the array. Apart from the output array (which does not count), we use one variable.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'For each index I need the product of all other elements, without division and in O(n).'],
    ['Brute force first', 'For each i, multiply all other elements: O(n²). Using total product / nums[i] is not allowed and fails with zeros.'],
    ['Key observation', 'The answer at i is (product of elements left of i) × (product of elements right of i).'],
    ['The approach', 'First pass from the right stores suffix products in ans. Second pass from the left multiplies in the prefix product using a running variable.'],
    ['Why the order matters', 'I write into ans[i] before multiplying nums[i] into the running product, so nums[i] is excluded from its own answer.'],
    ['Complexity', 'O(n) time, O(1) extra space (output array not counted).'],
    ['Edge cases', 'One zero: only that index gets a non-zero answer. Two or more zeros: everything is 0. Negatives work normally.'],
  ],
};
