import { c, arr, note, flow, table, cap } from '../helpers.mjs';

// ---- Port of the user's Java code. Java int division truncates toward zero → Math.trunc. ----
const toInt = (x) => x | 0; // 32-bit int arithmetic, like Java
function solve(tokens, trace) {
  const stack = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === '+' || token === '-' || token === '/' || token === '*') {
      let result = 0;
      const b = stack.pop();
      const a = stack.pop();
      switch (token) {
        case '+': result = toInt(a + b); break;
        case '-': result = toInt(a - b); break;
        case '/': result = toInt(Math.trunc(a / b)); break;
        case '*': result = Math.imul(a, b); break;
      }
      stack.push(result);
      trace && trace.push({ token, a, b, result, stack: [...stack] });
    } else {
      stack.push(parseInt(token, 10));
      trace && trace.push({ token, stack: [...stack] });
    }
  }
  return stack.pop();
}

// Reference: same stack idea but with BigInt (exact, BigInt division truncates toward zero)
function ref(tokens) {
  const st = [];
  for (const t of tokens) {
    if ('+-*/'.includes(t) && t.length === 1) {
      const b = st.pop(), a = st.pop();
      st.push(t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : a / b); // BigInt / truncates toward 0
    } else st.push(BigInt(t));
  }
  return Number(st.pop());
}

export function tests() {
  const ex = [
    [['2', '1', '+', '3', '*'], 9],
    [['4', '13', '5', '/', '+'], 6],
    [['10', '6', '9', '3', '+', '-11', '*', '/', '*', '17', '+', '5', '+'], 22],
  ];
  for (const [t, want] of ex) if (solve(t) !== want) return `example failed ${t.join(' ')}`;
  if (solve(['-7', '2', '/']) !== -3) return 'negative division should truncate toward zero (-3)';
  if (solve(['42']) !== 42) return 'single number failed';
  for (let k = 0; k < 3000; k++) {
    // random valid RPN with small numbers, no division by zero
    const toks = [];
    let depth = 0;
    const n = 1 + Math.floor(Math.random() * 6);
    let nums = 0;
    while (nums < n || depth > 1) {
      if (nums < n && (depth < 2 || Math.random() < 0.5)) { toks.push(String(Math.floor(Math.random() * 21) - 10)); depth++; nums++; }
      else { toks.push('+-*/'[Math.floor(Math.random() * 4)]); depth--; }
    }
    let ok = true;
    try { ref(toks); } catch { ok = false; } // BigInt division by zero throws
    if (!ok) continue;
    if (solve(toks) !== ref(toks)) return `random failed ${toks.join(' ')}`;
  }
  return true;
}

const view = (st) => (st.length ? arr(st, { idx: false, hl: { [st.length - 1]: 'focus' } }) : '<span class="kv">[ ]</span>');

function dryRun() {
  const toks = ['4', '13', '5', '/', '+'];
  const tr = [];
  const out = solve(toks, tr);
  const rows = tr.map((r) => [
    c(r.token),
    r.result === undefined ? 'number → push' : `pop b = ${r.b}, pop a = ${r.a}; push ${c(`${r.a} ${r.token} ${r.b}`)} = <b>${r.result}</b>`,
    view(r.stack),
  ]);
  const toks2 = ['10', '6', '9', '3', '+', '-11', '*', '/', '*', '17', '+', '5', '+'];
  const tr2 = [];
  const out2 = solve(toks2, tr2);
  const rows2 = tr2.map((r) => [c(r.token), r.result === undefined ? 'push' : `${r.a} ${r.token} ${r.b} = <b>${r.result}</b>`, view(r.stack)]);
  return `
<p>Input: ${c('tokens = ["4","13","5","/","+"]')}. Expected output: ${c('6')}.</p>
${table(['token', 'what happens', 'stack after'], rows)}
<p>Only one value is left: <b>${c(String(out))}</b>. ✔</p>
<h4>Longer example</h4>
<p>Input: ${c('["10","6","9","3","+","-11","*","/","*","17","+","5","+"]')}.</p>
${table(['token', 'operation', 'stack after'], rows2, { compact: true })}
<p><b>Output:</b> ${c(String(out2))}. ✔ Note ${c('6 / -132 = 0')}: Java rounds toward zero, not down.</p>`;
}

export default {
  id: 150,
  pattern: ['Stack', 'Math'],
  explain: `
<p>You get an expression in <b>Reverse Polish Notation</b> (postfix): the operator comes <b>after</b> its two numbers. Evaluate it and return the integer result.</p>
<ul>
<li>${c('["2","1","+","3","*"]')} means ${c('(2 + 1) * 3 = 9')}.</li>
<li>Operators are ${c('+ - * /')}. Division <b>truncates toward zero</b> (${c('-7 / 2 = -3')}).</li>
<li>Numbers can be negative, like ${c('"-11"')}. The input is always valid, and there is no division by zero.</li>
</ul>`,

  intuition: `
<p>In postfix, when you see an operator, its two numbers are the <b>last two values</b> you have. That is exactly the top of a <b>stack</b>.</p>
${flow(['number → push', 'operator → pop b, pop a', 'push a op b', 'end: the one value left'])}
${arr([4, 13, 5], { idx: false, label: 'stack', hl: { 1: 'focus', 2: 'focus' } })}
${cap(`Token "/": pop b = 5, then a = 13, push 13 / 5 = 2.`)}
${arr([4, 2], { idx: false, label: 'stack', hl: { 1: 'good' } })}
${note('key', `Order matters for ${c('-')} and ${c('/')}: the <b>first</b> pop is the <b>right</b> operand ${c('b')}. Your code pops ${c('b')} first, then ${c('a')}, and computes ${c('a - b')} / ${c('a / b')}. Correct.`)}`,

  approaches: [
    {
      name: 'Stack of operands',
      code: '150',
      algorithm: [
        `Create an empty stack of integers.`,
        `For each token:`,
        `&nbsp;&nbsp;If it is ${c('+')}, ${c('-')}, ${c('*')} or ${c('/')}: pop ${c('b')}, then pop ${c('a')}. Compute ${c('a op b')} and push the result.`,
        `&nbsp;&nbsp;Otherwise it is a number: push ${c('Integer.parseInt(token)')}.`,
        `Return the last value on the stack.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Each token is handled once with O(1) stack work. The stack can hold up to about n/2 numbers.' },
      notes: note('tip', `Checking operators before parsing matters: ${c('"-11"')} is a number, but ${c('"-"')} is an operator. Your ${c('equals')} checks compare the whole token, so ${c('"-11"')} correctly goes to ${c('parseInt')}.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Evaluate a postfix expression with + - * / on integers, where division truncates toward zero.'],
    ['Key observation', 'In postfix, an operator always applies to the two most recent values. A stack gives me those in O(1).'],
    ['The approach', 'Push numbers. On an operator, pop the right operand first, then the left, compute, and push the result. The final stack value is the answer.'],
    ['Details', 'Order of pops matters for minus and divide. Negative numbers like "-11" must be treated as numbers, so I compare the full token. Java\'s integer division already truncates toward zero.'],
    ['Complexity', 'O(n) time, O(n) space.'],
  ],
};
