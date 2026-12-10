const slugs = ["remove-duplicates-from-sorted-array","remove-element","merge-sorted-array","remove-duplicates-from-sorted-array-ii","majority-element","majority-element-ii","rotate-array","best-time-to-buy-and-sell-stock","best-time-to-buy-and-sell-stock-ii","jump-game","jump-game-ii","h-index","insert-delete-getrandom-o1","product-of-array-except-self","gas-station","candy","trapping-rain-water","container-with-most-water","roman-to-integer","integer-to-roman","length-of-last-word","longest-common-prefix","reverse-words-in-a-string","zigzag-conversion","find-the-index-of-the-first-occurrence-in-a-string","text-justification","valid-palindrome","is-subsequence","two-sum","two-sum-ii-input-array-is-sorted","3sum","minimum-size-subarray-sum","longest-substring-without-repeating-characters","substring-with-concatenation-of-all-words","minimum-window-substring"];
const out = {};
for (const s of slugs) {
  const r = await fetch("https://leetcode.com/graphql", {method:"POST", headers:{"Content-Type":"application/json","Referer":"https://leetcode.com","User-Agent":"Mozilla/5.0"}, body: JSON.stringify({query:"query q($titleSlug:String!){question(titleSlug:$titleSlug){questionFrontendId title titleSlug difficulty content topicTags{name}}}", variables:{titleSlug:s}})});
  const j = await r.json();
  const q = j.data.question;
  out[q.questionFrontendId] = {id:+q.questionFrontendId, title:q.title, slug:q.titleSlug, difficulty:q.difficulty, tags:q.topicTags.map(t=>t.name), content:q.content};
  console.log(q.questionFrontendId, q.title, q.difficulty, q.content ? q.content.length : 'NO CONTENT');
  await new Promise(r=>setTimeout(r,400));
}
const fs = await import('fs');
fs.writeFileSync('raw.json', JSON.stringify(out, null, 1));
