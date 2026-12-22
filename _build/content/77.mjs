import { c, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function combine(n, k, trace) {
  const result = [];
  const current = [];
  (function backtrack(start) {
    if (current.length === k) {
      result.push([...current]);
      trace && trace.push({ kind: 'save', cur: [...current] });
      return;
    }
    for (let i = start; i <= n; i++) {
      current.push(i);
      trace && trace.push({ kind: 'choose', i, start, cur: [...current] });
      backtrack(i + 1);
      current.pop();
      trace && trace.push({ kind: 'undo', i, cur: [...current] });
    }
  })(1);
  return result;
}

// Independent reference: bitmask enumeration
function ref(n, k) {
  const out = [];
  for (let m = 0; m < 1 << n; m++) {
    const s = [];
    for (let b = 0; b < n; b++) if (m & (1 << b)) s.push(b + 1);
    if (s.length === k) out.push(s);
  }
  return out;
}

export function tests() {
  const norm = (r) => JSON.stringify(r.map((x) => x.join(',')).sort());
  if (norm(combine(4, 2)) !== norm([[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]])) return 'example 1';
  if (norm(combine(1, 1)) !== norm([[1]])) return 'example 2';
  for (let n = 1; n <= 11; n++)
    for (let k = 1; k <= n; k++) {
      const a = combine(n, k);
      if (norm(a) !== norm(ref(n, k))) return `mismatch n=${n} k=${k}`;
      if (a.some((x) => x.some((v, i) => i && v <= x[i - 1]))) return 'not increasing';
    }
  return true;
}

function dryRun() {
  const tr = [];
  const res = combine(4, 2, tr);
  const rows = tr.map((s) => {
    const depth = s.kind === 'save' ? s.cur.length : s.kind === 'choose' ? s.cur.length - 1 : s.cur.length;
    const ind = '&nbsp;&nbsp;'.repeat(depth * 2);
    if (s.kind === 'choose') return [`${ind}add ${c(s.i)}`, c(A(s.cur)), `loop i from ${s.start}; recurse with start = ${s.i + 1}`];
    if (s.kind === 'save') return [`${ind}<b>save</b>`, `<b>${c(A(s.cur))}</b>`, `size == k → copy into result`];
    return [`${ind}remove ${c(s.i)}`, c(A(s.cur)), 'undo, try the next i'];
  });
  return `
<p>Input ${c('n = 4, k = 2')}. ${c('start')} is the smallest number we are still allowed to pick, so every list stays increasing and no combination repeats.</p>
${table(['step', 'current', 'why'], rows, { compact: true })}
${cap(`When ${c('i = 4')} is the first pick, the next call loops from 5, which is &gt; n, so nothing is added. That's a wasted call, which the pruning tip below removes.`)}
<p><b>Output:</b> ${c(JSON.stringify(res))}. ✔ 4 choose 2 = 6 combinations.</p>`;
}

export default {
  id: 77,
  pattern: ['Backtracking', 'Combinations'],
  explain: `
<p>Choose ${c('k')} different numbers from ${c('1..n')}. Return every possible group.</p>
<ul>
<li>Order inside a group does not matter: ${c('[1,2]')} and ${c('[2,1]')} are the same group, so list it once.</li>
<li>The answer has C(n, k) groups. For ${c('n = 4, k = 2')} that's 6.</li>
</ul>`,

  intuition: `
<p>To avoid duplicates, build every group in <b>increasing order</b>. After picking ${c('i')}, the next pick must be bigger than ${c('i')}.</p>
${flow(['pick i ≥ start', 'recurse with start = i + 1', 'size == k? save a copy', 'remove i, try i + 1'])}
${table(['first pick', 'second pick can be'], [['1', '2, 3, 4'], ['2', '3, 4'], ['3', '4'], ['4', '— (nothing left)']], { compact: true })}
${note('key', `Save a <b>copy</b>: ${c('new ArrayList<>(current)')}. The same ${c('current')} list keeps changing during the search, so saving the list itself would leave you with empty lists at the end.`)}`,

  approaches: [
    {
      name: 'Backtracking with a start index',
      code: '77',
      algorithm: [
        `Call ${c('backtrack(1, n, k, [])')}.`,
        `If ${c('current.size() == k')}, add a copy of ${c('current')} to the result and return.`,
        `Loop ${c('i')} from ${c('start')} to ${c('n')}: add ${c('i')}, call ${c('backtrack(i + 1, …)')}, then remove the last element.`,
      ],
      complexity: { time: 'O(C(n,k) · k)', space: 'O(k) extra', why: 'There are C(n,k) results and copying each one costs O(k). The recursion depth and current list are at most k long (not counting the output).' },
      notes: note('tip', `Pruning: if there aren't enough numbers left to fill the group, stop early. Change the loop to ${c('i <= n - (k - current.size()) + 1')}. The answer is the same, with fewer dead-end calls.`) +
        note('info', `${c('result')} is an instance field. That's fine on LeetCode (a new ${c('Solution')} per test), but calling ${c('combine')} twice on one object would mix both answers.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return all groups of k distinct numbers from 1 to n, with no repeated groups.'],
    ['Avoid duplicates', 'Build each group in increasing order: the next number must be bigger than the last one. That gives each group exactly one order.'],
    ['Backtracking', 'Add i, recurse with start = i + 1, remove i. When the group reaches size k, save a copy.'],
    ['Pruning', 'Stop the loop once there are not enough numbers left to fill the group: i <= n - (k - size) + 1.'],
    ['Complexity', 'O(C(n,k) · k) time for producing the output; O(k) recursion depth.'],
    ['Common bug', 'Adding current instead of a copy. Every saved entry would point to the same list, which ends up empty.'],
  ],
};
