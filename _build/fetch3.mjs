// Batch 3: fetch official statements for the new problems and merge into raw.json; download statement images.
import fs from 'fs';
const slugs = ["maximum-depth-of-binary-tree","same-tree","invert-binary-tree","symmetric-tree","path-sum","construct-binary-tree-from-preorder-and-inorder-traversal","construct-binary-tree-from-inorder-and-postorder-traversal","populating-next-right-pointers-in-each-node","populating-next-right-pointers-in-each-node-ii","flatten-binary-tree-to-linked-list","maximum-subarray","maximum-sum-circular-subarray","search-insert-position","find-first-and-last-position-of-element-in-sorted-array","median-of-two-sorted-arrays","palindrome-number","plus-one","powx-n","sqrtx","climbing-stairs","longest-increasing-subsequence","number-of-islands","surrounded-regions","snakes-and-ladders","binary-tree-level-order-traversal","binary-tree-right-side-view","minimum-absolute-difference-in-bst","kth-smallest-element-in-a-bst","letter-combinations-of-a-phone-number","combinations","combination-sum","n-queens","n-queens-ii","generate-parentheses","word-search","best-time-to-buy-and-sell-stock-iii","best-time-to-buy-and-sell-stock-iv","course-schedule","course-schedule-ii","convert-sorted-array-to-binary-search-tree"];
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
