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
