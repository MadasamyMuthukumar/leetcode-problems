import { c, note, flow, table, cap } from '../helpers.mjs';
import { trieSvg } from './208.mjs';

// ---- Faithful JS port of the user's Java code ----
class TrieNode {
  constructor() { this.children = new Array(26).fill(null); this.isEnd = false; }
}
class WordDictionary {
  constructor() { this.root = new TrieNode(); this.trace = null; }
  addWord(word) {
    let current = this.root;
    for (let i = 0; i < word.length; i++) {
      const index = word.charCodeAt(i) - 97;
      if (current.children[index] === null) current.children[index] = new TrieNode();
      current = current.children[index];
    }
    current.isEnd = true;
  }
  search(word) {
    return this.dfs(word, 0, this.root, '');
  }
  dfs(word, index, current, pre) {
    if (index === word.length) {
      this.trace && this.trace.push({ pre, kind: 'end', ok: current.isEnd });
      return current.isEnd;
    }
    const ch = word[index];
    if (ch !== '.') {
      const position = ch.charCodeAt(0) - 97;
      if (current.children[position] === null) {
        this.trace && this.trace.push({ pre, kind: 'miss', ch });
        return false;
      }
      this.trace && this.trace.push({ pre, kind: 'go', ch });
      return this.dfs(word, index + 1, current.children[position], pre + ch);
    } else {
      for (let k = 0; k < 26; k++) {
        const child = current.children[k];
        if (child !== null) {
          const l = String.fromCharCode(97 + k);
          this.trace && this.trace.push({ pre, kind: 'dot', ch: l });
          if (this.dfs(word, index + 1, child, pre + l)) return true;
        }
      }
      this.trace && this.trace.push({ pre, kind: 'dotfail' });
      return false;
    }
  }
}

// Independent reference: list of words + regex
class RefDict {
  constructor() { this.w = new Set(); }
  addWord(x) { this.w.add(x); }
  search(p) { const re = new RegExp('^' + p + '$'); for (const x of this.w) if (re.test(x)) return true; return false; }
}

export function tests() {
  const d = new WordDictionary();
  ['bad', 'dad', 'mad'].forEach((w) => d.addWord(w));
  const q = ['pad', 'bad', '.ad', 'b..'], want = [false, true, true, true];
  for (let i = 0; i < q.length; i++) if (d.search(q[i]) !== want[i]) return `example search("${q[i]}")`;
  const rnd = (n) => Math.floor(Math.random() * n);
  const word = () => Array.from({ length: 1 + rnd(4) }, () => 'abc'[rnd(3)]).join('');
  const pat = () => Array.from({ length: 1 + rnd(4) }, () => (rnd(3) === 0 ? '.' : 'abc'[rnd(3)])).join('');
  for (let r = 0; r < 800; r++) {
    const a = new WordDictionary(), b = new RefDict();
    for (let k = 0; k < 40; k++) {
      if (rnd(2)) { const w = word(); a.addWord(w); b.addWord(w); }
      else { const p = pat(); if (a.search(p) !== b.search(p)) return `search("${p}") mismatch`; }
    }
  }
  return true;
}

function traceRows(d, p) {
  d.trace = [];
  const r = d.search(p);
  const rows = d.trace.map((s) => {
    const at = c(s.pre === '' ? 'root' : s.pre);
    if (s.kind === 'go') return [at, c(`'${s.ch}'`), `letter → follow child ${c(s.ch)}`];
    if (s.kind === 'miss') return [at, c(`'${s.ch}'`), `child ${c(s.ch)} is null → <b>false</b>`];
    if (s.kind === 'dot') return [at, c(`'.'`), `dot → try child ${c(s.ch)}`];
    if (s.kind === 'dotfail') return [at, c(`'.'`), 'no child worked → false (back up)'];
    return [at, '(end of pattern)', s.ok ? `${c('isEnd')} is true → <b>true</b>` : `${c('isEnd')} is false → false`];
  });
  d.trace = null;
  return { r, rows };
}

