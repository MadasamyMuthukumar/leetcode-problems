import { c, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function generateParenthesis(n, trace) {
  const result = [];
  const current = [];
  (function backtrack(open, close) {
    if (current.length === 2 * n) {
      result.push(current.join(''));
      trace && trace.push({ kind: 'save', s: current.join(''), open, close });
      return;
    }
    if (open < n) {
      current.push('(');
      trace && trace.push({ kind: 'open', s: current.join(''), open: open + 1, close });
      backtrack(open + 1, close);
      current.pop();
    }
    if (close < open) {
      current.push(')');
      trace && trace.push({ kind: 'close', s: current.join(''), open, close: close + 1 });
      backtrack(open, close + 1);
      current.pop();
    }
  })(0, 0);
  return result;
}

// Independent reference: every string of '(' / ')' of length 2n, keep the balanced ones
function ref(n) {
  const out = [];
  for (let m = 0; m < 1 << (2 * n); m++) {
    let bal = 0, ok = true, s = '';
    for (let b = 2 * n - 1; b >= 0; b--) {
      const ch = m & (1 << b) ? ')' : '(';
      s += ch;
      bal += ch === '(' ? 1 : -1;
      if (bal < 0) { ok = false; break; }
    }
    if (ok && bal === 0) out.push(s);
  }
  return out;
}

export function tests() {
  const norm = (r) => JSON.stringify([...r].sort());
  if (norm(generateParenthesis(3)) !== norm(['((()))', '(()())', '(())()', '()(())', '()()()'])) return 'example 1';
  if (norm(generateParenthesis(1)) !== norm(['()'])) return 'example 2';
  const catalan = [1, 2, 5, 14, 42, 132, 429, 1430];
  for (let n = 1; n <= 8; n++) {
    const a = generateParenthesis(n);
    if (a.length !== catalan[n - 1]) return `count n=${n}`;
    if (new Set(a).size !== a.length) return `duplicates n=${n}`;
    if (n <= 7 && norm(a) !== norm(ref(n))) return `strings differ n=${n}`;
  }
  return true;
}

function dryRun() {
  const tr = [];
  const res = generateParenthesis(3, tr);
  const rows = tr.map((s) => {
    const len = s.s.length;
    const ind = '&nbsp;&nbsp;'.repeat((s.kind === 'save' ? len : len - 1) * 1);
    if (s.kind === 'save') return [`${ind}<b>save</b>`, `<b>${c(s.s)}</b>`, `${s.open} / ${s.close}`, 'length == 2n → add to result'];
    const why = s.kind === 'open' ? `open was ${s.open - 1} &lt; n = 3` : `close was ${s.close - 1} &lt; open = ${s.open}`;
    return [`${ind}add ${c(s.kind === 'open' ? '(' : ')')}`, c(s.s), `${s.open} / ${s.close}`, why];
  });
  return `
<p>Input ${c('n = 3')}. At every step there are at most two choices: add ${c('(')} or add ${c(')')}. The two rules decide which are allowed.</p>
${table(['step', 'current', 'open / close', 'allowed because'], rows, { compact: true })}
${cap('Indentation shows the string length (the recursion depth). Each return removes the last character (undo), which is not listed.')}
${note('tip', `After ${c('"((()))"')} is saved, the search backs up to ${c('"(("')} and takes its second choice, ${c(')')}, giving ${c('"(()"')}. A string that breaks the rules is never built.`)}
<p><b>Output:</b> ${c(JSON.stringify(res))}. ✔ 5 strings, the 3rd Catalan number.</p>`;
}

export default {
  id: 22,
  pattern: ['Backtracking', 'Pruned generation'],
  explain: `
<p>Given ${c('n')} pairs of brackets, list every <b>well-formed</b> string of length ${c('2n')}.</p>
<ul>
<li>Well-formed means every ${c('(')} has a matching ${c(')')} after it, and a ${c(')')} never comes before its ${c('(')}.</li>
<li>${c('"(())"')} and ${c('"()()"')} are fine. ${c('")("')} and ${c('"(()"')} are not.</li>
</ul>
${note('info', `The number of answers is the Catalan number: 1, 2, 5, 14, 42, … For ${c('n = 8')} (the max) it's 1430.`)}`,

  intuition: `
<p>Build the string one character at a time and only make moves that can still lead to a valid string:</p>
${table(['you may add', 'when', 'why'], [
  [c('('), c('open < n'), 'we still have unused opening brackets'],
  [c(')'), c('close < open'), 'there is an open bracket waiting to be closed'],
], { compact: true })}
${flow(['open < n? add "(" and recurse', 'close < open? add ")" and recurse', 'length 2n? save'])}
${note('key', `Instead of making all 2²ⁿ strings and filtering, these two rules mean every finished string is valid. Nothing is thrown away.`)}`,

  approaches: [
    {
      name: 'Backtracking with open/close counts',
      code: '22',
      algorithm: [
        `Call ${c('backtrack(new StringBuilder(), n, 0, 0)')}.`,
        `If ${c('current.length() == 2 * n')}, add the string to the result and return.`,
        `If ${c('open < n')}: append ${c('(')}, recurse with ${c('open + 1')}, delete the last character.`,
        `If ${c('close < open')}: append ${c(')')}, recurse with ${c('close + 1')}, delete the last character.`,
      ],
      complexity: { time: 'O(4ⁿ / √n)', space: 'O(n) extra', why: 'The number of valid strings is the n-th Catalan number, about 4ⁿ / (n√n), and each costs O(n) to copy. The recursion depth and the builder are 2n long.' },
      notes: note('info', `${c('current = current.append("(")')} reassigns the variable, but ${c('append')} returns the same ${c('StringBuilder')} object. So the line works exactly like ${c('current.append("(")')}. Harmless, just not needed.`) +
        note('info', `${c('result')} is an instance field. That's fine on LeetCode (a new ${c('Solution')} per test), but calling the method twice on one object would mix the answers.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Generate all balanced bracket strings with n pairs.'],
    ['Rules', 'Add "(" while open < n. Add ")" only while close < open. Then every finished string is valid.'],
    ['Backtracking', 'Use one StringBuilder: append, recurse, delete the last character.'],
    ['Base case', 'When the length reaches 2n, save the string.'],
    ['Why not brute force', 'All 2^(2n) strings, then a validity check, would waste work. The rules stop invalid strings as soon as they go wrong.'],
    ['Complexity', 'Proportional to the Catalan number C(n) ≈ 4^n / (n√n), times n to build each string; O(n) recursion depth.'],
  ],
};
