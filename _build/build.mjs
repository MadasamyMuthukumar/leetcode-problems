// Assembles ../leetcode-notebook.html from raw.json (official statements), code/*.java.txt (user's code)
// and content/*.mjs (explanations, diagrams, dry runs, interview scripts).
import fs from 'fs';
import { esc } from './helpers.mjs';

const ORDER = [26, 27, 88, 80, 169, 229, 189, 121, 122, 55, 45, 274, 380, 238, 134, 135, 42, 11, 13, 12, 58, 14, 151, 6, 28, 68, 125, 392, 1, 167, 15, 209, 3, 30, 76,
  // batch 2 (new-problems-2, then new-problems-1)
  36, 383, 290, 205, 242, 202, 219, 128, 48, 73, 289, 228, 56, 57, 452, 20, 678, 71, 155, 150, 224,
  141, 21, 2, 138, 206, 92, 25, 19, 83, 82, 61, 86, 146,
  // batch 3 (new-problems-1, Dec 22)
  104, 100, 226, 101, 112, 105, 106, 116, 117, 114, 53, 918, 35, 34, 4, 9, 66, 50, 69, 70, 300,
  200, 130, 909, 102, 199, 530, 230, 17, 77, 39, 51, 52, 22, 79, 123, 188, 207, 210, 108,
  // batch 4 (new-problems-1, Dec 25)
  148, 23, 153, 215, 637, 103, 98, 133, 433, 127, 208, 373, 198, 139, 322, 149, 172, 46, 211, 5, 120, 64, 74, 912];
const raw = JSON.parse(fs.readFileSync('raw.json', 'utf8'));
const IMG = {
  11: 'data:image/jpeg;base64,' + fs.readFileSync('img/11.jpg').toString('base64'),
  42: 'data:image/png;base64,' + fs.readFileSync('img/42.png').toString('base64'),
};
// Problems with several images: img/<id>-<k>.<ext>, k = 1.. in statement order.
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif' };
const IMGS = {};
for (const f of fs.readdirSync('img')) {
  const m = f.match(/^(\d+)-(\d+)\.(\w+)$/);
  if (!m) continue;
  (IMGS[m[1]] ||= [])[+m[2] - 1] = `data:${MIME[m[3].toLowerCase()]};base64,` + fs.readFileSync('img/' + f).toString('base64');
}

// ---------- Java syntax highlighting (build time) ----------
const KW = new Set('abstract assert boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long new package private protected public return short static super switch this throw throws try void volatile while var null true false'.split(' '));
function hlJava(src) {
  const re = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+\b)|([A-Za-z_]\w*)|([\s\S])/g;
  let out = '', m;
  while ((m = re.exec(src))) {
    const [t, com, str, num, word] = m;
    if (com) out += `<span class="tc">${esc(com)}</span>`;
    else if (str) out += `<span class="ts">${esc(str)}</span>`;
    else if (num) out += `<span class="tn">${num}</span>`;
    else if (word) {
      if (KW.has(word)) out += `<span class="tk">${word}</span>`;
      else if (/^[A-Z]/.test(word)) out += `<span class="tt">${word}</span>`;
      else if (src[re.lastIndex] === '(') out += `<span class="tf">${word}</span>`;
      else out += word;
    } else out += esc(t);
  }
  return out;
}

