import { c, arr, note, flow, table, cap, esc } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function solve(s, trace) {
  const stack = [];
  let result = 0, number = 0, sign = 1;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    let what = null;
    if (ch >= '0' && ch <= '9') {
      number = number * 10 + (ch.charCodeAt(0) - 48);
      what = `digit → number = ${number}`;
    } else if (ch === '+') {
      result += number * sign; number = 0; sign = 1;
      what = `add pending number → result = ${result}; sign = +1`;
    } else if (ch === '-') {
      result += number * sign; number = 0; sign = -1;
      what = `add pending number → result = ${result}; sign = −1`;
    } else if (ch === '(') {
      stack.push(result); stack.push(sign);
      what = `save result ${result} and sign ${sign > 0 ? '+1' : '−1'}; start fresh`;
      result = 0; sign = 1;
    } else if (ch === ')') {
      result += number * sign;
      const inner = result;
      const previouSign = stack.pop();
      const previousResult = stack.pop();
      result = previousResult + previouSign * result;
      number = 0; sign = 1;
      what = `inside = ${inner}; result = ${previousResult} + (${previouSign > 0 ? '+1' : '−1'}) × ${inner} = ${result}`;
    }
    trace && what && trace.push({ i, ch, what, result, number, sign, stack: [...stack] });
  }
  return (result += number * sign);
}

// Reference: recursive-descent parser (independent of the user's method)
function ref(s) {
  s = s.replace(/ /g, '');
  let i = 0;
  const expr = () => {
    let v = term();
    while (i < s.length && (s[i] === '+' || s[i] === '-')) {
      const op = s[i++];
      const t = term();
      v = op === '+' ? v + t : v - t;
    }
    return v;
  };
  const term = () => {
    if (s[i] === '-') { i++; return -term(); }
    if (s[i] === '(') { i++; const v = expr(); i++; return v; }
    let n = 0;
    while (i < s.length && s[i] >= '0' && s[i] <= '9') n = n * 10 + (s.charCodeAt(i++) - 48);
    return n;
  };
  return expr();
}

// Random valid expression; unary minus only at the start or right after "(" (as LeetCode allows)
function gen(d = 0) {
  const parts = [];
  const k = 1 + Math.floor(Math.random() * 3);
  for (let j = 0; j < k; j++) {
    if (j) parts.push(Math.random() < 0.5 ? '+' : '-');
    let t = d < 3 && Math.random() < 0.35 ? `(${gen(d + 1)})` : String(Math.floor(Math.random() * 120));
    parts.push(t);
  }
  let e = parts.join('');
  if (Math.random() < 0.3) e = '-' + e;
  return e.replace(/[+\-()]/g, (m) => (Math.random() < 0.3 ? ' ' + m + ' ' : m));
}

export function tests() {
  const ex = [['1 + 1', 2], [' 2-1 + 2 ', 3], ['(1+(4+5+2)-3)+(6+8)', 23]];
  for (const [s, want] of ex) if (solve(s) !== want) return `example failed "${s}"`;
  const edge = [['-(2+3)', -5], ['1-(     -2)', 3], ['- (3 + (4 + 5))', -12], ['2147483647', 2147483647], ['(7)-(0)+(4)', 11], ['-2+ 1', -1]];
  for (const [s, want] of edge) if (solve(s) !== want) return `edge failed "${s}"`;
  for (let t = 0; t < 4000; t++) {
    const e = gen();
    if (solve(e) !== ref(e)) return `random failed "${e}" got ${solve(e)} want ${ref(e)}`;
  }
  return true;
}

function dryRun() {
  const s = '1-(4-(2+3))';
  const tr = [];
  const out = solve(s, tr);
  const view = (st) => (st.length ? arr(st.map((v, k) => (k % 2 ? (v > 0 ? '+' : '−') : v)), { idx: false, hl: { [st.length - 1]: 'focus' } }) : '<span class="kv">[ ]</span>');
  const rows = tr.map((r) => [r.i, c(r.ch), r.what, r.result, r.sign > 0 ? '+1' : '−1', view(r.stack)]);
  return `
<p>Input: ${c('s = "' + s + '"')}. By hand: ${c('2 + 3 = 5')}, ${c('4 - 5 = -1')}, ${c('1 - (-1) = 2')}. Expected output: ${c('2')}.</p>
<p>The stack stores pairs: a saved ${c('result')} and the ${c('sign')} in front of the bracket (shown as + / −).</p>
${table(['i', 'char', 'what happens', 'result', 'sign', 'stack after'], rows)}
<p>After the loop, ${c('number = 0')}, so the final ${c('result += number * sign')} changes nothing. <b>Output:</b> ${c(String(out))}. ✔</p>
${note('info', `Spaces are not matched by any branch, so they are simply skipped. A leading minus, like ${c('"-(2+3)"')}, just sets ${c('sign = −1')} with a pending number of 0, which adds nothing.`)}`;
}

