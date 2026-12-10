import { c, arr, note, flow, table, cap, kv } from '../helpers.mjs';

// ---- Port of 242a: one map, +1 for s, -1 for t, then all counts must be 0 ----
function solveA(s, t, trace) {
  const mp = new Map();
  if (s.length !== t.length) return false;
  for (let i = 0; i < s.length; i++) {
    const c1 = s[i], c2 = t[i];
    mp.set(c1, (mp.get(c1) ?? 0) + 1);
    mp.set(c2, (mp.get(c2) ?? 0) - 1);
    trace && trace.push({ i, c1, c2, map: new Map(mp) });
  }
  for (const v of mp.values()) if (v !== 0) return false;
  return true;
}

// ---- Port of 242b: count s, then spend with t ----
function solveB(s, t, trace) {
  if (s.length !== t.length) return false;
  const map = new Map();
  for (const ch of s) map.set(ch, (map.get(ch) ?? 0) + 1);
  trace && (trace.counts = new Map(map));
  for (const ch of t) {
    if (!map.has(ch) || map.get(ch) === 0) {
      trace && trace.steps.push({ ch, ok: false, map: new Map(map) });
      return false;
    }
    map.set(ch, map.get(ch) - 1);
    trace && trace.steps.push({ ch, ok: true, map: new Map(map) });
  }
  return true;
}

// ---- Port of 242c: int[26] ----
function solveC(s, t, trace) {
  if (s.length !== t.length) return false;
  const count = new Array(26).fill(0);
  const idx = (ch) => ch.charCodeAt(0) - 97;
  for (let i = 0; i < s.length; i++) count[idx(s[i])] += 1;
  trace && (trace.after = [...count]);
  for (let i = 0; i < t.length; i++) {
    if (count[idx(t[i])] === 0) {
      trace && (trace.failAt = i);
      return false;
    }
    count[idx(t[i])] -= 1;
  }
  return true;
}

const brute = (s, t) => [...s].sort().join('') === [...t].sort().join('');

export function tests() {
  const ex = [['anagram', 'nagaram', true], ['rat', 'car', false], ['a', 'ab', false]];
  for (const [s, t, want] of ex) {
    if (solveA(s, t) !== want) return `242a example failed ${s}/${t}`;
    if (solveB(s, t) !== want) return `242b example failed ${s}/${t}`;
    if (solveC(s, t) !== want) return `242c example failed ${s}/${t}`;
  }
  const al = 'abcd';
  const rnd = (n) => Array.from({ length: n }, () => al[Math.floor(Math.random() * al.length)]).join('');
  for (let k = 0; k < 3000; k++) {
    const n = 1 + Math.floor(Math.random() * 7);
    const s = rnd(n);
    const t = Math.random() < 0.4 ? [...s].sort(() => Math.random() - 0.5).join('') : rnd(Math.random() < 0.9 ? n : 1 + Math.floor(Math.random() * 7));
    const want = brute(s, t);
    if (solveA(s, t) !== want) return `242a random failed ${s}/${t}`;
    if (solveB(s, t) !== want) return `242b random failed ${s}/${t}`;
    if (solveC(s, t) !== want) return `242c random failed ${s}/${t}`;
  }
  return true;
}

function dryRun() {
  const s = 'anagram', t = 'nagaram';
  const ta = [];
  const outA = solveA(s, t, ta);
  const rowsA = ta.map((r) => [r.i, `'${r.c1}' +1`, `'${r.c2}' −1`, kv(r.map)]);

  const s2 = 'rat', t2 = 'car';
  const tb = { steps: [] };
  const outB = solveB(s2, t2, tb);
  const rowsB = tb.steps.map((st) => [`'${st.ch}'`, st.ok ? 'available → count − 1' : `<b>${st.map.has(st.ch) ? 'count is 0' : 'not in map'} → return false</b>`, kv(st.map)]);

  const tc = {};
  const outC = solveC(s, t, tc);
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const used = tc.after.map((v, i) => [letters[i], v]).filter(([, v]) => v);

  return `
<h4>Approach 1 on ${c('s = "anagram"')}, ${c('t = "nagaram"')}</h4>
<p>Same length (7). In one loop, add 1 for each letter of ${c('s')} and subtract 1 for each letter of ${c('t')}:</p>
${table(['i', 's[i]', 't[i]', 'map after'], rowsA)}
<p>All final counts are 0, so every letter appears equally often in both strings. Output: <b>${c(String(outA))}</b>. ✔</p>
<h4>Approach 2 on ${c('s = "rat"')}, ${c('t = "car"')}</h4>
<p>Count ${c('s')}: ${kv(tb.counts)}. Then spend letters for ${c('t')}:</p>
${table(['t letter', 'what happens', 'map'], rowsB)}
<p>${c("'c'")} is not in ${c('s')} at all. Output: <b>${c(String(outB))}</b>. ✔</p>
<h4>Approach 3 on ${c('"anagram"')} / ${c('"nagaram"')}</h4>
<p>After counting ${c('s')} into ${c('int[26]')}, only these slots are non-zero:</p>
${arr(used.map(([, v]) => v), { idx: false, label: 'count' })}
${arr(used.map(([l]) => l), { idx: false, label: 'letter' })}
${cap(`Index = letter − 'a'. Every letter of t then decreases its slot; none of them is ever 0 when we reach it.`)}
<p>Output: <b>${c(String(outC))}</b>. ✔ All three approaches match the expected answers.</p>`;
}

