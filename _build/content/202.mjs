import { c, note, flow, table, cap } from '../helpers.mjs';

function getNextNumber(n) {
  let result = 0;
  while (n !== 0) {
    const lastDigit = n % 10;
    result += lastDigit * lastDigit;
    n = Math.trunc(n / 10);
  }
  return result;
}

// ---- Port of 202a: HashSet of seen numbers ----
function solveA(n, trace) {
  const s = new Set();
  while (n !== 1) {
    if (s.has(n)) {
      trace && trace.push({ n, repeat: true });
      return false;
    }
    s.add(n);
    const next = getNextNumber(n);
    trace && trace.push({ n, next });
    n = next;
  }
  trace && trace.push({ n, done: true });
  return true;
}

// ---- Port of 202b: Floyd's slow / fast pointers ----
function solveB(n, trace) {
  let slow = n, fast = n;
  while (true) {
    slow = getNextNumber(slow);
    fast = getNextNumber(getNextNumber(fast));
    trace && trace.push({ slow, fast });
    if (fast === 1) return true;
    if (slow === fast) return false;
  }
}

// Independent check: known fact — every unhappy number eventually enters the cycle containing 4.
function brute(n) {
  for (let k = 0; k < 1000; k++) {
    if (n === 1) return true;
    if (n === 4) return false;
    n = String(n).split('').reduce((a, d) => a + d * d, 0);
  }
  return null;
}

export function tests() {
  if (solveA(19) !== true || solveB(19) !== true) return 'example 19 failed';
  if (solveA(2) !== false || solveB(2) !== false) return 'example 2 failed';
  if (solveA(1) !== true || solveB(1) !== true) return 'n = 1 failed';
  if (solveA(2147483647) !== brute(2147483647) || solveB(2147483647) !== brute(2147483647)) return 'max int failed';
  for (let k = 0; k < 4000; k++) {
    const n = 1 + Math.floor(Math.random() * (k < 2000 ? 1000 : 2147483647));
    const want = brute(n);
    if (solveA(n) !== want) return `202a failed n=${n}`;
    if (solveB(n) !== want) return `202b failed n=${n}`;
  }
  return true;
}

const sq = (n) => String(n).split('').map((d) => `${d}²`).join(' + ');

