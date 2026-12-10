import { c, esc, arr, note, flow, table, cap, kv, A, same } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function solve(nums, target, trace) {
  const mp = new Map();
  for (let i = 0; i < nums.length; i++) {
    const value = target - nums[i];
    const mapBefore = new Map(mp);
    if (mp.has(value)) {
      const index1 = mp.get(value);
      trace && trace.push({ i, num: nums[i], value, found: true, map: mapBefore, ans: [index1, i] });
      return [index1, i];
    }
    mp.set(nums[i], i);
    trace && trace.push({ i, num: nums[i], value, found: false, map: mapBefore, mapAfter: new Map(mp) });
  }
  return [];
}

function brute(nums, target) {
  for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) if (nums[i] + nums[j] === target) return [i, j];
  return [];
}

export function tests() {
  const ex = [
    [[2, 7, 11, 15], 9, [0, 1]],
    [[3, 2, 4], 6, [1, 2]],
    [[3, 3], 6, [0, 1]],
  ];
  for (const [n, t, out] of ex) if (!same(solve(n, t), out)) return `example failed ${A(n)}`;
  let done = 0;
  while (done < 2000) {
    const len = 2 + Math.floor(Math.random() * 10);
    const nums = Array.from({ length: len }, () => Math.floor(Math.random() * 21) - 10);
    const target = Math.floor(Math.random() * 41) - 20;
    // keep only inputs with exactly one valid pair (problem guarantee)
    let pairs = 0;
    for (let i = 0; i < len; i++) for (let j = i + 1; j < len; j++) if (nums[i] + nums[j] === target) pairs++;
    if (pairs !== 1) continue;
    done++;
    const r = solve(nums, target), b = brute(nums, target);
    if (!same([...r].sort((x, y) => x - y), b)) return `random failed ${A(nums)} t=${target}`;
  }
  return true;
}

function dryRun() {
  const nums = [3, 2, 4], target = 6;
  const tr = [];
  const out = solve(nums, target, tr);
  const rows = tr.map((t) => [
    t.i,
    t.num,
    `${target} − ${t.num} = ${t.value}`,
    kv(t.map),
    t.found ? `<b>${t.value} is in the map at index ${t.ans[0]} → return ${A(t.ans)}</b>` : `${t.value} not in map → store ${t.num}:${t.i}`,
  ]);
  return `
<p>Input: ${c('nums = [3,2,4]')}, ${c('target = 6')}. The map starts empty.</p>
${table(['i', 'nums[i]', 'value needed', 'map before', 'action'], rows)}
${arr(nums, { hl: { [out[0]]: 'good', [out[1]]: 'good' }, ptr: { [out[0]]: 'index1', [out[1]]: 'i' } })}
${cap(`nums[${out[0]}] + nums[${out[1]}] = ${nums[out[0]]} + ${nums[out[1]]} = ${target}`)}
<p>Output: <b>${c(A(out))}</b>. ✔ Matches the expected answer.</p>
${note('tip', `Notice ${c('i = 0')}: we need 3, and ${c('nums[0]')} is 3. But the map is still empty, because we check <b>before</b> we store. That is why we never use the same element twice.`)}`;
}

export default {
  id: 1,
  pattern: ['Hash Map', 'Array'],
  explain: `
<p>You get a list of numbers ${c('nums')} and a number ${c('target')}.</p>
<p>Find <b>two different positions</b> whose numbers add up to ${c('target')}, and return those two positions (indices).</p>
<ul>
<li>There is always <b>exactly one</b> answer.</li>
<li>You cannot use the same element twice (but two different elements can have the same value, like ${c('[3,3]')}).</li>
<li>The order of the two indices does not matter.</li>
</ul>`,

  intuition: `
<p>The simple way is to try every pair. That takes O(n²) time.</p>
<p>Better idea: when you stand at a number ${c('x')}, you already know which partner you need: ${c('target − x')}. So the question becomes "have I <b>already seen</b> that partner?"</p>
<p>A <b>HashMap</b> answers that in O(1). It stores ${c('value → index')} for every number we have passed.</p>
${flow(['look at nums[i]', 'need = target − nums[i]', 'need in map? → answer', 'else store nums[i] → i'])}
${arr([2, 7, 11, 15], { hl: { 0: 'good', 1: 'focus' }, ptr: { 1: 'i' } })}
${cap(`At i = 1 we need 9 − 7 = 2. The map already has { 2:0 }, so the answer is [0, 1].`)}
${note('key', `Check the map <b>before</b> adding the current number. Then a number can never pair with itself.`)}`,

  approaches: [
    {
      name: 'One-pass HashMap',
      code: '1',
      algorithm: [
        `Create an empty map ${c('mp')} from value to index.`,
        `For each index ${c('i')}: compute ${c('value = target − nums[i]')}.`,
        `If ${c('mp')} contains ${c('value')}, return ${c('[mp.get(value), i]')}.`,
        `Otherwise put ${c('nums[i] → i')} into the map.`,
        `If the loop ends (cannot happen with valid input), return an empty array.`,
      ],
      complexity: {
        time: 'O(n)',
        space: 'O(n)',
        why: 'One pass over the array. Each map lookup and insert is O(1) on average. The map can hold up to n entries.',
      },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return the indices of two different elements that add up to target. Exactly one answer exists.'],
    ['Brute force', 'Check every pair with two loops. That is O(n²) time and O(1) space.'],
    ['Key observation', 'For each number x, the partner I need is fixed: target − x. So I only need a fast way to ask "have I seen this value before, and where?"'],
    ['The approach', 'I walk the array once with a HashMap from value to index. For each number, I first check if target − nums[i] is in the map. If yes, I return both indices. If not, I store nums[i] with its index.'],
    ['Why check before insert', 'It stops an element from pairing with itself, e.g. target 6 and nums[i] = 3. Duplicates like [3,3] still work, because the first 3 is already in the map when we reach the second.'],
    ['Complexity', 'O(n) time, O(n) space.'],
    ['Trade-off', 'If the array were sorted, two pointers would give O(1) space (that is problem 167).'],
  ],
};
