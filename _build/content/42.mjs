import { c, arr, bars, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of 42a (prefix / suffix max arrays) ----
function solveA(height, trace) {
  const n = height.length;
  const leftMax = new Array(n).fill(0), rightMax = new Array(n).fill(0);
  leftMax[0] = height[0];
  for (let i = 1; i < n; i++) leftMax[i] = Math.max(leftMax[i - 1], height[i]);
  rightMax[n - 1] = height[n - 1];
  for (let i = n - 2; i >= 0; i--) rightMax[i] = Math.max(rightMax[i + 1], height[i]);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.min(leftMax[i], rightMax[i]) - height[i];
    total += w;
    trace && trace.push({ i, h: height[i], lm: leftMax[i], rm: rightMax[i], w, total });
  }
  return total;
}

// ---- Faithful JS port of 42b (two pointers) ----
function solveB(height, trace) {
  let left = 0, right = height.length - 1;
  let leftMax = height[0], rightMax = height[height.length - 1];
  let water = 0;
  while (left < right) {
    if (leftMax < rightMax) {
      left++;
      leftMax = Math.max(leftMax, height[left]);
      water += leftMax - height[left];
      trace && trace.push({ side: 'left', idx: left, left, right, leftMax, rightMax, h: height[left], add: leftMax - height[left], water });
    } else {
      right--;
      rightMax = Math.max(rightMax, height[right]);
      water += rightMax - height[right];
      trace && trace.push({ side: 'right', idx: right, left, right, leftMax, rightMax, h: height[right], add: rightMax - height[right], water });
    }
  }
  return water;
}

// Brute force: for every bar, scan both sides for the tallest wall.
function brute(h) {
  let t = 0;
  for (let i = 0; i < h.length; i++) {
    let l = 0, r = 0;
    for (let j = 0; j <= i; j++) l = Math.max(l, h[j]);
    for (let j = i; j < h.length; j++) r = Math.max(r, h[j]);
    t += Math.min(l, r) - h[i];
  }
  return t;
}

export function tests() {
  const ex = [[[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1], 6], [[4, 2, 0, 3, 2, 5], 9]];
  for (const [inp, out] of ex) {
    if (solveA(inp) !== out) return `42a example failed ${A(inp)}`;
    if (solveB(inp) !== out) return `42b example failed ${A(inp)}`;
  }
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 14);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 6));
    const b = brute(a);
    if (solveA(a) !== b) return `42a random failed ${A(a)}`;
    if (solveB(a) !== b) return `42b random failed ${A(a)}`;
  }
  return true;
}

const EX = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1];

function dryRun() {
  const ta = [], tb = [];
  const ra = solveA(EX, ta);
  const rb = solveB(EX, tb);
  const water = ta.map((r) => r.w);
  return `
<p>Input: ${c('height = ' + A(EX))}. Expected output: ${c('6')}.</p>
<h4>Approach 1: prefix max + suffix max arrays</h4>
${table(['i', 'height', 'leftMax[i]', 'rightMax[i]', 'min − height = water', 'total'],
  ta.map((r) => [r.i, r.h, r.lm, r.rm, `min(${r.lm},${r.rm}) − ${r.h} = <b>${r.w}</b>`, r.total]),
  { hlRows: ta.filter((r) => r.w > 0).map((r) => r.i) })}
${bars(EX, { water })}
${cap('Grey = bars, blue = trapped water. The water per index is exactly the column we computed.')}
<p>Result: <b>${ra}</b>. ✔</p>
<h4>Approach 2: two pointers</h4>
<p>Start: ${c('left = 0, right = ' + (EX.length - 1) + ', leftMax = ' + EX[0] + ', rightMax = ' + EX[EX.length - 1] + ', water = 0')}.</p>
${table(['step', 'leftMax &lt; rightMax?', 'move', 'index', 'height', 'leftMax', 'rightMax', 'water added', 'water'],
  tb.map((r, k) => [k + 1, r.side === 'left' ? 'yes' : 'no', r.side === 'left' ? 'left++' : 'right--', r.idx, r.h, r.leftMax, r.rightMax, r.add, r.water]),
  { hlRows: tb.map((r, k) => (r.add > 0 ? k : -1)).filter((x) => x >= 0) })}
<p>The loop stops when ${c('left == right')} (both at index ${tb[tb.length - 1].left}). Result: <b>${rb}</b>. ✔ Both approaches give ${c('6')}.</p>`;
}

