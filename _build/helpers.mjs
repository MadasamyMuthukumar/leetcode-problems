// Shared helpers used by every content file. All return HTML strings.

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Inline code: c`nums[i]`
export const c = (s) => `<code>${esc(s)}</code>`;

/**
 * Array / string strip with optional pointers and highlights.
 * values : array of values (or a string -> split into chars)
 * opts.ptr : { index: 'i' | ['i','j'] }   labels drawn under a cell
 * opts.hl  : { index: 'good'|'bad'|'dim'|'focus'|'warn'|'water' }
 * opts.idx : show index numbers above (default true)
 * opts.label : small caption on the left
 */
export function arr(values, opts = {}) {
  const vals = typeof values === 'string' ? [...values] : values;
  const { ptr = {}, hl = {}, idx = true, label = '' } = opts;
  const cells = vals
    .map((v, i) => {
      const p = ptr[i] ? [].concat(ptr[i]).join(',') : '';
      const shown = v === ' ' ? '␣' : v === null || v === undefined ? '' : v;
      return `<div class="ac">${idx ? `<span class="ai">${i}</span>` : ''}<span class="cell ${hl[i] || ''}">${esc(shown)}</span><span class="ap">${esc(p)}</span></div>`;
    })
    .join('');
  return `<div class="arr">${label ? `<span class="al">${esc(label)}</span>` : ''}${cells}</div>`;
}

/**
 * Bar chart (SVG). heights: number[]; opts.water: number[] water on top of each bar
 * opts.hl: {index: 'focus'|'good'|'bad'}; opts.ptr: {index: label}; opts.box: [l, r, level] draw a container rect
 */
export function bars(heights, opts = {}) {
  const { water = [], hl = {}, ptr = {}, box = null, unit = 22, bw = 30 } = opts;
  const maxH = Math.max(...heights.map((h, i) => h + (water[i] || 0)), box ? box[2] : 0, 1);
  const W = heights.length * bw + 20, H = maxH * unit + 50;
  const base = H - 30;
  let s = `<svg class="bars" viewBox="0 0 ${W} ${H}" width="${W}" role="img">`;
  s += `<line x1="5" y1="${base}" x2="${W - 5}" y2="${base}" class="axis"/>`;
  if (box) {
    const [l, r, lvl] = box;
    s += `<rect x="${10 + l * bw + bw / 2}" y="${base - lvl * unit}" width="${(r - l) * bw}" height="${lvl * unit}" class="boxw"/>`;
  }
  heights.forEach((h, i) => {
    const x = 10 + i * bw + 3;
    const w = bw - 6;
    if (water[i]) s += `<rect x="${x}" y="${base - (h + water[i]) * unit}" width="${w}" height="${water[i] * unit}" class="wat"/>`;
    if (h) s += `<rect x="${x}" y="${base - h * unit}" width="${w}" height="${h * unit}" class="bar ${hl[i] || ''}"/>`;
    s += `<text x="${x + w / 2}" y="${base + 13}" class="bt">${h}</text>`;
    if (ptr[i]) s += `<text x="${x + w / 2}" y="${base + 26}" class="bp">${esc(ptr[i])}</text>`;
  });
  return s + `</svg>`;
}

/** Callout box. type: tip | warn | info | key */
export const note = (type, html) => {
  const label = { tip: 'Tip', warn: 'Careful', info: 'Note', key: 'Key idea' }[type] || 'Note';
  return `<div class="note ${type}"><span class="ni">${label}</span><div class="nb">${html}</div></div>`;
};

/** Horizontal flow of boxes with arrows: flow(['Read x', 'Check y', 'Answer']) */
export const flow = (steps) =>
  `<div class="flow">${steps.map((s) => `<div class="fbox">${s}</div>`).join('<div class="farrow">→</div>')}</div>`;

/** Small map display: kv({a:1,b:2}) or kv(new Map(...)) */
export function kv(obj) {
  const entries = obj instanceof Map ? [...obj.entries()] : Object.entries(obj);
  if (!entries.length) return '<span class="kv">{ }</span>';
  return `<span class="kv">{ ${entries.map(([k, v]) => `${esc(k)}:${esc(v)}`).join(', ')} }</span>`;
}

