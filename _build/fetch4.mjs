// Batch 4: fetch official statements for the new problems and merge into raw.json; download statement images.
import fs from 'fs';
const slugs = ["sort-list","merge-k-sorted-lists","find-minimum-in-rotated-sorted-array","kth-largest-element-in-an-array","average-of-levels-in-binary-tree","binary-tree-zigzag-level-order-traversal","validate-binary-search-tree","clone-graph","minimum-genetic-mutation","word-ladder","implement-trie-prefix-tree","find-k-pairs-with-smallest-sums","house-robber","word-break","coin-change","max-points-on-a-line","factorial-trailing-zeroes","permutations","design-add-and-search-words-data-structure","longest-palindromic-substring","triangle","minimum-path-sum","search-a-2d-matrix","sort-an-array"];
const raw = JSON.parse(fs.readFileSync('raw.json', 'utf8'));
for (const s of slugs) {
  const r = await fetch("https://leetcode.com/graphql", {method:"POST", headers:{"Content-Type":"application/json","Referer":"https://leetcode.com","User-Agent":"Mozilla/5.0"}, body: JSON.stringify({query:"query q($titleSlug:String!){question(titleSlug:$titleSlug){questionFrontendId title titleSlug difficulty content topicTags{name}}}", variables:{titleSlug:s}})});
  const q = (await r.json()).data.question;
  raw[q.questionFrontendId] = {id:+q.questionFrontendId, title:q.title, slug:q.titleSlug, difficulty:q.difficulty, tags:q.topicTags.map(t=>t.name), content:q.content};
  const imgs = [...q.content.matchAll(/<img[^>]*src="([^"]+)"/g)].map(m => m[1]);
  for (let k = 0; k < imgs.length; k++) {
    const ext = (imgs[k].match(/\.(\w+)(?:\?|$)/) || [, 'png'])[1].toLowerCase();
    const buf = Buffer.from(await (await fetch(imgs[k])).arrayBuffer());
    fs.writeFileSync(`img/${q.questionFrontendId}-${k + 1}.${ext}`, buf);
  }
  console.log(q.questionFrontendId, q.title, q.difficulty, q.content.length, 'imgs:', imgs.length);
  await new Promise(r => setTimeout(r, 400));
}
fs.writeFileSync('raw.json', JSON.stringify(raw, null, 1));