export default {
  id: 42,
  pattern: ['Two Pointers', 'Prefix / Suffix Max'],
  explain: `
<p>You get a row of bars. Each number is the height of one bar, and every bar is 1 unit wide. When it rains, water gets stuck in the dips between taller bars.</p>
<p>Find the <b>total units of water</b> that stay trapped.</p>
${bars([4, 2, 0, 3, 2, 5], { water: [0, 2, 4, 1, 2, 0] })}
${cap(`Example 2: ${c('[4,2,0,3,2,5]')}. Blue cells are trapped water: 0+2+4+1+2+0 = 9.`)}`,

  intuition: `
<p>Look at <b>one single bar</b> at a time. How much water sits on top of it?</p>
<ul>
<li>Water can only rise as high as the <b>tallest wall on its left</b> and the <b>tallest wall on its right</b>.</li>
<li>It spills over the <b>shorter</b> of those two walls.</li>
</ul>
${note('key', `Water on bar ${c('i')} = ${c('min(tallest on left, tallest on right) − height[i]')}`)}
${bars([3, 0, 1, 2, 0, 4], { water: [0, 3, 2, 1, 3, 0], hl: { 0: 'focus', 5: 'focus' } })}
${cap('Walls of height 3 (left) and 4 (right). The water level is min(3,4) = 3 everywhere in between.')}
<p><b>Approach 1</b> pre-computes "tallest on left" for every index (${c('leftMax')}) and "tallest on right" (${c('rightMax')}), then applies the formula.</p>
<p><b>Approach 2</b> avoids the arrays. Keep one pointer at each end. Whichever side has the <b>smaller</b> max is the limit for that side, because the other side already has a wall at least that tall. So we can settle that side's bar right away and move inward.</p>
${flow(['leftMax &lt; rightMax?', 'yes → move left, water += leftMax − h', 'no → move right, water += rightMax − h'])}
${note('tip', `Why is it safe? If ${c('leftMax < rightMax')}, the bar on the left is limited by ${c('leftMax')}. Some wall on the right is already at least ${c('rightMax')}, which is taller, so the right side can never be the limit.`)}`,

  approaches: [
    {
      name: 'Prefix max and suffix max arrays',
      code: '42a',
      algorithm: [
        `Build ${c('leftMax')}: ${c('leftMax[0] = height[0]')}, then ${c('leftMax[i] = max(leftMax[i-1], height[i])')}.`,
        `Build ${c('rightMax')}: ${c('rightMax[n-1] = height[n-1]')}, then going backwards ${c('rightMax[i] = max(rightMax[i+1], height[i])')}.`,
        `For every ${c('i')}, add ${c('min(leftMax[i], rightMax[i]) − height[i]')} to ${c('total')}.`,
        `Return ${c('total')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Three passes over the array, and two extra arrays of size n.' },
    },
    {
      name: 'Two pointers (constant space)',
      code: '42b',
      algorithm: [
        `Set ${c('left = 0')}, ${c('right = n-1')}, ${c('leftMax = height[0]')}, ${c('rightMax = height[n-1]')}, ${c('water = 0')}.`,
        `While ${c('left < right')}:`,
        `&nbsp;&nbsp;If ${c('leftMax < rightMax')}: move ${c('left')} one step right, update ${c('leftMax')} with the new bar, and add ${c('leftMax − height[left]')} to water.`,
        `&nbsp;&nbsp;Otherwise: move ${c('right')} one step left, update ${c('rightMax')}, and add ${c('rightMax − height[right]')} to water.`,
        `Return ${c('water')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Each index is visited once by one of the pointers. Only a few variables are used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Given bar heights, I need the total water trapped between them after rain.'],
    ['Brute force first', 'For each bar, scan left and right to find the tallest walls. Water = min of those minus the bar height. That is O(n²).'],
    ['Key observation', 'The water above a bar depends only on the tallest wall on each side. min(leftMax, rightMax) − height.'],
    ['Better: pre-compute', 'I build leftMax and rightMax arrays in two passes, then sum the formula. O(n) time, O(n) space.'],
    ['Best: two pointers', 'I keep a pointer on each end. If leftMax < rightMax, the left bar is limited by leftMax for sure, so I settle it and move left. Otherwise I do the same on the right.'],
    ['Why the two-pointer step is correct', 'The side with the smaller max is the bottleneck. The other side already has a wall at least as tall, so it will never be the limit.'],
    ['Complexity', 'O(n) time for both. O(n) space for arrays, O(1) for two pointers.'],
    ['Edge cases', 'One or two bars, or strictly increasing heights: no dip, so the answer is 0. The formula never goes negative because leftMax and rightMax include the bar itself.'],
  ],
};
