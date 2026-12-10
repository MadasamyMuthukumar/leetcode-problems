import { c, arr, note, flow, table, cap, kv, A } from '../helpers.mjs';

// ---- Port of 219a: map value → last index ----
function solveA(nums, k, trace) {
  const mp = new Map();
  for (let i = 0; i < nums.length; i++) {
    const n = nums[i];
    const before = new Map(mp);
    if (mp.has(n)) {
      const difference = i - mp.get(n);
      if (difference <= k) {
        trace && trace.push({ i, n, before, diff: difference, hit: true });
        return true;
      }
      trace && trace.push({ i, n, before, diff: difference });
    } else trace && trace.push({ i, n, before, diff: null });
    mp.set(nums[i], i);
  }
  return false;
}

// ---- Port of 219b: sliding window set of the last k values ----
function solveB(nums, k, trace) {
  const seen = new Set();
  for (let i = 0; i < nums.length; i++) {
    let removed = null;
    if (i > k) {
      removed = nums[i - k - 1];
      seen.delete(removed);
    }
    if (seen.has(nums[i])) {
      trace && trace.push({ i, removed, win: [...seen], hit: true });
      return true;
    }
    trace && trace.push({ i, removed, win: [...seen] });
    seen.add(nums[i]);
  }
  return false;
}

function brute(nums, k) {
  for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length && j - i <= k; j++) if (nums[i] === nums[j]) return true;
  return false;
}

export function tests() {
  const ex = [[[1, 2, 3, 1], 3, true], [[1, 0, 1, 1], 1, true], [[1, 2, 3, 1, 2, 3], 2, false]];
  for (const [n, k, want] of ex) {
    if (solveA(n, k) !== want) return `219a example failed ${A(n)}`;
    if (solveB(n, k) !== want) return `219b example failed ${A(n)}`;
  }
  if (solveA([1, 1], 0) !== false || solveB([1, 1], 0) !== false) return 'k = 0 failed';
  for (let t = 0; t < 3000; t++) {
    const len = 1 + Math.floor(Math.random() * 10);
    const nums = Array.from({ length: len }, () => Math.floor(Math.random() * 5));
    const k = Math.floor(Math.random() * 6);
    const want = brute(nums, k);
    if (solveA(nums, k) !== want) return `219a random failed ${A(nums)} k=${k}`;
    if (solveB(nums, k) !== want) return `219b random failed ${A(nums)} k=${k}`;
  }
  return true;
}