/** Compact inline array text, e.g. [1,2,3] */
export const A = (a) => `[${a.join(',')}]`;

/** Caption under a diagram */
export const cap = (s) => `<div class="cap">${s}</div>`;

/** Trace table: head = ['j','nums[j]',...], rows = [[cellHtml,...],...]. Cells are raw HTML (escape yourself). */
export function table(head, rows, opts = {}) {
  return `<div class="tw"><table class="trace${opts.compact ? ' compact' : ''}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r, i) => `<tr${opts.hlRows && opts.hlRows.includes(i) ? ' class="hit"' : ''}>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

/** Deep-equal helper for tests */
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Linked list: list([1,2,3], opts) -> 1 → 2 → 3 → null
 * opts.ptr : { index: 'cur' | ['prev','cur'] }  labels under a node
 * opts.hl  : { index: 'good'|'bad'|'dim'|'focus'|'warn' }
 * opts.end : text after the last node (default 'null'; '' for none)
 * opts.cycle : index the tail points back to (draws "↺ back to node i")
 * opts.label : small caption on the left
 * opts.idx : show node positions above (default false)
 */
export function list(values, opts = {}) {
  const { ptr = {}, hl = {}, end = 'null', cycle = null, label = '', idx = false } = opts;
  const nodes = values
    .map((v, i) => {
      const p = ptr[i] ? [].concat(ptr[i]).join(',') : '';
      return `<div class="ac">${idx ? `<span class="ai">${i}</span>` : ''}<span class="cell ${hl[i] || ''}">${esc(v)}</span><span class="ap">${esc(p)}</span></div>`;
    })
    .join('<span class="lk" aria-hidden="true">→</span>');
  const tail = cycle !== null && cycle !== undefined
    ? `<span class="lk" aria-hidden="true">→</span><span class="lend cyc">↺ back to ${esc(values[cycle])} (node ${cycle})</span>`
    : end ? `<span class="lk" aria-hidden="true">→</span><span class="lend">${esc(end)}</span>` : '';
  return `<div class="arr ll">${label ? `<span class="al">${esc(label)}</span>` : ''}${nodes}${tail}</div>`;
}

/**
 * 2D grid: grid([[1,2],[3,4]], opts)
 * opts.hl : { 'r,c': 'good'|'bad'|'dim'|'focus'|'warn'|'water' }
 * opts.idx : show row/column numbers (default true)
 * opts.label : caption above the grid
 * opts.box : draw thicker lines every `box` cells (e.g. 3 for Sudoku)
 */
export function grid(rows, opts = {}) {
  const { hl = {}, idx = true, label = '', box = 0 } = opts;
  const C = rows[0] ? rows[0].length : 0;
  const tpl = `${idx ? 'auto ' : ''}repeat(${C}, minmax(30px, auto))`;
  let h = '';
  if (idx) h += '<span class="gi"></span>' + Array.from({ length: C }, (_, c) => `<span class="gi">${c}</span>`).join('');
  rows.forEach((row, r) => {
    if (idx) h += `<span class="gi">${r}</span>`;
    row.forEach((v, c) => {
      const cls = [hl[`${r},${c}`] || ''];
      if (box && c % box === 0 && c) cls.push('bl');
      if (box && r % box === 0 && r) cls.push('bt2');
      const shown = v === null || v === undefined ? '' : v;
      h += `<span class="cell ${cls.join(' ').trim()}">${esc(shown)}</span>`;
    });
  });
  return `<div class="gw">${label ? `<div class="al">${esc(label)}</div>` : ''}<div class="grid" style="grid-template-columns:${tpl}">${h}</div></div>`;
}

// ---------- Binary trees ----------
/** Build a tree from LeetCode level-order array ([1,2,null,3]) → {val,left,right} | null */
export function mkTree(a) {
  if (!a.length || a[0] === null) return null;
  const root = { val: a[0], left: null, right: null };
  const q = [root];
  let i = 1;
  while (q.length && i < a.length) {
    const n = q.shift();
    if (i < a.length && a[i] !== null) { n.left = { val: a[i], left: null, right: null }; q.push(n.left); }
    i++;
    if (i < a.length && a[i] !== null) { n.right = { val: a[i], left: null, right: null }; q.push(n.right); }
    i++;
  }
  return root;
}
/** Serialize back to LeetCode level-order array (trailing nulls trimmed) */
export function treeArr(root) {
  const out = [], q = [root];
  while (q.length) {
    const n = q.shift();
    if (!n) { out.push(null); continue; }
    out.push(n.val); q.push(n.left, n.right);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

/**
 * Binary tree diagram (SVG). input: level-order array or a root node {val,left,right}.
 * Nodes are keyed by value (examples use distinct values):
 * opts.hl   : { val: 'good'|'bad'|'focus'|'warn'|'dim' }
 * opts.ptr  : { val: 'label' }  small label under the node
 * opts.hot  : [[parentVal, childVal], ...] highlighted edges
 * opts.next : [[fromVal, toVal|null], ...] dashed "next" arrows (116/117); null draws "→ #" at the level end
 * opts.label: caption shown above
 */
export function tree(input, opts = {}) {
  const root = Array.isArray(input) ? mkTree(input) : input;
  const { hl = {}, ptr = {}, hot = [], next = [], label = '' } = opts;
  if (!root) return `<div class="gw">${label ? `<div class="al">${esc(label)}</div>` : ''}<span class="lend">(empty tree)</span></div>`;
  const pos = new Map();
  let x = 0, maxD = 0;
  (function walk(n, d) { if (!n) return; walk(n.left, d + 1); pos.set(n, { x: x++, d }); maxD = Math.max(maxD, d); walk(n.right, d + 1); })(root, 0);
  const GX = 40, GY = 56, R = 16, PAD = 22;
  const W = Math.max(x * GX + PAD * 2 - (GX - 2 * R), 80) + (next.length ? 34 : 0);
  const H = maxD * GY + R * 2 + PAD + 16;
  const P = (n) => { const p = pos.get(n); return [PAD + R - 6 + p.x * GX, PAD + p.d * GY]; };
  const byVal = new Map();
  pos.forEach((_, n) => byVal.set(String(n.val), n));
  const hotSet = new Set(hot.map(([a, b]) => `${a}>${b}`));
  let edges = '', nodes = '', nx = '';
  pos.forEach((_, n) => {
    const [x1, y1] = P(n);
    for (const ch of [n.left, n.right]) {
      if (!ch) continue;
      const [x2, y2] = P(ch);
      edges += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="te${hotSet.has(`${n.val}>${ch.val}`) ? ' hot' : ''}"/>`;
    }
    const cls = hl[n.val] || '';
    nodes += `<g class="tnode ${cls}"><circle cx="${x1}" cy="${y1}" r="${R}"/><text x="${x1}" y="${y1 + 4}">${esc(n.val)}</text>${ptr[n.val] !== undefined ? `<text x="${x1}" y="${y1 + R + 12}" class="tp">${esc(ptr[n.val])}</text>` : ''}</g>`;
  });
  for (const [a, b] of next) {
    const na = byVal.get(String(a));
    if (!na) continue;
    const [x1, y1] = P(na);
    if (b === null || b === undefined) { nx += `<line x1="${x1 + R}" y1="${y1}" x2="${x1 + R + 14}" y2="${y1}" class="tnx" marker-end="url(#tarr)"/><text x="${x1 + R + 22}" y="${y1 + 4}" class="tpe">#</text>`; continue; }
    const nb = byVal.get(String(b));
    if (!nb) continue;
    const [x2] = P(nb);
    nx += `<line x1="${x1 + R}" y1="${y1}" x2="${x2 - R - 3}" y2="${y1}" class="tnx" marker-end="url(#tarr)"/>`;
  }
  const defs = next.length ? `<defs><marker id="tarr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8z" class="tah"/></marker></defs>` : '';
  return `<div class="gw">${label ? `<div class="al">${esc(label)}</div>` : ''}<svg class="tree" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="binary tree">${defs}${edges}${nx}${nodes}</svg></div>`;
}
