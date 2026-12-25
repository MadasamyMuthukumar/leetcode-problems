import { c, note, flow, table, cap, A, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
class Solution {
  constructor() { this.result = []; } // instance field, like the Java code
  permute(nums, trace) {
    const current = [];
    const visited = new Array(nums.length).fill(false);
    this.backtrack(nums, current, visited, trace);
    return this.result;
  }
  backtrack(nums, current, visited, trace) {
    if (current.length === nums.length) {
      this.result.push([...current]);
      trace && trace.push({ kind: 'save', cur: [...current] });
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (visited[i]) continue;
      current.push(nums[i]);
      visited[i] = true;
      trace && trace.push({ kind: 'choose', i, v: nums[i], cur: [...current], vis: [...visited] });
      this.backtrack(nums, current, visited, trace);
      current.pop();
      visited[i] = false;
      trace && trace.push({ kind: 'undo', i, v: nums[i], cur: [...current], vis: [...visited] });
    }
  }
}
const permute = (nums, trace) => new Solution().permute(nums, trace);

// Independent reference: insert the first element into every slot of the permutations of the rest
function ref(a) {
  if (a.length <= 1) return [a.slice()];
  const out = [];
  for (const p of ref(a.slice(1))) for (let s = 0; s <= p.length; s++) out.push([...p.slice(0, s), a[0], ...p.slice(s)]);
  return out;
}

export function tests() {
  const norm = (r) => JSON.stringify(r.map((x) => x.join(',')).sort());
  const ex = [[[1, 2, 3], [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]], [[0, 1], [[0, 1], [1, 0]]], [[1], [[1]]]];
  for (const [n, w] of ex) if (norm(permute(n)) !== norm(w)) return `example ${A(n)}`;
  const fact = [1, 1, 2, 6, 24, 120, 720];
  for (let t = 0; t < 300; t++) {
    const len = 1 + Math.floor(Math.random() * 6);
    const pool = Array.from({ length: 21 }, (_, i) => i - 10).sort(() => Math.random() - 0.5);
    const nums = pool.slice(0, len);
    const got = permute(nums);
    if (got.length !== fact[len]) return `count ${got.length} != ${fact[len]}`;
    if (norm(got) !== norm(ref(nums))) return `mismatch ${A(nums)}`;
  }
  // the instance-field quirk: calling twice on one object accumulates
  const s = new Solution();
  s.permute([1, 2]);
  if (s.permute([1, 2]).length !== 4) return 'expected field reuse to accumulate';
  return true;
}

function dryRun() {
  const nums = [1, 2, 3];
  const tr = [];
  const res = permute(nums, tr);
  const vis = (v) => v.map((b) => (b ? 'T' : 'F')).join('');
  const rows = tr.map((s) => {
    const depth = s.kind === 'save' ? s.cur.length : s.kind === 'choose' ? s.cur.length - 1 : s.cur.length;
    const ind = '&nbsp;&nbsp;'.repeat(depth * 2);
    if (s.kind === 'choose') return [`${ind}pick ${c(s.v)} (i=${s.i})`, c(A(s.cur)), c(vis(s.vis))];
    if (s.kind === 'save') return [`${ind}<b>save</b>`, `<b>${c(A(s.cur))}</b>`, 'size == 3'];
    return [`${ind}undo ${c(s.v)}`, c(A(s.cur)), c(vis(s.vis))];
  });
  const first = rows.slice(0, 13);
  return `
<p>Input ${c('nums = [1,2,3]')}. ${c('visited[i]')} says whether ${c('nums[i]')} is already in ${c('current')}. Each level of recursion fills one more position.</p>
${arr(nums, { label: 'nums' })}
<h4>The first branch, starting with 1</h4>
${table(['step', 'current', 'visited'], first, { compact: true })}
${cap(`At depth 2 with ${c('[1]')}, the loop skips ${c('i = 0')} (visited), picks 2 then 3. After saving ${c('[1,2,3]')}, it undoes 3 and 2, then picks 3 first to get ${c('[1,3,2]')}.`)}
<h4>All saves in order</h4>
${table(['#', 'permutation saved'], res.map((p, i) => [String(i + 1), c(A(p))]), { compact: true })}
<p><b>Output:</b> ${c(JSON.stringify(res))}. ✔ 3! = 6 permutations.</p>`;
}

export default {
  id: 46,
  pattern: ['Backtracking', 'Permutations'],
  explain: `
<p>Given distinct numbers, return every ordering of them.</p>
<ul>
<li>Order matters here: ${c('[1,2]')} and ${c('[2,1]')} are different answers.</li>
<li>With ${c('n')} numbers there are ${c('n!')} orderings. ${c('n ≤ 6')}, so at most 720.</li>
</ul>`,

  intuition: `
<p>Fill the positions one by one. At each position, try every number that isn't used yet. A ${c('visited')} array tracks what's used.</p>
${flow(['try each unused nums[i]', 'mark visited, add to current', 'recurse for the next position', 'full? save a copy', 'undo: remove, unmark'])}
${table(['', 'Combinations (#77)', 'Permutations (#46)'], [
  ['next choice', 'only numbers after the last pick (start index)', 'any number not yet used (visited array)'],
  ['[1,2] vs [2,1]', 'same', 'different'],
  ['count', 'C(n,k)', 'n!'],
], { compact: true })}
${note('key', `Undo both things you changed: remove the last element <b>and</b> set ${c('visited[i] = false')}. Forgetting either one breaks later branches.`)}`,

  approaches: [
    {
      name: 'Backtracking with a visited array',
      code: '46',
      algorithm: [
        `Start with an empty ${c('current')} list and ${c('visited')} all false.`,
        `If ${c('current.size() == nums.length')}, add a copy to ${c('result')} and return.`,
        `For each ${c('i')} from 0 to n-1: skip if ${c('visited[i]')}. Otherwise add ${c('nums[i]')}, set ${c('visited[i] = true')}, recurse.`,
        `&nbsp;&nbsp;After the call returns, remove the last element and set ${c('visited[i] = false')}.`,
      ],
      complexity: { time: 'O(n · n!)', space: 'O(n) extra', why: 'There are n! permutations and copying each one costs O(n). The recursion depth, current list and visited array are all O(n), not counting the output.' },
      notes: note('info', `${c('result')} is an instance field. On LeetCode each test gets a new ${c('Solution')}, so it works. But calling ${c('permute')} twice on the same object would return both answers mixed together. A local list passed into ${c('backtrack')} avoids that.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return all orderings of a list of distinct numbers.'],
    ['Approach', 'Backtracking: build the ordering one position at a time, trying every unused number at each position.'],
    ['Tracking used numbers', 'A boolean visited array, indexed by position in nums, gives O(1) checks.'],
    ['Undo step', 'After recursing, remove the last number and unmark it so the next loop iteration starts clean.'],
    ['Complexity', 'O(n · n!) time because there are n! results of length n; O(n) recursion depth.'],
    ['Alternative', 'Swap-based: swap nums[start] with each nums[i], recurse on start + 1, swap back. No visited array needed.'],
    ['Common bug', 'Saving current instead of new ArrayList<>(current). All entries would share one list that ends empty.'],
  ],
};
