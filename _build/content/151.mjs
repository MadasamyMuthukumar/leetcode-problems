import { c, esc, arr, note, flow, table, cap } from '../helpers.mjs';

// ---- Port of 151a: split("\\s+") + rebuild + trim ----
// Java's split keeps a leading "" when the string starts with whitespace,
// and drops trailing "" entries. JS split keeps both, so drop trailing ones by hand.
function javaSplitWs(s) {
  const parts = s.split(/\s+/);
  while (parts.length && parts[parts.length - 1] === '') parts.pop();
  return parts;
}
function solveA(s, trace) {
  const str = javaSplitWs(s);
  trace && (trace.parts = [...str]);
  let res = '';
  for (let i = str.length - 1; i >= 0; i--) {
    res += str[i];
    if (i !== 0) res += ' ';
    trace && trace.steps.push({ i, word: str[i], res });
  }
  trace && (trace.beforeTrim = res);
  return res.trim();
}

// ---- Port of 151b: in-place on a char array ----
function reverse(arr, left, right) {
  while (left < right) {
    const t = arr[left];
    arr[left] = arr[right];
    arr[right] = t;
    left++;
    right--;
  }
}
function cleanSpaces(arr) {
  let i = 0, j = 0;
  const n = arr.length;
  while (i < n) {
    while (i < n && arr[i] === ' ') i++;
    while (i < n && arr[i] !== ' ') arr[j++] = arr[i++];
    while (i < n && arr[i] === ' ') i++;
    if (i < n) arr[j++] = ' ';
  }
  return j;
}
function solveB(s, trace) {
  const arr = [...s];
  const n = cleanSpaces(arr);
  trace && (trace.cleaned = arr.slice(0, n));
  reverse(arr, 0, n - 1);
  trace && (trace.reversed = arr.slice(0, n));
  let start = 0;
  for (let end = 0; end <= n; end++) {
    if (end === n || arr[end] === ' ') {
      reverse(arr, start, end - 1);
      trace && trace.words.push({ start, end: end - 1, after: arr.slice(0, n) });
      start = end + 1;
    }
  }
  return arr.slice(0, n).join('');
}

const brute = (s) => s.trim().split(/ +/).reverse().join(' ');

export function tests() {
  const ex = [
    ['the sky is blue', 'blue is sky the'],
    ['  hello world  ', 'world hello'],
    ['a good   example', 'example good a'],
  ];
  for (const [s, out] of ex) {
    if (solveA(s) !== out) return `151a example failed "${s}"`;
    if (solveB(s) !== out) return `151b example failed "${s}"`;
  }
  const chars = 'abAB01  ';
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 15);
    let s = Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    if (!s.trim()) s += 'x'; // at least one word (constraint)
    const b = brute(s);
    if (solveA(s) !== b) return `151a random failed "${s}"`;
    if (solveB(s) !== b) return `151b random failed "${s}"`;
  }
  return true;
}

const q = (s) => c(`"${s}"`);

