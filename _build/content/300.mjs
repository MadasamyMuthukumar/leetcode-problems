import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Port of 300a: O(n²) DP, dp[i] = longest increasing subsequence ending at i ----
function lisA(nums, trace) {
  const n = nums.length;
  const dp = new Array(n).fill(1);
  let maxLen = 0;
  for (let i = 0; i < n; i++) {
    const from = [];
    for (let j = 0; j < i; j++) {
      if (nums[i] > nums[j]) {
        if (dp[j] + 1 > dp[i]) from.push(j);
        dp[i] = Math.max(dp[i], dp[j] + 1);
      }
    }
    maxLen = Math.max(maxLen, dp[i]);
    trace && trace.push({ i, dp: [...dp], best: from.length ? from[from.length - 1] : -1, maxLen });
  }
  return maxLen;
}

// ---- Port of 300b: patience sorting, res[k] = smallest tail of an increasing subsequence of length k+1 ----
function lisB(nums, trace) {
  const res = [];
  for (const n of nums) {
    let what;
    if (res.length === 0 || res[res.length - 1] < n) { res.push(n); what = { op: 'add', idx: res.length - 1 }; }
    else { const idx = binarySearch(res, n); what = { op: 'set', idx, old: res[idx] }; res[idx] = n; }
    trace && trace.push({ n, ...what, res: [...res] });
  }
  return res.length;
}
function binarySearch(a, target) {
  let left = 0, right = a.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (a[mid] === target) return mid;
    else if (a[mid] > target) right = mid - 1;
    else left = mid + 1;
  }
  return left;
}

// Reference: brute force over all subsets (small n)
function refLIS(a) {
  let best = 0;
  for (let mask = 1; mask < 1 << a.length; mask++) {
    let prev = -Infinity, ok = true, len = 0;
    for (let i = 0; i < a.length; i++) if (mask & (1 << i)) { if (a[i] <= prev) { ok = false; break; } prev = a[i]; len++; }
    if (ok) best = Math.max(best, len);
  }
  return best;
}

export function tests() {
  const ex = [[[10, 9, 2, 5, 3, 7, 101, 18], 4], [[0, 1, 0, 3, 2, 3], 4], [[7, 7, 7, 7, 7, 7, 7], 1]];
  for (const [a, w] of ex) {
    if (lisA(a) !== w) return `A failed on ${A(a)}`;
    if (lisB(a) !== w) return `B failed on ${A(a)}`;
  }
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 11);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 9) - 4);
    const want = refLIS(a);
    if (lisA(a) !== want) return `A mismatch on ${A(a)}`;
    if (lisB(a) !== want) return `B mismatch on ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const nums = [10, 9, 2, 5, 3, 7, 101, 18];
  const ta = [];
  const outA = lisA(nums, ta);
  const rowsA = ta.map((s) => [
    c(`i=${s.i}`),
    `${nums[s.i]}`,
    s.best >= 0 ? `best is j=${s.best} (${nums[s.best]}, dp=${s.dp[s.best]}) → ${s.dp[s.best]} + 1` : 'no smaller number before it → stays 1',
    arr(s.dp, { hl: { [s.i]: 'focus', ...(s.best >= 0 ? { [s.best]: 'good' } : {}) } }),
    `${s.maxLen}`,
  ]);
  const tb = [];
  const outB = lisB(nums, tb);
  const rowsB = tb.map((s) => [
    `${s.n}`,
    s.op === 'add' ? `bigger than the last tail → append` : `binary search → index ${s.idx}, replace ${s.old} with ${s.n}`,
    arr(s.res, { hl: { [s.idx]: s.op === 'add' ? 'good' : 'warn' } }),
  ]);
  return `
${arr(nums, { label: 'nums' })}
<h4>Approach A: ${c('dp[i]')} = longest increasing subsequence that ends at ${c('i')}</h4>
${table(['i', 'nums[i]', 'look at every j &lt; i with nums[j] &lt; nums[i]', 'dp after', 'maxLen'], rowsA)}
${cap(`For example at i=5 (value 7): smaller values before it are 2, 5 and 3. The values 5 and 3 both have dp 2, so ${c('dp[5] = 3')}. One such subsequence is 2, 3, 7.`)}
<p>Output A: <b>${c(String(outA))}</b>.</p>
<h4>Approach B: keep the smallest possible tail for each length</h4>
${table(['n', 'action', 'res after'], rowsB)}
${note('warn', `At the end ${c('res')} is ${c(A(tb[tb.length - 1].res))}. That is <b>not</b> a real subsequence of nums (2, 3, 7, 18 happens to be one here, but often it is not). Only its <b>length</b> is guaranteed to be the answer.`)}
<p>Output B: <b>${c(String(outB))}</b>. ✔ Both match the expected answer 4.</p>`;
}

export default {
  id: 300,
  pattern: ['Dynamic Programming', 'Binary Search', 'Patience sorting'],
  explain: `
