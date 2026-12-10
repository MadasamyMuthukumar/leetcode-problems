import { c, arr, note, flow, table, cap, esc, kv } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
const INF = 2147483647;
function solve(s, t, trace) {
  if (s.length < t.length) return '';
  const need = new Map();
  for (const ch of t) need.set(ch, (need.get(ch) || 0) + 1);
  const window = new Map();
  let left = 0, formed = 0;
  const required = need.size;
  let minLength = INF, startIndex = 0;

  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    window.set(ch, (window.get(ch) || 0) + 1);
    const row = { right, ch, notes: [] };
    if (need.has(ch) && window.get(ch) === need.get(ch)) {
      formed++;
      row.notes.push(`'${ch}' now has enough → formed = ${formed}`);
    }
    row.formedAfterAdd = formed;
    while (formed === required) {
      const cur = right - left + 1;
      let upd = '';
      if (cur < minLength) {
        minLength = cur;
        startIndex = left;
        upd = ` <b>new best</b>`;
      }
      row.notes.push(`valid "${s.slice(left, right + 1)}" (len ${cur})${upd}`);
      const lc = s[left];
      window.set(lc, window.get(lc) - 1);
      if (need.has(lc) && window.get(lc) < need.get(lc)) {
        formed--;
        row.notes.push(`remove '${lc}' → not enough '${lc}', formed = ${formed}`);
      } else {
        row.notes.push(`remove '${lc}'`);
      }
      left++;
      row.shrunk = true;
    }
    row.left = left;
    row.formed = formed;
    row.best = minLength === INF ? '—' : `"${s.substr(startIndex, minLength)}"`;
    trace && trace.push(row);
  }
  if (minLength === INF) return '';
  return s.substring(startIndex, startIndex + minLength);
}

function brute(s, t) {
  const need = {};
  for (const ch of t) need[ch] = (need[ch] || 0) + 1;
  let best = null;
  for (let i = 0; i < s.length; i++) {
    const have = {};
    for (let j = i; j < s.length; j++) {
      have[s[j]] = (have[s[j]] || 0) + 1;
      if (Object.keys(need).every((k) => (have[k] || 0) >= need[k])) {
        if (best === null || j - i + 1 < best.length) best = s.slice(i, j + 1);
        break;
      }
    }
  }
  return best === null ? '' : best;
}

export function tests() {
  const ex = [['ADOBECODEBANC', 'ABC', 'BANC'], ['a', 'a', 'a'], ['a', 'aa', '']];
  for (const [s, t, want] of ex) if (solve(s, t) !== want) return `example failed ${s} ${t}`;
  const al = 'abcA';
  const rnd = (len) => Array.from({ length: len }, () => al[Math.floor(Math.random() * al.length)]).join('');
  for (let k = 0; k < 3000; k++) {
    const s = rnd(1 + Math.floor(Math.random() * 14));
    const t = rnd(1 + Math.floor(Math.random() * 4));
    const a = solve(s, t), b = brute(s, t);
    // the answer is unique per problem statement; when ties exist, both return the leftmost shortest
    if (a !== b) return `random failed s=${s} t=${t} got ${a} want ${b}`;
  }
  return true;
}

