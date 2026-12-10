import { c, arr, note, flow, table, cap } from '../helpers.mjs';

const MP = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(s, trace) {
  let ans = 0;
  for (let i = 0; i < s.length - 1; i++) {
    const firstValue = MP[s[i]];
    const nextValue = MP[s[i + 1]];
    const sub = firstValue < nextValue;
    if (sub) ans -= firstValue;
    else ans += firstValue;
    trace && trace.push({ i, ch: s[i], nx: s[i + 1], firstValue, nextValue, sub, ans });
  }
  return ans + MP[s[s.length - 1]];
}

// Independent int -> roman (digit table method) used only for testing.
function toRoman(n) {
  const th = ['', 'M', 'MM', 'MMM'];
  const h = ['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM'];
  const t = ['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC'];
  const o = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  return th[Math.floor(n / 1000)] + h[Math.floor(n / 100) % 10] + t[Math.floor(n / 10) % 10] + o[n % 10];
}

export function tests() {
  const ex = [['III', 3], ['LVIII', 58], ['MCMXCIV', 1994]];
  for (const [inp, out] of ex) if (solve(inp) !== out) return `example failed ${inp}`;
  for (let n = 1; n <= 3999; n++) if (solve(toRoman(n)) !== n) return `round-trip failed ${n} (${toRoman(n)})`;
  return true;
}

function dryRun() {
  const s = 'MCMXCIV';
  const tr = [];
  const res = solve(s, tr);
  const lastCh = s[s.length - 1];
  const before = tr[tr.length - 1].ans;
  return `
<p>Input: ${c('s = "' + s + '"')}. Start with ${c('ans = 0')}.</p>
${arr(s, { hl: Object.fromEntries(tr.map((r) => [r.i, r.sub ? 'bad' : 'good'])) })}
${cap('Red = smaller than the next letter, so it is subtracted. Green = added.')}
${table(['i', 's[i]', 'value', 'next', 'next value', 'value &lt; next?', 'action', 'ans'],
  tr.map((r) => [r.i, r.ch, r.firstValue, r.nx, r.nextValue, r.sub ? 'yes' : 'no', r.sub ? `− ${r.firstValue}` : `+ ${r.firstValue}`, r.ans]))}
<p>The loop stops one letter early. The last letter ${c(lastCh)} has no next letter, so it is always added: ${c(`${before} + ${MP[lastCh]}`)} = <b>${res}</b>. ✔ Matches the expected output.</p>`;
}

export default {
  id: 13,
  pattern: ['Hash Map', 'String'],
  explain: `
<p>You get a Roman numeral as a string, like ${c('"MCMXCIV"')}. Convert it to a normal number.</p>
${table(['Symbol', 'I', 'V', 'X', 'L', 'C', 'D', 'M'], [['Value', 1, 5, 10, 50, 100, 500, 1000]], { compact: true })}
<ul>
<li>Normally symbols go from big to small, and you just <b>add</b> them: ${c('"XII"')} = 10 + 1 + 1 = 12.</li>
<li>Six special pairs use <b>subtraction</b>: a smaller symbol before a bigger one. ${c('IV')} = 4, ${c('IX')} = 9, ${c('XL')} = 40, ${c('XC')} = 90, ${c('CD')} = 400, ${c('CM')} = 900.</li>
</ul>
<p>The input is always a valid Roman numeral between 1 and 3999.</p>`,

  intuition: `
<p>You do not need to memorise the six special pairs. One simple rule covers all of them:</p>
${note('key', 'If a symbol is <b>smaller than the symbol right after it</b>, subtract it. Otherwise, add it.')}
${flow(['M (1000) ≥ C → +1000', 'C (100) &lt; M → −100', 'M (1000) ≥ X → +1000', '…'])}
<p>Why does this work? ${c('CM')} means 900. With the rule we do −100 then +1000, which is 900. Same result.</p>
${note('tip', 'The last symbol has no neighbour on its right, so it is always added.')}`,

  approaches: [
    {
      name: 'Compare each symbol with the next one',
      code: '13',
      algorithm: [
        `Put the 7 symbol values in a map.`,
        `Set ${c('ans = 0')}.`,
        `For ${c('i')} from 0 to ${c('length − 2')}: read ${c('firstValue = value of s[i]')} and ${c('nextValue = value of s[i+1]')}.`,
        `&nbsp;&nbsp;If ${c('firstValue < nextValue')}, do ${c('ans -= firstValue')}. Otherwise ${c('ans += firstValue')}.`,
        `Return ${c('ans + value of the last symbol')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over the string. The map always has just 7 entries.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Convert a valid Roman numeral string into an integer.'],
    ['Key observation', 'All subtractive cases (IV, IX, XL, XC, CD, CM) follow one pattern: a smaller symbol right before a bigger one.'],
    ['The approach', 'I walk left to right. For each symbol I look at the next one. If the current one is smaller, I subtract it; otherwise I add it. The last symbol is always added.'],
    ['Quick check', 'IV: I < V so −1, then +5 → 4. VI: V ≥ I so +5, then +1 → 6.'],
    ['Complexity', 'O(n) time, O(1) space (fixed map of 7 entries). n is at most 15.'],
    ['Edge cases', 'A single symbol: the loop does not run, and I return its value. Repeated symbols like III are just added.'],
  ],
};
