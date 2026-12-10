import { c, arr, note, flow, table, cap, kv } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function solve(ransomNote, magazine, trace) {
  const mp = new Map();
  for (let i = 0; i < magazine.length; i++) {
    const ch = magazine[i];
    mp.set(ch, (mp.get(ch) ?? 0) + 1);
  }
  trace && (trace.counts = new Map(mp));
  for (let i = 0; i < ransomNote.length; i++) {
    const ch = ransomNote[i];
    if (!mp.has(ch) || mp.get(ch) <= 0) {
      trace && trace.steps.push({ i, ch, ok: false, left: mp.get(ch) ?? null, map: new Map(mp) });
      return false;
    }
    mp.set(ch, mp.get(ch) - 1);
    trace && trace.steps.push({ i, ch, ok: true, left: mp.get(ch), map: new Map(mp) });
  }
  return true;
}

function brute(note, mag) {
  const pool = [...mag];
  for (const ch of note) {
    const k = pool.indexOf(ch);
    if (k < 0) return false;
    pool.splice(k, 1);
  }
  return true;
}

export function tests() {
  const ex = [['a', 'b', false], ['aa', 'ab', false], ['aa', 'aab', true]];
  for (const [r, m, want] of ex) if (solve(r, m) !== want) return `example failed ${r}/${m}`;
  const al = 'abc';
  const rnd = (n) => Array.from({ length: n }, () => al[Math.floor(Math.random() * al.length)]).join('');
  for (let t = 0; t < 3000; t++) {
    const r = rnd(1 + Math.floor(Math.random() * 6)), m = rnd(1 + Math.floor(Math.random() * 8));
    if (solve(r, m) !== brute(r, m)) return `random failed ${r}/${m}`;
  }
  return true;
}

function dryRun() {
  const rn = 'aab', mag = 'baa';
  const tr = { steps: [] };
  const out = solve(rn, mag, tr);
  const rn2 = 'aa', mag2 = 'ab';
  const tr2 = { steps: [] };
  const out2 = solve(rn2, mag2, tr2);
  const rows = (t) => t.steps.map((s) => [s.i, `'${s.ch}'`, s.ok ? `available → use one, ${s.ch} left = ${s.left}` : `<b>${s.left === null ? 'not in magazine' : 'count is 0'} → return false</b>`, kv(s.map)]);
  return `
<h4>Example A: ${c('ransomNote = "aab"')}, ${c('magazine = "baa"')}</h4>
<p><b>Step 1 – count the magazine.</b> ${c('"baa"')} gives ${kv(tr.counts)}.</p>
${arr(mag, { label: 'magazine' })}
<p><b>Step 2 – spend letters for the note.</b></p>
${table(['i', 'note[i]', 'what happens', 'map after'], rows(tr))}
<p>Every letter was available. Output: <b>${c(String(out))}</b>.</p>
<h4>Example B (Example 2): ${c('ransomNote = "aa"')}, ${c('magazine = "ab"')}</h4>
<p>Counts: ${kv(tr2.counts)}.</p>
${table(["i", "note[i]", "what happens", "map after"], rows(tr2))}
<p>The second ${c("'a'")} finds a count of 0. Output: <b>${c(String(out2))}</b>. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 383,
  pattern: ['Hash Map', 'Counting'],
  explain: `
<p>You want to write a note (${c('ransomNote')}) by cutting letters out of a magazine (${c('magazine')}).</p>
<p>Return ${c('true')} if the magazine has <b>enough of every letter</b> to build the note. Each letter in the magazine can be used <b>only once</b>.</p>
<ul>
<li>Order does not matter. Only the <b>counts</b> of each letter matter.</li>
<li>Both strings have only lowercase English letters.</li>
</ul>
${note('info', `Example: note ${c('"aa"')}, magazine ${c('"ab"')} → ${c('false')}. The note needs two ${c("'a'")} but the magazine has only one.`)}`,

  intuition: `
<p>Think of the magazine as a <b>bag of letters</b>. First count how many of each letter the bag has. Then walk through the note and take one letter out of the bag for each character. If you ever reach into the bag and the letter is missing (or used up), the answer is ${c('false')}.</p>
${flow(['count magazine letters', 'for each note letter', 'count > 0? take one', 'else → false'])}
${arr('aab', { label: 'note', idx: false, hl: { 0: 'good', 1: 'good', 2: 'good' } })}
${arr('baa', { label: 'magazine', idx: false, hl: { 0: 'good', 1: 'good', 2: 'good' } })}
${cap('Every letter of the note is matched with a different letter of the magazine.')}
${note('key', `A HashMap (or an ${c('int[26]')}) from letter to count turns "is this letter still available?" into an O(1) check.`)}`,

  approaches: [
    {
      name: 'Count with a HashMap, then spend',
      code: '383',
      algorithm: [
        `Create an empty map ${c('mp')} from character to count.`,
        `For each character of ${c('magazine')}: ${c('mp[ch] = mp[ch] + 1')}.`,
        `For each character ${c('ch')} of ${c('ransomNote')}:`,
        `&nbsp;&nbsp;If ${c('ch')} is not in the map, or its count is ${c('<= 0')}, return ${c('false')}.`,
        `&nbsp;&nbsp;Otherwise decrease its count by 1.`,
        `Return ${c('true')}.`,
      ],
      complexity: {
        time: 'O(m + n)',
        space: 'O(1)',
        why: 'One pass over the magazine (m) and one over the note (n). The map has at most 26 keys (lowercase letters), so its size is constant.',
      },
      notes: note('tip', `Since there are only 26 letters, an ${c('int[26]')} array with ${c("ch - 'a'")} as the index does the same job without boxing ${c('Character')} and ${c('Integer')}. It is usually faster. A quick early exit: if ${c('ransomNote.length() > magazine.length()')}, return ${c('false')}.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Can I build the note from the magazine letters, using each magazine letter at most once? Only letter counts matter.'],
    ['Key observation', 'This is a counting problem. The note is possible exactly when, for every letter, count in note ≤ count in magazine.'],
    ['The approach', 'Count the magazine letters in a HashMap. Then walk the note and decrement the count for each letter. If a letter is missing or its count is already 0, return false.'],
    ['Complexity', 'O(m + n) time. O(1) extra space, because there are at most 26 different letters.'],
    ['Optimization', 'Use an int[26] instead of a HashMap for lowercase letters. Also return false early if the note is longer than the magazine.'],
    ['Edge cases', 'A letter that never appears in the magazine, and a letter that appears but not often enough (like "aa" vs "ab"). Both are handled by the same check.'],
  ],
};
