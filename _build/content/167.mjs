import { c, arr, note, flow, table, cap, A, same } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(numbers, target, trace) {
  let left = 0, right = numbers.length - 1;
  while (left < right) {
    const sum = numbers[left] + numbers[right];
    let action;
    if (sum === target) {
      trace && trace.push({ left, right, sum, action: `sum == target → return [${left + 1}, ${right + 1}]` });
      return [left + 1, right + 1];
    }
    if (sum < target) { action = 'sum too small → left++'; trace && trace.push({ left, right, sum, action }); left++; }
    else { action = 'sum too big → right--'; trace && trace.push({ left, right, sum, action }); right--; }
  }
  return [];
}

export function tests() {
  const ex = [
    [[2, 7, 11, 15], 9, [1, 2]],
    [[2, 3, 4], 6, [1, 3]],
    [[-1, 0], -1, [1, 2]],
  ];
  for (const [nums, t, want] of ex) if (!same(solve(nums, t), want)) return `example failed ${A(nums)}`;
  // random: build arrays with exactly one valid pair (as LeetCode guarantees)
  let done = 0;
  for (let tries = 0; done < 2000 && tries < 200000; tries++) {
    const n = 2 + Math.floor(Math.random() * 10);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 21) - 10).sort((x, y) => x - y);
    const target = Math.floor(Math.random() * 41) - 20;
    const pairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (a[i] + a[j] === target) pairs.push([i + 1, j + 1]);
    if (pairs.length !== 1) continue;
    done++;
    if (!same(solve(a, target), pairs[0])) return `random failed ${A(a)} t=${target}`;
  }
  return done >= 1000 ? true : 'not enough random cases';
}

function dryRun() {
  const nums = [2, 7, 11, 15], target = 9;
  const tr = [];
  const out = solve(nums, target, tr);
  // Also show a longer example so pointer movement is visible
  const nums2 = [1, 3, 4, 6, 8, 11], target2 = 10;
  const tr2 = [];
  const out2 = solve(nums2, target2, tr2);
  const rows = (t, a) => t.map((r) => [r.left, r.right, `${a[r.left]} + ${a[r.right]} = <b>${r.sum}</b>`, r.action]);
  const snap = (a, r) => arr(a, { ptr: { [r.left]: 'L', [r.right]: 'R' }, hl: { [r.left]: 'focus', [r.right]: 'focus' } });
  return `
<p><b>Example 1:</b> ${c('numbers = ' + A(nums))}, ${c('target = ' + target)}.</p>
${snap(nums, tr[0])}
${table(['left', 'right', 'sum', 'what happens'], rows(tr, nums))}
<p>The very first pair already works. <b>Output:</b> ${c(A(out))} (1-indexed). ✔</p>
<p><b>A longer run</b> (not an official example) so you can see both pointers move: ${c('numbers = ' + A(nums2))}, ${c('target = ' + target2)}.</p>
${table(['left', 'right', 'sum', 'what happens'], rows(tr2, nums2))}
${tr2.map((r) => snap(nums2, r)).join('')}
${cap('Each row is one step. L and R close in until the sum hits the target.')}
<p><b>Output:</b> ${c(A(out2))}, because ${nums2[out2[0] - 1]} + ${nums2[out2[1] - 1]} = ${target2}. ✔</p>`;
}

export default {
  id: 167,
  pattern: ['Two Pointers', 'Sorted Array'],
  explain: `
<p>You get a list of numbers sorted from small to big, and a ${c('target')}. Find the <b>two numbers</b> that add up to ${c('target')}.</p>
<ul>
<li>Return their positions, but <b>counting from 1</b>, not 0. So the first element is position 1.</li>
<li>There is <b>exactly one</b> answer. You cannot use the same element twice.</li>
<li>You may only use <b>constant extra space</b>. So no HashMap like in "Two Sum".</li>
</ul>
${note('info', `Example: ${c('[2,7,11,15]')}, target ${c('9')} → ${c('2 + 7 = 9')} → answer ${c('[1,2]')}.`)}`,

  intuition: `
<p>Put one pointer at the <b>smallest</b> number (left end) and one at the <b>biggest</b> (right end). Add them.</p>
${arr([1, 3, 4, 6, 8, 11], { ptr: { 0: 'L', 5: 'R' }, hl: { 0: 'focus', 5: 'focus' } })}
${cap('L starts at the smallest value, R at the largest.')}
<ul>
<li>If the sum is <b>too small</b>, we need a bigger number. The only way to grow the sum is to move ${c('L')} right (to a bigger value).</li>
<li>If the sum is <b>too big</b>, we need a smaller number. Move ${c('R')} left (to a smaller value).</li>
<li>If the sum is <b>equal</b> to target, we found it.</li>
</ul>
${flow(['sum = a[L] + a[R]', 'sum < target → L++', 'sum > target → R--', 'sum == target → done'])}
${note('key', `Why is it safe to drop ${c('a[L]')} when the sum is too small? Because ${c('a[R]')} is the biggest number still in play. If even the biggest partner is not enough, no partner for ${c('a[L]')} can work. The same logic works the other way for ${c('a[R]')}.`)}`,

  approaches: [
    {
      name: 'Two pointers from both ends',
      code: '167',
      algorithm: [
        `Set ${c('left = 0')} and ${c('right = n - 1')}.`,
        `While ${c('left < right')}:`,
        `&nbsp;&nbsp;Compute ${c('sum = numbers[left] + numbers[right]')}.`,
        `&nbsp;&nbsp;If ${c('sum == target')}, return ${c('[left + 1, right + 1]')} (1-indexed).`,
        `&nbsp;&nbsp;If ${c('sum < target')}, move ${c('left')} one step right.`,
        `&nbsp;&nbsp;Otherwise, move ${c('right')} one step left.`,
        `If the loop ends, return an empty array (never happens, since an answer always exists).`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each step moves one pointer inward, so there are at most n − 1 steps. Only two index variables are used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'The array is sorted. I need two different positions whose values add to target, returned 1-indexed, using only O(1) extra space.'],
    ['Brute force first', 'Check every pair with two loops. That is O(n²). A HashMap gives O(n) but uses O(n) space, which the problem does not allow.'],
    ['Key observation', 'The array is sorted. If I move the left pointer right the sum grows; if I move the right pointer left the sum shrinks. So I can steer the sum toward the target.'],
    ['The approach', 'Start with left at 0 and right at n−1. If the sum is too small, left++. If too big, right--. If equal, return left+1 and right+1.'],
    ['Why it is correct', 'When the sum is too small, numbers[left] paired with the largest remaining value is still too small, so numbers[left] can never be in the answer. Dropping it is safe. Same argument for the right side.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Edge cases', 'Negative numbers work fine. Two elements: we check the only pair. Remember the +1 for 1-indexing.'],
  ],
};
