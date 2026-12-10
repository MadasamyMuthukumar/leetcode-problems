import { c, arr, note, flow, table, cap, kv } from '../helpers.mjs';

// ---- Port of 20a: map open → close, stack of open brackets ----
function solveA(s, trace) {
  const mp = new Map([['(', ')'], ['[', ']'], ['{', '}']]);
  const stack = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (mp.has(ch)) {
      stack.push(ch);
      trace && trace.push({ i, ch, what: 'push', stack: [...stack] });
    } else {
      if (stack.length === 0) { trace && trace.push({ i, ch, what: 'empty', stack: [] }); return false; }
      const top = stack.pop();
      if (ch !== mp.get(top)) { trace && trace.push({ i, ch, what: 'mismatch', top, stack: [...stack] }); return false; }
      trace && trace.push({ i, ch, what: 'match', top, stack: [...stack] });
    }
  }
  return stack.length === 0;
}

// ---- Port of 20b: peek + isPair, otherwise push (any char) ----
const isPair = (last, cur) => (last === '(' && cur === ')') || (last === '{' && cur === '}') || (last === '[' && cur === ']');
function solveB(s, trace) {
  const stack = [];
  for (let i = 0; i < s.length; i++) {
    const cur = s[i];
    if (stack.length) {
      const last = stack[stack.length - 1];
      if (isPair(last, cur)) {
        stack.pop();
        trace && trace.push({ i, ch: cur, what: 'pop', last, stack: [...stack] });
        continue;
      }
    }
    stack.push(cur);
    trace && trace.push({ i, ch: cur, what: 'push', stack: [...stack] });
  }
  return stack.length === 0;
}

// Reference: repeatedly delete "()", "[]", "{}" until nothing changes
function brute(s) {
  let prev;
  do { prev = s; s = s.replace(/\(\)|\[\]|\{\}/g, ''); } while (s !== prev);
  return s === '';
}

export function tests() {
  const ex = [['()', true], ['()[]{}', true], ['(]', false], ['([])', true], ['([)]', false]];
  for (const [s, want] of ex) {
    if (solveA(s) !== want) return `20a example failed ${s}`;
    if (solveB(s) !== want) return `20b example failed ${s}`;
  }
  for (const s of [')', '(', ')(', '}{', ']', '(((', '({[]})']) {
    if (solveA(s) !== brute(s)) return `20a edge failed ${s}`;
    if (solveB(s) !== brute(s)) return `20b edge failed ${s}`;
  }
  const al = '()[]{}';
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 10);
    let s;
    if (t % 2) {
      // build a valid string, then maybe corrupt one char
      const st = []; s = '';
      while (s.length < n) {
        if (st.length && Math.random() < 0.5) s += { '(': ')', '[': ']', '{': '}' }[st.pop()];
        else { const o = '([{'[Math.floor(Math.random() * 3)]; st.push(o); s += o; }
      }
      while (st.length) s += { '(': ')', '[': ']', '{': '}' }[st.pop()];
      if (Math.random() < 0.4) { const k = Math.floor(Math.random() * s.length); s = s.slice(0, k) + al[Math.floor(Math.random() * 6)] + s.slice(k + 1); }
    } else s = Array.from({ length: n }, () => al[Math.floor(Math.random() * 6)]).join('');
    const want = brute(s);
    if (solveA(s) !== want) return `20a random failed ${s}`;
    if (solveB(s) !== want) return `20b random failed ${s}`;
  }
  return true;
}

const stackView = (st) => (st.length ? arr(st, { idx: false, hl: { [st.length - 1]: 'focus' } }) : '<span class="kv">[ ] (empty)</span>');

function dryRun() {
  const s1 = '([]{})';
  const t1 = [];
  const o1 = solveA(s1, t1);
  const rows1 = t1.map((r) => [
    r.i,
    c(r.ch),
    r.what === 'push' ? 'opening bracket → push' : r.what === 'match' ? `closing → pop ${c(r.top)}, it matches ✔` : r.what === 'mismatch' ? `closing → pop ${c(r.top)}, expected ${c({ '(': ')', '[': ']', '{': '}' }[r.top])} ✘ return false` : 'closing but stack is empty ✘ return false',
    stackView(r.stack),
  ]);
  const s2 = '([)]';
  const t2 = [];
  const o2 = solveA(s2, t2);
  const rows2 = t2.map((r) => [r.i, c(r.ch), r.what === 'push' ? 'push' : r.what === 'match' ? `pop ${c(r.top)} ✔` : `pop ${c(r.top)}, but ${c(r.ch)} does not close it ✘`, stackView(r.stack)]);
  const s3 = '(])';
  const t3 = [];
  const o3 = solveB(s3, t3);
  const rows3 = t3.map((r) => [r.i, c(r.ch), r.what === 'pop' ? `top ${c(r.last)} pairs with ${c(r.ch)} → pop` : `no pair with the top → push ${c(r.ch)}`, stackView(r.stack)]);
  return `
<h4>Approach A on a valid string</h4>
<p>Input: ${c('s = "' + s1 + '"')}. Map: ${kv({ '(': ')', '[': ']', '{': '}' })}. The highlighted cell is the top of the stack.</p>
${table(['i', 'char', 'what happens', 'stack after'], rows1)}
<p>The loop ends and the stack is empty → <b>${c(String(o1))}</b>. ✔</p>
<h4>Approach A on an invalid string</h4>
<p>Input: ${c('s = "' + s2 + '"')} (expected ${c('false')}).</p>
${table(['i', 'char', 'what happens', 'stack after'], rows2)}
<p>Returns <b>${c(String(o2))}</b> at index 2. ✔</p>
<h4>Approach B: why pushing a closing bracket is safe</h4>
<p>Input: ${c('s = "' + s3 + '"')} (expected ${c('false')}).</p>
${table(['i', 'char', 'what happens', 'stack after'], rows3)}
<p>${c(']')} got pushed. Nothing can ever pair with a closing bracket on top, so it stays until the end. The stack is not empty → <b>${c(String(o3))}</b>. ✔</p>`;
}

