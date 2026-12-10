import { c, esc, arr, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function solve(s, trace) {
  const s1 = s.toLowerCase().replace(/[^a-z0-9]/g, '');
  trace && (trace.s1 = s1);
  let left = 0, right = s1.length - 1;
  while (left < right) {
    const ok = s1[left] === s1[right];
    trace && trace.steps.push({ left, right, a: s1[left], b: s1[right], ok });
    if (!ok) return false;
    left++;
    right--;
  }
  return true;
}

function brute(s) {
  const t = [...s.toLowerCase()].filter((ch) => /[a-z0-9]/.test(ch)).join('');
  return t === [...t].reverse().join('');
}

export function tests() {
  const ex = [
    ['A man, a plan, a canal: Panama', true],
    ['race a car', false],
    [' ', true],
  ];
  for (const [s, out] of ex) if (solve(s) !== out) return `example failed "${s}"`;
  const ch = 'aAbB01 ,.:';
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 10);
    let s = Array.from({ length: n }, () => ch[Math.floor(Math.random() * ch.length)]).join('');
    // make palindromes common
    if (Math.random() < 0.4) s = s + [...s].reverse().join('');
    if (solve(s) !== brute(s)) return `random failed "${s}"`;
  }
  return true;
}

function dryRun() {
  const s = 'race a car';
  const tr = { steps: [] };
  const out = solve(s, tr);
  const rows = tr.steps.map((t) => [t.left, t.right, c(t.a), c(t.b), t.ok ? 'equal → move both inward' : '<b>different → return false</b>']);
  const last = tr.steps[tr.steps.length - 1];
  const hl = {};
  tr.steps.forEach((t) => {
    hl[t.left] = t.ok ? 'good' : 'bad';
    hl[t.right] = t.ok ? 'good' : 'bad';
  });
  return `
<p>Input: ${c('s = "race a car"')}.</p>
<p><b>Step 1 – clean.</b> Lowercase it and remove everything that is not a letter or digit: ${c('"' + tr.s1 + '"')} (length ${tr.s1.length}).</p>
<p><b>Step 2 – compare from both ends.</b></p>
${table(['left', 'right', 's1[left]', 's1[right]', 'result'], rows)}
${arr(tr.s1, { hl, ptr: { [last.left]: 'left', [last.right]: 'right' } })}
${cap('Green pairs matched. The red pair (e vs a) does not match, so we stop.')}
<p>Output: <b>${out}</b>. ✔ Matches the expected answer.</p>
${note('tip', `For ${c('" "')}, the cleaned string is empty, so ${c('right = -1')}. The loop never runs and we return ${c('true')}, which is correct.`)}`;
}

export default {
  id: 125,
  pattern: ['Two Pointers', 'String'],
  explain: `
<p>A <b>palindrome</b> reads the same from left to right and from right to left, like ${c('"level"')}.</p>
<p>Here, before checking, you must:</p>
<ul>
<li>turn every uppercase letter into lowercase, and</li>
<li>remove every character that is not a letter or a digit (spaces, commas, colons, …).</li>
</ul>
<p>Return ${c('true')} if what is left is a palindrome, otherwise ${c('false')}.</p>
${note('info', `${c('"A man, a plan, a canal: Panama"')} becomes ${c('"amanaplanacanalpanama"')}, which is a palindrome.`)}`,

  intuition: `
<p>First make the string clean, then check it with <b>two pointers</b>: one at the start, one at the end. They walk toward each other and compare letters.</p>
${flow([c('"A man, a plan…"'), 'lowercase + keep only a–z, 0–9', c('"amanaplan…"'), 'compare ends, move inward'])}
${arr('racecar', { ptr: { 0: 'left', 6: 'right' }, hl: { 0: 'focus', 6: 'focus' } })}
${cap('Compare the outer pair. If they match, move both pointers one step inward. Stop when they meet.')}
${note('key', `The first mismatch proves it is not a palindrome. If the pointers meet without a mismatch, it is one.`)}`,

  approaches: [
    {
      name: 'Clean the string, then two pointers',
      code: '125',
      algorithm: [
        `Make ${c('s1 = s.toLowerCase().replaceAll("[^a-z0-9]", "")')}. This keeps only lowercase letters and digits.`,
        `Set ${c('left = 0')} and ${c('right = s1.length() − 1')}.`,
        `While ${c('left < right')}: if ${c('s1[left] != s1[right]')}, return ${c('false')}. Otherwise move ${c('left')} right and ${c('right')} left.`,
        `If the loop ends, return ${c('true')}.`,
      ],
      complexity: {
        time: 'O(n)',
        space: 'O(n)',
        why: `Cleaning and comparing each pass over the string once. The cleaned copy ${c('s1')} uses O(n) space. (You can get O(1) space by skipping non-alphanumeric characters with the pointers directly, using ${c('Character.isLetterOrDigit')}.)`,
      },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Ignore case and non-alphanumeric characters, then check if the string reads the same both ways.'],
    ['The approach', 'I lowercase the string and remove everything except a–z and 0–9. Then I use two pointers from both ends and compare characters while moving inward.'],
    ['Why it works', 'A palindrome means s1[i] == s1[n−1−i] for every i. The two pointers check exactly those pairs, and the first mismatch proves it is not a palindrome.'],
    ['Complexity', 'O(n) time. O(n) extra space for the cleaned string.'],
    ['Space follow-up', 'To get O(1) space I can skip the cleaning step. Each pointer skips characters that are not letters or digits, and I compare with Character.toLowerCase.'],
    ['Edge cases', 'A string with only symbols or spaces becomes empty, which counts as a palindrome, so I return true.'],
  ],
};