function dryRun() {
  const s = '  hello world  ';
  const ta = { steps: [] };
  const outA = solveA(s, ta);
  const tb = { words: [] };
  const outB = solveB(s, tb);

  const partsShown = ta.parts.map((p) => q(p)).join(', ');
  const rowsA = ta.steps.map((st) => [st.i, q(st.word), q(st.res)]);

  const ptrsFor = (a, s0, e0) => {
    const p = {};
    p[s0] = s0 === e0 ? 'start,end' : 'start';
    if (s0 !== e0) p[e0] = 'end';
    return p;
  };
  const hlRange = (a, b) => {
    const h = {};
    for (let k = a; k <= b; k++) h[k] = 'focus';
    return h;
  };

  return `
<p>Input: ${q(s)} (two spaces before and after). Expected output: ${q('world hello')}.</p>
<h4>Approach 1: split + rebuild</h4>
<p><b>Step 1.</b> ${c('s.split("\\\\s+")')} gives <b>${ta.parts.length}</b> parts: ${partsShown}. The leading spaces create an empty first part ${q('')}. The trailing spaces do not create a part, because Java drops empty parts at the end.</p>
<p><b>Step 2.</b> Walk the parts from the last to the first:</p>
${table(['i', 'str[i]', 'res after this step'], rowsA)}
<p><b>Step 3.</b> Before trim, ${c('res')} is ${q(ta.beforeTrim)}. The empty first part left one extra space at the end. ${c('trim()')} removes it, so we return <b>${q(outA)}</b>. ✔</p>
${note('key', `This is why ${c('trim()')} at the end is needed. Without it, inputs with leading spaces would give an answer with a trailing space.`)}

<h4>Approach 2: in-place on a char array</h4>
<p><b>Step 1 – clean spaces.</b> ${c('cleanSpaces')} copies each word to the front with exactly one space between words. New length ${c('n = ' + tb.cleaned.length)}.</p>
${arr(tb.cleaned)}
<p><b>Step 2 – reverse everything</b> (index 0 to ${tb.cleaned.length - 1}). The word order is now right, but each word is backwards.</p>
${arr(tb.reversed)}
<p><b>Step 3 – reverse each word.</b> We find each word by stopping at a space or at ${c('end == n')}.</p>
${tb.words
  .map(
    (w, k) => `<p>Word ${k + 1}: reverse index ${w.start} to ${w.end}.</p>${arr(w.after, { hl: hlRange(w.start, w.end), ptr: ptrsFor(w.after, w.start, w.end) })}`
  )
  .join('')}
<p>Return the first ${c('n')} characters: <b>${q(outB)}</b>. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 151,
  pattern: ['String', 'Two Pointers'],
  explain: `
<p>You get a sentence ${c('s')}. A <b>word</b> is a group of characters with no spaces inside.</p>
<p>Return a new sentence with the words in <b>reverse order</b>. The letters inside each word stay the same.</p>
<ul>
<li>The input may have spaces at the start, at the end, or many spaces between words.</li>
<li>The output must have <b>no</b> spaces at the start or end, and <b>exactly one</b> space between words.</li>
</ul>
${note('info', `Example: ${q('  hello world  ')} → ${q('world hello')}.`)}`,

  intuition: `
<p>There are two parts to this problem: <b>reverse the word order</b>, and <b>clean up the spaces</b>.</p>
<p><b>Idea 1 (easy):</b> cut the sentence into a list of words, then join the list from the back to the front.</p>
${flow([q('  hello world  '), 'split on spaces', `[ ${q('')}, ${q('hello')}, ${q('world')} ]`, 'join backwards + trim', q('world hello')])}
<p><b>Idea 2 (in-place, no extra list):</b> a neat trick. If you reverse the <b>whole</b> string, the words land in the right order, but each word is spelled backwards. Then reverse each word again to fix its spelling.</p>
${arr('hello world', { idx: false, label: 'start' })}
${arr('dlrow olleh', { idx: false, label: 'reverse all', hl: { 0: 'focus', 1: 'focus', 2: 'focus', 3: 'focus', 4: 'focus', 6: 'focus', 7: 'focus', 8: 'focus', 9: 'focus', 10: 'focus' } })}
${arr('world hello', { idx: false, label: 'reverse words', hl: { 0: 'good', 1: 'good', 2: 'good', 3: 'good', 4: 'good', 6: 'good', 7: 'good', 8: 'good', 9: 'good', 10: 'good' } })}
${cap('Reversing twice: first the whole sentence, then each word. Before this, we squeeze out the extra spaces.')}
${note('key', `Reversing the whole string and then each word gives the words in reverse order. This works in O(1) extra space in languages with mutable strings (like C++). In Java, strings can't be changed, so we copy to a ${c('char[]')} first.`)}`,

  approaches: [
    {
      name: 'Split into words and join backwards',
      code: '151a',
      algorithm: [
        `Split ${c('s')} on one or more spaces with ${c('s.split("\\\\s+")')}. If ${c('s')} starts with spaces, the first part is an empty string ${q('')}.`,
        `Create an empty result ${c('res')}.`,
        `Go through the parts from the last one to the first one. Add the part to ${c('res')}. If it is not the first part (${c('i != 0')}), add one space after it.`,
        `Return ${c('res.trim()')}. The trim removes the extra space that the empty first part can leave at the end.`,
      ],
      complexity: {
        time: 'O(n)',
        space: 'O(n)',
        why: `Splitting and joining touch each character a constant number of times. The array of words and the result use O(n) space. (Building ${c('res')} with ${c('+=')} copies the string each time; a ${c('StringBuilder')} is the safer choice for very long inputs.)`,
      },
    },
    {
      name: 'In-place: clean spaces, reverse all, reverse each word',
      code: '151b',
      algorithm: [
        `Copy ${c('s')} into a ${c('char[] arr')}.`,
        `<b>Clean spaces</b> with two pointers: ${c('i')} reads, ${c('j')} writes. Skip spaces, copy a word, skip spaces again, and if more text follows, write exactly one space. The new length is ${c('n = j')}.`,
        `<b>Reverse</b> the whole range ${c('arr[0..n-1]')}.`,
        `<b>Reverse each word</b>: keep ${c('start')} at the beginning of the current word. Move ${c('end')} forward. When ${c('end == n')} or ${c('arr[end] == \' \'')}, reverse ${c('arr[start..end-1]')} and set ${c('start = end + 1')}.`,
        `Return ${c('new String(arr, 0, n)')}.`,
      ],
      complexity: {
        time: 'O(n)',
        space: 'O(n)',
        why: `Each step is one pass over the array. The only extra memory is the ${c('char[]')} copy (needed because Java strings are immutable). In C++ this would be O(1) extra space.`,
      },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'I need to reverse the order of words. I must also drop leading and trailing spaces and keep exactly one space between words.'],
    ['Simple approach', 'Split on one or more spaces, then join the words from the end to the start. That is O(n) time and O(n) space. In Java, split keeps an empty first part when the string starts with spaces, so I trim the result at the end.'],
    ['Follow-up: in-place', 'If the string were mutable, I can do it with O(1) extra space. First, compact the spaces with a read pointer and a write pointer. Then reverse the whole array. Then reverse each word back.'],
    ['Why the double reverse works', 'Reversing the whole sentence puts the last word first, but spelled backwards. Reversing each word again fixes the spelling, and the word order stays reversed.'],
    ['Complexity', 'Both versions run in O(n) time. The split version uses O(n) extra space. The in-place version uses O(1) extra space beyond the char array copy Java forces on us.'],
    ['Edge cases', 'Leading/trailing spaces, many spaces between words, a single word, and a single character. All are handled by the space cleaning step (or by split + trim).'],
  ],
};
