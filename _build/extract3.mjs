// Third batch: extracts the user's code for the new problems (tree/graph/DP/backtracking) from ../new-problems-1.
// [id, label, file, startLine, endLine] 1-indexed inclusive. Then re-indents only these files.
import fs from 'fs';
const F = { 1: fs.readFileSync('../new-problems-1', 'utf8').split('\n') };
const R = [
  [104,'a',1,1004,1017],[104,'b',1,1020,1055],[100,'',1,1059,1071],[226,'',1,1074,1089],[101,'',1,1092,1112],
  [112,'',1,1115,1129],[105,'',1,1132,1167],[106,'',1,1170,1207],[116,'',1,1210,1229],[117,'',1,1233,1267],
  [114,'',1,1307,1336],[53,'',1,1339,1356],[918,'',1,1360,1390],[35,'',1,1393,1404],[34,'',1,1408,1448],
  [4,'',1,1452,1514],[9,'',1,1518,1533],[66,'',1,1537,1554],[50,'',1,1557,1578],[69,'',1,1581,1604],
  [70,'',1,1607,1624],[300,'a',1,1629,1654],[300,'b',1,1657,1690],[200,'',1,1695,1743],[130,'',1,1747,1818],
  [909,'',1,1822,1890],[102,'',1,1893,1932],[199,'',1,1935,1971],[530,'',1,1974,2004],[230,'',1,2007,2027],
  [17,'',1,2030,2080],[77,'',1,2083,2110],[39,'',1,2113,2143],[51,'',1,2149,2235],[52,'',1,2238,2281],
  [22,'',1,2285,2317],[79,'',1,2320,2359],[123,'',1,2362,2382],[188,'',1,2386,2430],[207,'',1,2434,2491],
  [210,'',1,2494,2555],[108,'',1,2558,2581],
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