export default {
  id: 242,
  pattern: ['Hash Map', 'Counting', 'String'],
  explain: `
<p>You get two strings ${c('s')} and ${c('t')}. Return ${c('true')} if ${c('t')} is an <b>anagram</b> of ${c('s')}.</p>
<p>An anagram uses <b>exactly the same letters, the same number of times</b>, just in a different order.</p>
<ul>
<li>${c('"anagram"')} and ${c('"nagaram"')} → ${c('true')} (three a's, one n, g, r, m in both).</li>
<li>${c('"rat"')} and ${c('"car"')} → ${c('false')}.</li>
<li>Both strings contain only lowercase English letters.</li>
</ul>`,

  intuition: `
<p>Order doesn't matter, only <b>counts</b> do. So count each letter in ${c('s')}, count each letter in ${c('t')}, and compare.</p>
${flow(['lengths differ? → false', 'count letters', 'compare counts', 'all equal → true'])}
<p>A neat trick: use <b>one</b> counter. Add 1 for letters of ${c('s')}, subtract 1 for letters of ${c('t')}. If the strings are anagrams, every counter ends at 0.</p>
${arr('rat', { label: 's', idx: false, hl: { 0: 'good', 1: 'good', 2: 'good' } })}
${arr('car', { label: 't', idx: false, hl: { 0: 'bad', 1: 'good', 2: 'good' } })}
${cap(`'r' and 'a' cancel out, but 't' stays at +1 and 'c' at −1, so the answer is false.`)}
${note('key', `With only 26 lowercase letters, an ${c('int[26]')} array is the simplest and fastest counter. A HashMap works for any characters (that is the Unicode follow-up).`)}`,

  approaches: [
    {
      name: 'One HashMap: +1 for s, −1 for t',
      code: '242a',
      algorithm: [
        `If the lengths differ, return ${c('false')}.`,
        `For each index ${c('i')}: do ${c('mp[s[i]] += 1')} and ${c('mp[t[i]] -= 1')}.`,
        `If any value in the map is not 0, return ${c('false')}. Otherwise return ${c('true')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'One pass over both strings plus one pass over at most 26 map entries.' },
      notes: note('info', `${c('c != 0')} compares an ${c('Integer')} with the literal ${c('0')}, so Java unboxes it and compares values. That is safe.`),
    },
    {
      name: 'HashMap: count s, then spend with t',
      code: '242b',
      algorithm: [
        `If the lengths differ, return ${c('false')}.`,
        `Count every character of ${c('s')} in a map.`,
        `For each character of ${c('t')}: if it is missing or its count is 0, return ${c('false')}; otherwise decrease it.`,
        `Return ${c('true')}. (Equal lengths + no shortage means no letter is left over.)`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Two passes of length n. The map has at most 26 keys. It can also stop early at the first missing letter.' },
    },
    {
      name: 'Array of 26 counters',
      code: '242c',
      algorithm: [
        `If the lengths differ, return ${c('false')}.`,
        `Create ${c('int[26] count')}. For each letter of ${c('s')}: ${c("count[ch - 'a']++")}.`,
        `For each letter of ${c('t')}: if ${c("count[ch - 'a'] == 0")}, return ${c('false')}; otherwise decrease it.`,
        `Return ${c('true')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'Two passes; the array always has 26 slots. No hashing or boxing, so this is the fastest in practice.' },
      notes: note('tip', `For the Unicode follow-up, the array no longer fits (there are over a million code points). Use the HashMap versions, and loop over code points instead of ${c('char')}s if characters outside the BMP can appear.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Check if t uses exactly the same letters as s, with the same counts.'],
    ['Simple idea', 'Sort both strings and compare. That is O(n log n) time.'],
    ['Better idea', 'Count letters. If the lengths match and every count matches, they are anagrams. That is O(n).'],
    ['Implementations', 'One map with +1 for s and −1 for t; or count s and spend with t; or, since there are only 26 lowercase letters, an int[26] array.'],
    ['Why the length check matters', 'In the "spend" versions, equal lengths plus "never ran out" guarantees nothing is left over, so I don\'t need a final scan.'],
    ['Complexity', 'O(n) time, O(1) space (26 counters).'],
    ['Follow-up: Unicode', 'Switch to a HashMap keyed by code point, since an array of all Unicode characters is too big.'],
  ],
};