<p>Given an array ${c('nums')}, find the length of the longest <b>strictly increasing subsequence</b>.</p>
<ul>
<li>A subsequence keeps the original order but may skip elements.</li>
<li>"Strictly" means equal values don't count: ${c('[7,7]')} has length 1.</li>
</ul>
${arr([10, 9, 2, 5, 3, 7, 101, 18], { hl: { 2: 'good', 4: 'good', 5: 'good', 6: 'good' } })}
${cap('2, 3, 7, 101 is one longest increasing subsequence (length 4).')}`,

  intuition: `
<p><b>DP view (A).</b> Ask, for each index: "what is the longest increasing subsequence that <b>ends here</b>?" It is 1 plus the best answer among earlier, smaller numbers.</p>
${flow([`${c('dp[i] = 1')}`, `for j &lt; i with nums[j] &lt; nums[i]`, `${c('dp[i] = max(dp[i], dp[j] + 1)')}`, 'answer = max dp'])}
<p><b>Greedy view (B).</b> For each length ${c('k')}, remember the <b>smallest</b> number that can end an increasing subsequence of that length. A small tail is always better: more numbers can follow it.</p>
<ul>
<li>If ${c('n')} is bigger than every tail, it extends the longest one: append.</li>
<li>Otherwise it replaces the first tail that is ${c('≥ n')}. That length now has a smaller tail.</li>
</ul>
${note('key', `The tails array is always sorted, so "first tail ≥ n" can be found with binary search. That turns O(n²) into O(n log n), which is the follow-up.`)}`,

  approaches: [
    {
      name: 'DP: longest subsequence ending at each index',
      code: '300a',
      algorithm: [
        `Make ${c('dp')} of size ${c('n')} filled with 1 (every number alone is length 1).`,
        `For each ${c('i')}: for each ${c('j < i')}, if ${c('nums[i] > nums[j]')}, set ${c('dp[i] = max(dp[i], dp[j] + 1)')}.`,
        `Track ${c('maxLen = max(maxLen, dp[i])')}.`,
        `Return ${c('maxLen')}.`,
      ],
      complexity: { time: 'O(n²)', space: 'O(n)', why: 'Two nested loops over the array; one dp value per index.' },
    },
    {
      name: 'Tails array + binary search (patience sorting)',
      code: '300b',
      algorithm: [
        `Keep a list ${c('res')} where ${c('res[k]')} is the smallest tail of any increasing subsequence of length ${c('k + 1')}.`,
        `For each ${c('n')}: if ${c('res')} is empty or its last value is ${c('< n')}, append ${c('n')}.`,
        `Otherwise binary search for the first index with ${c('res[idx] ≥ n')} and set ${c('res[idx] = n')}.`,
        `Return ${c('res.size()')}.`,
      ],
      complexity: { time: 'O(n log n)', space: 'O(n)', why: 'Each number does one binary search over a list of length at most n.' },
      notes: note('info', `Your ${c('binarySearch')} returns ${c('mid')} on an exact match, and ${c('left')} otherwise. Both give the first index with ${c('res[idx] ≥ target')}, because the list is strictly increasing (no duplicates). Also, ${c('arr.get(mid) == target')} is safe: ${c('target')} is an ${c('int')}, so Java unboxes the ${c('Integer')} and compares values (two ${c('Integer')} objects compared with ${c('==')} would be a bug).`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the length of the longest strictly increasing subsequence; elements keep their order but can be skipped.'],
    ['DP solution', 'dp[i] = longest increasing subsequence ending at i = 1 + max dp[j] over earlier j with a smaller value. Answer is the max dp. O(n²).'],
    ['Optimised idea', 'Keep, for every length, the smallest possible tail. Smaller tails leave more room to extend.'],
    ['Update rule', 'If the number beats the last tail, append. Otherwise replace the first tail ≥ the number, found by binary search since tails stay sorted.'],
    ['Important caveat', 'The tails list is not an actual subsequence; only its length is meaningful. To rebuild the sequence, store parent indices.'],
    ['Complexity', 'O(n log n) time, O(n) space for the optimised version.'],
    ['Strictness', 'Using "first tail ≥ n" (lower bound) keeps the sequence strictly increasing. For non-decreasing, use upper bound instead.'],
  ],
};
