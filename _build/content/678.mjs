import { c, arr, note, flow, table, cap } from '../helpers.mjs';

// ---- Port of the user's greedy low/high range ----
function solve(s, trace) {
  let lo = 0, hi = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') { lo++; hi++; }
    else if (ch === ')') { lo--; hi--; }
    else { lo--; hi++; }
    const rawLo = lo;
    if (hi < 0) { trace && trace.push({ i, ch, rawLo, lo, hi, fail: true }); return false; }
    lo = Math.max(lo, 0);
    trace && trace.push({ i, ch, rawLo, lo, hi });
  }
  return lo === 0;
}

// Reference: try every way to replace each '*' with '(', ')' or ''
function brute(s) {
  const go = (i, bal) => {
    if (bal < 0) return false;
    if (i === s.length) return bal === 0;
    const ch = s[i];
    if (ch === '(') return go(i + 1, bal + 1);
    if (ch === ')') return go(i + 1, bal - 1);
    return go(i + 1, bal + 1) || go(i + 1, bal - 1) || go(i + 1, bal);
  };
  return go(0, 0);
}

export function tests() {
  const ex = [['()', true], ['(*)', true], ['(*))', true], ['(', false]];
  for (const [s, want] of ex) if (solve(s) !== want) return `example failed ${s}`;
  for (const s of ['*', ')', '*)', '(*', ')*', '**((', '(((((*(()((((*((**(((()()*)()()()*((((**)())*)*)))))))(())(()))())((*()()(((()((()*(())*(()**)()(())']) if (solve(s) !== brute(s)) return `edge failed ${s}`;
  const al = '()*';
  for (let t = 0; t < 4000; t++) {
    const n = 1 + Math.floor(Math.random() * 11);
    const s = Array.from({ length: n }, () => al[Math.floor(Math.random() * 3)]).join('');
    if (solve(s) !== brute(s)) return `random failed ${s}`;
  }
  return true;
}

function dryRun() {
  const s = '(*))';
  const tr = [];
  const out = solve(s, tr);
  const rows = tr.map((r) => [
    r.i,
    c(r.ch),
    r.ch === '(' ? 'both +1' : r.ch === ')' ? 'both −1' : "low −1 (use ')'), high +1 (use '(')",
    r.rawLo < 0 ? `${r.rawLo} → clamp to <b>0</b>` : r.lo,
    r.hi,
    `${r.lo}…${r.hi}`,
  ]);
  const s2 = '(*)))';
  const tr2 = [];
  const out2 = solve(s2, tr2);
  const rows2 = tr2.map((r) => [r.i, c(r.ch), r.fail ? '—' : r.lo, `<b>${r.hi}</b>${r.fail ? ' &lt; 0 → return false' : ''}`]);
  return `
<p>Input: ${c('s = "' + s + '"')}. We track the range ${c('low … high')} of how many ${c('(')} could still be open.</p>
${table(['i', 'char', 'update', 'low', 'high', 'possible open counts'], rows)}
<p>At the end ${c('low = ' + tr[tr.length - 1].lo)}, so "zero open brackets" is one of the possibilities → <b>${c(String(out))}</b>. ✔ (The ${c('*')} acts as ${c('(')}: ${c('"(())"')}.)</p>
<h4>A case that fails early</h4>
<p>Input: ${c('s = "' + s2 + '"')}.</p>
${table(['i', 'char', 'low', 'high'], rows2)}
<p>Even if every ${c('*')} were ${c('(')}, there are too many ${c(')')}. ${c('high')} went negative → <b>${c(String(out2))}</b>. ✔</p>`;
}

export default {
  id: 678,
  pattern: ['Greedy', 'String'],
  explain: `
<p>The string has ${c('(')}, ${c(')')} and ${c('*')}. Each ${c('*')} is a joker: it can become ${c('(')}, ${c(')')}, or nothing.</p>
<p>Return ${c('true')} if there is <b>some</b> way to choose the jokers so the parentheses are balanced: every ${c('(')} is closed later, and no ${c(')')} appears without an open ${c('(')} before it.</p>
${note('info', `${c('"(*))"')} → make the ${c('*')} a ${c('(')} → ${c('"(())"')} → ${c('true')}.`)}`,

  intuition: `
<p>Without jokers we would count open brackets: ${c('+1')} for ${c('(')}, ${c('−1')} for ${c(')')}, never below 0, and 0 at the end.</p>
<p>With jokers the count is not one number but a <b>range</b>. Track the smallest and largest possible number of open brackets:</p>
<ul>
<li>${c('(')}: both go up.</li>
<li>${c(')')}: both go down.</li>
<li>${c('*')}: ${c('low')} goes down (pretend it is ${c(')')}), ${c('high')} goes up (pretend it is ${c('(')}).</li>
</ul>
${flow(['read char', 'update low and high', 'high < 0? → false', 'low = max(low, 0)', 'end: low == 0?'])}
${note('key', `If ${c('high')} drops below 0, even the most hopeful choice has too many ${c(')')}. If ${c('low')} drops below 0, we just say "we wouldn't have chosen that": a negative count is never allowed, so clamp it to 0. At the end, balanced is possible if 0 is inside the range, which means ${c('low == 0')}.`)}
${arr([0, 1, 2], { idx: false, label: 'after "(*"', hl: { 0: 'focus', 1: 'focus', 2: 'focus' } })}
${cap('After "(*", the number of open brackets can be 0, 1 or 2 (the * was ")", "" or "(").')}`,

  approaches: [
    {
      name: 'Greedy range of open counts (low / high)',
      code: '678',
      algorithm: [
        `Set ${c('lowestPossibleOpening = 0')} and ${c('highestPossibleOpening = 0')}.`,
        `For each character:`,
        `&nbsp;&nbsp;${c('(')}: both ${c('+1')}. ${c(')')}: both ${c('−1')}. ${c('*')}: low ${c('−1')}, high ${c('+1')}.`,
        `&nbsp;&nbsp;If high ${c('< 0')}, return ${c('false')}.`,
        `&nbsp;&nbsp;Clamp ${c('low = max(low, 0)')}.`,
        `Return ${c('low == 0')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass with two counters.' },
      notes: note('tip', `The ending ${c('if (low == 0) return true; return false;')} can be shortened to ${c('return low == 0;')}. The commented-out check after the loop can be deleted; the check inside the loop already covers it.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Decide if the jokers can be set so that the parentheses are balanced.'],
    ['Brute force', 'Try all 3 choices for every star: O(3^k). Too slow. A DP over (index, open count) is O(n²).'],
    ['Key observation', 'I don\'t need every exact choice. I only need the range of possible open counts. Every value between low and high is reachable.'],
    ['The approach', 'Keep low and high. Open: both up. Close: both down. Star: low down, high up. If high is negative, fail. Clamp low at 0. At the end, answer is low == 0.'],
    ['Why clamp low', 'A negative open count is never valid, so those choices are dropped. The smallest valid count is then 0.'],
    ['Complexity', 'O(n) time, O(1) space.'],
    ['Edge cases', 'Only stars (always true), a leading ")" (high becomes −1 → false), and extra "(" at the end (low stays above 0 → false).'],
  ],
};