function dryRun() {
  const d = new WordDictionary();
  ['bad', 'dad', 'mad'].forEach((w) => d.addWord(w));
  const qs = ['pad', 'bad', '.ad', 'b..'];
  const sum = qs.map((q) => { const { r } = traceRows(d, q); return [c(`search("${q}")`), `<b>${r}</b>`]; });
  const t1 = traceRows(d, '.ad');
  const t2 = traceRows(d, 'b..');
  const d2 = new WordDictionary();
  ['bad', 'bat', 'cab'].forEach((w) => d2.addWord(w));
  const t3 = traceRows(d2, '.a.');
  return `
<p>The official example. After ${c('addWord')} of ${c('bad')}, ${c('dad')}, ${c('mad')}, the trie looks like this (green = word end):</p>
${trieSvg(d.root)}
${table(['query', 'returns'], sum, { compact: true })}
<h4>${c('search(".ad")')}: the dot branches</h4>
${table(['at node', 'char', 'what happens'], t1.rows, { compact: true })}
${cap(`The dot tries children in a→z order. ${c('b')} is first and ${c('b → a → d')} is a word, so the search stops there with true. It never looks at ${c('d')} or ${c('m')}.`)}
<h4>${c('search("b..")')}</h4>
${table(['at node', 'char', 'what happens'], t2.rows, { compact: true })}
<h4>A case where the first branch fails: words bad, bat, cab; ${c('search(".a.")')}</h4>
${trieSvg(d2.root)}
${table(['at node', 'char', 'what happens'], t3.rows, { compact: true })}
${cap(`Both dots fan out. The first try ${c('b → a → d')} already ends on a word, so it returns true early.`)}
<p><b>Output:</b> ${c('[null, null, null, null, false, true, true, true]')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 211,
  pattern: ['Design', 'Trie', 'DFS'],
  explain: `
<p>Build a ${c('WordDictionary')} with:</p>
<ul>
<li>${c('addWord(word)')}: store a lowercase word.</li>
<li>${c('search(word)')}: true if some stored word matches. The pattern can contain ${c('.')}, which matches <b>any one letter</b>.</li>
</ul>
${note('info', `${c('.')} matches exactly one letter, so lengths must match: ${c('"b.."')} matches ${c('"bad"')} but not ${c('"ba"')} or ${c('"bads"')}. Patterns have at most 2 dots.`)}`,

  intuition: `
<p>Store the words in a trie (same as #208). A normal letter has one path to follow. A dot means "any child", so try <b>every</b> child and succeed if any of them finishes the match.</p>
${flow(['dfs(index, node)', 'end of word? → node.isEnd', "letter: go to that child (null → false)", "'.': try every non-null child"])}
${table(['char', 'children to try'], [['a letter', '1 (or 0 → false)'], ["'.'", 'up to 26']], { compact: true })}
${note('key', `The recursion is what handles the dot: each child is a separate "what if the dot is this letter" try. Return true as soon as one try works.`)}`,

  approaches: [
    {
      name: 'Trie + DFS for wildcards',
      code: '211',
      algorithm: [
        `${c('addWord')}: same as a trie insert. Walk the letters, create missing children, mark the last node ${c('isEnd')}.`,
        `${c('search(word)')} calls ${c('dfs(word, 0, root)')}.`,
        `In ${c('dfs')}: if ${c('index == word.length()')}, return ${c('current.isEnd')}.`,
        `If the char is a letter: return false if that child is null, else recurse into it with ${c('index + 1')}.`,
        `If the char is ${c("'.'")}: for every non-null child, recurse with ${c('index + 1')}. Return true on the first success. If none work, return false.`,
      ],
      complexity: { time: 'addWord O(L); search O(L) without dots, up to O(26² · L) with 2 dots', space: 'O(total letters × 26) for the trie, O(L) recursion', why: 'A plain letter follows one path. Each dot can branch up to 26 ways, and there are at most 2 dots, so the branching is bounded by 26².' },
      notes: note('info', `The ${c('// return false;')} after the if/else is leftover and unreachable: both branches already return. It's commented out, so it does no harm, but you can delete it.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Store words, then answer whether a pattern matches any word, where a dot matches any single letter.'],
    ['Structure', 'A trie, because words with shared prefixes share nodes and letter lookups are O(1).'],
    ['Handling the dot', 'DFS: for a letter, follow its one child; for a dot, try all non-null children and return true if any branch matches.'],
    ['End condition', 'When the pattern is used up, the match only counts if the current node is a word end.'],
    ['Complexity', 'O(L) for addWord. search is O(L) without dots; each dot can branch up to 26 ways, and the problem allows at most 2 dots.'],
    ['Alternative', 'Group words by length in a map and regex-check each one. Simpler, but each search scans every word of that length.'],
  ],
};
