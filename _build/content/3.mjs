import { c, arr, note, flow, table, cap, esc } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(s, trace) {
  const set = new Set();
  let left = 0, maxLen = -1;
  for (let right = 0; right < s.length; right++) {
    const removed = [];
    while (set.has(s[right])) {
      set.delete(s[left]);
      removed.push(s[left]);
      left++;
    }
    set.add(s[right]);
    maxLen = Math.max(maxLen, right - left + 1);
    trace && trace.push({ right, ch: s[right], removed, left, win: s.slice(left, right + 1), len: right - left + 1, maxLen, set: [...set] });
  }
  return maxLen === -1 ? 0 : maxLen;
}

function brute(s) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = new Set();
    for (let j = i; j < s.length; j++) {
      if (seen.has(s[j])) break;
      seen.add(s[j]);
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}

export function tests() {
  const ex = [['abcabcbb', 3], ['bbbbb', 1], ['pwwkew', 3]];
  for (const [s, want] of ex) if (solve(s) !== want) return `example failed ${s}`;
  if (solve('') !== 0) return 'empty string failed';
  if (solve(' ') !== 1) return 'single space failed';
  const al = 'abcd ';
  for (let k = 0; k < 2000; k++) {
    const n = Math.floor(Math.random() * 14);
    const s = Array.from({ length: n }, () => al[Math.floor(Math.random() * al.length)]).join('');
    if (solve(s) !== brute(s)) return `random failed "${s}"`;
  }
  return true;
}

function dryRun() {
  const s = 'abcabcbb';
  const tr = [];
  const out = solve(s, tr);
  const q = (x) => `"${esc(x)}"`;
  const rows = tr.map((r) => [
    r.right,
    `'${r.ch}'`,
    r.removed.length ? `'${r.ch}' already in window → remove ${r.removed.map((x) => `'${x}'`).join(', ')}` : 'not in window → just add',
    r.left,
    q(r.win),
    r.len,
    `<b>${r.maxLen}</b>`,
  ]);
  const snaps = [3, 7].map((k) => {
    const r = tr[k];
    const hl = {};
    [...s].forEach((_, i) => (hl[i] = i < r.left ? 'dim' : i <= r.right ? 'focus' : ''));
    hl[r.right] = 'warn';
    return `${arr(s, { hl, ptr: r.left === r.right ? { [r.left]: ['L', 'R'] } : { [r.left]: 'L', [r.right]: 'R' } })}${cap(`right = ${r.right}: after removing duplicates, the window is ${q(r.win)}.`)}`;
  });
  return `
<p>Input: ${c('s = "' + s + '"')}. Start with ${c('left = 0')}, an empty set, ${c('maxLen = -1')}.</p>
${table(['right', 'char', 'what happens', 'left', 'window', 'length', 'maxLen'], rows)}
${snaps.join('')}
<p><b>Output:</b> ${c(String(out))} (the window ${q('abc')}). ✔ Matches the expected answer.</p>`;
}

export default {
  id: 3,
  pattern: ['Sliding Window', 'Hash Set'],
  explain: `
<p>You get a string ${c('s')}. Find the <b>longest continuous piece</b> of it (a substring) in which <b>no character repeats</b>. Return its length.</p>
<ul>
<li>"Continuous" matters. In ${c('"pwwkew"')}, ${c('"pwke"')} is not allowed because the letters are not next to each other in ${c('s')}.</li>
<li>${c('s')} can contain letters, digits, symbols and spaces. It can also be empty, then the answer is ${c('0')}.</li>
</ul>
${note('info', `Example: ${c('"abcabcbb"')} → ${c('"abc"')} → answer ${c('3')}.`)}`,

  intuition: `
<p>Keep a <b>window</b> ${c('[left … right]')} that never has a repeated character. A <b>HashSet</b> stores the characters inside the window, so we can check "is this character already inside?" in O(1).</p>
<ul>
<li>Move ${c('right')} forward one character at a time.</li>
<li>If ${c('s[right]')} is already in the set, the window would have a repeat. So remove characters from the <b>left</b> (and move ${c('left')}) until the old copy is gone.</li>
<li>Add ${c('s[right]')}, and check if this window is the longest so far.</li>
</ul>
${arr('abca', { hl: { 0: 'bad', 1: 'focus', 2: 'focus', 3: 'warn' }, ptr: { 0: 'L', 3: 'R' } })}
${cap(`The new 'a' (orange) is already in the window. Remove the old 'a' (red) by moving L one step.`)}
${arr('abca', { hl: { 0: 'dim', 1: 'focus', 2: 'focus', 3: 'focus' }, ptr: { 1: 'L', 3: 'R' } })}
${cap('Now the window "bca" has no repeats again.')}
${flow(['right++', 's[right] in set?', 'Yes: remove s[left], left++ (repeat)', 'Add s[right], update max'])}
${note('key', `Both pointers only move forward. Each character is added once and removed at most once, so the whole thing is O(n).`)}`,

  approaches: [
    {
      name: 'Sliding window + HashSet',
      code: '3',
      algorithm: [
        `Create an empty ${c('HashSet')}. Set ${c('left = 0')}, ${c('maxLen = -1')}.`,
        `For ${c('right')} from ${c('0')} to ${c('n - 1')}:`,
        `&nbsp;&nbsp;While the set contains ${c('s[right]')}: remove ${c('s[left]')} from the set and do ${c('left++')}.`,
        `&nbsp;&nbsp;Add ${c('s[right]')} to the set.`,
        `&nbsp;&nbsp;Update ${c('maxLen = max(maxLen, right - left + 1)')}.`,
        `If ${c('maxLen')} is still ${c('-1')} (empty string), return ${c('0')}. Otherwise return ${c('maxLen')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(min(n, k))', why: 'Each character enters and leaves the set at most once. The set holds at most k distinct characters (k = size of the character set, at most 95 printable ASCII here).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the length of the longest substring (contiguous) with all distinct characters.'],
    ['Brute force first', 'Check every substring and test if it has unique characters. That is O(n³), or O(n²) if I extend each start with a set.'],
    ['Key observation', 'If the window [left, right] has no repeats, then any smaller window inside it also has none. So when a repeat appears, I only need to shrink from the left; I never need to move left backward.'],
    ['The approach', 'Sliding window with a HashSet of characters in the window. For each right, while s[right] is in the set, remove s[left] and move left. Then add s[right] and update the max length.'],
    ['Small detail', 'I start maxLen at −1 and return 0 if it never changed, which handles the empty string. Starting at 0 would also work.'],
    ['Complexity', 'O(n) time since each character is added and removed at most once. O(min(n, charset)) space.'],
    ['Possible improvement', 'Store the last index of each character in a HashMap. Then left can jump straight past the old copy instead of removing one by one. Same Big-O, fewer steps.'],
  ],
};
