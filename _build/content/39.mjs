import { c, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function combinationSum(candidates, target, trace) {
  const result = [];
  const current = [];
  (function backtrack(index, remaining) {
    if (remaining === 0) {
      result.push([...current]);
      trace && trace.push({ kind: 'save', cur: [...current] });
      return;
    }
    for (let i = index; i < candidates.length; i++) {
      if (candidates[i] > remaining) {
        trace && trace.push({ kind: 'skip', v: candidates[i], rem: remaining, cur: [...current] });
        continue;
      }
      current.push(candidates[i]);
      trace && trace.push({ kind: 'choose', v: candidates[i], rem: remaining - candidates[i], cur: [...current] });
      backtrack(i, remaining - candidates[i]);
      current.pop();
    }
  })(0, target);
  return result;
}

// Independent reference: count multiplicities per candidate (DFS over how many of each)
function ref(cands, target) {
  const out = [];
  (function go(i, rem, acc) {
    if (rem === 0) { out.push([...acc]); return; }
    if (i === cands.length) return;
    for (let cnt = 0; cnt * cands[i] <= rem; cnt++) {
      go(i + 1, rem - cnt * cands[i], acc.concat(Array(cnt).fill(cands[i])));
    }
  })(0, target, []);
  return out;
}

export function tests() {
  const norm = (r) => JSON.stringify(r.map((x) => [...x].sort((a, b) => a - b).join(',')).sort());
  if (norm(combinationSum([2, 3, 6, 7], 7)) !== norm([[2, 2, 3], [7]])) return 'example 1';
  if (norm(combinationSum([2, 3, 5], 8)) !== norm([[2, 2, 2, 2], [2, 3, 3], [3, 5]])) return 'example 2';
  if (combinationSum([2], 1).length !== 0) return 'example 3';
  for (let t = 0; t < 600; t++) {
    const pool = [];
    for (let v = 2; v <= 15; v++) pool.push(v);
    pool.sort(() => Math.random() - 0.5);
    const cands = pool.slice(0, 1 + Math.floor(Math.random() * 5));
    const target = 1 + Math.floor(Math.random() * 20);
    const a = combinationSum(cands, target);
    if (norm(a) !== norm(ref(cands, target))) return `mismatch ${A(cands)} t=${target}`;
    if (new Set(a.map((x) => [...x].sort().join(','))).size !== a.length) return 'duplicate combination';
  }
  return true;
}

function dryRun() {
  const tr = [];
  const res = combinationSum([2, 3, 6, 7], 7, tr);
  const rows = tr.map((s) => {
    const d = s.kind === 'choose' ? s.cur.length - 1 : s.cur.length;
    const ind = '&nbsp;&nbsp;'.repeat(d * 2);
    if (s.kind === 'choose') return [`${ind}take ${c(s.v)}`, c(A(s.cur)), c(s.rem), s.rem === 0 ? 'hit 0 next call' : `recurse, same index (can reuse ${s.v})`];
    if (s.kind === 'skip') return [`${ind}<span style="opacity:.7">skip ${c(s.v)}</span>`, c(A(s.cur)), c(s.rem), `${s.v} &gt; ${s.rem} → ${c('continue')}`];
    return [`${ind}<b>save</b>`, `<b>${c(A(s.cur))}</b>`, c(0), 'remaining == 0 → add a copy'];
  });
  return `
<p>Input ${c('candidates = [2,3,6,7], target = 7')}. Each call may only use candidates from ${c('index')} onward, so ${c('[2,2,3]')} is found but ${c('[3,2,2]')} never is.</p>
${table(['step', 'current', 'remaining', 'why'], rows, { compact: true })}
${cap('After each recursive call returns, the last number is removed (undo). Those undo steps are not listed to keep the table short.')}
<p><b>Output:</b> ${c(JSON.stringify(res))}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 39,
  pattern: ['Backtracking', 'Unbounded choice'],
  explain: `
<p>You get distinct positive numbers ${c('candidates')} and a ${c('target')}. Find every group of numbers that adds up to ${c('target')}.</p>
<ul>
<li>You may use the same number <b>as many times as you want</b>.</li>
<li>Groups with the same numbers in a different order count once: ${c('[2,2,3]')} = ${c('[3,2,2]')}.</li>
</ul>`,

  intuition: `
<p>It's like 77 (Combinations), with two changes:</p>
${table(['', '77 Combinations', '39 Combination Sum'], [
  ['stop when', 'size == k', 'remaining == 0'],
  ['next call starts at', c('i + 1'), c('i') + ' (reuse allowed)'],
  ['skip when', '—', c('candidates[i] > remaining')],
], { compact: true })}
${flow(['pick candidates[i]', 'remaining -= it', 'recurse from i', 'undo'])}
${note('key', `Starting the next call at ${c('i')} (not 0) means we only pick numbers in "candidate order". So each group is built in exactly one order and there are no duplicates.`)}`,

  approaches: [
    {
      name: 'Backtracking with remaining sum, reuse allowed',
      code: '39',
      algorithm: [
        `Call ${c('backtrack(candidates, 0, [], result, target)')}.`,
        `If ${c('remaining == 0')}, add a copy of ${c('current')} and return.`,
        `Loop ${c('i')} from ${c('index')}: if ${c('candidates[i] > remaining')}, skip it with ${c('continue')}.`,
        `Otherwise add ${c('candidates[i]')}, call ${c('backtrack(…, i, …, remaining - candidates[i])')}, then remove the last element.`,
      ],
      complexity: { time: 'O(n^(T/m + 1)) worst case', space: 'O(T/m) recursion depth', why: 'T = target, m = the smallest candidate. The deepest path uses T/m copies of the smallest number, and each level can branch up to n ways. In practice the "> remaining" check cuts most branches.' },
      notes: note('tip', `${c('continue')} is correct here because the input isn't sorted: a bigger number may come before a smaller one. If you sort ${c('candidates')} first, you can use ${c('break')}, since every later number is even bigger. That prunes more.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find all multisets of the candidates (reuse allowed) that sum to target, without listing the same multiset twice.'],
    ['Approach', 'Backtracking: pick a candidate, subtract it from remaining, recurse, then undo.'],
    ['Reuse', 'The recursive call starts at i, not i + 1, so the same number can be picked again.'],
    ['No duplicates', 'Never go back to an earlier index, so each multiset is built in exactly one order.'],
    ['Pruning', 'Skip candidates bigger than remaining. If the array is sorted, break instead of continue.'],
    ['Complexity', 'Exponential in target / smallest candidate; recursion depth is at most target / smallest.'],
    ['Follow-up', 'Combination Sum II (40) bans reuse and has duplicates in the input: sort, recurse with i + 1, and skip equal neighbours at the same level.'],
  ],
};
