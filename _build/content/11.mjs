import { c, bars, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(height, trace) {
  let left = 0, right = height.length - 1;
  let result = 0;
  while (left < right) {
    const a = right - left;
    let area, moved;
    if (height[left] < height[right]) {
      area = a * height[left];
      result = Math.max(result, area);
      moved = 'left++';
      trace && trace.push({ left, right, hl: height[left], hr: height[right], w: a, area, result, moved });
      left++;
    } else {
      area = a * height[right];
      result = Math.max(result, area);
      moved = 'right--';
      trace && trace.push({ left, right, hl: height[left], hr: height[right], w: a, area, result, moved });
      right--;
    }
  }
  return result;
}

function brute(h) {
  let best = 0;
  for (let i = 0; i < h.length; i++)
    for (let j = i + 1; j < h.length; j++) best = Math.max(best, (j - i) * Math.min(h[i], h[j]));
  return best;
}

export function tests() {
  const ex = [[[1, 8, 6, 2, 5, 4, 8, 3, 7], 49], [[1, 1], 1]];
  for (const [inp, out] of ex) if (solve(inp) !== out) return `example failed ${A(inp)}`;
  for (let t = 0; t < 3000; t++) {
    const n = 2 + Math.floor(Math.random() * 12);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 10));
    if (solve(a) !== brute(a)) return `random failed ${A(a)}`;
  }
  return true;
}

const EX = [1, 8, 6, 2, 5, 4, 8, 3, 7];

function dryRun() {
  const tr = [];
  const res = solve(EX, tr);
  const bestIdx = tr.findIndex((r) => r.area === res);
  const b = tr[bestIdx];
  return `
<p>Input: ${c('height = ' + A(EX))}. Start with ${c('left = 0, right = ' + (EX.length - 1) + ', result = 0')}.</p>
${table(['step', 'left', 'right', 'height[left]', 'height[right]', 'width', 'area = width × shorter', 'result', 'move'],
  tr.map((r, k) => [k + 1, r.left, r.right, r.hl, r.hr, r.w, `${r.w} × ${Math.min(r.hl, r.hr)} = <b>${r.area}</b>`, r.result, c(r.moved)]),
  { hlRows: [bestIdx] })}
${bars(EX, { box: [b.left, b.right, Math.min(b.hl, b.hr)], ptr: { [b.left]: 'L', [b.right]: 'R' }, hl: { [b.left]: 'focus', [b.right]: 'focus' } })}
${cap(`Best container: lines at index ${b.left} and ${b.right}. Width ${b.w}, height ${Math.min(b.hl, b.hr)}, area ${res}.`)}
<p>The loop stops when ${c('left == right')}. <b>Output: ${res}</b>. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 11,
  pattern: ['Two Pointers', 'Greedy'],
  explain: `
<p>You get a list of vertical lines. ${c('height[i]')} is how tall the line at position ${c('i')} is.</p>
<p>Pick <b>any two lines</b>. Together with the floor, they make a container (a bucket). How much water can it hold?</p>
<ul>
<li><b>Width</b> = distance between the two lines = ${c('j − i')}.</li>
<li><b>Height</b> = the <b>shorter</b> of the two lines (water spills over the short side).</li>
<li><b>Water</b> = width × height.</li>
</ul>
<p>Return the <b>largest</b> amount of water any pair can hold.</p>
${note('info', 'Lines in between do not matter. They do not block or hold water. Only the two chosen lines count.')}`,

  intuition: `
<p>Checking every pair is O(n²). We want to skip pairs that can never win.</p>
<p>Start with the <b>widest</b> container: one pointer at each end. Now we must move one pointer inward, which makes the width smaller. Which one?</p>
<ul>
<li>If we move the <b>taller</b> line: the height is still capped by the shorter line, and the width shrank. The area can <b>only get worse</b>.</li>
<li>If we move the <b>shorter</b> line: we might find a taller line, and the area <b>might get better</b>.</li>
</ul>
${note('key', 'Always move the pointer at the shorter line. The shorter line has already given its best possible area (it was paired with the farthest line it could be).')}
${bars([1, 8, 6, 2, 5, 4, 8, 3, 7], { box: [0, 8, 1], ptr: { 0: 'L', 8: 'R' }, hl: { 0: 'bad', 8: 'focus' } })}
${cap('First step: left line has height 1, right has 7. Area = 8 × 1 = 8. Line 1 can never do better (any other partner is closer), so we drop it: left++.')}
${flow(['Area = (right − left) × min(h[left], h[right])', 'Update best', 'Move the shorter side inward', 'Repeat while left &lt; right'])}`,

  approaches: [
    {
      name: 'Two pointers from both ends',
      code: '11',
      algorithm: [
        `Set ${c('left = 0')}, ${c('right = n-1')}, ${c('result = 0')}.`,
        `While ${c('left < right')}:`,
        `&nbsp;&nbsp;Width ${c('a = right − left')}.`,
        `&nbsp;&nbsp;If ${c('height[left] < height[right]')}: area is ${c('a × height[left]')}. Update ${c('result')}, then ${c('left++')}.`,
        `&nbsp;&nbsp;Otherwise: area is ${c('a × height[right]')}. Update ${c('result')}, then ${c('right--')}.`,
        `Return ${c('result')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Every step moves one pointer inward, so there are at most n − 1 steps. Only a few variables are used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Pick two lines so that width times the shorter height is as large as possible.'],
    ['Brute force first', 'Try every pair i < j and compute (j − i) × min(h[i], h[j]). That is O(n²).'],
    ['Key observation', 'The area is limited by the shorter line. If I move the taller line inward, the width drops and the height cannot go above the short line, so it can never help.'],
    ['The approach', 'Start with pointers at both ends (max width). Compute the area, update the best, and move the pointer at the shorter line inward. Stop when they meet.'],
    ['Why we do not miss the answer', 'When I drop the shorter line, every remaining pair with it would be narrower and no taller, so none of them can beat the area I just recorded.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Edge cases', 'Two lines: one step, returns width 1 × shorter height. Equal heights: my code moves right (the else branch); either move is fine because both lines are the limit.'],
  ],
};
