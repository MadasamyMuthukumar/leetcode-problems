// Usage: node check.mjs 26 27 ...   (no args = all content files)
// Validates each content module: required fields, code files exist, tests() passes, dryRun() renders.
import fs from 'fs';
const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync('content').map((f) => f.replace('.mjs', ''));
const raw = JSON.parse(fs.readFileSync('raw.json', 'utf8'));
let bad = 0;
for (const id of ids) {
  const errs = [];
  try {
    const m = await import(`./content/${id}.mjs?${Date.now()}`);
    const d = m.default;
    if (d.id !== +id) errs.push('id mismatch');
    if (!raw[id] && id !== '122') errs.push('no raw statement');
    for (const f of ['pattern', 'explain', 'intuition', 'approaches', 'dryRun', 'interview']) if (!d[f]) errs.push('missing ' + f);
    for (const a of d.approaches || []) {
      if (!fs.existsSync(`code/${a.code}.java.txt`)) errs.push('missing code file ' + a.code);
      if (!a.algorithm?.length || !a.complexity?.time) errs.push('approach incomplete: ' + a.name);
    }
    const html = typeof d.dryRun === 'function' ? d.dryRun() : d.dryRun;
    if (!html || html.length < 200) errs.push('dryRun too short');
    if (/undefined|NaN|\[object Object\]/.test(html + d.explain + d.intuition)) errs.push('dryRun/explain contains undefined/NaN/[object Object]');
    const t = m.tests ? m.tests() : 'no tests() export';
    if (t !== true) errs.push('tests: ' + t);
  } catch (e) { errs.push('exception: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); }
  if (errs.length) { bad++; console.log(`✗ ${id}: ${errs.join('; ')}`); } else console.log(`✓ ${id}`);
}
process.exit(bad ? 1 : 0);
