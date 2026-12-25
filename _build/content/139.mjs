import { c, note, flow, table, cap, arr, esc } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
function wordBreak(s, wordDict, trace) {
  const set = new Set(wordDict);
  const dp = new Array(s.length + 1).fill(false);
  dp[0] = true;
  for (let i = 1; i <= s.length; i++) {
    const checks = [];
    for (let j = 0; j < i; j++) {
      const sub = s.substring(j, i);
      const hit = dp[j] && set.has(sub);
      checks.push({ j, dpj: dp[j], sub, inSet: set.has(sub) });
      if (hit) { dp[i] = true; break; }
    }
    trace && trace.push({ i, checks, val: dp[i] });
  }
  return dp[s.length];
}

// Independent reference: plain recursion, try every dictionary word as a prefix.
function brute(s, dict) {
  if (s === '') return true;
  for (const w of dict) if (s.startsWith(w) && brute(s.slice(w.length), dict)) return true;
  return false;
}

export function tests() {
  if (wordBreak('leetcode', ['leet', 'code']) !== true) return 'example 1 failed';
  if (wordBreak('applepenapple', ['apple', 'pen']) !== true) return 'example 2 failed';
  if (wordBreak('catsandog', ['cats', 'dog', 'sand', 'and', 'cat']) !== false) return 'example 3 failed';
  const letters = 'ab';
  const rw = (len) => Array.from({ length: len }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  for (let t = 0; t < 3000; t++) {
    const dict = [...new Set(Array.from({ length: 1 + Math.floor(Math.random() * 4) }, () => rw(1 + Math.floor(Math.random() * 3))))];
    const s = rw(1 + Math.floor(Math.random() * 12));
    if (wordBreak(s, dict) !== brute(s, dict)) return `mismatch s=${s} dict=${dict}`;
  }
  // long input stays fast (no exponential blow-up)
  if (wordBreak('a'.repeat(150) + 'b', ['a', 'aa', 'aaa', 'aaaa']) !== false) return 'long false case wrong';
  return true;
}

function dryRun() {
  const s = 'leetcode', dict = ['leet', 'code'];
  const tr = [];
  const out = wordBreak(s, dict, tr);
  const dp = [true, ...tr.map((x) => x.val)];
  const show = (x) => (x ? 'T' : 'F');
  const rows = tr.map((x) => {
    const tried = x.checks.filter((k) => k.dpj);
    const desc = tried.map((k) => `${c(`j=${k.j}`)} ${c(`"${k.sub}"`)} ${k.inSet ? '✔ in dict' : '✘'}`).join('<br>');
    return [c(`i = ${x.i}`), c(`"${esc(s.slice(0, x.i))}"`), desc, `<b>${show(x.val)}</b>`];
  });
  const dpCells = dp.map(show);
  const hl = {};
  dp.forEach((v, k) => { if (v) hl[k] = 'good'; });

  const tr2 = [];
  const out2 = wordBreak('catsandog', ['cats', 'dog', 'sand', 'and', 'cat'], tr2);
  const dp2 = [true, ...tr2.map((x) => x.val)];
  const hl2 = {};
  dp2.forEach((v, k) => { if (v) hl2[k] = 'good'; });
  hl2[9] = 'bad';
  return `
<p>Example 1: ${c('s = "leetcode"')}, ${c('wordDict = ["leet", "code"]')}. ${c('dp[i]')} = can the first ${c('i')} letters be split into words? ${c('dp[0] = true')} (the empty prefix).</p>
<p>For each ${c('i')} the inner loop tries every cut ${c('j')}. A cut works only when ${c('dp[j]')} is true <b>and</b> ${c('s[j … i)')} is a word. The table lists the cuts where ${c('dp[j]')} was true (for the others, ${c('&&')} short-circuits and the set isn't even checked).</p>
${table(['i', 'prefix', 'cuts tried with dp[j] = true', 'dp[i]'], rows)}
${arr(dpCells, { label: 'dp', hl })}
${cap(`dp[4] is true because "leet" is a word. dp[8] is true because dp[4] is true and "code" is a word.`)}
<h4>Example 3: why "catsandog" is false</h4>
${arr(dp2.map(show), { label: 'dp', hl: hl2 })}
${cap(`"cat" (dp[3]), "cats" (dp[4]), "cat|sand" and "cats|and" (dp[7]) all work. But from 7 the rest is "og", and from 3 or 4 nothing reaches the end. So dp[9] stays false.`)}
<p><b>Output:</b> ${c(String(out))} and ${c(String(out2))}. ✔ Both match.</p>`;
}

export default {
  id: 139,
  pattern: ['Dynamic Programming', 'String Segmentation'],
  explain: `
<p>Given a string ${c('s')} and a list of words, can ${c('s')} be cut into pieces so that <b>every piece is a dictionary word</b>? A word may be used many times.</p>
${note('info', `${c('s')} has up to 300 letters; words are up to 20 letters. Only lowercase letters.`)}`,

  intuition: `
<p>Ask a smaller question for every prefix: "can the first ${c('i')} letters be split?" Call the answer ${c('dp[i]')}.</p>
<p>The first ${c('i')} letters can be split exactly when there is some earlier cut ${c('j')} where:</p>
<ul>
<li>the first ${c('j')} letters can be split (${c('dp[j]')}), and</li>
<li>the piece from ${c('j')} to ${c('i')} is a word.</li>
</ul>
${flow(['dp[0] = true', 'for each end i', 'try every cut j', 'dp[j] &amp;&amp; word(j..i) → dp[i] = true', 'answer dp[n]'])}
${note('key', `Plain recursion ("try each word as a prefix, recurse on the rest") re-solves the same suffix many times and is exponential on inputs like ${c('"aaaa…ab"')}. The table solves each prefix once.`)}`,

  approaches: [
    {
      name: 'Bottom-up DP over prefixes',
      code: '139',
      algorithm: [
        `Put all words in a ${c('HashSet')} for O(1) lookups.`,
        `Make ${c('dp')} of size ${c('n + 1')}, all false. ${c('dp[0] = true')}.`,
        `For ${c('i = 1 … n')}, for ${c('j = 0 … i − 1')}:`,
        `&nbsp;&nbsp;If ${c('dp[j]')} and ${c('s.substring(j, i)')} is in the set, set ${c('dp[i] = true')} and ${c('break')}.`,
        `Return ${c('dp[n]')}.`,
      ],
      complexity: {
        time: 'O(n³) in Java',
        space: 'O(n + total dictionary size)',
        why: 'There are O(n²) (i, j) pairs. Each one builds a substring and hashes it, which costs O(i − j), so the worst case is O(n³). The set holds the dictionary; dp has n + 1 entries.',
      },
      notes:
        note('info', `The ${c('break')} is a nice touch: once one cut works, ${c('dp[i]')} is settled, so there's no point trying more. Also, ${c('dp[j] && …')} short-circuits, so the substring is only built when ${c('dp[j]')} is true.`) +
        note('tip', `Words are at most 20 letters, so ${c('j')} only needs to go back 20 places: loop ${c('j')} from ${c('max(0, i − 20)')}. That makes it about O(n · 20 · 20) instead of O(n³).`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Decide whether s can be split into a sequence of dictionary words, reusing words as needed.'],
    ['Subproblem', 'dp[i] = can the first i characters be segmented. dp[0] = true for the empty prefix.'],
    ['Transition', 'dp[i] is true if some j < i has dp[j] true and s[j..i) in the dictionary.'],
    ['Why a set', 'HashSet makes each dictionary check O(length) instead of scanning the whole list.'],
    ['Complexity', 'O(n²) pairs, each with an O(n) substring and hash, so O(n³) worst case; O(n) extra space. Capping j at the longest word length helps a lot.'],
    ['Why not recursion', 'Recursion without memo repeats suffixes and is exponential. With memo it is the same as this DP, top-down.'],
    ['Follow-up', 'Word Break II asks for all the sentences, which needs backtracking with memo on top of this.'],
  ],
};