export default {
  id: 224,
  pattern: ['Stack', 'Math', 'String'],
  explain: `
<p>Evaluate a math expression given as a string and return the result. You may <b>not</b> use built-in ${c('eval')}.</p>
<ul>
<li>It contains non-negative integers, ${c('+')}, ${c('-')}, ${c('(')}, ${c(')')} and spaces. No ${c('*')} or ${c('/')}.</li>
<li>${c('-')} can be <b>unary</b>: ${c('"-(2 + 3)"')} or ${c('"1-(-2)"')} are valid. ${c('+')} is never unary.</li>
<li>Numbers can have many digits, so read them digit by digit.</li>
</ul>
${note('info', `Example: ${c('"(1+(4+5+2)-3)+(6+8)"')} → ${c('23')}.`)}`,

  intuition: `
<p>Without brackets this is easy: keep a running ${c('result')}, the current ${c('number')}, and the ${c('sign')} before it. When you meet ${c('+')} or ${c('-')}, add ${c('sign × number')} to the result.</p>
<p>A bracket starts a <b>fresh sub-problem</b>. But we must remember what we had before it, and the sign in front of it. That is what the <b>stack</b> is for:</p>
${flow(['"(" → push result, push sign', 'reset result = 0, sign = +1', 'evaluate inside', '")" → result = savedResult + savedSign × inside'])}
${arr([1, '−'], { idx: false, label: 'stack', hl: { 1: 'focus' } })}
${cap(`In "1-(4-…", at "(" we save result 1 and the sign − in front of the bracket.`)}
${note('key', `The sign in front of a bracket flips the whole bracket: ${c('1 - (4 - 5) = 1 + (−1) × (4 − 5)')}. Multiplying the inner result by the saved sign handles this, even for nested brackets.`)}`,

  approaches: [
    {
      name: 'Running sum + stack for brackets',
      code: '224',
      algorithm: [
        `Set ${c('result = 0')}, ${c('number = 0')}, ${c('sign = 1')}, and an empty stack.`,
        `For each character:`,
        `&nbsp;&nbsp;Digit: ${c('number = number * 10 + digit')}.`,
        `&nbsp;&nbsp;${c('+')} or ${c('-')}: ${c('result += number * sign')}, reset ${c('number = 0')}, set ${c('sign')} to ${c('+1')} or ${c('-1')}.`,
        `&nbsp;&nbsp;${c('(')}: push ${c('result')}, push ${c('sign')}. Reset ${c('result = 0')}, ${c('sign = 1')}.`,
        `&nbsp;&nbsp;${c(')')}: ${c('result += number * sign')}. Pop the saved sign, pop the saved result. ${c('result = savedResult + savedSign * result')}. Reset ${c('number = 0')}, ${c('sign = 1')}.`,
        `&nbsp;&nbsp;Space: ignore.`,
        `Return ${c('result + number * sign')} (the last number may still be pending).`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'One pass over the string. The stack grows by two values per open bracket, so up to O(n) for deep nesting.' },
      notes: note('tip', `${c('return result += number * sign;')} works, but ${c('return result + number * sign;')} is clearer: the assignment is not needed.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Evaluate an expression with +, −, brackets and spaces, including unary minus, without eval.'],
    ['Simple case', 'Without brackets, I keep a running result, the current number, and the sign in front of it. On + or −, I add sign × number to the result.'],
    ['Handling brackets', 'At "(", I push the current result and the sign in front of the bracket, then start fresh. At ")", I finish the inner result and combine: saved result + saved sign × inner result.'],
    ['Unary minus', '"-(…)" or "(-2)" just set sign to −1 while number is 0, so it works without special code.'],
    ['Complexity', 'O(n) time, O(n) stack space for nesting depth.'],
    ['Edge cases', 'Multi-digit numbers, spaces anywhere, nested brackets, a leading minus, and the last number that is added after the loop.'],
  ],
};
