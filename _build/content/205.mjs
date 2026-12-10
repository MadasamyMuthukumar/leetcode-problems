import { c, esc, arr, note, flow, table, cap, kv } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function solve(s, t, trace) {
  const mp = new Map();
  if (s.length !== t.length) return false;
  for (let i = 0; i < s.length; i++) {
    const c1 = s[i];
    const c2 = t[i];
    const before = new Map(mp);
    if (mp.has(c1)) {
      // Java: mp.get(c1) != c2 → Character vs char, unboxed and compared by value
      if (mp.get(c1) !== c2) {
        trace && trace.push({ i, c1, c2, before, act: `'${c1}' already maps to '${mp.get(c1)}', not '${c2}' → return false`, fail: true });
        return false;
      }
    } else if ([...mp.values()].includes(c2)) {
      trace && trace.push({ i, c1, c2, before, act: `'${c2}' is already the image of another letter → return false`, fail: true });
      return false;
    }
    const isNew = !mp.has(c1);
    mp.set(c1, c2);
    trace && trace.push({ i, c1, c2, before, act: isNew ? `new pair → store '${c1}' → '${c2}'` : `'${c1}' → '${c2}' matches ✓` });
  }
  return true;
}

function brute(s, t) {
  if (s.length !== t.length) return false;
  const sig = (x) => [...x].map((ch) => x.indexOf(ch)).join(',');
  return sig(s) === sig(t);
}

export function tests() {
  const ex = [['egg', 'add', true], ['f11', 'b23', false], ['paper', 'title', true], ['badc', 'baba', false]];
  for (const [s, t, want] of ex) if (solve(s, t) !== want) return `example failed ${s}/${t}`;
  const al = 'abc1 ';
  const rnd = (n) => Array.from({ length: n }, () => al[Math.floor(Math.random() * al.length)]).join('');
  for (let k = 0; k < 3000; k++) {
    const n = 1 + Math.floor(Math.random() * 7);
    const s = rnd(n), t = rnd(n);
    if (solve(s, t) !== brute(s, t)) return `random failed "${s}"/"${t}"`;
  }
  return true;
}

function dryRun() {
  const run = (s, t) => {
    const tr = [];
    const out = solve(s, t, tr);
    return { out, rows: tr.map((x) => [x.i, `'${esc(x.c1)}'`, `'${esc(x.c2)}'`, kv(x.before), x.fail ? `<b>${esc(x.act)}</b>` : esc(x.act)]) };
  };
  const a = run('paper', 'title');
  const b = run('badc', 'baba');
  return `
<h4>Example 3: ${c('s = "paper"')}, ${c('t = "title"')}</h4>
${arr('paper', { label: 's' })}
${arr('title', { label: 't' })}
${table(['i', 's[i]', 't[i]', 'map before', 'what happens'], a.rows)}
<p>All positions agree. Output: <b>${c(String(a.out))}</b>. ✔</p>
<h4>A tricky one: ${c('s = "badc"')}, ${c('t = "baba"')}</h4>
<p>Here every ${c('s')} letter is used consistently, but two different ${c('s')} letters try to map to the same ${c('t')} letter.</p>
${table(['i', 's[i]', 't[i]', 'map before', 'what happens'], b.rows)}
<p>${c("'d'")} is new, but ${c("'b'")} is already used by ${c("'b'")}. Output: <b>${c(String(b.out))}</b>. ✔ This is exactly the case the ${c('containsValue')} check catches.</p>`;
}

export default {
  id: 205,
  pattern: ['Hash Map', 'String'],
  explain: `
<p>You get two strings ${c('s')} and ${c('t')} of the same length. They are <b>isomorphic</b> if you can turn ${c('s')} into ${c('t')} by replacing letters, following these rules:</p>
<ul>
<li>Every copy of a letter must be replaced by the <b>same</b> letter.</li>
<li>Two <b>different</b> letters can't be replaced by the same letter.</li>
<li>A letter may map to itself.</li>
</ul>
${note('info', `${c('"egg"')} → ${c('"add"')}: e→a, g→d. ✔ &nbsp; ${c('"f11"')} → ${c('"b23"')}: '1' would need to become both '2' and '3'. ✘`)}
<p>The strings can contain any ASCII character (letters, digits, spaces, symbols).</p>`,

  intuition: `
<p>This is the same idea as Word Pattern (290), but with characters on both sides. Walk ${c('s')} and ${c('t')} together, and remember each pair ${c('s[i] → t[i]')} in a map.</p>
${arr('egg', { label: 's', idx: false, hl: { 0: 'focus', 1: 'good', 2: 'good' } })}
${arr('add', { label: 't', idx: false, hl: { 0: 'focus', 1: 'good', 2: 'good' } })}
${cap(`'e' ↔ 'a' and 'g' ↔ 'd'.`)}
${flow(['letter seen? → must map the same', 'new letter? → target must be unused', 'store pair'])}
${note('key', `The mapping must work in <b>both directions</b>. Checking only ${c('s → t')} would wrongly accept ${c('"ab"')} / ${c('"aa"')}.`)}`,

  approaches: [
    {
      name: 'One HashMap + containsValue check',
      code: '205',
      algorithm: [
        `If the lengths differ, return ${c('false')}.`,
        `For each index ${c('i')}, let ${c('c1 = s[i]')} and ${c('c2 = t[i]')}:`,
        `&nbsp;&nbsp;If ${c('c1')} is in the map and ${c('mp.get(c1) != c2')}, return ${c('false')}.`,
        `&nbsp;&nbsp;Else if ${c('c1')} is new but ${c('c2')} is already a value in the map, return ${c('false')}.`,
        `&nbsp;&nbsp;Put ${c('c1 → c2')} into the map.`,
        `Return ${c('true')}.`,
      ],
      complexity: {
        time: 'O(n · k)',
        space: 'O(k)',
        why: `n = string length, k = number of different characters (at most 128 for ASCII). ${c('containsValue')} scans the map, which has at most k entries. Since k is bounded, this is O(n) in practice.`,
      },
      notes: note('info', `Is ${c('mp.get(c1) != c2')} safe? Yes. ${c('mp.get(c1)')} is a ${c('Character')} object, but ${c('c2')} is a primitive ${c('char')}. When one side is a primitive, Java <b>unboxes</b> the object and compares the values. It would be a bug only if <b>both</b> sides were ${c('Character')} objects (then ${c('!=')} compares references). To get rid of ${c('containsValue')}, use a second map ${c('t → s')}, or two ${c('int[256]')} arrays.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Check if there is a one-to-one character mapping that turns s into t, position by position.'],
    ['Key observation', 'The mapping must be consistent (same char → same char) and injective (two chars can\'t map to one). So I need to check both directions.'],
    ['The approach', 'Walk both strings with a map s-char → t-char. If s[i] is known, its mapping must equal t[i]. If s[i] is new, t[i] must not already be used as a value.'],
    ['Java detail', 'mp.get(c1) != c2 compares a Character with a char, so Java unboxes and compares values. That is safe. Comparing two Character objects with != would not be.'],
    ['Complexity', 'O(n) time in practice: containsValue scans at most 128 entries. O(1) space for the bounded alphabet.'],
    ['Improvement', 'Use two arrays of size 256 (s→t and t→s), or store "last seen index" for each char in both strings and compare. Both make each step O(1).'],
  ],
};
