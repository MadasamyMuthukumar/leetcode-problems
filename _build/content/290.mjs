import { c, esc, arr, note, flow, table, cap, kv } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (debug prints left out of the port) ----
function solve(pattern, s, trace) {
  const mp = new Map();
  const words = s.split(' ');
  if (words.length !== pattern.length) {
    trace && (trace.lenFail = { words: words.length, pattern: pattern.length });
    return false;
  }
  for (let i = 0; i < pattern.length; i++) {
    const c1 = pattern[i];
    const w1 = words[i];
    const before = new Map(mp);
    if (mp.has(c1)) {
      if (mp.get(c1) !== w1) {
        trace && trace.push({ i, c1, w1, before, act: `'${c1}' already maps to "${mp.get(c1)}", not "${w1}" → return false`, fail: true });
        return false;
      }
    } else if ([...mp.values()].includes(w1)) {
      trace && trace.push({ i, c1, w1, before, act: `"${w1}" is already taken by another letter → return false`, fail: true });
      return false;
    }
    const isNew = !mp.has(c1);
    mp.set(c1, w1);
    trace && trace.push({ i, c1, w1, before, act: isNew ? `new pair → store '${c1}' → "${w1}"` : `'${c1}' → "${w1}" matches ✓` });
  }
  return true;
}

// Brute force: two strings follow the same pattern iff their "first-occurrence index" signatures match.
function brute(pattern, s) {
  const words = s.split(' ');
  if (words.length !== pattern.length) return false;
  const sig = (xs) => xs.map((x) => xs.indexOf(x)).join(',');
  return sig([...pattern]) === sig(words);
}

export function tests() {
  const ex = [['abba', 'dog cat cat dog', true], ['abba', 'dog cat cat fish', false], ['aaaa', 'dog cat cat dog', false]];
  for (const [p, s, want] of ex) if (solve(p, s) !== want) return `example failed ${p}`;
  if (solve('aaa', 'aa aa aa aa') !== false) return 'length mismatch failed';
  const pal = 'abc', wal = ['dog', 'cat', 'fish'];
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 6);
    const p = Array.from({ length: n }, () => pal[Math.floor(Math.random() * 3)]).join('');
    const m = Math.random() < 0.85 ? n : 1 + Math.floor(Math.random() * 6);
    const s = Array.from({ length: m }, () => wal[Math.floor(Math.random() * 3)]).join(' ');
    if (solve(p, s) !== brute(p, s)) return `random failed ${p} / ${s}`;
  }
  return true;
}

