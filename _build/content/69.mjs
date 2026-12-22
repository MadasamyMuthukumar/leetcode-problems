import { c, note, flow, table, cap, arr } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with the `elsae` typo read as `else`) ----
const jdiv = (a, b) => Math.trunc(a / b);
function mySqrt(x, trace) {
  if (x < 2) return x;
  let ans = 0;
  let left = 1, right = jdiv(x, 2);
  while (left <= right) {
    const mid = left + jdiv(right - left, 2);
    const ok = mid <= jdiv(x, mid);
    trace && trace.push({ left, right, mid, q: jdiv(x, mid), ok });
    if (ok) { ans = mid; left = mid + 1; }
    else right = mid - 1;
  }
  return ans;
}

export function tests() {
  if (mySqrt(4) !== 2 || mySqrt(8) !== 2) return 'examples failed';
  const edge = [0, 1, 2, 3, 5, 9, 15, 16, 17, 2147395599, 2147395600, 2147483647];
  for (const x of edge) if (mySqrt(x) !== Math.floor(Math.sqrt(x))) return `edge ${x}`;
  for (let k = 0; k < 20000; k++) {
    const x = k < 2000 ? k : Math.floor(Math.random() * 2147483648);
    const r = mySqrt(x);
    if (!(r * r <= x && (r + 1) * (r + 1) > x)) return `mismatch x=${x} got ${r}`;
  }
  return true;
}

function dryRun() {
  const run = (x) => {
    const tr = [];
    const out = mySqrt(x, tr);
    const rows = tr.map((r) => [c(`[${r.left}, ${r.right}]`), c(String(r.mid)), c(`${x} / ${r.mid} = ${r.q}`), r.ok ? `<b>${r.mid} ≤ ${r.q}</b> → ans = ${r.mid}, left = ${r.mid + 1}` : `${r.mid} &gt; ${r.q} → right = ${r.mid - 1}`]);
    return { out, html: table(['left, right', 'mid', 'x / mid', 'decision'], rows, { compact: true }) };
  };
  const a = run(8), b = run(36);
  return `
<h4>Example 2: ${c('x = 8')}</h4>
${a.html}
${cap(`Loop ends when left &gt; right. ${c('ans = ' + a.out)}: 2² = 4 ≤ 8 but 3² = 9 &gt; 8. ✔`)}
<h4>A perfect square: ${c('x = 36')}</h4>
${arr(Array.from({ length: 18 }, (_, i) => i + 1), { hl: Object.fromEntries(Array.from({ length: 18 }, (_, i) => [i, i + 1 <= 6 ? 'good' : 'dim'])), idx: false, label: 'mid' })}
${cap('Candidates 1 … x/2 = 18. Green ones have mid² ≤ 36. We binary-search for the last green one.')}
${b.html}
<p><b>Output:</b> ${c('2')} for 8 (and ${c(String(b.out))} for 36). ✔ Example 1 (${c('x = 4')}) returns ${c(String(mySqrt(4)))}.</p>`;
}

export default {
  id: 69,
  pattern: ['Binary Search on Answer', 'Math'],
  explain: `
<p>Return the square root of ${c('x')}, rounded <b>down</b> to an integer.</p>
<ul>
<li>${c('sqrt(8) = 2.828…')}, so the answer is ${c('2')}.</li>
<li>You can’t use ${c('Math.sqrt')}, ${c('pow')}, or ${c('**')}.</li>
<li>${c('x')} goes up to ${c('2³¹ − 1')}.</li>
</ul>
<p>In other words: find the <b>largest</b> ${c('k')} with ${c('k × k ≤ x')}.</p>`,

  intuition: `
<p>As ${c('k')} grows, ${c('k²')} grows. So the answers ${c('"k² ≤ x?"')} look like ${c('yes yes yes … no no no')}. We want the last "yes". That is a job for binary search.</p>
${flow(['mid of [left, right]', 'mid ≤ x / mid ?', 'yes → ans = mid, go right', 'no → go left', 'return ans'])}
${note('key', `Why ${c('mid <= x / mid')} and not ${c('mid * mid <= x')}? For large ${c('x')}, ${c('mid * mid')} can overflow an ${c('int')} (e.g. 50000² &gt; 2³¹). Dividing avoids that. With integer division, ${c('mid ≤ x / mid')} is exactly the same test as ${c('mid² ≤ x')}.`)}
${note('info', `The search range is ${c('[1, x/2]')}: for ${c('x ≥ 2')}, the root is never larger than ${c('x/2')}. ${c('x = 0')} and ${c('x = 1')} are returned directly.`)}`,

  approaches: [
    {
      name: 'Binary search for the largest k with k² ≤ x',
      code: '69',
      algorithm: [
        `If ${c('x < 2')}, return ${c('x')}.`,
        `${c('left = 1')}, ${c('right = x / 2')}, ${c('ans = 0')}.`,
        `While ${c('left <= right')}: ${c('mid = left + (right − left) / 2')}.`,
        `&nbsp;&nbsp;If ${c('mid <= x / mid')}: ${c('mid')} works. Save ${c('ans = mid')} and try bigger: ${c('left = mid + 1')}.`,
        `&nbsp;&nbsp;Else ${c('mid')} is too big: ${c('right = mid − 1')}.`,
        `Return ${c('ans')}.`,
      ],
      complexity: { time: 'O(log x)', space: 'O(1)', why: 'The range [1, x/2] halves each step: about 30 steps for the largest int.' },
      notes: note('warn', `<b>Typo, this will not compile:</b> your code has ${c('}elsae{')}. Change it to ${c('} else {')}. Everything else is correct. The page runs the code as if it said ${c('else')}, and it passes all tests, including ${c('x = 2147483647')}.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return floor(sqrt(x)) for a non-negative int, without built-in power or sqrt functions.'],
    ['Reframe', 'Find the largest k with k² ≤ x. The condition is true then false as k grows, so binary search works.'],
    ['Range', 'For x ≥ 2 the answer lies in [1, x/2]. Handle 0 and 1 directly.'],
    ['Search', 'If mid ≤ x / mid, record mid and go right; otherwise go left. The last recorded mid is the answer.'],
    ['Overflow', 'Comparing mid with x / mid avoids computing mid * mid, which can overflow an int. Using long for the product also works.'],
    ['Complexity', 'O(log x) time, O(1) space. Newton’s method converges faster but binary search is easier to get right.'],
  ],
};