function dryRun() {
  const a = [];
  solveA(19, a);
  const rowsA = a.map((r) => (r.done ? [r.n, '—', '<b>n is 1 → return true</b>'] : [r.n, `${sq(r.n)} = ${r.next}`, `add ${r.n} to set`]));

  const b = [];
  const outB2 = solveA(2, b);
  const chain = b.map((r) => r.n);
  const rowsB = b.map((r) => (r.repeat ? [r.n, '—', `<b>${r.n} is already in the set → return false</b>`] : [r.n, `${sq(r.n)} = ${r.next}`, `add ${r.n}`]));

  const f = [];
  const outF = solveB(2, f);
  const rowsF = f.map((r, i) => [i + 1, r.slow, r.fast, r.fast === 1 ? '<b>fast is 1 → true</b>' : r.slow === r.fast ? '<b>slow == fast → false</b>' : 'keep going']);

  return `
<h4>Approach 1 on ${c('n = 19')} (Example 1)</h4>
${table(['n', 'sum of squared digits', 'action'], rowsA)}
<p>We reach 1. Output: <b>${c('true')}</b>. ✔</p>
<h4>Approach 1 on ${c('n = 2')} (Example 2)</h4>
${table(['n', 'sum of squared digits', 'action'], rowsB, { compact: true })}
${cap(`Chain: ${chain.join(' → ')}. The number ${chain[chain.length - 1]} came back, so we are in a loop that never hits 1.`)}
<p>Output: <b>${c(String(outB2))}</b>. ✔</p>
<h4>Approach 2 on ${c('n = 2')}</h4>
<p>${c('slow')} takes one step, ${c('fast')} takes two steps per round. Both start at 2.</p>
${table(['round', 'slow', 'fast', 'check'], rowsF, { compact: true })}
<p>They meet inside the loop, and that loop does not contain 1. Output: <b>${c(String(outF))}</b>. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 202,
  pattern: ['Hash Set', 'Fast & Slow Pointers', 'Math'],
  explain: `
<p>Start with a positive number ${c('n')}. Replace it with the <b>sum of the squares of its digits</b>. Keep doing this.</p>
<ul>
<li>If you eventually reach ${c('1')}, the number is <b>happy</b> → return ${c('true')}.</li>
<li>If you get stuck in a loop that never reaches ${c('1')} → return ${c('false')}.</li>
</ul>
${note('info', `${c('19')} → 1² + 9² = 82 → 8² + 2² = 68 → 6² + 8² = 100 → 1² + 0² + 0² = 1. Happy!`)}`,

  intuition: `
<p>The numbers form a chain where each number points to exactly one next number. This is just like a linked list. The chain either reaches ${c('1')} (and stays there, since 1² = 1), or it enters a <b>cycle</b>.</p>
${flow(['n', 'sum of digit squares', 'next n', '… 1? or a repeat?'])}
<p>Why can't the chain grow forever? A number with d digits has a digit-square sum of at most 81·d. For big numbers this is much smaller than the number itself, so the values quickly drop below a few hundred and stay there. A finite set of values means a repeat must happen.</p>
<p>So we just need <b>cycle detection</b>:</p>
<ul>
<li><b>HashSet</b>: remember every number seen. A repeat means a cycle.</li>
<li><b>Floyd's tortoise and hare</b>: move ${c('slow')} one step and ${c('fast')} two steps. If there is a cycle, they meet. No extra memory.</li>
</ul>
${note('key', `If 1 is reached, it is a cycle of length 1 (1 → 1). So the fast pointer either lands on 1, or the two pointers meet somewhere else.`)}`,

  approaches: [
    {
      name: 'HashSet of seen numbers',
      code: '202a',
      algorithm: [
        `Create an empty set.`,
        `While ${c('n != 1')}:`,
        `&nbsp;&nbsp;If ${c('n')} is already in the set, return ${c('false')} (cycle).`,
        `&nbsp;&nbsp;Add ${c('n')} to the set and set ${c('n = getNextNumber(n)')}.`,
        `Return ${c('true')}.`,
        `${c('getNextNumber')}: take the last digit with ${c('n % 10')}, add its square, remove it with ${c('n / 10')}, until ${c('n')} is 0.`,
      ],
      complexity: {
        time: 'O(log n)',
        space: 'O(log n)',
        why: 'Each step costs O(number of digits) = O(log n). After the first step the value is small (≤ 81 × 10 = 810 for 32-bit ints), so the number of steps is bounded. The set holds the chain values.',
      },
    },
    {
      name: "Floyd's cycle detection (slow / fast)",
      code: '202b',
      algorithm: [
        `Set ${c('slow = n')}, ${c('fast = n')}.`,
        `Repeat forever:`,
        `&nbsp;&nbsp;${c('slow = next(slow)')}, ${c('fast = next(next(fast))')}.`,
        `&nbsp;&nbsp;If ${c('fast == 1')}, return ${c('true')}.`,
        `&nbsp;&nbsp;If ${c('slow == fast')}, return ${c('false')}.`,
      ],
      complexity: {
        time: 'O(log n)',
        space: 'O(1)',
        why: 'Same number of steps as the set version (times a small constant), but only two integer variables.',
      },
      notes: note('info', `Checking ${c('fast == 1')} <b>before</b> ${c('slow == fast')} matters: for ${c('n = 1')} both pointers become 1 in the first round, and we must return ${c('true')}. Small style note: the ${c(';')} after the closing brace of ${c('getNextNumber')} is harmless but not needed.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Repeatedly replace n with the sum of squares of its digits. Return true if this reaches 1, false if it loops forever.'],
    ['Key observation', 'The process can\'t grow without bound: the digit-square sum of a large number is much smaller than the number. So the sequence must either hit 1 or repeat a value.'],
    ['Reframe', 'This is cycle detection on an implicit linked list where next(x) = digit-square sum of x.'],
    ['Approach 1', 'Keep a HashSet of visited values. If I see a value again, it is a cycle without 1, so return false.'],
    ['Approach 2', 'Floyd\'s tortoise and hare: slow moves one step, fast moves two. If fast reaches 1, return true. If they meet, return false. This uses O(1) memory.'],
    ['Complexity', 'O(log n) time for both. Space is O(log n) for the set version and O(1) for Floyd.'],
    ['Fun fact', 'Every unhappy number ends up in the same cycle: 4 → 16 → 37 → 58 → 89 → 145 → 42 → 20 → 4.'],
  ],
};
