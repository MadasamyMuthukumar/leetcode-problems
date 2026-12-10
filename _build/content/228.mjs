import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(nums, trace) {
  const result = [];
  let left = 0;
  let right = 1;
  if (nums.length === 0) return result;
  const fmt = (l, r) => (nums[l] !== nums[r] ? `${nums[l]}->${nums[r]}` : `${nums[l]}`);
  while (right < nums.length) {
    const brk = nums[right] !== nums[right - 1] + 1;
    if (brk) {
      result.push(fmt(left, right - 1));
    }
    trace && trace.push({ left, right, brk, added: brk ? result[result.length - 1] : '' });
    if (brk) left = right;
    right++;
  }
  result.push(fmt(left, right - 1));
  trace && trace.push({ final: true, left, right, added: result[result.length - 1] });
  return result;
}

function brute(nums) {
  const out = [];
  let i = 0;
  while (i < nums.length) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    out.push(i === j ? `${nums[i]}` : `${nums[i]}->${nums[j]}`);
    i = j + 1;
  }
  return out;
}

export function tests() {
  const ex = [[[0, 1, 2, 4, 5, 7], ['0->2', '4->5', '7']], [[0, 2, 3, 4, 6, 8, 9], ['0', '2->4', '6', '8->9']]];
  for (const [inp, out] of ex) if (JSON.stringify(solve(inp)) !== JSON.stringify(out)) return `example failed ${A(inp)}`;
  if (solve([]).length !== 0) return 'empty failed';
  if (JSON.stringify(solve([-1])) !== '["-1"]') return 'single failed';
  for (let t = 0; t < 3000; t++) {
    const s = new Set();
    const n = Math.floor(Math.random() * 12);
    while (s.size < n) s.add(Math.floor(Math.random() * 30) - 10);
    const a = [...s].sort((x, y) => x - y);
    if (JSON.stringify(solve(a)) !== JSON.stringify(brute(a))) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const nums = [0, 1, 2, 4, 5, 7];
  const tr = [];
  const out = solve(nums, tr);
  const rows = tr.map((r) =>
    r.final
      ? ['after loop', '—', '—', `close last range ${c('nums[' + r.left + '..' + (r.right - 1) + ']')}`, `<b>${c('"' + r.added + '"')}</b>`]
      : [r.right, `${nums[r.right - 1]} → ${nums[r.right]}`, r.brk ? 'gap! (not +1)' : '+1, keep going', r.brk ? `close ${c('nums[' + r.left + '..' + (r.right - 1) + ']')}, left = ${r.right}` : '—', r.brk ? `<b>${c('"' + r.added + '"')}</b>` : '']
  );
  return `
<p>Input: ${c('nums = ' + A(nums))}. Start with ${c('left = 0')}, ${c('right = 1')}.</p>
${table(['right', 'nums[right−1] → nums[right]', 'check', 'action', 'added'], rows)}
${arr(nums, { hl: { 0: 'good', 1: 'good', 2: 'good', 3: 'focus', 4: 'focus', 5: 'warn' } })}
${cap('Three ranges: green [0..2], blue [4..5], orange [7].')}
<p><b>Output:</b> ${c(JSON.stringify(out))}. ✔ Matches the expected answer.</p>
${note('key', `The last range is never closed inside the loop, because no "gap" comes after it. That's why the code adds it once more after the loop.`)}`;
}

export default {
  id: 228,
  pattern: ['Array', 'Two Pointers'],
  explain: `
<p>You get a <b>sorted</b> array of <b>unique</b> integers. Group the numbers into runs of consecutive values and write each run as text:</p>
<ul>
<li>A run with more than one number: ${c('"a->b"')} (first and last).</li>
<li>A run with one number: just ${c('"a"')}.</li>
</ul>
<p>Return the list of these strings, in order. Every number must be covered by exactly one range.</p>
${note('info', `Example: ${c('[0,1,2,4,5,7]')} → ${c('["0->2","4->5","7"]')}.`)}`,

  intuition: `
<p>Walk through the array once. Keep ${c('left')} at the start of the current run. A run ends when the next number is <b>not</b> the previous number + 1.</p>
${arr([0, 1, 2, 4, 5, 7], { hl: { 0: 'good', 1: 'good', 2: 'good', 3: 'bad' }, ptr: { 0: 'left', 3: 'right' } })}
${cap(`${c('4 ≠ 2 + 1')}, so the run ${c('0..2')} ends. Write ${c('"0->2"')} and move ${c('left')} to 4.`)}
${flow(['right++', 'nums[right] == nums[right−1] + 1?', 'No: save range [left, right−1], left = right', 'After loop: save last range'])}
${note('info', `The array is sorted and has no duplicates, so "+1" is the only way a run can continue.`)}`,

  approaches: [
    {
      name: 'One pass with a run start pointer',
      code: '228',
      algorithm: [
        `If ${c('nums')} is empty, return an empty list.`,
        `Set ${c('left = 0')} (start of the current run) and ${c('right = 1')}.`,
        `While ${c('right < n')}:`,
        `&nbsp;&nbsp;If ${c('nums[right] != nums[right−1] + 1')}, the run ${c('left..right−1')} ended. Add ${c('"nums[left]->nums[right−1]"')}, or just ${c('"nums[left]"')} if both ends are the same. Then set ${c('left = right')}.`,
        `&nbsp;&nbsp;${c('right++')}.`,
        `After the loop, add the last run ${c('left..n−1')} the same way.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over the array. Apart from the output list, only two pointers are used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'The array is sorted and unique. I need to compress it into ranges of consecutive numbers, written as "a->b" or "a".'],
    ['Approach', 'One pass. left marks where the current run starts. When nums[right] is not nums[right−1] + 1, the run left..right−1 is done; I format it and move left to right.'],
    ['The last run', 'The loop only closes a run when it sees a gap, so the final run is added after the loop.'],
    ['Formatting', 'If nums[left] equals the run end, it is a single number; otherwise I write start->end.'],
    ['Edge cases', 'Empty array returns an empty list. One element returns just that number. Negative numbers work the same.'],
    ['Complexity', 'O(n) time, O(1) extra space besides the output.'],
  ],
};
