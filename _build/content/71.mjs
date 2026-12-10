import { c, arr, note, flow, table, cap, esc } from '../helpers.mjs';

// ---- Port of the user's stack solution ----
// Java's split("/") drops trailing empty strings; JS keeps them. They are skipped anyway.
function solve(path, trace) {
  const stack = [];
  const paths = path.split('/');
  trace && (trace.parts = paths.slice());
  for (const cur of paths) {
    let what;
    if (cur === '..') {
      if (stack.length) { what = `pop ${stack[stack.length - 1]}`; stack.pop(); }
      else what = 'stack empty → stay at root';
    } else if (cur !== '' && cur !== '.') { stack.push(cur); what = 'push'; }
    else what = 'skip';
    trace && trace.steps.push({ cur, what, stack: [...stack] });
  }
  let sb = '';
  for (const folder of stack) sb += '/' + folder;
  if (sb.length === 0) return '/';
  return sb;
}

// Reference: resolve with a different method (left-to-right with an array and explicit segments)
function ref(path) {
  const out = [];
  let i = 0;
  while (i < path.length) {
    while (i < path.length && path[i] === '/') i++;
    let j = i;
    while (j < path.length && path[j] !== '/') j++;
    const seg = path.slice(i, j);
    if (seg === '..') out.length && out.pop();
    else if (seg && seg !== '.') out.push(seg);
    i = j;
  }
  return '/' + out.join('/');
}

export function tests() {
  const ex = [
    ['/home/', '/home'],
    ['/home//foo/', '/home/foo'],
    ['/home/user/Documents/../Pictures', '/home/user/Pictures'],
    ['/../', '/'],
    ['/.../a/../b/c/../d/./', '/.../b/d'],
  ];
  for (const [p, want] of ex) if (solve(p) !== want) return `example failed ${p}`;
  if (solve('/') !== '/') return 'root failed';
  if (solve('/a/./b/../../c/') !== '/c') return 'mixed failed';
  if (solve('/..hidden/.') !== '/..hidden') return '"..hidden" should be a name';
  const segs = ['a', 'b', '.', '..', '...', '', '_x'];
  for (let t = 0; t < 3000; t++) {
    const n = Math.floor(Math.random() * 8);
    let p = '/' + Array.from({ length: n }, () => segs[Math.floor(Math.random() * segs.length)]).join('/');
    if (Math.random() < 0.3) p += '/';
    if (solve(p) !== ref(p)) return `random failed ${p}`;
  }
  return true;
}

function dryRun() {
  const p = '/.../a/../b/c/../d/./';
  const tr = { steps: [] };
  const out = solve(p, tr);
  const q = (x) => c(`"${x}"`);
  const rows = tr.steps.map((s) => [
    q(s.cur),
    s.what === 'skip' ? (s.cur === '' ? 'empty (from "//" or the leading "/") → skip' : '"." means "this folder" → skip') : s.what === 'push' ? 'a folder name → <b>push</b>' : s.what.startsWith('pop') ? `".." → go up: <b>${esc(s.what)}</b>` : s.what,
    s.stack.length ? arr(s.stack, { idx: false, hl: { [s.stack.length - 1]: 'focus' } }) : '<span class="kv">[ ]</span>',
  ]);
  return `
<p>Input: ${c('path = "' + p + '"')}. Expected output: ${q('/.../b/d')}.</p>
<p>${c('split("/")')} gives: ${tr.parts.filter((x, k, a) => k < a.length - 1 || x !== '').map(q).join(', ')}. (Java drops the empty part after the last ${c('/')}.)</p>
${table(['part', 'what happens', 'stack after'], rows)}
<p>Join the stack from bottom to top, each with a leading ${c('/')}: <b>${q(out)}</b>. ✔ Matches the expected answer.</p>
${note('info', `${q('...')} is a normal folder name. Only exactly ${q('.')} and ${q('..')} are special.`)}`;
}

export default {
  id: 71,
  pattern: ['Stack', 'String'],
  explain: `
<p>You get an absolute Unix path like ${c('"/home//foo/../bar/"')}. Return the <b>simplified</b> (canonical) path:</p>
<ul>
<li>${c('.')} means "the current folder" → ignore it.</li>
<li>${c('..')} means "go up one folder" (at the root, stay at the root).</li>
<li>Many slashes in a row count as one slash.</li>
<li>Any other name, even ${c('...')} or ${c('..a')}, is a normal folder name.</li>
</ul>
<p>The result starts with one ${c('/')}, has one ${c('/')} between folders, and no ${c('/')} at the end (unless it is just ${c('"/"')}).</p>`,

  intuition: `
<p>Walking into a folder and walking back out with ${c('..')} is "last in, first out". That is a <b>stack</b> of folder names.</p>
${flow(['split by "/"', '"" or "." → skip', '".." → pop (if any)', 'name → push', 'join with "/"'])}
${arr(['home', 'user', 'Documents'], { idx: false, label: 'stack', hl: { 2: 'focus' } })}
${cap('Reading "/home/user/Documents" pushes three names.')}
${arr(['home', 'user', 'Pictures'], { idx: false, label: 'stack', hl: { 2: 'good' } })}
${cap('".." pops "Documents", then "Pictures" is pushed → "/home/user/Pictures".')}
${note('key', `Splitting on ${c('/')} turns repeated slashes into empty strings. Skipping empty parts handles "//" for free.`)}`,

  approaches: [
    {
      name: 'Split on "/" + stack of folder names',
      code: '71',
      algorithm: [
        `Split ${c('path')} on ${c('"/"')}.`,
        `For each part:`,
        `&nbsp;&nbsp;If it is ${c('".."')}: pop the stack if it is not empty.`,
        `&nbsp;&nbsp;Else if it is not ${c('""')} and not ${c('"."')}: push it.`,
        `Build the answer by adding ${c('"/" + folder')} for each folder from bottom to top. (Iterating a Java ${c('Stack')} with for-each goes bottom → top.)`,
        `If the result is empty, return ${c('"/"')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'Splitting, the stack work and joining all touch each character a constant number of times. The parts and the stack use O(n) space.' },
      notes: note('tip', `This relies on a detail: for-each over ${c('java.util.Stack')} visits elements from the bottom (first pushed) to the top. With ${c('ArrayDeque')} used as a stack, for-each would go top → bottom, and the path would come out backwards. The commented-out ${c('if')} at the top of the loop can be deleted.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Turn a Unix path into canonical form: resolve ".", "..", and repeated slashes.'],
    ['Key observation', 'Going into folders and going back with ".." is last-in, first-out, so a stack of folder names fits.'],
    ['The approach', 'Split on "/". Skip empty parts and ".". On "..", pop if possible. Otherwise push the name. Then join the stack with "/" and a leading slash.'],
    ['Edge cases', '"/../" stays at root. "..." and "..a" are names, not commands. An empty result becomes "/". Trailing slashes produce empty parts that we skip.'],
    ['Complexity', 'O(n) time and O(n) space.'],
  ],
};
