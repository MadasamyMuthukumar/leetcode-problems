import { c, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
const MAP = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];
function letterCombinations(digits, trace) {
  const result = [];
  if (digits.length === 0) return result;
  const cur = [];
  (function backtrack(index) {
    if (index === digits.length) {
      result.push(cur.join(''));
      trace && trace.push({ kind: 'add', index, cur: cur.join('') });
      return;
    }
    const letters = MAP[digits.charCodeAt(index) - 48];
    for (let i = 0; i < letters.length; i++) {
      cur.push(letters[i]);
      trace && trace.push({ kind: 'choose', index, ch: letters[i], cur: cur.join('') });
      backtrack(index + 1);
      cur.pop();
      trace && trace.push({ kind: 'undo', index, ch: letters[i], cur: cur.join('') });
    }
  })(0);
  return result;
}

// Independent reference: iterative cartesian product
function ref(digits) {
  if (!digits) return [];
  let out = [''];
  for (const d of digits) out = out.flatMap((p) => [...MAP[+d]].map((ch) => p + ch));
  return out;
}

export function tests() {
  const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
  if (!same(letterCombinations('23'), ['ad', 'ae', 'af', 'bd', 'be', 'bf', 'cd', 'ce', 'cf'])) return 'example 1';
  if (!same(letterCombinations('2'), ['a', 'b', 'c'])) return 'example 2';
  if (letterCombinations('').length !== 0) return 'empty input';
  for (let t = 0; t < 400; t++) {
    const len = 1 + Math.floor(Math.random() * 4);
    let d = '';
    for (let i = 0; i < len; i++) d += 2 + Math.floor(Math.random() * 8);
    const a = letterCombinations(d), b = ref(d);
    if (!same(a, b) || new Set(a).size !== a.length) return `mismatch on ${d}`;
  }
  return true;
}

function dryRun() {
  const tr = [];
  const res = letterCombinations('23', tr);
  const rows = tr.map((s) => {
    const indent = '&nbsp;&nbsp;'.repeat(s.index * 2);
    if (s.kind === 'choose') return [`${indent}choose`, `digit ${c('23'[s.index])} → ${c(s.ch)}`, c(s.cur || '""'), `go to index ${s.index + 1}`];
    if (s.kind === 'add') return [`${indent}<b>save</b>`, `index ${s.index} = length`, `<b>${c(s.cur)}</b>`, 'add to result, return'];
    return [`${indent}undo`, `remove ${c(s.ch)}`, c(s.cur || '""'), 'try next letter'];
  });
  return `
<p>Input ${c('digits = "23"')}. Digit ${c('2')} → ${c('"abc"')}, digit ${c('3')} → ${c('"def"')}. Deeper rows are indented.</p>
${table(['step', 'what', 'current after', 'next'], rows.slice(0, 13), { compact: true })}
${cap(`First 13 steps shown: the whole ${c('a')} branch, then the move to ${c('b')}. The ${c('b')} and ${c('c')} branches repeat the same pattern.`)}
<h4>The full decision tree</h4>
${flow([`"" `, `a → ad, ae, af`, `b → bd, be, bf`, `c → cd, ce, cf`])}
<p><b>Output:</b> ${c(JSON.stringify(res))}. ✔ 3 × 3 = 9 combinations, same as the expected answer.</p>`;
}

export default {
  id: 17,
  pattern: ['Backtracking', 'Cartesian product'],
  explain: `
<p>Each digit 2–9 stands for a few letters, like on an old phone keypad. Pick <b>one letter for every digit</b>, in order, and return every word you can make.</p>
<ul>
<li>${c('"23"')} → first letter from ${c('abc')}, second from ${c('def')} → 9 words.</li>
<li>The order of the output does not matter.</li>
</ul>
${note('info', `The answer size is the product of the letter counts. With 4 digits that are all 7 or 9 (4 letters each), it is 4⁴ = 256 strings.`)}`,

  intuition: `
<p>We don't know the number of digits in advance, so we can't write a fixed number of nested loops. Recursion acts as "one loop per digit":</p>
${table(['level', 'digit', 'loop over'], [['0', c('2'), c('a, b, c')], ['1', c('3'), c('d, e, f')], ['2', '—', 'save the word']], { compact: true })}
${flow(['choose a letter for this digit', 'recurse to the next digit', 'undo the letter', 'try the next letter'])}
${note('key', `One shared ${c('StringBuilder')}: append before going deeper and delete after coming back. That's the backtracking pattern: choose → explore → undo.`)}`,

  approaches: [
    {
      name: 'Backtracking with one StringBuilder',
      code: '17',
      algorithm: [
        `Store the keypad as an array ${c('map')}, where ${c('map[d]')} holds the letters of digit ${c('d')}.`,
        `If ${c('digits')} is empty, return an empty list.`,
        `${c('backtrack(index)')}: if ${c('index == digits.length()')}, add ${c('current.toString()')} to the result and return.`,
        `Otherwise take ${c("letters = map[digits.charAt(index) - '0']")}.`,
        `For each letter: append it, call ${c('backtrack(index + 1)')}, then delete the last character.`,
      ],
      complexity: { time: 'O(4ⁿ · n)', space: 'O(n) extra (recursion + builder)', why: 'Each digit has at most 4 letters, so there are at most 4ⁿ words, and building each string costs O(n). Apart from the output, we only use the recursion depth n and the builder.' },
      notes: note('info', `Your empty check ${c('digits.length() == 0')} is from the older version of the problem. Today the constraints say ${c('1 <= digits.length')}, so it never fires, but it's a good safety check to keep.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'For each digit pick one of its letters, and return all the strings that can be formed.'],
    ['Why recursion', 'The number of digits varies, so we need a variable number of nested loops. Each recursion level is the loop for one digit.'],
    ['Backtracking', 'Append a letter, recurse to the next index, then remove the letter so the builder is clean for the next choice.'],
    ['Base case', 'When index equals the length, every digit has a letter, so save the string.'],
    ['Complexity', 'O(4^n · n) time because there can be 4^n results of length n; O(n) extra space for the recursion.'],
    ['Edge case', 'Empty input returns an empty list, not a list with an empty string.'],
    ['Alternative', 'A BFS-style approach: start with [""], and for each digit extend every partial string with every letter.'],
  ],
};
