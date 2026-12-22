import { c, arr, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code, with Java int wrap-around ----
const jdiv = (a, b) => Math.trunc(a / b);
function isPalindrome(x, trace) {
  if (x < 0) return false;
  const x2 = x;
  let reverse = 0;
  while (x !== 0) {
    const d = x % 10;
    reverse = (d + Math.imul(reverse, 10)) | 0; // int overflow wraps, like Java
    x = jdiv(x, 10);
    trace && trace.push({ d, reverse, x });
  }
  return reverse === x2;
}

const ref = (x) => { const s = String(x); return s === [...s].reverse().join(''); };

export function tests() {
  if (isPalindrome(121) !== true || isPalindrome(-121) !== false || isPalindrome(10) !== false) return 'examples failed';
  const edge = [0, 7, 11, 1000021, 2147483647, 2147447412, 1999999999, 1534236469, 1463847412, 2147483641, 1000000001];
  for (const x of edge) if (isPalindrome(x) !== ref(x)) return `edge mismatch ${x}`;
  for (let k = 0; k < 20000; k++) {
    let x;
    if (k % 4 === 0) { // build a random palindrome
      const h = String(1 + Math.floor(Math.random() * 99999));
      const s = h + [...h].reverse().join('').slice(Math.random() < 0.5 ? 1 : 0);
      x = +s; if (x > 2147483647) continue;
    } else x = Math.floor(Math.random() * 4294967296) - 2147483648;
    if (isPalindrome(x) !== ref(x)) return `mismatch ${x}`;
  }
  return true;
}

function dryRun() {
  const t1 = [];
  isPalindrome(121, t1);
  const t2 = [];
  isPalindrome(10, t2);
  const mk = (tr, x0) => [[c('start'), '—', c('0'), c(String(x0))], ...tr.map((r) => [c(`x % 10`), c(String(r.d)), c(String(r.reverse)), c(String(r.x))])];
  const t3 = [];
  isPalindrome(1534236469, t3);
  return `
<h4>Example 1: ${c('x = 121')}</h4>
${table(['step', 'digit popped', 'reverse = digit + reverse × 10', 'x = x / 10'], mk(t1, 121), { compact: true })}
${arr('121', { hl: { 0: 'good', 2: 'good', 1: 'focus' }, idx: false })}
${cap(`${c('reverse = 121')} equals ${c('x2 = 121')} → <b>true</b>.`)}
<h4>Example 2: ${c('x = -121')}</h4>
<p>${c('x < 0')} → return <b>false</b> right away. The minus sign only appears on the left.</p>
<h4>Example 3: ${c('x = 10')}</h4>
${table(['step', 'digit popped', 'reverse', 'x'], mk(t2, 10), { compact: true })}
${cap(`${c('reverse = 1')} but ${c('x2 = 10')} → <b>false</b>. The trailing 0 becomes a leading 0 and disappears.`)}
<h4>What happens on overflow: ${c('x = 1534236469')}</h4>
${table(['step', 'digit', 'reverse (Java int)', 'x'], mk(t3, 1534236469).slice(-3), { compact: true })}
${cap(`The true reverse 9646324351 does not fit in an int, so Java wraps it to ${c(String(t3.at(-1).reverse))}. It is not equal to x, so the answer is still <b>false</b>, which is correct.`)}
<p><b>Output:</b> ${c('true')}, ${c('false')}, ${c('false')}. ✔ All match.</p>`;
}

export default {
  id: 9,
  pattern: ['Math', 'Reverse Digits'],
  explain: `
<p>Return ${c('true')} if the integer ${c('x')} reads the same forwards and backwards.</p>
<ul>
<li>Negative numbers are never palindromes: ${c('-121')} backwards is ${c('121-')}.</li>
<li>Numbers ending in 0 (except 0 itself) are never palindromes: ${c('10')} backwards is ${c('01')}.</li>
</ul>
${note('info', `Follow-up: do it without turning the number into a string. That means using ${c('% 10')} and ${c('/ 10')}.`)}`,

  intuition: `
<p>Build the reversed number digit by digit, then compare it to the original.</p>
${flow([`${c('x % 10')} = last digit`, `${c('reverse = reverse × 10 + digit')}`, `${c('x = x / 10')} drops it`, 'repeat until x = 0', 'reverse == original ?'])}
<p>${c('% 10')} peels off the last digit. Multiplying ${c('reverse')} by 10 shifts its digits left to make room. Since ${c('x')} gets destroyed, save a copy first (${c('x2')}).</p>`,

  approaches: [
    {
      name: 'Reverse the whole number and compare',
      code: '9',
      algorithm: [
        `If ${c('x < 0')}, return ${c('false')}.`,
        `Save ${c('x2 = x')}. Set ${c('reverse = 0')}.`,
        `While ${c('x != 0')}: ${c('reverse = (x % 10) + reverse * 10')}, then ${c('x = x / 10')}.`,
        `Return ${c('reverse == x2')}.`,
      ],
      complexity: { time: 'O(log₁₀ x)', space: 'O(1)', why: 'One loop step per digit. An int has at most 10 digits.' },
      notes: note('warn', `<b>Can ${c('reverse')} overflow?</b> Yes. For a 10-digit input like ${c('1534236469')}, the true reverse is bigger than ${c('Integer.MAX_VALUE')}, and Java silently wraps it around. Your code is <b>still correct</b>, for two reasons:
<ul>
<li>A palindrome’s reverse is itself, so it never overflows. Every <b>true</b> answer is computed exactly.</li>
<li>For a non-palindrome that overflows, the wrapped value differs from the true reverse by a multiple of 2<sup>32</sup>. A brute-force check over every 10-digit int found <b>no</b> case where that wrapped value equals ${c('x')}. So you never get a false ${c('true')}.</li>
</ul>
The usual interview answer avoids the question: reverse only <b>half</b> the digits, ${c('while (x > rev) { rev = rev*10 + x%10; x /= 10; }')}, then check ${c('x == rev || x == rev/10')}. Reject ${c('x % 10 == 0 && x != 0')} first. You could also store ${c('reverse')} in a ${c('long')}.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return true if an integer reads the same both ways, without converting it to a string.'],
    ['Quick rejects', 'Negative numbers are never palindromes because of the minus sign.'],
    ['Approach', 'Pop digits with x % 10 and x / 10 and build the reversed number. Compare it with a saved copy of the original.'],
    ['Overflow', 'For 10-digit inputs the reverse can exceed int range. A palindrome never overflows, and a wrapped value never matches the original, so it still works. A long or the half-reverse trick makes it obviously safe.'],
    ['Better version', 'Reverse only half: loop while x > rev, then compare x == rev or x == rev / 10 for odd lengths. Reject numbers ending in 0 first.'],
    ['Complexity', 'O(number of digits) = O(log x) time, O(1) space.'],
  ],
};
