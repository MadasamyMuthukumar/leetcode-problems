// Fourth batch (Dec 25): extracts the user's code for the new problems from ../new-problems-1.
// 148 Sort List had no heading in the source; its stray extra '}' (line 2645) is left out. 912 = the user's 'Merge Sort' (sortArray).
// [id, label, file, startLine, endLine] 1-indexed inclusive. Then re-indents only these files.
import fs from 'fs';
const F = { 1: fs.readFileSync('../new-problems-1', 'utf8').split('\n') };
const R = [
  [148,'',1,2582,2644],[23,'',1,2648,2678],[153,'a',1,2682,2693],[153,'b',1,2695,2715],[215,'',1,2719,2734],
  [637,'',1,2737,2764],[103,'',1,2769,2803],[98,'',1,2806,2824],[133,'',1,2827,2847],
  [433,'a',1,2851,2897],[433,'b',1,2899,2954],[127,'a',1,2957,3021],[127,'b',1,3023,3068],
  [208,'',1,3072,3145],[373,'',1,3148,3183],[198,'',1,3186,3204],[139,'',1,3207,3230],[322,'',1,3233,3253],
  [149,'',1,3255,3289],[172,'',1,3291,3302],[46,'',1,3305,3339],[211,'',1,3341,3410],[5,'',1,3413,3452],
  [120,'',1,3455,3478],[64,'',1,3481,3509],[74,'',1,3512,3543],[912,'',1,3553,3611],
];
const written = [];
for (const [id, lab, f, s, e] of R) {
  let t = F[f].slice(s - 1, e).join('\n').replace(/^\s*1[abc]\.\s*/, '');
  const name = `${id}${lab}.java.txt`;
  fs.writeFileSync(`code/${name}`, t.replace(/\s+$/, '') + '\n');
  written.push(name);
}
// Re-indent (same rules as reindent.mjs) only for the files written above.
for (const f of written) {
  let lines = fs.readFileSync('code/' + f, 'utf8').split('\n').map((l) => l.trim());
  let depth = 0, out = [], blank = 0;
  for (const l of lines) {
    if (!l) { if (++blank <= 1) out.push(''); continue; }
    blank = 0;
    // comment-block lines (/** ... */, * ...) never change depth
    const stripped = /^(\/\*|\*)/.test(l) ? '' : l.replace(/"(\\.|[^"])*"|'(\\.|[^'])*'|\/\/.*$/g, '');
    const lead = (l.match(/^[}\)]+/) || [''])[0].split('').filter((ch) => ch === '}').length;
    const ind = l.startsWith('*') ? ' ' : '';
    out.push('    '.repeat(Math.max(0, depth - lead)) + ind + l);
    depth += (stripped.match(/{/g) || []).length - (stripped.match(/}/g) || []).length;
  }
  let t = out.join('\n').replace(/{\n\n+/g, '{\n').replace(/\n\n+(\s*})/g, '\n$1').trim() + '\n';
  fs.writeFileSync('code/' + f, t);
}
console.log('wrote', written.length, 'files');
