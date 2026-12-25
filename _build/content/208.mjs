import { c, note, flow, table, cap, esc } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
class TrieNode {
  constructor() { this.children = new Array(26).fill(null); this.isEnd = false; }
}
class Trie {
  constructor() { this.root = new TrieNode(); }
  insert(word) {
    let current = this.root;
    for (const ch of word) {
      const index = ch.charCodeAt(0) - 97;
      if (current.children[index] === null) current.children[index] = new TrieNode();
      current = current.children[index];
    }
    current.isEnd = true;
  }
  search(word) {
    let current = this.root;
    for (const ch of word) {
      const index = ch.charCodeAt(0) - 97;
      if (current.children[index] === null) return false;
      current = current.children[index];
    }
    return current.isEnd;
  }
  startsWith(prefix) {
    let current = this.root;
    for (const ch of prefix) {
      const index = ch.charCodeAt(0) - 97;
      if (current.children[index] === null) return false;
      current = current.children[index];
    }
    return true;
  }
}

// Independent reference: a plain Set of words
class RefTrie {
  constructor() { this.s = new Set(); }
  insert(w) { this.s.add(w); }
  search(w) { return this.s.has(w); }
  startsWith(p) { for (const w of this.s) if (w.startsWith(p)) return true; return false; }
}

export function tests() {
  const t = new Trie();
  const ops = [['insert', 'apple'], ['search', 'apple'], ['search', 'app'], ['startsWith', 'app'], ['insert', 'app'], ['search', 'app']];
  const want = [undefined, true, false, true, undefined, true];
  for (let i = 0; i < ops.length; i++) if (t[ops[i][0]](ops[i][1]) !== want[i]) return `example failed at op ${i}`;
  const rnd = (n) => Math.floor(Math.random() * n);
  const word = () => Array.from({ length: 1 + rnd(4) }, () => 'abc'[rnd(3)]).join('');
  for (let r = 0; r < 800; r++) {
    const a = new Trie(), b = new RefTrie();
    for (let k = 0; k < 40; k++) {
      const op = ['insert', 'search', 'startsWith'][rnd(3)], w = word();
      const x = a[op](w), y = b[op](w);
      if (op !== 'insert' && x !== y) return `${op}("${w}") mismatch`;
    }
  }
  return true;
}

