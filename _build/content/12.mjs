import { c, note, flow, table, cap } from '../helpers.mjs';

const VALUES = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
const SYMBOLS = ['M', 'CM', 'D', 'CD', 'C', 'XC', 'L', 'XL', 'X', 'IX', 'V', 'IV', 'I'];

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(num, trace) {
  let res = '';
  for (let i = 0; i < VALUES.length; i++) {
    while (num >= VALUES[i]) {
      const before = num;
      num -= VALUES[i];
      res += SYMBOLS[i];
      trace && trace.push({ v: VALUES[i], sym: SYMBOLS[i], before, num, res });
    }
  }
  return res;
}

// Independent roman -> int parser used only for testing (scans right to left).
function fromRoman(s) {
  const m = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0, prev = 0;
  for (let i = s.length - 1; i >= 0; i--) {
    const v = m[s[i]];
    total += v < prev ? -v : v;
    prev = Math.max(prev, v);
  }
  return total;
}
// Independent digit-table converter for exact string comparison.
function toRomanTable(n) {
  const th = ['', 'M', 'MM', 'MMM'];
  const h = ['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM'];
  const t = ['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC'];
  const o = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  return th[Math.floor(n / 1000)] + h[Math.floor(n / 100) % 10] + t[Math.floor(n / 10) % 10] + o[n % 10];
}

export function tests() {
  const ex = [[3749, 'MMMDCCXLIX'], [58, 'LVIII'], [1994, 'MCMXCIV']];
  for (const [inp, out] of ex) if (solve(inp) !== out) return `example failed ${inp}`;
  for (let n = 1; n <= 3999; n++) {
    const r = solve(n);
    if (r !== toRomanTable(n) || fromRoman(r) !== n) return `round-trip failed ${n} → ${r}`;
  }
  return true;
}

function dryRun() {
  const num = 3749;
  const tr = [];
  const res = solve(num, tr);
  return `
<p>Input: ${c('num = ' + num)}. Start with ${c('res = ""')}. We walk the value list from biggest to smallest.</p>
${table(['value', 'symbol', 'num before', 'num ≥ value?', 'num after', 'res'],
  tr.map((r) => [r.v, c(r.sym), r.before, 'yes → take it', r.num, c('"' + r.res + '"')]))}
${note('info', `Values that are never taken are skipped: ${VALUES.filter((v) => !tr.some((r) => r.v === v)).join(', ')}. When we reach them, ${c('num')} is already smaller.`)}
<p>${c('num')} becomes 0, so nothing else is added. <b>Output: ${c('"' + res + '"')}</b>. ✔ Matches the expected output.</p>`;
}

export default {
  id: 12,
  pattern: ['Greedy', 'String'],
  explain: `
<p>You get a normal number between 1 and 3999. Write it as a Roman numeral.</p>
${table(['Symbol', 'I', 'V', 'X', 'L', 'C', 'D', 'M'], [['Value', 1, 5, 10, 50, 100, 500, 1000]], { compact: true })}
<ul>
<li>Use the <b>biggest</b> symbols first, from left to right.</li>
<li>${c('I, X, C, M')} can repeat up to 3 times. ${c('V, L, D')} never repeat.</li>
<li>4 and 9 use a subtractive pair: ${c('IV')}=4, ${c('IX')}=9, ${c('XL')}=40, ${c('XC')}=90, ${c('CD')}=400, ${c('CM')}=900.</li>
</ul>
${note('info', `Example: ${c('58')} = 50 + 5 + 3 = ${c('L')} + ${c('V')} + ${c('III')} = ${c('"LVIII"')}.`)}`,

  intuition: `
<p>This is like giving change with coins. To pay an amount with the fewest coins, you always use the <b>biggest coin that still fits</b>.</p>
<p>The trick is to treat the 6 subtractive pairs as <b>extra coins</b>. Then we have 13 "coins":</p>
${table(['value', ...VALUES], [['symbol', ...SYMBOLS.map((s) => c(s))]], { compact: true })}
${cap('Sorted from biggest to smallest. Including 900, 400, 90, 40, 9 and 4 means we never need to handle the special cases separately.')}
${flow(['Take the biggest value ≤ num', 'Append its symbol', 'Subtract it from num', 'Repeat until num = 0'])}
${note('key', `Why include ${c('CM')} etc.? Without it, 900 would become ${c('DCCCC')}, which is not valid. With ${c('CM')} as a coin, the greedy picks it first.`)}`,

  approaches: [
    {
      name: 'Greedy with 13 value–symbol pairs',
      code: '12',
      algorithm: [
        `Make two parallel arrays: ${c('values = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1]')} and the matching ${c('symbols')}.`,
        `Set ${c('res = ""')}.`,
        `For each index ${c('i')} from biggest to smallest:`,
        `&nbsp;&nbsp;While ${c('num >= values[i]')}: subtract ${c('values[i]')} from ${c('num')} and append ${c('symbols[i]')} to ${c('res')}.`,
        `Return ${c('res')}.`,
      ],
      complexity: { time: 'O(1)', space: 'O(1)', why: 'The table has 13 entries and the answer is at most 15 characters (3888 = MMMDCCCLXXXVIII). The work does not grow with the input.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Convert an integer from 1 to 3999 into its Roman numeral.'],
    ['Key observation', 'It works like making change with coins. Always take the biggest symbol that fits.'],
    ['Handle the special cases', 'I add the six subtractive forms (CM, CD, XC, XL, IX, IV) to the list as their own values. Then the same greedy rule produces them automatically.'],
    ['The approach', 'Loop over 13 values from big to small. While num is at least the value, append the symbol and subtract.'],
    ['Why greedy is correct here', 'Each decimal place is handled independently, and the list has exactly the symbols needed for every digit 1–9 in each place.'],
    ['Complexity', 'O(1) time and space, because the input is capped at 3999 and the list has fixed size.'],
    ['Small improvement', 'In Java, a StringBuilder is better than res += in a loop, but with at most 15 characters it does not matter here.'],
  ],
};