export default {
  id: 20,
  pattern: ['Stack', 'String'],
  explain: `
<p>You get a string made only of ${c('( ) [ ] { }')}. Decide if the brackets are <b>valid</b>:</p>
<ul>
<li>Every opening bracket is closed by the <b>same type</b>.</li>
<li>Brackets close in the <b>right order</b>: the one opened last must be closed first.</li>
<li>Every closing bracket has a matching opening bracket before it.</li>
</ul>
${note('info', `${c('"([])"')} is valid. ${c('"([)]"')} is not: the ${c('[')} was opened last, but ${c(')')} tries to close the ${c('(')} first.`)}`,

  intuition: `
<p>"Last opened, first closed" is exactly how a <b>stack</b> works.</p>
${flow(['opening bracket → push', 'closing bracket → top must be its partner', 'pop it', 'at the end: stack empty?'])}
${arr('([{', { idx: false, label: 'stack', hl: { 2: 'focus' } })}
${cap(`After reading "([{", the top is '{'. The next closing bracket must be '}'.`)}
<ul>
<li>A closing bracket with an empty stack → invalid (nothing to close).</li>
<li>A closing bracket that doesn't match the top → invalid (wrong order or wrong type).</li>
<li>Leftover brackets at the end → invalid (something never closed).</li>
</ul>
${note('key', `Your second version pushes <b>every</b> character that doesn't pair with the top, even closing ones. That still works: ${c('isPair')} needs an <b>opening</b> bracket on top, so a closing bracket on the stack can never be popped. It sits there and makes the final ${c('isEmpty()')} check return ${c('false')}.`)}`,

  approaches: [
    {
      name: 'HashMap of pairs + stack',
      code: '20a',
      algorithm: [
        `Build a map: ${c("'(' → ')'")}, ${c("'[' → ']'")}, ${c("'{' → '}'")}.`,
        `For each character ${c('c')}:`,
        `&nbsp;&nbsp;If it is an opening bracket (a key in the map), push it.`,
        `&nbsp;&nbsp;Else, if the stack is empty, or ${c('c')} is not ${c('mp.get(stack.pop())')}, return ${c('false')}.`,
        `Return ${c('stack.isEmpty()')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'One pass; each character is pushed and popped at most once. In the worst case (all openings) the stack holds n characters.' },
      notes: note('tip', `${c('c != mp.get(...)')} compares a ${c('char')} with a ${c('Character')}. Java unboxes the ${c('Character')}, so this compares values and is safe. Also, ${c('ArrayDeque')} is usually preferred over the old ${c('Stack')} class in Java.`),
    },
    {
      name: 'Peek and pair (push anything else)',
      code: '20b',
      algorithm: [
        `For each character ${c('cur')}:`,
        `&nbsp;&nbsp;If the stack is not empty and ${c('isPair(stack.peek(), cur)')}, pop and continue.`,
        `&nbsp;&nbsp;Otherwise push ${c('cur')} (opening or closing).`,
        `Return ${c('stack.isEmpty()')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'One pass, constant work per character; the stack can hold up to n characters.' },
      notes: note('info', `This version cannot exit early. For ${c('")))..."')} it keeps pushing to the end. Version A stops at the first bad bracket, which is a bit faster on invalid input.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Check if a bracket string is balanced: right types, right order, nothing left open.'],
    ['Key observation', 'The most recently opened bracket must be closed first. That is last-in, first-out, so a stack fits.'],
    ['The approach', 'Push opening brackets. On a closing bracket, the stack must be non-empty and its top must be the matching opening bracket; pop it. At the end the stack must be empty.'],
    ['Implementation detail', 'A map from opening to closing bracket keeps the code short and easy to extend with new bracket types.'],
    ['Complexity', 'O(n) time, O(n) space for the stack.'],
    ['Edge cases', 'A string starting with a closing bracket, an odd length (can return false right away), and strings with only openings.'],
  ],
};
