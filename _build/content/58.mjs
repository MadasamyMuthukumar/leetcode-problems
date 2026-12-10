import { c, arr, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(s, trace) {
  let end = s.length - 1;
  for (let i = end; i >= 0; i--) {
    trace && trace.push({ loop: 1, i, ch: s[i], stop: s[i] !== ' ' });
    if (s[i] !== ' ') { end = i; break; }
  }
  for (let i = end; i >= 0; i--) {
    trace && trace.push({ loop: 2, i, ch: s[i], stop: s[i] === ' ' });
    if (s[i] === ' ') return { len: end - i, end, startSpace: i };
  }
  return { len: end + 1, end, startSpace: -1 };
}
const run = (s) => solve(s).len;

function brute(s) {
  const w = s.trim().split(/ +/);
  return w[w.length - 1].length;
}

export function tests() {
  const ex = [['Hello World', 5], ['   fly me   to   the moon  ', 4], ['luffy is still joyboy', 6]];
  for (const [inp, out] of ex) if (run(inp) !== out) return `example failed "${inp}"`;
  const letters = 'ab ';
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 12);
    let s = Array.from({ length: n }, () => letters[Math.floor(Math.random() * 3)]).join('');
    if (!/[a-z]/.test(s)) s += 'a'; // constraint: at least one word
    if (run(s) !== brute(s)) return `random failed "${s}"`;
  }
  return true;
}

function dryRun() {
  const s = '   fly me   to   the moon  ';
  const tr = [];
  const r = solve(s, tr);
  const l1 = tr.filter((x) => x.loop === 1), l2 = tr.filter((x) => x.loop === 2);
  const hl = {};
  for (let k = r.startSpace + 1; k <= r.end; k++) hl[k] = 'good';
  for (let k = r.end + 1; k < s.length; k++) hl[k] = 'dim';
  hl[r.startSpace] = 'bad';
  const show = (ch) => (ch === ' ' ? '␣ (space)' : c(ch));
  return `
<p>Input: ${c('s = "' + s + '"')} (length ${s.length}).</p>
${arr(s, { hl, ptr: { [r.end]: 'end', [r.startSpace]: 'i' } })}
${cap('Grey = trailing spaces we skip. Green = the last word. Red = the space that stops loop 2.')}
<h4>Loop 1: skip trailing spaces (start at index ${s.length - 1})</h4>
${table(['i', 's[i]', 'not a space?', 'action'], l1.map((x) => [x.i, show(x.ch), x.stop ? 'yes' : 'no', x.stop ? `end = ${x.i}, break` : 'keep going']))}
<h4>Loop 2: walk back from end = ${r.end} until a space</h4>
${table(['i', 's[i]', 'is a space?', 'action'], l2.map((x) => [x.i, show(x.ch), x.stop ? 'yes' : 'no', x.stop ? `return end − i = ${r.end} − ${x.i} = ${r.len}` : 'keep going']))}
<p><b>Output: ${r.len}</b> (the word ${c('"moon"')}). ✔ Matches the expected output.</p>`;
}

export default {
  id: 58,
  pattern: ['String', 'Reverse Scan'],
  explain: `
<p>You get a sentence made of words and spaces. Return the <b>length of the last word</b>.</p>
<ul>
<li>A word is a group of letters with no spaces inside.</li>
<li>The string may have <b>extra spaces</b> at the start, at the end, or between words.</li>
<li>There is always at least one word.</li>
</ul>
${note('info', `${c('"   fly me   to   the moon  "')} → the last word is ${c('"moon"')}, so the answer is 4. The spaces after "moon" do not count.`)}`,

  intuition: `
<p>The last word is at the <b>end</b> of the string, so read the string <b>backwards</b>. Then we never need to look at the earlier words.</p>
${flow(['From the end, skip spaces', 'First letter found = end of last word', 'Keep going back until a space', 'Length = end − space position'])}
${arr('Hi moon  ', { hl: { 3: 'good', 4: 'good', 5: 'good', 6: 'good', 7: 'dim', 8: 'dim', 2: 'bad' }, ptr: { 6: 'end', 2: 'i' } })}
${cap(`Skip the 2 trailing spaces → ${c('end = 6')}. Walk back to the space at ${c('i = 2')}. Length = 6 − 2 = 4.`)}
${note('tip', `If loop 2 reaches the start without finding a space, the last word is also the first word. It starts at index 0, so its length is ${c('end + 1')}.`)}`,

  approaches: [
    {
      name: 'Scan from the end (two loops)',
      code: '58',
      algorithm: [
        `Set ${c('end = s.length − 1')}.`,
        `Loop 1: go from the end backwards. At the first character that is not a space, set ${c('end')} to that index and stop.`,
        `Loop 2: go from ${c('end')} backwards. At the first space at index ${c('i')}, return ${c('end − i')}.`,
        `If loop 2 finishes without seeing a space, return ${c('end + 1')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'In the worst case we read every character once from the right. No extra structures.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Return the number of letters in the last word, ignoring any trailing spaces.'],
    ['Simple option', 'trim() then split by spaces and take the last part. Easy, but it creates new strings and arrays: O(n) extra space.'],
    ['Better idea', 'The answer is at the end, so I scan from the right and never touch the rest of the string.'],
    ['The approach', 'First, skip trailing spaces to find where the last word ends. Then keep moving left until I hit a space or the start. The distance is the length.'],
    ['Complexity', 'O(n) time in the worst case, O(1) extra space.'],
    ['Edge cases', 'A single word with no spaces: loop 2 never returns, so I return end + 1. Trailing spaces: loop 1 skips them.'],
  ],
};
