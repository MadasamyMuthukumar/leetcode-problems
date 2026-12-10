// Second batch: extracts the user's code for the new problems from ../new-problems-2 and ../new-problems-1.
// [id, label, file, startLine, endLine] 1-indexed inclusive. Then re-indents only these files.
import fs from 'fs';
const F = { 2: fs.readFileSync('../new-problems-2', 'utf8').split('\n'), 1: fs.readFileSync('../new-problems-1', 'utf8').split('\n') };
const R = [
  [36,'a',2,573,596],[36,'b',2,598,642],[383,'',2,645,665],[290,'',2,669,706],[205,'',2,709,736],
  [242,'a',2,739,761],[242,'b',2,765,791],[242,'c',2,795,816],[202,'a',2,820,847],[202,'b',2,850,877],
  [219,'a',2,881,901],[219,'b',2,903,921],[128,'',2,924,957],[48,'',2,959,988],[73,'a',2,991,1017],[73,'b',2,1020,1078],
  [289,'a',2,1080,1138],[289,'b',2,1140,1195],[228,'',2,1200,1235],[56,'',2,1239,1263],[57,'',2,1266,1297],
  [452,'a',2,1300,1332],[452,'b',2,1334,1361],[20,'a',2,1366,1390],[20,'b',2,1427,1451],[678,'',2,1393,1425],
  [71,'',2,1455,1487],[155,'',2,1491,1536],[150,'',2,1539,1585],[224,'',2,1590,1640],
  [141,'',1,494,520],[21,'',1,523,558],[2,'',1,561,604],[138,'',1,607,634],[206,'',1,638,668],[92,'',1,672,701],
  [25,'',1,704,754],[19,'',1,758,792],[83,'',1,794,811],[82,'',1,814,841],[61,'',1,844,873],[86,'',1,876,905],[146,'',1,910,998],
];
const written = [];
for (const [id, lab, f, s, e] of R) {
  let t = F[f].slice(s - 1, e).join('\n').replace(/^\s*1[abc]\.\s*/, '');
  if (id === 206) t = t.replace(/^\/\*\*206\. Reverse Linked List/, '/**');
  if (id === 73 && lab === 'a') t = t.split('\n').map((l) => l.replace(/^\/\/ ?/, '')).join('\n'); // user's commented-out first approach
  if (id === 36 && lab === 'a') t += '\n}'; // class closing brace missing in the source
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
