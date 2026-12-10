import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(nums, trace) {
  const set = new Set();
  if (nums.length === 0) return 0;
  let longest = 1;
  for (let i = 0; i < nums.length; i++) set.add(nums[i]);
  for (const num of set) {
    const startingNo = num - 1;
    if (!set.has(startingNo)) {
      let currentNum = startingNo;
      while (set.has(currentNum + 1)) currentNum++;
      longest = Math.max(longest, currentNum - startingNo);
      trace && trace.push({ num, start: true, startingNo, currentNum, len: currentNum - startingNo, longest });
    } else {
      trace && trace.push({ num, start: false, startingNo, longest });
    }
  }
  return longest;
}

// Brute force: sort, dedupe, count runs.
function brute(nums) {
  if (!nums.length) return 0;
  const s = [...new Set(nums)].sort((a, b) => a - b);
  let best = 1, run = 1;
  for (let i = 1; i < s.length; i++) {
    run = s[i] === s[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

export function tests() {
  const ex = [[[100, 4, 200, 1, 3, 2], 4], [[0, 3, 7, 2, 5, 8, 4, 6, 0, 1], 9], [[1, 0, 1, 2], 3]];
  for (const [inp, out] of ex) if (solve(inp) !== out) return `example failed ${A(inp)}`;
  if (solve([]) !== 0) return 'empty failed';
  if (solve([-5]) !== 1) return 'single failed';
  for (let t = 0; t < 3000; t++) {
    const n = Math.floor(Math.random() * 15);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 21) - 10);
    if (solve(a) !== brute(a)) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const nums = [100, 4, 200, 1, 3, 2];
  const tr = [];
  const out = solve(nums, tr);
  const rows = tr.map((r) =>
    r.start
      ? [r.num, `${r.startingNo} is <b>not</b> in the set → ${r.num} starts a run`, `walk ${r.num}${r.currentNum > r.num ? ' → … → ' + r.currentNum : ''}`, `${r.currentNum} − ${r.startingNo} = ${r.len}`, `<b>${r.longest}</b>`]
      : [r.num, `${r.startingNo} is in the set → not a start, skip`, '—', '—', r.longest]
  );
  return `
<p>Input: ${c('nums = ' + A(nums))}. Expected output: ${c('4')} (the run ${c('1, 2, 3, 4')}).</p>
<p><b>Step 1.</b> Put every number into a HashSet: ${c('{100, 4, 200, 1, 3, 2}')}. Start with ${c('longest = 1')}.</p>
<p><b>Step 2.</b> Visit each number in the set. (A HashSet has no fixed order; the order below is just for reading.)</p>
${table(['num', 'is it a start? (check num − 1)', 'walk forward', 'length', 'longest'], rows)}
${arr([1, 2, 3, 4], { hl: { 0: 'good', 1: 'good', 2: 'good', 3: 'good' }, idx: false, label: 'run from 1' })}
${cap(`Only ${c('1')}, ${c('100')} and ${c('200')} start a run. The numbers ${c('2')}, ${c('3')}, ${c('4')} are skipped because their left neighbour exists.`)}
<p><b>Output:</b> ${c(String(out))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 128,
  pattern: ['Hash Set', 'Array'],
  explain: `
<p>You get an <b>unsorted</b> array of integers ${c('nums')}. Find the longest group of numbers that are <b>consecutive</b> values, like ${c('1, 2, 3, 4')}. Return how many numbers are in that group.</p>
<ul>
<li>The numbers do <b>not</b> need to be next to each other in the array. Only the values matter.</li>
<li>Duplicates count once. ${c('[1, 0, 1, 2]')} has the run ${c('0, 1, 2')} → answer ${c('3')}.</li>
<li>You must do it in <b>O(n)</b> time, so sorting (O(n log n)) is not the intended answer.</li>
</ul>
${note('info', `Example: ${c('[100, 4, 200, 1, 3, 2]')} → the run ${c('1, 2, 3, 4')} → answer ${c('4')}.`)}`,

  intuition: `
<p>Put all numbers into a <b>HashSet</b>. Now "is ${c('x')} in the array?" takes O(1).</p>
<p>The trick: only start counting from the <b>first number of a run</b>. A number ${c('x')} is the start of a run when ${c('x − 1')} is <b>not</b> in the set.</p>
${arr([1, 2, 3, 4, 100, 200], { idx: false, hl: { 0: 'good', 1: 'dim', 2: 'dim', 3: 'dim', 4: 'good', 5: 'good' }, ptr: { 0: 'start', 4: 'start', 5: 'start' } })}
${cap('Green numbers have no left neighbour, so a run starts there. Grey numbers are in the middle of a run and are skipped.')}
${flow(['x in set', 'x − 1 in set?', 'Yes: skip', 'No: count x, x+1, x+2 …'])}
${note('key', `Each number is "walked over" at most once, inside the run that contains it. The skip check stops us from counting the same run again from the middle. That makes the total work O(n).`)}
${note('info', `Small detail in your code: it starts the walk at ${c('startingNo = num − 1')} (a number that is <b>not</b> in the set) and the length is ${c('currentNum − startingNo')}. This gives the same result as starting at ${c('num')} with length ${c('currentNum − num + 1')}.`)}`,

  approaches: [
    {
      name: 'HashSet + count only from run starts',
      code: '128',
      algorithm: [
        `If ${c('nums')} is empty, return ${c('0')}.`,
        `Add every number to a ${c('HashSet')}. Set ${c('longest = 1')}.`,
        `For each ${c('num')} in the set:`,
        `&nbsp;&nbsp;Let ${c('startingNo = num − 1')}. If ${c('startingNo')} is in the set, ${c('num')} is not a run start → skip it.`,
        `&nbsp;&nbsp;Otherwise set ${c('currentNum = startingNo')}. While ${c('currentNum + 1')} is in the set, do ${c('currentNum++')}.`,
        `&nbsp;&nbsp;The run length is ${c('currentNum − startingNo')}. Update ${c('longest')}.`,
        `Return ${c('longest')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Building the set is O(n). The while loop only runs from run starts, and each number is stepped over once in total. The set stores up to n numbers.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Given an unsorted array, find the length of the longest run of consecutive values. Order in the array does not matter, and it must be O(n).'],
    ['Brute force first', 'Sort the array and count runs, skipping duplicates. That is O(n log n), which breaks the O(n) requirement.'],
    ['Key observation', 'A run has exactly one smallest number: the one whose value minus one is missing. If I only start counting from those numbers, I never count a run twice.'],
    ['The approach', 'Put all numbers in a HashSet. For each number, if num − 1 is not in the set, walk forward num + 1, num + 2 … while they exist, and track the longest length.'],
    ['Why it is O(n)', 'The inner while loop looks scary, but across the whole run it visits each number once, because it only starts from run starts.'],
    ['Edge cases', 'Empty array returns 0. Duplicates are removed by the set. Negative numbers work the same way.'],
    ['Complexity', 'O(n) time and O(n) space for the set.'],
  ],
};