// ---- trie diagram (SVG, same classes as the tree() helper) ----
export function trieSvg(root, { path = '', label = '' } = {}) {
  const nodes = [];
  let leaf = 0, maxD = 0;
  (function walk(n, ch, d, pre) {
    const kids = [];
    n.children.forEach((k, i) => { if (k) kids.push([k, String.fromCharCode(97 + i)]); });
    const me = { ch, d, pre, end: n.isEnd, kids: [] };
    maxD = Math.max(maxD, d);
    if (!kids.length) me.x = leaf++;
    else {
      for (const [k, kc] of kids) me.kids.push(walk(k, kc, d + 1, pre + kc));
      me.x = (me.kids[0].x + me.kids[me.kids.length - 1].x) / 2;
    }
    nodes.push(me);
    return me;
  })(root, '•', 0, '');
  const GX = 40, GY = 50, R = 15, PAD = 20;
  const W = Math.max(leaf, 1) * GX + PAD, H = maxD * GY + R * 2 + PAD + 12;
  const P = (n) => [PAD / 2 + R + 4 + n.x * GX, PAD + n.d * GY];
  let e = '', v = '';
  for (const n of nodes) {
    const [x1, y1] = P(n);
    for (const k of n.kids) {
      const [x2, y2] = P(k);
      const hot = path && path.startsWith(k.pre);
      e += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="te${hot ? ' hot' : ''}"/>`;
    }
    const onPath = path && n.d > 0 && path.startsWith(n.pre);
    const cls = n.d === 0 ? 'dim' : onPath ? 'focus' : n.end ? 'good' : '';
    v += `<g class="tnode ${cls}"><circle cx="${x1}" cy="${y1}" r="${R}"/><text x="${x1}" y="${y1 + 4}">${esc(n.ch)}</text>${n.end ? `<text x="${x1}" y="${y1 + R + 12}" class="tp">end</text>` : ''}</g>`;
  }
  return `<div class="gw">${label ? `<div class="al">${esc(label)}</div>` : ''}<svg class="tree" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="trie">${e}${v}</svg></div>`;
}

function walkTrace(t, w) {
  const rows = [];
  let cur = t.root;
  for (let i = 0; i < w.length; i++) {
    const idx = w.charCodeAt(i) - 97;
    if (!cur.children[idx]) { rows.push([c(w[i]), c(`${w[i]} - 'a' = ${idx}`), '<b>null</b> → return false']); return rows; }
    cur = cur.children[idx];
    rows.push([c(w[i]), c(`${w[i]} - 'a' = ${idx}`), `child exists → move down${cur.isEnd ? ' (this node is a word end)' : ''}`]);
  }
  return rows;
}

function dryRun() {
  const t = new Trie();
  const calls = [['insert', 'apple'], ['search', 'apple'], ['search', 'app'], ['startsWith', 'app'], ['insert', 'app'], ['search', 'app']];
  const rows = [];
  for (const [op, w] of calls) {
    const r = t[op](w);
    let what = '';
    if (op === 'insert') what = w === 'apple' ? 'creates 5 new nodes a→p→p→l→e, marks the last as end' : 'all 3 nodes already exist; just marks the 2nd p as end';
    else if (op === 'search') what = r ? `walk reaches the last letter and ${c('isEnd')} is true` : `walk reaches the last letter but ${c('isEnd')} is false`;
    else what = 'walk reaches the last letter → return true (no isEnd check)';
    rows.push([c(`${op}("${w}")`), what, `<b>${r === undefined ? '—' : r}</b>`]);
  }
  const t1 = new Trie(); t1.insert('apple');
  const t3 = new Trie(); ['apple', 'app', 'apt', 'bat'].forEach((w) => t3.insert(w));
  return `
<p>The official example. Each node has 26 child slots, one per letter. Green nodes have ${c('isEnd = true')}: a word ends there.</p>
${table(['call', 'what happens', 'returns'], rows)}
<h4>After ${c('insert("apple")')}, then ${c('search("app")')}</h4>
${trieSvg(t1.root, { path: 'app' })}
${cap(`The walk (blue) reaches the 2nd ${c('p')}, but that node is not a word end, so ${c('search("app")')} is false. ${c('startsWith("app")')} only needs the walk to succeed, so it's true.`)}
${table(['letter', 'slot', 'result'], walkTrace(t1, 'app'), { compact: true })}
<h4>A bigger trie: apple, app, apt, bat</h4>
${trieSvg(t3.root)}
${cap(`Words that share a prefix share nodes: ${c('apple')}, ${c('app')} and ${c('apt')} all reuse ${c('a → p')}. The root (•) holds no letter.`)}
<p><b>Output:</b> ${c('[null, null, true, false, true, null, true]')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 208,
  pattern: ['Design', 'Trie'],
  explain: `
<p>Build a ${c('Trie')} class for lowercase words with three methods:</p>
<ul>
<li>${c('insert(word)')}: store the word.</li>
<li>${c('search(word)')}: true only if this exact word was inserted.</li>
<li>${c('startsWith(prefix)')}: true if <b>any</b> inserted word begins with ${c('prefix')}.</li>
</ul>
${note('info', `The difference: after inserting ${c('"apple"')}, ${c('search("app")')} is false (nobody inserted "app"), but ${c('startsWith("app")')} is true.`)}`,

  intuition: `
<p>Store words as paths in a tree, one letter per edge. Words with the same start share the same path, so a prefix check just walks down the letters.</p>
${flow(['start at root', 'for each letter: go to child[letter]', 'missing child? → false', 'end: search checks isEnd, startsWith returns true'])}
${table(['method', 'walk fails', 'walk succeeds'], [
  ['insert', 'create the missing node', 'mark the last node isEnd = true'],
  ['search', 'false', 'return isEnd of the last node'],
  ['startsWith', 'false', 'true'],
], { compact: true })}
${note('key', `${c('isEnd')} is what separates "a word ends here" from "this is only part of a longer word". Without it, ${c('search')} and ${c('startsWith')} would give the same answer.`)}`,

  approaches: [
    {
      name: 'Array-of-26 children trie',
      code: '208',
      algorithm: [
        `${c('TrieNode')} has ${c('children = new TrieNode[26]')} and a flag ${c('isEnd')}. The constructor creates an empty ${c('root')}.`,
        `<b>insert</b>: start at ${c('root')}. For each char, ${c('index = c - \'a\'')}. If ${c('children[index]')} is null, create it. Move to it.`,
        `&nbsp;&nbsp;After the last char, set ${c('isEnd = true')}.`,
        `<b>search</b>: walk the same way. If a child is null, return false. After the last char, return ${c('current.isEnd')}.`,
        `<b>startsWith</b>: same walk, but return true at the end with no ${c('isEnd')} check.`,
      ],
      complexity: { time: 'O(L) per call', space: 'O(total letters × 26)', why: 'Each call looks at each of the L letters once, with an O(1) array lookup. Every new node holds a 26-slot array, so memory is 26 references per stored letter in the worst case.' },
      notes: note('tip', `${c('search')} and ${c('startsWith')} repeat the same walk. A common cleanup is one helper ${c('TrieNode find(String s)')} that returns the last node or null. Then ${c('search')} is ${c('n != null && n.isEnd')} and ${c('startsWith')} is ${c('n != null')}.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Store lowercase words so I can check an exact word and check whether any word starts with a prefix.'],
    ['Structure', 'A tree where each edge is a letter. Each node has 26 child slots and an isEnd flag.'],
    ['insert', 'Walk letter by letter, creating missing children, then mark the last node as a word end.'],
    ['search vs startsWith', 'Both walk the letters and fail on a missing child. search also needs isEnd on the last node; startsWith does not.'],
    ['Complexity', 'O(L) per operation, where L is the word length. Memory is up to 26 pointers per stored letter.'],
    ['Why not a HashSet', 'A set answers search in O(L), but a prefix check would need to scan every word. The trie answers both in O(L).'],
    ['Variation', 'If the alphabet were large or sparse, I would use a HashMap<Character, TrieNode> for children instead of an array.'],
  ],
};
