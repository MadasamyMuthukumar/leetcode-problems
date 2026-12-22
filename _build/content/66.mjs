import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function plusOne(digits, trace) {
  for (let i = digits.length - 1; i >= 0; i--) {
    if (digits[i] + 1 !== 10) {
      digits[i] = digits[i] + 1;
      trace && trace.push({ i, act: 'inc', state: [...digits] });
      return digits;
    }
    digits[i] = 0;
    trace && trace.push({ i, act: 'zero', state: [...digits] });
  }
  const newDigits = new Array(digits.length + 1).fill(0);
  newDigits[0] = 1;
  trace && trace.push({ i: -1, act: 'grow', state: [...newDigits] });
  return newDigits;
}

const ref = (d) => [...(BigInt(d.join('')) + 1n).toString()].map(Number);

export function tests() {
  const ex = [[[1, 2, 3], [1, 2, 4]], [[4, 3, 2, 1], [4, 3, 2, 2]], [[9], [1, 0]], [[9, 9, 9, 9], [1, 0, 0, 0, 0]]];
  for (const [a, w] of ex) if (JSON.stringify(plusOne([...a])) !== JSON.stringify(w)) return `example ${A(a)} failed`;
  for (let k = 0; k < 5000; k++) {
    const n = 1 + Math.floor(Math.random() * 12);
    const d = Array.from({ length: n }, (_, i) => (Math.random() < 0.5 ? 9 : Math.floor(Math.random() * 10)));
    if (d[0] === 0 && n > 1) d[0] = 1;
    if (JSON.stringify(plusOne([...d])) !== JSON.stringify(ref(d))) return `mismatch ${A(d)}`;
  }
  return true;
}

function dryRun() {
  const block = (start) => {
    const tr = [];
    plusOne([...start], tr);
    const rows = tr.map((r) => {
      if (r.act === 'grow') return ['after loop', 'every digit was 9', `new array of length ${r.state.length}, set ${c('[0] = 1')}`, arr(r.state, { hl: { 0: 'good' }, idx: false })];
      const hl = { [r.i]: r.act === 'inc' ? 'good' : 'warn' };
      return [c(`i = ${r.i}`), `${start[r.i]} + 1 = ${start[r.i] + 1}`, r.act === 'inc' ? `≠ 10 → store ${start[r.i] + 1}, <b>return</b>` : '= 10 → write 0, carry to the left', arr(r.state, { hl, idx: false })];
    });
    return table(['step', 'check', 'action', 'digits'], rows, { compact: true });
  };
  return `
<h4>Example 1: ${c('[1,2,3]')}</h4>
${block([1, 2, 3])}
${cap('No carry: only the last digit changes. The loop stops after one step.')}
<h4>A carry in the middle: ${c('[1,2,9,9]')}</h4>
${block([1, 2, 9, 9])}
${cap('Each 9 becomes 0 and the carry moves left until it meets a digit that isn’t 9.')}
<h4>Example 3: ${c('[9,9,9,9]')}</h4>
${block([9, 9, 9, 9])}
${cap(`All digits became 0 and the loop finished, so the number grows by one digit: ${c('10000')}.`)}
<p><b>Output:</b> ${c('[1,2,4]')}, ${c('[1,3,0,0]')}, ${c('[1,0,0,0,0]')}. ✔</p>`;
}

export default {
  id: 66,
  pattern: ['Array', 'Carry Propagation'],
  explain: `
<p>A big number is stored as an array of digits, most significant first: ${c('[1,2,3]')} means 123. Add 1 and return the new digit array.</p>
<ul>
<li>The array can have up to 100 digits, so you can’t convert it to an ${c('int')} or ${c('long')}.</li>
<li>There are no leading zeros.</li>
</ul>`,

  intuition: `
<p>Do it like on paper, from the right.</p>
<ul>
<li>If the last digit is less than 9, add 1 and you are done.</li>
<li>If it is 9, it becomes 0 and the 1 carries to the next digit on the left. Repeat.</li>
<li>If every digit was 9 (like 999), all become 0 and you need a new leading 1: ${c('1000')}.</li>
</ul>
${flow(['look at digits[i] from the right', '< 9 ? add 1, return', '= 9 ? set 0, move left', 'ran out? new array [1,0,…,0]'])}
${note('key', `For the all-9s case, the new array is all zeros except the first digit. Java fills a new ${c('int[]')} with 0, so you only set ${c('newDigits[0] = 1')}.`)}`,

  approaches: [
    {
      name: 'Carry from the right, grow only when all digits are 9',
      code: '66',
      algorithm: [
        `For ${c('i')} from the last index down to 0:`,
        `&nbsp;&nbsp;If ${c('digits[i] + 1 != 10')} (the digit isn’t 9): add 1 to it and return ${c('digits')}.`,
        `&nbsp;&nbsp;Otherwise set ${c('digits[i] = 0')} and keep going (the carry moves left).`,
        `If the loop finishes, every digit was 9. Make ${c('newDigits')} of length ${c('n + 1')}, set ${c('newDigits[0] = 1')}, return it.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1) usually, O(n) when all 9s', why: 'At worst we visit every digit once. A new array is only made for inputs like 999…9.' },
      notes: note('info', `${c('digits[i] + 1 != 10')} is the same as ${c('digits[i] < 9')}. Your code changes the input array in place and returns it, which LeetCode allows.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Digits of a big number, most significant first. Add one and return the digits.'],
    ['Why not convert', 'Up to 100 digits, way beyond a long. So work on the digits directly.'],
    ['Approach', 'Walk from the last digit. If it is under 9, increment and return. If it is 9, set it to 0 and carry to the left.'],
    ['All nines', 'If the loop ends, every digit was 9. Return a new array of length n + 1 with a 1 at the front; the rest are already 0.'],
    ['Complexity', 'O(n) time in the worst case, usually O(1) since we stop at the first non-9. Extra O(n) space only for the all-9s case.'],
  ],
};