function dryRun() {
  const s = 'ADOBECODEBANC', t = 'ABC';
  const tr = [];
  const out = solve(s, t, tr);
  // Show only key rows: rows where formed changes or the window shrinks, plus the first rows collapsed
  const rows = tr.map((r) => [
    r.right,
    `'${r.ch}'`,
    r.notes.length ? r.notes.join('<br>') : (/[ABC]/.test(r.ch) ? `'${r.ch}' already has enough` : `'${r.ch}' not needed`),
    r.left,
    `${r.formed}/3`,
    esc(r.best),
  ]);
  const hit = tr.map((r, i) => (r.shrunk ? i : -1)).filter((i) => i >= 0);
  const start = s.indexOf(out);
  const hl = {};
  [...s].forEach((ch, i) => (hl[i] = i >= start && i < start + out.length ? 'good' : 'dim'));
  return `
<p>Input: ${c('s = "' + s + '"')}, ${c('t = "' + t + '"')}. So ${c('need = {A:1, B:1, C:1}')} and ${c('required = 3')}.</p>
${arr(s, { hl: Object.fromEntries([...s].map((ch, i) => [i, 'ABC'.includes(ch) ? 'focus' : ''])) })}
${cap('Highlighted letters are the ones we need.')}
${table(['right', 'char', 'what happens', 'left after', 'formed', 'best so far'], rows, { hlRows: hit })}
${cap('Highlighted rows are where the window became valid and we shrank it from the left.')}
${arr(s, { hl, ptr: { [start]: 'start', [start + out.length - 1]: 'end' } })}
<p><b>Output:</b> ${c('"' + out + '"')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 76,
  pattern: ['Sliding Window', 'Hash Map'],
  explain: `
<p>You get two strings ${c('s')} and ${c('t')}. Find the <b>shortest piece</b> of ${c('s')} (a substring) that contains <b>every character of ${c('t')}</b>, including repeats.</p>
<ul>
<li>If ${c('t = "AAB"')}, the piece must have at least two ${c("'A'")} and one ${c("'B'")}.</li>
<li>Upper and lower case are different characters.</li>
<li>If no such piece exists, return the empty string ${c('""')}. The answer is guaranteed to be unique.</li>
</ul>
${note('info', `Example: ${c('s = "ADOBECODEBANC"')}, ${c('t = "ABC"')} → ${c('"BANC"')}.`)}`,

  intuition: `
<p>Use a <b>sliding window</b> ${c('[left … right]')} on ${c('s')}.</p>
<ul>
<li><b>Expand</b>: move ${c('right')} and add the character to the window. Keep going until the window has everything we need.</li>
<li><b>Shrink</b>: once the window is valid, record its length, then remove characters from the left to make it shorter. Stop when it becomes invalid.</li>
</ul>
<p>How do we know quickly if the window is valid? Instead of comparing two maps every time, we keep one number:</p>
<ul>
<li>${c('required')} = how many <b>different</b> characters ${c('t')} has.</li>
<li>${c('formed')} = how many of those characters currently have <b>enough</b> copies in the window.</li>
</ul>
<p>The window is valid exactly when ${c('formed == required')}.</p>
${arr('ADOBEC', { hl: { 0: 'good', 3: 'good', 5: 'good' }, ptr: { 0: 'L', 5: 'R' } })}
${cap('"ADOBEC" contains A, B and C → valid (formed = 3). Record length 6, then try to shrink.')}
${flow(['Add s[right]', 'Count reached need? → formed++', 'While formed == required: record, remove s[left]', 'Count fell below need? → formed--'])}
${note('key', `${c('formed')} only changes at the exact moment a count <b>reaches</b> its need (going up) or <b>drops below</b> it (going down). Extra copies do not change it. This makes the validity check O(1).`)}`,

  approaches: [
    {
      name: 'Sliding window + need/window maps',
      code: '76',
      algorithm: [
        `If ${c('s')} is shorter than ${c('t')}, return ${c('""')}.`,
        `Build ${c('need')}: character → count in ${c('t')}. Set ${c('required = need.size()')}, ${c('formed = 0')}, ${c('left = 0')}, ${c('minLength = MAX_VALUE')}.`,
        `For each ${c('right')}: add ${c('s[right]')} to ${c('window')}. If this character is needed and its window count now <b>equals</b> its need, do ${c('formed++')}.`,
        `While ${c('formed == required')}:`,
        `&nbsp;&nbsp;If ${c('right - left + 1')} is smaller than ${c('minLength')}, save it and save ${c('startIndex = left')}.`,
        `&nbsp;&nbsp;Remove ${c('s[left]')} from ${c('window')}. If it is needed and its count is now <b>below</b> need, do ${c('formed--')}.`,
        `&nbsp;&nbsp;Do ${c('left++')}.`,
        `If ${c('minLength')} never changed, return ${c('""')}. Otherwise return ${c('s.substring(startIndex, startIndex + minLength)')}.`,
      ],
      complexity: { time: 'O(m + n)', space: 'O(k)', why: 'm = s.length, n = t.length. Building need is O(n). Each character of s is added once and removed at most once. The maps hold at most k distinct characters (52 letters here).' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the shortest substring of s that contains all characters of t with their counts. Return "" if none exists.'],
    ['Brute force first', 'Check every substring and compare counts. O(m²) substrings times the check, far too slow for m = 10⁵.'],
    ['Key observation', 'If a window is valid, any bigger window that contains it is also valid. So I expand right until valid, then shrink left as much as possible. Both pointers only move forward.'],
    ['The approach', 'Keep a need map from t and a window map. Track formed = number of distinct characters whose window count meets the need. Expand right; when formed equals required, record the window and shrink from the left until it breaks.'],
    ['The important detail', 'formed goes up only when a count becomes exactly equal to the need, and down only when it drops below. That avoids double counting when there are extra copies.'],
    ['Complexity', 'O(m + n) time, O(k) space where k is the number of distinct characters.'],
    ['Java gotcha', 'I compare window.get(c).intValue() == need.get(c).intValue(). Comparing two Integer objects with == only works reliably for values from −128 to 127 because of Integer caching. Using intValue() or equals() avoids that bug.'],
  ],
};
