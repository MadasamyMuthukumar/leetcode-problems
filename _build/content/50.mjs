import { c, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (iterative fast power) ----
function myPow(x, n, trace) {
  let power = n; // Java: long, so -(-2^31) fits
  let result = 1;
  if (power < 0) power = -power;
  while (power > 0) {
    const odd = power % 2 === 1;
    if (odd) result *= x;
    trace && trace.push({ power, bits: power.toString(2), odd, result, x });
    x *= x;
    power = Math.floor(power / 2);
  }
  return n < 0 ? 1 / result : result;
}

const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));

export function tests() {
  if (myPow(2, 10) !== 1024) return 'example 1 failed';
  if (!close(myPow(2.1, 3), 9.261)) return 'example 2 failed';
  if (myPow(2, -2) !== 0.25) return 'example 3 failed';
  if (myPow(1, -2147483648) !== 1 || myPow(-1, -2147483648) !== 1 || myPow(-1, 2147483647) !== -1) return 'MIN_VALUE / ±1 edge failed';
  if (myPow(2, -2147483648) !== 0) return '2^MIN_VALUE should underflow to 0';
  for (let k = 0; k < 5000; k++) {
    const x = Math.round((Math.random() * 6 - 3) * 1000) / 1000;
    const n = Math.floor(Math.random() * 41) - 20;
    if (x === 0 && n <= 0) continue;
    if (!close(myPow(x, n), Math.pow(x, n))) return `mismatch x=${x} n=${n}`;
  }
  return true;
}

function dryRun() {
  const tr = [];
  const out = myPow(3, 13, tr);
  const rows = tr.map((r) => [c(String(r.power)), c(r.bits), r.odd ? `<b>odd → result × ${r.x}</b>` : 'even → skip', c(String(r.result)), c(`${r.x} → ${r.x * r.x}`)]);
  const tr2 = [];
  myPow(2, -2, tr2);
  const rows2 = tr2.map((r) => [c(String(r.power)), r.odd ? `odd → result × ${r.x}` : 'even → skip', c(String(r.result)), c(`${r.x} → ${r.x * r.x}`)]);
  return `
<p>The examples have small powers, so take ${c('x = 3')}, ${c('n = 13')}. 13 in binary is ${c('1101')} = 8 + 4 + 1, so 3<sup>13</sup> = 3<sup>8</sup> · 3<sup>4</sup> · 3<sup>1</sup>.</p>
${table(['power', 'binary', 'lowest bit', 'result after', 'x squared'], rows)}
${cap(`Each step squares ${c('x')} (3 → 3² → 3⁴ → 3⁸) and multiplies it into ${c('result')} only when the current lowest bit is 1. 4 steps instead of 13 multiplications.`)}
<p>Result: <b>${out}</b> = 3<sup>13</sup>. ✔</p>
<h4>Example 3: ${c('x = 2')}, ${c('n = -2')}</h4>
${table(['power', 'lowest bit', 'result', 'x squared'], rows2, { compact: true })}
${cap(`The loop computes 2² = 4. Since ${c('n < 0')}, return ${c('1 / 4 = 0.25')}. ✔`)}`;
}

export default {
  id: 50,
  pattern: ['Fast Exponentiation', 'Binary Exponentiation'],
  explain: `
<p>Compute ${c('x')} to the power ${c('n')}.</p>
<ul>
<li>${c('x')} is a double between −100 and 100.</li>
<li>${c('n')} can be any int, including negative ones and ${c('-2³¹')}.</li>
<li>${c('x⁻ⁿ = 1 / xⁿ')}.</li>
</ul>
${note('warn', `Multiplying ${c('x')} by itself ${c('n')} times is O(n). With ${c('n')} around 2 billion that times out.`)}`,

  intuition: `
<p>Write ${c('n')} in binary. Every power can be built from ${c('x¹, x², x⁴, x⁸, …')}, and each one is the square of the previous one.</p>
${table(['n', 'binary', 'xⁿ ='], [['13', '1101', 'x⁸ · x⁴ · x¹'], ['10', '1010', 'x⁸ · x²'], ['6', '110', 'x⁴ · x²']], { compact: true })}
${flow(['lowest bit of power is 1 ?', 'yes → result *= x', 'x = x * x', 'power /= 2', 'until power = 0'])}
<p>The power halves every step, so it takes about 31 steps at most.</p>
${note('key', `For negative ${c('n')}, compute ${c('x^|n|')} and return its reciprocal. Watch out: ${c('-(-2147483648)')} doesn’t fit in an ${c('int')}. That’s why the power goes in a ${c('long')} first.`)}`,

  approaches: [
    {
      name: 'Iterative binary exponentiation',
      code: '50',
      algorithm: [
        `Copy ${c('n')} into ${c('long power')} so negating ${c('Integer.MIN_VALUE')} is safe. ${c('result = 1')}.`,
        `If ${c('power < 0')}, make it positive.`,
        `While ${c('power > 0')}:`,
        `&nbsp;&nbsp;If ${c('power % 2 == 1')}, multiply ${c('result')} by ${c('x')}.`,
        `&nbsp;&nbsp;Square ${c('x')} and halve ${c('power')}.`,
        `Return ${c('1 / result')} if ${c('n')} was negative, otherwise ${c('result')}.`,
      ],
      complexity: { time: 'O(log |n|)', space: 'O(1)', why: 'The power is halved every iteration: at most about 32 iterations.' },
      notes: note('tip', `Using ${c('long power')} is exactly the right move. With ${c('int')}, ${c('n = -2147483648')} would stay negative after ${c('-n')}, and the loop would never run. The original ${c('n')} is kept for the final sign check. A recursive version works too: ${c('half = pow(x, n/2)')}, then ${c('half*half')} or ${c('half*half*x')}.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Implement x to the power n for a double x and any int n, including negatives.'],
    ['Naive', 'Multiplying n times is O(n) and times out for n near 2^31.'],
    ['Idea', 'Squaring: x², x⁴, x⁸… Using the binary digits of n, multiply in only the powers whose bit is 1.'],
    ['Loop', 'While power > 0: if the low bit is 1, result *= x. Then x *= x and power /= 2.'],
    ['Negative n', 'Work with |n| and return 1 / result. Store |n| in a long, because −Integer.MIN_VALUE overflows an int.'],
    ['Complexity', 'O(log |n|) time, O(1) space.'],
  ],
};