// ---------- LeetCode statement splitting ----------
function splitStatement(id) {
  let html = raw[id].content;
  if (IMG[id]) html = html.replace(/<img[^>]*src="[^"]+"[^>]*>/g, `<img alt="Diagram from the original problem" src="${IMG[id]}">`);
  if (IMGS[id]) { let k = 0; html = html.replace(/<img[^>]*src="[^"]+"[^>]*>/g, () => `<img alt="Diagram from the original problem" src="${IMGS[id][k++]}">`); }
  if (/<img[^>]*src="http/.test(html)) throw new Error(`#${id}: statement has a remote image; download it to img/${id}-<k>.<ext>`);
  html = html.replace(/ style="[^"]*"/g, '');
  const i = html.search(/<p><strong class="example">Example 1/);
  const j = html.search(/<p><strong>Constraints/);
  const stmt = html.slice(0, i).replace(/(<p>&nbsp;<\/p>\s*)+$/g, '');
  const examplesHtml = html.slice(i, j);
  const tail = html.slice(j);
  // examples: split on "Example N:" headers
  const parts = examplesHtml.split(/<p><strong class="example">(Example \d+):<\/strong><\/p>/).slice(1);
  const examples = [];
  for (let k = 0; k < parts.length; k += 2) examples.push({ name: parts[k], body: parts[k + 1].replace(/(<p>&nbsp;<\/p>\s*)+$/g, '').trim() });
  const fu = tail.search(/<strong>Follow[- ]?up:?<\/strong>/);
  const constraints = (fu >= 0 ? tail.slice(0, fu) : tail).replace(/<p><strong>Constraints:<\/strong><\/p>/, '').replace(/(<p>&nbsp;<\/p>\s*)+$/g, '').replace(/<p>\s*$/, '').trim();
  let followUp = fu >= 0 ? tail.slice(fu).replace(/<strong>Follow[- ]?up:?<\/strong>/, '').replace(/<\/?p>/g, '').trim() : '';
  const text = (stmt + ' ' + constraints).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  return { stmt, examples, constraints, followUp, text };
}

// ---------- Section rendering ----------
const SECTIONS = [
  ['statement', 'Problem statement'],
  ['explain', 'What the problem is asking'],
  ['examples', 'Example test cases'],
  ['intuition', 'How to approach it'],
  ['algorithm', 'Algorithm'],
  ['code', 'Code'],
  ['dryrun', 'Dry run on an example'],
  ['interview', 'How to explain it in an interview'],
];

function section(n, key, title, body, extra = '') {
  return `<details class="sec s${n}" data-sec="${key}" open><summary><span class="sn">${n}</span><span class="st">${title}</span>${extra}<span class="chev" aria-hidden="true"></span></summary><div class="sb">${body}</div></details>`;
}

function renderProblem(id, mod) {
  const d = mod.default;
  const r = raw[id];
  const s = splitStatement(id);
  const multi = d.approaches.length > 1;
  const appTitle = (a, i) => (multi ? `<h4 class="apt"><span class="apn">Approach ${String.fromCharCode(65 + i)}</span> ${a.name}</h4>` : '');

  const statement = `<div class="lc">${s.stmt}</div>
    <h4 class="sub">Constraints</h4><div class="lc cons">${s.constraints}</div>
    ${s.followUp ? `<h4 class="sub">Follow-up</h4><div class="lc">${s.followUp}</div>` : ''}
    <a class="ext" href="https://leetcode.com/problems/${r.slug}/" target="_blank" rel="noopener">Open on LeetCode ↗</a>`;

  const examples = `<div class="exs">${s.examples.map((e) => `<div class="ex"><div class="exh">${e.name}</div><div class="lc">${e.body}</div></div>`).join('')}</div>`;

  const algorithm = d.approaches
    .map((a, i) => {
      const steps = a.algorithm
        .map((st) => {
          const sub = st.startsWith('&nbsp;&nbsp;');
          return `<li${sub ? ' class="substep"' : ''}>${sub ? st.replace(/^(&nbsp;)+/, '') : st}</li>`;
        })
        .join('');
      return `<div class="app">${appTitle(a, i)}<ol class="steps">${steps}</ol>
        <div class="cx"><span class="cxp"><b>Time</b> ${esc(a.complexity.time)}</span><span class="cxp"><b>Space</b> ${esc(a.complexity.space)}</span><span class="cxw">${a.complexity.why}</span></div>${a.notes || ''}</div>`;
    })
    .join('');

  const code = d.approaches
    .map((a, i) => {
      const src = fs.readFileSync(`code/${a.code}.java.txt`, 'utf8');
      const lines = src.replace(/\n$/, '').split('\n');
      const body = hlJava(lines.join('\n'));
      return `<div class="app">${appTitle(a, i)}<div class="codebox"><div class="codebar"><span>Java · your solution</span><button type="button" class="copy" data-code="${id}-${i}">Copy</button></div><pre class="code" id="code-${id}-${i}"><code>${body}</code></pre></div></div>`;
    })
    .join('');

  const dry = typeof d.dryRun === 'function' ? d.dryRun() : d.dryRun;

  const interview = `<ol class="talk">${d.interview.map(([h, t]) => `<li><div class="th">${h}</div><div class="tt2">${t}</div></li>`).join('')}</ol>`;

  const bodies = { statement, explain: d.explain, examples, intuition: d.intuition, algorithm, code, dryrun: dry, interview };
  const secs = SECTIONS.map(([k, t], i) => section(i + 1, k, t, bodies[k])).join('');
  const diff = r.difficulty.toLowerCase();
  const tags = d.pattern.map((p) => `<span class="tag">${esc(p)}</span>`).join('');

  return {
    html: `<article class="prob" id="p-${id}" data-id="${id}" data-diff="${diff}">
  <details class="pd" open>
    <summary class="ph">
      <span class="pnum">#${id}</span>
      <span class="ptitle">${esc(r.title)}</span>
      <span class="pmeta"><span class="diff ${diff}">${r.difficulty}</span>${tags}</span>
      <span class="chev big" aria-hidden="true"></span>
    </summary>
    <div class="pbody">${secs}</div>
  </details>
</article>`,
    index: { id, title: r.title, diff, tags: d.pattern, text: s.text },
  };
}

// ---------- Assemble ----------
const probs = [];
const missing = [];
for (const id of ORDER) {
  const f = `content/${id}.mjs`;
  if (!fs.existsSync(f)) { missing.push(id); continue; }
  probs.push(renderProblem(id, await import(`./${f}?${Date.now()}`)));
}
if (missing.length) console.log('MISSING content for:', missing.join(', '));

const counts = { easy: 0, medium: 0, hard: 0 };
probs.forEach((p) => counts[p.index.diff]++);

const sideItems = probs
  .map((p, i) => `<li><a href="#p-${p.index.id}" class="si" data-id="${p.index.id}" data-order="${i}"><span class="sin">${p.index.id}</span><span class="sit">${esc(p.index.title)}</span><span class="dot ${p.index.diff}" title="${p.index.diff}"></span></a></li>`)
  .join('');

const tpl = fs.readFileSync('template.html', 'utf8');
const out = tpl
  .replaceAll('%%COUNT%%', probs.length)
  .replace('%%EASY%%', counts.easy)
  .replace('%%MEDIUM%%', counts.medium)
  .replace('%%HARD%%', counts.hard)
  .replace('%%SIDEBAR%%', sideItems)
  .replace('%%PROBLEMS%%', probs.map((p) => p.html).join('\n'))
  .replace('%%INDEX%%', JSON.stringify(probs.map((p) => p.index)).replace(/</g, '\\u003c'));
// Standalone file for opening locally (full document), and a fragment for publishing as an artifact.
const full = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n${out.slice(0, out.indexOf('</style>') + 8)}\n</head>\n<body>\n${out.slice(out.indexOf('</style>') + 8)}\n</body>\n</html>\n`;
fs.writeFileSync('../leetcode-notebook.html', full);
fs.writeFileSync('artifact.html', out);
console.log(`Built ${probs.length} problems → ../leetcode-notebook.html (${(out.length / 1024).toFixed(0)} KB)`);
