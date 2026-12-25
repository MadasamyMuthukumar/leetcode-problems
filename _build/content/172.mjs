import { c, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function trailingZeroes(n, trace) {
  let count = 0;
  while (n !== 0) {
    n = Math.trunc(n / 5);
    count += n;
    trace && trace.push({ n, count });
  }
  return count;
}

// Independent reference: count factors of 5 in every number 1..n
function ref(n) {
  let z = 0;
  for (let i = 1; i <= n; i++) for (let x = i; x % 5 === 0; x /= 5) z++;
  return z;
}
// Direct check on small n with BigInt factorials
function bigZeros(n) {
  let f = 1n;
  for (let i = 2n; i <= BigInt(n); i++) f *= i;
  const s = f.toString();
  return s.length - s.replace(/0+$/, '').length;
}

export function tests() {
  if (trailingZeroes(3) !== 0 || trailingZeroes(5) !== 1 || trailingZeroes(0) !== 0) return 'examples';
  for (let n = 0; n <= 2000; n++) if (trailingZeroes(n) !== ref(n)) return `mismatch n=${n}`;
  for (let n = 0; n <= 120; n++) if (trailingZeroes(n) !== bigZeros(n)) return `BigInt mismatch n=${n}`;
  if (trailingZeroes(10000) !== ref(10000)) return 'n=10000';
  return true;
}

function dryRun() {
  const n = 100;
  const tr = [];
  const res = trailingZeroes(n, tr);
  const rows = tr.map((s, i) => [String(i + 1), c(`n = ${i === 0 ? n : tr[i - 1].n} / 5 = ${s.n}`), `+${s.n}`, `<b>${s.count}</b>`, [
    `numbers ≤ ${n} divisible by 5 (each gives one 5)`,
    `numbers ≤ ${n} divisible by 25 (each gives a 2nd 5)`,
    `numbers ≤ ${n} divisible by 125: none`,
  ][i] || '']);
  const small = [5, 10, 25, 26].map((k) => [c(`${k}!`), c(bigZerosStr(k)), String(trailingZeroes(k))]);
  return `
<p>Trace for ${c('n = 100')}.</p>
${table(['loop', 'n = n / 5', 'count +=', 'count', 'what it counts'], rows)}
${cap(`20 multiples of 5 (5, 10, …, 100) and 4 multiples of 25 (25, 50, 75, 100), which each hold an extra 5. Total 24.`)}
<h4>Small checks</h4>
${table(['n!', 'value', 'trailing zeros'], small, { compact: true })}
${cap(`Going from 24! to 25! adds two zeros at once, because 25 = 5 × 5.`)}
<p><b>Output for n = 100:</b> ${c(String(res))}. Examples: ${c('n=3 → 0')}, ${c('n=5 → 1')}, ${c('n=0 → 0')}. ✔</p>`;
}
function bigZerosStr(n) {
  let f = 1n;
  for (let i = 2n; i <= BigInt(n); i++) f *= i;
  const s = f.toString();
  return s.length > 18 ? s.slice(0, 6) + '…' + s.slice(-10) : s;
}

export default {
  id: 172,
  pattern: ['Math', 'Counting factors'],
  explain: `
<p>Return how many zeros are at the <b>end</b> of ${c('n!')} (n factorial).</p>
<ul>
<li>${c('5! = 120')} has 1 trailing zero. ${c('3! = 6')} has none.</li>
<li>${c('n')} goes up to 10<sup>4</sup>, so ${c('n!')} is far too big to compute directly.</li>
</ul>
${note('info', `Follow-up: do it in O(log n) time.`)}`,

  intuition: `
<p>Each trailing zero comes from a factor of ${c('10 = 2 × 5')}. A factorial has far more 2s than 5s, so the answer is just <b>how many 5s</b> are in ${c('1 × 2 × … × n')}.</p>
${table(['numbers', 'give how many 5s', 'how many there are'], [
  ['multiples of 5', 'at least 1', c('n / 5')],
  ['multiples of 25', '1 more', c('n / 25')],
  ['multiples of 125', '1 more', c('n / 125')],
], { compact: true })}
${flow(['n / 5', '+ n / 25', '+ n / 125', '+ … until 0'])}
${note('key', `Dividing ${c('n')} by 5 again and again gives ${c('n/5')}, then ${c('n/25')}, then ${c('n/125')}, … Adding them up counts every 5. That's exactly what the loop does.`)}`,

  approaches: [
    {
      name: 'Count factors of 5 (repeated division)',
      code: '172',
      algorithm: [
        `Set ${c('count = 0')}.`,
        `While ${c('n != 0')}: set ${c('n = n / 5')} (integer division), then add the new ${c('n')} to ${c('count')}.`,
        `Return ${c('count')}.`,
      ],
      complexity: { time: 'O(log₅ n)', space: 'O(1)', why: 'Each loop divides n by 5, so for n = 10⁴ it runs only 6 times. This meets the follow-up.' },
      notes: note('tip', `Why not compute ${c('n!')}? It overflows ${c('long')} at ${c('21!')}. Even with ${c('BigInteger')}, 10000! has about 35,660 digits.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Count the zeros at the end of n factorial.'],
    ['Key idea', 'A trailing zero needs a 10 = 2 × 5. There are always more 2s than 5s, so I count 5s.'],
    ['Counting 5s', 'n/5 numbers give one 5, n/25 give an extra one, n/125 another, and so on.'],
    ['Implementation', 'Divide n by 5 in a loop, adding each quotient to the count until n reaches 0.'],
    ['Complexity', 'O(log n) time, O(1) space, which answers the follow-up.'],
    ['Edge case', 'n = 0: the loop never runs and 0! = 1 has no trailing zeros, so 0 is correct.'],
  ],
};