function dryRun() {
  const run = (p, s) => {
    const tr = [];
    const out = solve(p, s, tr);
    const rows = tr.map((t) => [t.i, `'${t.c1}'`, `"${esc(t.w1)}"`, kv(t.before), t.fail ? `<b>${esc(t.act)}</b>` : esc(t.act)]);
    return { out, rows };
  };
  const a = run('abba', 'dog cat cat dog');
  const b = run('aaaa', 'dog cat cat dog');
  return `
<h4>Example 1: ${c('pattern = "abba"')}, ${c('s = "dog cat cat dog"')}</h4>
<p>Split gives 4 words, and the pattern has 4 letters, so the length check passes.</p>
${arr(['a', 'b', 'b', 'a'], { label: 'pattern' })}
${arr(['dog', 'cat', 'cat', 'dog'], { label: 'words' })}
${table(['i', 'letter', 'word', 'map before', 'what happens'], a.rows)}
<p>Every position agrees with the map. Output: <b>${c(String(a.out))}</b>. ✔</p>
<h4>Example 3: ${c('pattern = "aaaa"')}, same ${c('s')}</h4>
${table(['i', 'letter', 'word', 'map before', 'what happens'], b.rows)}
<p>At ${c('i = 1')}, ${c("'a'")} would need to mean both ${c('"dog"')} and ${c('"cat"')}. Output: <b>${c(String(b.out))}</b>. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 290,
  pattern: ['Hash Map', 'String'],
  explain: `
<p>You get a ${c('pattern')} like ${c('"abba"')} and a sentence ${c('s')} like ${c('"dog cat cat dog"')}.</p>
<p>Return ${c('true')} if the words of ${c('s')} follow the pattern. That means there is a <b>one-to-one</b> match between letters and words:</p>
<ul>
<li>Each letter always stands for the <b>same</b> word (${c("'a'")} can't be ${c('"dog"')} in one place and ${c('"cat"')} in another).</li>
<li>Two <b>different</b> letters can't stand for the same word (${c("'a'")} and ${c("'b'")} can't both be ${c('"dog"')}).</li>
<li>The number of words must equal the number of letters.</li>
</ul>
${note('info', `This "both directions" rule is called a <b>bijection</b>.`)}`,

  intuition: `
<p>Walk the pattern and the words side by side. Keep a map ${c('letter → word')} of the pairs you've decided so far.</p>
<ul>
<li>If the letter is already in the map, its word must be the same as now.</li>
<li>If the letter is new, the word must <b>not</b> already belong to some other letter.</li>
</ul>
${arr(['a', 'b', 'b', 'a'], { label: 'pattern', idx: false, hl: { 0: 'focus', 3: 'focus', 1: 'good', 2: 'good' } })}
${arr(['dog', 'cat', 'cat', 'dog'], { label: 'words', idx: false, hl: { 0: 'focus', 3: 'focus', 1: 'good', 2: 'good' } })}
${cap(`'a' ↔ "dog" and 'b' ↔ "cat". Same colour = same pair.`)}
${flow(['lengths equal?', 'letter in map? → word must match', 'new letter? → word must be unused', 'store pair'])}
${note('key', `Checking only one direction is the classic mistake. ${c('"ab"')} with ${c('"dog dog"')} passes the letter → word check but must return ${c('false')}. That is why the code also checks ${c('containsValue')}.`)}`,

  approaches: [
    {
      name: 'One HashMap + containsValue check',
      code: '290',
      algorithm: [
        `Split ${c('s')} on single spaces into ${c('words')}.`,
        `If ${c('words.length != pattern.length()')}, return ${c('false')}.`,
        `For each index ${c('i')}, let ${c('c1 = pattern[i]')} and ${c('w1 = words[i]')}:`,
        `&nbsp;&nbsp;If ${c('c1')} is in the map and ${c('mp.get(c1)')} is not equal to ${c('w1')}, return ${c('false')}.`,
        `&nbsp;&nbsp;Else if ${c('c1')} is new but ${c('w1')} is already a value in the map, return ${c('false')}.`,
        `&nbsp;&nbsp;Put ${c('c1 → w1')} into the map.`,
        `Return ${c('true')}.`,
      ],
      complexity: {
        time: 'O(n + m)',
        space: 'O(m)',
        why: `n = pattern length, m = length of s. Splitting is O(m). ${c('containsValue')} scans all values, but the map has at most 26 keys (one per letter), so each scan is constant-sized. Comparing words costs up to their length, which adds up to O(m).`,
      },
      notes: note('warn', `Your submitted code still has several ${c('System.out.println(...)')} debug lines inside the loop (and one commented out). LeetCode accepts it, but printing on every step slows the run down. Delete them before showing this code in an interview. Also note that ${c('equals')} is used to compare the strings — correct; ${c('!=')} would compare references and could fail.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Check if there is a one-to-one mapping between pattern letters and words, with matching lengths.'],
    ['Key observation', 'The mapping must hold in both directions. A letter maps to one word, and a word is used by only one letter.'],
    ['The approach', 'Split s into words and compare lengths. Then walk both together with a map letter → word. If the letter exists, the word must match. If the letter is new, the word must not already be a value in the map.'],
    ['Why containsValue is OK here', 'containsValue is linear in the map size, but the map has at most 26 keys, so it is effectively constant. In general I would use a second map word → letter for O(1) reverse lookup.'],
    ['Complexity', 'O(n + m) time, O(m) space for the words array.'],
    ['Edge cases', 'Different lengths ("aaa" vs 4 words), the same word for different letters ("ab" vs "dog dog"), and the same letter for different words.'],
  ],
};
