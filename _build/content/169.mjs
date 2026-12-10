import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(nums, trace) {
  let count = 0;
  let candidate = 0;
  for (let i = 0; i < nums.length; i++) {
    const before = { count, candidate };
    let picked = false;
    if (count === 0) {
      candidate = nums[i];
      picked = true;
    }
    let action;
    if (candidate === nums[i]) {
      count++;
      action = (picked ? `count was 0 → new candidate ${nums[i]}; ` : '') + `matches → count + 1`;
    } else {
      count--;
      action = `different from ${candidate} → count − 1`;
    }
    trace && trace.push({ i, v: nums[i], before, action, count, candidate });
  }
  return candidate;
}

function brute(nums) {
  const m = new Map();
  for (const x of nums) m.set(x, (m.get(x) || 0) + 1);
  for (const [k, v] of m) if (v > nums.length / 2) return k;
  return null;
}

export function tests() {
  if (solve([3, 2, 3]) !== 3) return 'example 1 failed';
  if (solve([2, 2, 1, 1, 1, 2, 2]) !== 2) return 'example 2 failed';
  for (let t = 0; t < 2000; t++) {
    const n = 1 + Math.floor(Math.random() * 15);
    const maj = Math.floor(Math.random() * 5);
    const need = Math.floor(n / 2) + 1;
    const a = Array.from({ length: n }, (_, i) => (i < need ? maj : Math.floor(Math.random() * 5)));
    for (let i = a.length - 1; i > 0; i--) { const r = Math.floor(Math.random() * (i + 1)); [a[i], a[r]] = [a[r], a[i]]; }
    if (solve(a) !== brute(a)) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const input = [2, 2, 1, 1, 1, 2, 2];
  const tr = [];
  const res = solve(input, tr);
  const rows = tr.map((s) => [s.i, s.v, s.action, s.candidate, s.count]);
  return `
<p>Input: ${c('nums = ' + A(input))}. Start with ${c('count = 0')}, ${c('candidate = 0')}.</p>
${table(['i', 'nums[i]', 'what happens', 'candidate', 'count'], rows)}
<p>Notice at ${c('i = 3')} the count drops to 0. The 2s and 1s have "cancelled each other". At ${c('i = 4')}, 1 becomes the candidate for a moment. But 2 appears more than half the time, so 2 wins back at the end.</p>
<p><b>Output:</b> ${c(String(res))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 169,
  pattern: ['Boyer–Moore Voting', 'Array'],
  explain: `
<p>You get an array of size ${c('n')}. One number appears <b>more than half</b> of the time (more than ${c('n / 2')} times). This is the "majority element". Return it.</p>
<p>The problem promises that a majority element always exists.</p>
${note('info', `Example: ${c('[2,2,1,1,1,2,2]')} has seven numbers. The number 2 appears 4 times, and 4 &gt; 7/2. So the answer is ${c('2')}.`)}`,

  intuition: `
<p>Picture a vote. Every number is a voter for its own team. Two voters from <b>different</b> teams cancel each other out and both leave.</p>
<p>The majority team has more members than <b>all other teams put together</b>. So even after every possible cancellation, at least one majority voter is left standing.</p>
${arr([2, 2, 1, 1, 1, 2, 2], { hl: { 0: 'good', 1: 'good', 2: 'bad', 3: 'bad', 4: 'bad', 5: 'good', 6: 'good' } })}
${cap('Pair each red 1 with a green 2 and cancel them. Three pairs cancel, and one 2 is left. That survivor is the answer.')}
<p>We do this cancelling with just two variables:</p>
<ul>
<li>${c('candidate')}: the team currently "in the lead".</li>
<li>${c('count')}: how many un-cancelled votes the candidate has.</li>
</ul>
${flow(['count == 0?', 'Yes → candidate = nums[i]', 'Same as candidate → count++', 'Different → count--'])}
${note('key', `This is the <b>Boyer–Moore Voting Algorithm</b>. It only works because a majority (more than half) is guaranteed. Without that promise you would need a second pass to verify the candidate.`)}`,

  approaches: [
    {
      name: 'Boyer–Moore Voting',
      code: '169',
      algorithm: [
        `Set ${c('count = 0')} and ${c('candidate = 0')}.`,
        `For each number ${c('nums[i]')}:`,
        `&nbsp;&nbsp;If ${c('count == 0')}, make ${c('nums[i]')} the new candidate.`,
        `&nbsp;&nbsp;If ${c('nums[i] == candidate')}, do ${c('count++')}. Otherwise do ${c('count--')}.`,
        `Return ${c('candidate')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass, two variables. This meets the follow-up (linear time, O(1) space).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the value that appears more than n/2 times. It is guaranteed to exist.'],
    ['Brute force first', 'A HashMap of counts gives O(n) time but O(n) space. Sorting and picking nums[n/2] gives O(n log n) time.'],
    ['Key observation', 'If I cancel out pairs of different values, the majority value must survive, because it has more copies than everything else combined.'],
    ['The approach', 'Boyer–Moore voting. I keep a candidate and a count. When count is 0 I pick the current number. Same number → count++, different → count--. The final candidate is the answer.'],
    ['Why it is correct', 'Each decrement cancels one majority vote with at most one non-majority vote. The majority has more than half, so it can never be fully cancelled.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Edge cases', 'Single element: it becomes the candidate and is returned. If the majority was not guaranteed, I would add a second pass to count the candidate.'],
  ],
};
