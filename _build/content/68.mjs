import { c, esc, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (debug print removed from the port) ----
function solve(words, maxWidth, trace) {
  const result = [];
  let i = 0, j = 0;
  const n = words.length;
  while (i < n) {
    let letters = 0;
    j = i;
    while (j < n && letters + words[j].length + (j - i) <= maxWidth) {
      letters += words[j].length;
      j++;
    }
    let line = '';
    const totalSpaces = maxWidth - letters;
    const totalGaps = j - i - 1;
    let mode, spacePerGap = '', extraSpaces = '';
    if (j === n || totalGaps === 0) {
      mode = j === n ? 'last line → left-justify' : 'one word → left-justify';
      for (let k = i; k < j; k++) {
        line += words[k];
        if (k < j - 1) line += ' ';
      }
      for (let space = line.length; space < maxWidth; space++) line += ' ';
    } else {
      mode = 'full-justify';
      spacePerGap = Math.floor(totalSpaces / totalGaps);
      extraSpaces = totalSpaces % totalGaps;
      for (let k = i; k < j; k++) {
        line += words[k];
        if (k < j - 1) {
          let count = spacePerGap;
          if (k - i < extraSpaces) count++;
          for (let space = 0; space < count; space++) line += ' ';
        }
      }
    }
    trace && trace.push({ i, j, words: words.slice(i, j), letters, totalSpaces, totalGaps, spacePerGap, extraSpaces, mode, line });
    result.push(line);
    i = j;
  }
  return result;
}

// Independent brute force following the statement rules
function brute(words, W) {
  const lines = [];
  let cur = [];
  for (const w of words) {
    const len = cur.reduce((a, x) => a + x.length, 0) + cur.length; // letters + spaces incl. new one
    if (cur.length && len + w.length > W) { lines.push(cur); cur = []; }
    cur.push(w);
  }
  lines.push(cur);
  return lines.map((ln, idx) => {
    if (idx === lines.length - 1 || ln.length === 1) return ln.join(' ').padEnd(W, ' ');
    const letters = ln.join('').length;
    const gaps = ln.length - 1;
    let sp = W - letters;
    let out = '';
    for (let g = 0; g < ln.length; g++) {
      out += ln[g];
      if (g < gaps) {
        const take = Math.ceil(sp / (gaps - g));
        out += ' '.repeat(take);
        sp -= take;
      }
    }
    return out;
  });
}

export function tests() {
  const ex = [
    [['This', 'is', 'an', 'example', 'of', 'text', 'justification.'], 16, ['This    is    an', 'example  of text', 'justification.  ']],
    [['What', 'must', 'be', 'acknowledgment', 'shall', 'be'], 16, ['What   must   be', 'acknowledgment  ', 'shall be        ']],
    [
      ['Science', 'is', 'what', 'we', 'understand', 'well', 'enough', 'to', 'explain', 'to', 'a', 'computer.', 'Art', 'is', 'everything', 'else', 'we', 'do'],
      20,
      ['Science  is  what we', 'understand      well', 'enough to explain to', 'a  computer.  Art is', 'everything  else  we', 'do                  '],
    ],
  ];
  for (const [w, W, out] of ex) if (JSON.stringify(solve(w, W)) !== JSON.stringify(out)) return `example failed W=${W}`;
  const al = 'abcde';
  for (let t = 0; t < 3000; t++) {
    const W = 1 + Math.floor(Math.random() * 15);
    const n = 1 + Math.floor(Math.random() * 10);
    const words = Array.from({ length: n }, () => {
      const L = 1 + Math.floor(Math.random() * W);
      return Array.from({ length: L }, () => al[Math.floor(Math.random() * al.length)]).join('');
    });
    const a = solve(words, W), b = brute(words, W);
    if (JSON.stringify(a) !== JSON.stringify(b)) return `random failed ${JSON.stringify(words)} W=${W}`;
    if (a.some((l) => l.length !== W)) return `bad width ${JSON.stringify(words)}`;
  }
  return true;
}

// show spaces as visible dots
const vis = (s) => `<code class="vis">${esc(s).replace(/ /g, '·')}</code>`;

function dryRun() {
  const words = ['This', 'is', 'an', 'example', 'of', 'text', 'justification.'];
  const W = 16;
  const tr = [];
  const out = solve(words, W, tr);
  const rows = tr.map((t) => [
    `${t.i}..${t.j - 1}`,
    t.words.map((w) => c(w)).join(' '),
    t.letters,
    t.totalSpaces,
    t.totalGaps,
    t.spacePerGap === '' ? '—' : t.spacePerGap,
    t.extraSpaces === '' ? '—' : t.extraSpaces,
    t.mode,
    vis(t.line),
  ]);
  const t0 = tr[0];
  return `
<p>Input: ${c('words = ["This","is","an","example","of","text","justification."]')}, ${c('maxWidth = 16')}. Dots ${c('·')} show spaces.</p>
<p><b>How the first line is packed.</b> Start at ${c('i = 0')}. Add words while ${c('letters + words[j].length() + (j − i) ≤ 16')} (the ${c('j − i')} part counts one space before each new word):</p>
<ul>
<li>"This": 0 + 4 + 0 = 4 ≤ 16 → take it. letters = 4</li>
<li>"is": 4 + 2 + 1 = 7 ≤ 16 → take it. letters = 6</li>
<li>"an": 6 + 2 + 2 = 10 ≤ 16 → take it. letters = 8</li>
<li>"example": 8 + 7 + 3 = 18 &gt; 16 → stop. ${c('j = 3')}</li>
</ul>
<p>So ${c('totalSpaces = 16 − ' + t0.letters + ' = ' + t0.totalSpaces)} spaces go into ${c('totalGaps = ' + t0.totalGaps)} gaps: ${t0.spacePerGap} each, ${t0.extraSpaces} extra.</p>
${table(['words i..j−1', 'words', 'letters', 'totalSpaces', 'totalGaps', 'spacePerGap', 'extraSpaces', 'case', 'line'], rows)}
<p>Output:</p>
<pre class="out">${out.map((l) => esc('"' + l + '"')).join('\n')}</pre>
<p>✔ Matches the expected answer. Every line is exactly 16 characters.</p>`;
}

export default {
  id: 68,
  pattern: ['String', 'Simulation', 'Greedy'],
  explain: `
<p>You get a list of words and a line width ${c('maxWidth')}. Arrange the words into lines, like a word processor with "justify" turned on.</p>
<ul>
<li><b>Pack greedily:</b> put as many words as fit on each line, with at least one space between words.</li>
<li><b>Every line must be exactly</b> ${c('maxWidth')} characters long. Fill it with extra spaces.</li>
<li><b>Normal lines:</b> spread the spaces between the words as evenly as possible. If they don't divide evenly, the <b>left</b> gaps get one more space.</li>
<li><b>The last line</b>, and <b>any line with only one word</b>: put words on the left with single spaces, then pad the right side with spaces.</li>
</ul>`,

  intuition: `
<p>Handle one line at a time. Each line has two jobs:</p>
${flow(['1. Choose words that fit', '2. Count spaces to add', '3. Spread them (or left-justify)'])}
<p><b>Choosing words.</b> A line with words ${c('i..j−1')} needs ${c('letters + (number of words − 1)')} characters at minimum, because each gap needs at least one space. Keep adding words while this stays ≤ ${c('maxWidth')}.</p>
<p><b>Spreading spaces.</b> Say a line has 8 letters, width 16 and 2 gaps. We must place ${c('16 − 8 = 8')} spaces into 2 gaps → 4 and 4. With 3 gaps and 10 spaces: ${c('10 / 3 = 3')} each, remainder ${c('10 % 3 = 1')}, so the first gap gets 4.</p>
<div class="tw"><pre class="out">${solve(['This', 'is', 'an', 'example', 'of', 'text', 'justification.'], 16)
  .map((l, k) => esc(l).replace(/ /g, '·') + ['   ← 8 spaces, 2 gaps: 4 + 4', '   ← 3 spaces, 2 gaps: 2 + 1 (extra goes left)', '   ← last line: single spaces, pad right'][k])
  .join('\n')}</pre></div>
${cap('Dots are spaces. Even split first, then the leftover spaces go to the leftmost gaps.')}
${note('warn', `Your submitted code still has a debug line ${c('System.out.println("COunt "+count);')} inside the spacing loop. LeetCode still accepts it, but it prints to the console on every gap and slows the run down. Delete it (and the commented-out prints) before showing this code in an interview.`)}
${note('key', `${c('spacePerGap = totalSpaces / totalGaps')} and ${c('extraSpaces = totalSpaces % totalGaps')}. Gap number ${c('k − i')} gets one extra space if ${c('k − i < extraSpaces')}.`)}`,

  approaches: [
    {
      name: 'Greedy line packing + space distribution',
      code: '68',
      algorithm: [
        `Start with ${c('i = 0')} (first word of the current line).`,
        `<b>Pack:</b> set ${c('letters = 0')}, ${c('j = i')}. While ${c('j < n')} and ${c('letters + words[j].length() + (j − i) ≤ maxWidth')}, add ${c('words[j].length()')} to ${c('letters')} and increase ${c('j')}. Words ${c('i..j−1')} form this line.`,
        `Compute ${c('totalSpaces = maxWidth − letters')} and ${c('totalGaps = j − i − 1')}.`,
        `<b>Last line or one word</b> (${c('j == n')} or ${c('totalGaps == 0')}): join the words with single spaces, then add spaces on the right until the length is ${c('maxWidth')}.`,
        `<b>Otherwise:</b> ${c('spacePerGap = totalSpaces / totalGaps')}, ${c('extraSpaces = totalSpaces % totalGaps')}. After each word except the last, add ${c('spacePerGap')} spaces, plus one more if this is one of the first ${c('extraSpaces')} gaps.`,
        `Add the line to the result. Set ${c('i = j')} and repeat until all words are used.`,
      ],
      complexity: {
        time: 'O(n · maxWidth)',
        space: 'O(n · maxWidth)',
        why: `Each output line has maxWidth characters, and there are at most n lines. Building each character takes constant time (ignoring the extra copying of ${c('String +=')}; a ${c('StringBuilder')} avoids it). The output itself takes that much space.`,
      },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'I pack words greedily into lines of exactly maxWidth. Normal lines spread spaces evenly with extras on the left. The last line and single-word lines are left-justified.'],
    ['Packing a line', 'From word i, I keep adding words while letters + next word + one space per gap fits in maxWidth. That gives me the words i..j−1.'],
    ['Distributing spaces', 'totalSpaces = maxWidth − letters, gaps = words − 1. Each gap gets totalSpaces / gaps, and the first totalSpaces % gaps gaps get one more.'],
    ['Special cases', 'If it is the last line or there is only one word, I join with single spaces and pad the right. This also avoids dividing by zero gaps.'],
    ['Complexity', 'Linear in the size of the output: O(n · maxWidth) time and space.'],
    ['Code quality', 'I would use a StringBuilder per line, and I would remove any debug printing before submitting.'],
  ],
};
