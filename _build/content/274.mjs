import { c, arr, note, flow, table, cap, A } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(citations, trace) {
  const n = citations.length;
  const bucket = Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) bucket[Math.min(n, citations[i])]++;
  trace && (trace.bucket = [...bucket]);
  let papers = 0;
  for (let i = n; i >= 0; i--) {
    papers += bucket[i];
    const ok = papers >= i;
    trace && trace.push({ i, b: bucket[i], papers, ok });
    if (ok) return i;
  }
  return 0;
}

// Brute force: try every h from n down to 0
function brute(cs) {
  for (let h = cs.length; h >= 0; h--) if (cs.filter((x) => x >= h).length >= h) return h;
  return 0;
}

export function tests() {
  const ex = [
    [[3, 0, 6, 1, 5], 3],
    [[1, 3, 1], 1],
  ];
  for (const [inp, out] of ex) if (solve(inp) !== out) return `example failed ${A(inp)}`;
  for (let t = 0; t < 3000; t++) {
    const n = 1 + Math.floor(Math.random() * 10);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 13));
    if (solve(a) !== brute(a)) return `random failed ${A(a)}`;
  }
  return true;
}

function dryRun() {
  const input = [3, 0, 6, 1, 5];
  const n = input.length;
  const tr = [];
  const res = solve(input, tr);
  const fill = input.map((x, i) => [i, x, `min(${n}, ${x}) = ${Math.min(n, x)}`, `bucket[${Math.min(n, x)}]++`]);
  const rows = tr.map((r) => [
    r.i,
    r.b,
    r.papers,
    r.ok ? `<b>${r.papers} ≥ ${r.i} → return ${r.i}</b>` : `${r.papers} &lt; ${r.i} → keep going`,
  ]);
  return `
<p>Input: ${c('citations = ' + A(input))}, so ${c('n = ' + n)}. The bucket array has ${n + 1} slots (0 to ${n}).</p>
<h4>Step 1: fill the buckets</h4>
${table(['paper', 'citations', 'bucket index', 'action'], fill, { compact: true })}
${arr(tr.bucket, { label: 'bucket' })}
${cap('bucket[c] = how many papers have exactly c citations (anything above n is put into bucket n).')}
<h4>Step 2: walk from the top, adding up papers</h4>
${table(['i (candidate h)', 'bucket[i]', 'papers with ≥ i citations', 'check'], rows, { hlRows: [tr.length - 1] })}
<p><b>Output:</b> ${c(String(res))}. ✔ Matches the expected answer: 3 papers (with 3, 6, 5 citations) have at least 3 citations each.</p>`;
}

export default {
  id: 274,
  pattern: ['Counting Sort', 'Buckets'],
  explain: `
<p>A researcher has written some papers. ${c('citations[i]')} is how many times paper ${c('i')} was cited.</p>
<p>The <b>h-index</b> is the biggest number ${c('h')} such that the researcher has <b>at least ${c('h')} papers</b> with <b>at least ${c('h')} citations</b> each.</p>
${note('info', `Example: citations ${c('[3,0,6,1,5]')}. Papers with at least 3 citations: 3, 6, 5 → that's 3 papers. Is h = 4 possible? Only 2 papers (6 and 5) have ≥ 4. So h = 3.`)}`,

  intuition: `
<p>The answer ${c('h')} can never be bigger than ${c('n')} (the number of papers). So a paper with 100 citations counts the same as one with ${c('n')} citations. That lets us use <b>buckets</b> of size ${c('n + 1')}.</p>
${arr([1, 1, 0, 1, 0, 2], { label: 'bucket' })}
${cap('Buckets for [3,0,6,1,5] (n = 5). bucket[5] = 2 because 6 and 5 are both capped to 5.')}
<p>Now walk the buckets from <b>high to low</b>, keeping a running total ${c('papers')} = number of papers with at least ${c('i')} citations. The first ${c('i')} where ${c('papers >= i')} is the answer, because we are checking the biggest possible ${c('h')} first.</p>
${flow(['Count papers into buckets (cap at n)', 'Walk i from n down to 0', 'papers += bucket[i]', 'papers ≥ i? → return i'])}
${note('key', `This avoids sorting. Counting is O(n), while sorting would be O(n log n).`)}`,

  approaches: [
    {
      name: 'Bucket counting',
      code: '274',
      algorithm: [
        `Let ${c('n')} be the number of papers. Make an array ${c('bucket')} of size ${c('n + 1')}, all zeros.`,
        `For every paper, add 1 to ${c('bucket[min(n, citations)]')}.`,
        `Set ${c('papers = 0')}. For ${c('i')} from ${c('n')} down to ${c('0')}:`,
        `&nbsp;&nbsp;Add ${c('bucket[i]')} to ${c('papers')}. Now ${c('papers')} = papers with at least ${c('i')} citations.`,
        `&nbsp;&nbsp;If ${c('papers >= i')}, return ${c('i')}.`,
        `Return ${c('0')} (in practice ${c('i = 0')} always returns first).`,
      ],
      complexity: { time: 'O(n)', space: 'O(n)', why: 'One pass to fill the buckets and one pass over n + 1 buckets. The bucket array uses n + 1 extra slots.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Find the largest h such that at least h papers have at least h citations each.'],
    ['Brute force first', 'Sort in descending order and find the last position i where citations[i] ≥ i + 1. That is O(n log n).'],
    ['Key observation', 'h is at most n, so any citation count above n can be treated as n. That makes counting sort possible.'],
    ['The approach', 'Build buckets of size n + 1. Then walk from n down to 0 with a running total of papers. The first i where the total is at least i is the answer.'],
    ['Why it is correct', 'At step i, the running total is exactly the number of papers with ≥ i citations. Checking from the top gives the largest valid h.'],
    ['Complexity', 'O(n) time, O(n) space.'],
    ['Edge cases', 'All zeros → 0. One paper with many citations → 1.'],
  ],
};
