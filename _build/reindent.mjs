// Re-indent Java by brace depth (4 spaces), collapse 3+ blank lines, strip trailing spaces.
import fs from 'fs';
for (const f of fs.readdirSync('code')) {
  let lines = fs.readFileSync('code/' + f, 'utf8').split('\n').map((l) => l.trim());
  let depth = 0, out = [], blank = 0;
  for (const l of lines) {
    if (!l) { if (++blank <= 1) out.push(''); continue; }
    blank = 0;
    const stripped = l.replace(/"(\\.|[^"])*"|'(\\.|[^'])*'|\/\/.*$/g, '');
    const lead = (l.match(/^[}\)]+/) || [''])[0].split('').filter((ch) => ch === '}').length;
    const ind = l.startsWith('*') ? ' ' : '';
    out.push('    '.repeat(Math.max(0, depth - lead)) + ind + l);
    depth += (stripped.match(/{/g) || []).length - (stripped.match(/}/g) || []).length;
  }
  // remove blank line right after "{" or before "}"
  let t = out.join('\n').replace(/{\n\n+/g, '{\n').replace(/\n\n+(\s*})/g, '\n$1').trim() + '\n';
  fs.writeFileSync('code/' + f, t);
}