function dryRun() {
  const nums = [1, 2, 3, 1, 2, 3], k = 2;
  const ta = [];
  const outA = solveA(nums, k, ta);
  const rowsA = ta.map((r) => [r.i, r.n, kv(r.before), r.diff === null ? 'not seen → store' : `last at ${r.i - r.diff}, distance ${r.diff} ${r.diff <= k ? '≤' : '>'} ${k} → ${r.hit ? '<b>return true</b>' : 'too far, update index'}`]);

  const nums2 = [1, 0, 1, 1], k2 = 1;
  const tb = [];
  const outB = solveB(nums2, k2, tb);
  const rowsB = tb.map((r) => [r.i, nums2[r.i], r.removed === null ? '—' : `remove ${r.removed}`, `{ ${r.win.join(', ')} }`, r.hit ? `<b>${nums2[r.i]} is in the window → return true</b>` : `add ${nums2[r.i]}`]);
  const last = tb[tb.length - 1];
  const hl = {};
  for (let j = Math.max(0, last.i - k2); j < last.i; j++) hl[j] = 'focus';
  hl[last.i] = 'warn';

  return `
<h4>Approach 1 on ${c('nums = [1,2,3,1,2,3]')}, ${c('k = 2')} (Example 3)</h4>
${table(['i', 'nums[i]', 'map before', 'what happens'], rowsA)}
<p>Every repeat is 3 steps away, which is more than ${c('k = 2')}. Output: <b>${c(String(outA))}</b>. ✔</p>
<h4>Approach 2 on ${c('nums = [1,0,1,1]')}, ${c('k = 1')} (Example 2)</h4>
<p>The set holds at most the last ${c('k')} values before ${c('i')}.</p>
${table(['i', 'nums[i]', 'slide', 'window before check', 'what happens'], rowsB)}
${arr(nums2, { hl, ptr: { [last.i]: 'i' } })}
${cap(`At i = ${last.i}, the window (blue) is the last k = ${k2} value(s). It already has ${nums2[last.i]}.`)}
<p>Output: <b>${c(String(outB))}</b>. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 219,
  pattern: ['Hash Map', 'Sliding Window'],
  explain: `
<p>You get an array ${c('nums')} and a number ${c('k')}.</p>
<p>Return ${c('true')} if there are two <b>different</b> positions ${c('i')} and ${c('j')} with the <b>same value</b> (${c('nums[i] == nums[j]')}) that are <b>at most k apart</b> (${c('|i − j| <= k')}).</p>
${note('info', `${c('[1,2,3,1]')}, ${c('k = 3')}: the two 1's are at positions 0 and 3, distance 3 ≤ 3 → ${c('true')}.`)}`,

  intuition: `
<p>For each number, the only thing that matters is the <b>closest earlier copy</b>. If that copy is within ${c('k')} steps, we're done.</p>
<p><b>Idea 1:</b> keep a map ${c('value → last index where we saw it')}. At each ${c('i')}, look up the last index and check the distance. Always overwrite with the newest index, because a newer copy is always closer to future positions.</p>
<p><b>Idea 2:</b> keep a <b>sliding window</b> of only the last ${c('k')} values in a set. If ${c('nums[i]')} is already in the window, it has a copy within ${c('k')} steps.</p>
${arr([1, 2, 3, 1], { hl: { 0: 'focus', 1: 'focus', 2: 'focus', 3: 'warn' }, ptr: { 3: 'i' } })}
${cap('k = 3: the window before i = 3 holds {1, 2, 3}. The new 1 is already inside → true.')}
${flow(['slide window (drop nums[i−k−1])', 'nums[i] in window? → true', 'add nums[i]'])}
${note('key', `The set never holds more than ${c('k')} values, so memory is O(min(n, k)).`)}`,

  approaches: [
    {
      name: 'HashMap: value → last index',
      code: '219a',
      algorithm: [
        `Create an empty map ${c('mp')}.`,
        `For each index ${c('i')}:`,
        `&nbsp;&nbsp;If ${c('nums[i]')} is in the map and ${c('i − mp.get(nums[i]) <= k')}, return ${c('true')}.`,
        `&nbsp;&nbsp;Put ${c('nums[i] → i')} (overwrite with the newest index).`,
        `Return ${c('false')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'One pass with O(1) map operations. The map can hold every distinct value.' },
    },
    {
      name: 'Sliding window HashSet of size k',
      code: '219b',
      algorithm: [
        `Create an empty set ${c('seen')}.`,
        `For each index ${c('i')}:`,
        `&nbsp;&nbsp;If ${c('i > k')}, remove ${c('nums[i − k − 1]')} (it is now too far away).`,
        `&nbsp;&nbsp;If ${c('seen')} contains ${c('nums[i]')}, return ${c('true')}.`,
        `&nbsp;&nbsp;Add ${c('nums[i]')} to ${c('seen')}.`,
        `Return ${c('false')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(min(n, k))', why: 'One pass with O(1) set operations. The set never holds more than k values.' },
      notes: note('info', `Why is it safe to remove ${c('nums[i − k − 1]')} even if the same value appears again inside the window? It can't: if it did, we would already have returned ${c('true')} when the second copy was added. So all values in the window are distinct.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Is there a pair of equal values whose indices are at most k apart?'],
    ['Brute force', 'For each i, check the next k elements. That is O(n·k).'],
    ['Key observation', 'For each element I only need its nearest previous copy. If that is more than k away, every older copy is even farther.'],
    ['Approach 1', 'HashMap from value to last index. At each i, if the value was seen and i − lastIndex ≤ k, return true. Then update the last index.'],
    ['Approach 2', 'Sliding window: a HashSet with the last k values. Remove the element that falls out of the window, check for nums[i], then add it.'],
    ['Complexity', 'Both are O(n) time. Space is O(n) for the map and O(min(n, k)) for the window set.'],
    ['Edge cases', 'k = 0 (always false, since i ≠ j), and the duplicate being exactly k apart (that counts).'],
  ],
};
