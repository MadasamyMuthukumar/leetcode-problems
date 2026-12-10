import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked list helpers (local) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const build = (a) => a.reduceRight((next, v) => new ListNode(v, next), null);
const toArr = (h) => { const out = []; while (h) { out.push(h.val); h = h.next; } return out; };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(head, left, right, trace) {
  const dummy = new ListNode(-1);
  dummy.next = head;
  let prev = dummy;
  for (let i = 1; i < left; i++) prev = prev.next;
  const current = prev.next;
  trace && (trace.start = { list: toArr(dummy.next), prev: prev.val, current: current.val });
  for (let i = 0; i < right - left; i++) {
    const next = current.next;
    current.next = next.next;
    next.next = prev.next;
    prev.next = next;
    trace && trace.steps.push({ moved: next.val, list: toArr(dummy.next) });
  }
  return dummy.next;
}

const ref = (a, l, r) => [...a.slice(0, l - 1), ...a.slice(l - 1, r).reverse(), ...a.slice(r)];

export function tests() {
  const ex = [[[1, 2, 3, 4, 5], 2, 4, [1, 4, 3, 2, 5]], [[5], 1, 1, [5]]];
  for (const [a, l, r, want] of ex) if (JSON.stringify(toArr(solve(build(a), l, r))) !== JSON.stringify(want)) return `example failed ${a} ${l} ${r}`;
  if (JSON.stringify(toArr(solve(build([3, 5]), 1, 2))) !== '[5,3]') return 'whole list failed';
  if (JSON.stringify(toArr(solve(build([1, 2, 3]), 2, 2))) !== '[1,2,3]') return 'left == right failed';
  for (let k = 0; k < 3000; k++) {
    const n = 1 + Math.floor(Math.random() * 12);
    const a = Array.from({ length: n }, () => Math.floor(Math.random() * 21) - 10);
    const l = 1 + Math.floor(Math.random() * n);
    const r = l + Math.floor(Math.random() * (n - l + 1));
    if (JSON.stringify(toArr(solve(build(a), l, r))) !== JSON.stringify(ref(a, l, r))) return `random failed ${a} ${l} ${r}`;
  }
  return true;
}

function dryRun() {
  const a = [1, 2, 3, 4, 5], L = 2, R = 4;
  const tr = { steps: [] };
  const out = toArr(solve(build(a), L, R, tr));
  // Show the list with the dummy in front so prev/current/next are visible.
  const view = (lst, movedVal) => {
    const vals = ['d', ...lst];
    const ptr = {}, hl = { 0: 'dim' };
    const pi = vals.indexOf(1); // prev is node 1 (left - 1 = 1) in this example
    ptr[pi] = 'prev';
    const ci = vals.indexOf(2); // current stays on the original node 2
    ptr[ci] = 'current';
    hl[ci] = 'focus';
    if (movedVal !== undefined) hl[vals.indexOf(movedVal)] = 'good';
    for (let i = 1; i < vals.length; i++) if (i - 1 >= L - 1 && i - 1 <= R - 1 && !hl[i]) hl[i] = 'warn';
    return list(vals, { ptr, hl });
  };
  const rows = tr.steps.map((s, k) => [k + 1, `${s.moved}`, `take ${s.moved} out (after current) and put it right after prev`, `[${s.list.join(',')}]`]);
  return `
<p>Input: ${c('head = [1,2,3,4,5]')}, ${c('left = 2')}, ${c('right = 4')}. We reverse positions 2..4, the part ${c('[2,3,4]')}. (${c('d')} is the dummy node.)</p>
<p><b>Step 1.</b> Move ${c('prev')} ${c('left - 1 = 1')} time from the dummy, so it stops on node ${c('1')}, just before the section. ${c('current')} = node ${c('2')}, the first node of the section.</p>
${view(tr.start.list)}
${cap('Orange = the section to reverse. current (blue) will slowly sink to the end of the section.')}
<p><b>Step 2.</b> Loop ${c('right - left = 2')} times. Each time, the node right after ${c('current')} jumps to the front of the section:</p>
${table(['round', 'next', 'what happens', 'list after'], rows)}
${tr.steps.map((s, k) => `${view(s.list, s.moved)}${cap(`After round ${k + 1}: ${s.moved} (green) moved to the front of the section, right after prev.`)}`).join('')}
${note('info', `Inside each round the order of the three pointer lines matters: <br>1) ${c('current.next = next.next')} cuts ${c('next')} out,<br>2) ${c('next.next = prev.next')} points it at the current front of the section,<br>3) ${c('prev.next = next')} makes it the new front.`)}
<p><b>Output:</b> ${c('[' + out.join(',') + ']')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 92,
  pattern: ['Linked List', 'In-place Reversal', 'Dummy Node'],
  explain: `
<p>You get a linked list and two positions ${c('left')} and ${c('right')} (1-based, ${c('left ≤ right')}). Reverse <b>only the nodes from position left to position right</b>. Everything before and after stays the same.</p>
${list([1, 2, 3, 4, 5], { hl: { 1: 'warn', 2: 'warn', 3: 'warn' }, idx: false })}
${list([1, 4, 3, 2, 5], { hl: { 1: 'good', 2: 'good', 3: 'good' } })}
${cap('left = 2, right = 4: only the middle part is reversed.')}
<ul>
<li>${c('left')} can be 1, so the head itself may change. That is why a dummy node helps.</li>
<li>The follow-up asks for one pass.</li>
</ul>`,

  intuition: `
<p>Walk to the node <b>just before</b> the section and call it ${c('prev')}. It stays fixed. The first node of the section is ${c('current')}; it also stays the same node the whole time.</p>
<p>Now repeat ${c('right - left')} times: take the node <b>right after current</b> and move it to the <b>front of the section</b> (right after ${c('prev')}). This is like pulling cards from the middle of a hand and putting them on top one by one.</p>
${list(['prev', 'A', 'B', 'C'], { hl: { 1: 'focus', 2: 'good' }, ptr: { 1: 'current', 2: 'next' }, end: '…' })}
${list(['prev', 'B', 'A', 'C'], { hl: { 1: 'good', 2: 'focus' }, ptr: { 2: 'current' }, end: '…' })}
${list(['prev', 'C', 'B', 'A'], { hl: { 1: 'good', 3: 'focus' }, ptr: { 3: 'current' }, end: '…' })}
${cap('B jumps to the front, then C jumps to the front. Now A–B–C is reversed and current (A) is at the end, still linked to the rest.')}
${flow(['next = current.next', 'current.next = next.next', 'next.next = prev.next', 'prev.next = next'])}
${note('key', `Because ${c('current')} always stays connected to whatever comes after the section, we never need to reconnect the tail at the end. One pass, no extra list.`)}`,

  approaches: [
    {
      name: 'One pass, insert at front of section',
      code: '92',
      algorithm: [
        `Create ${c('dummy')} with ${c('dummy.next = head')}.`,
        `Move ${c('prev')} from ${c('dummy')} forward ${c('left - 1')} times. Now ${c('prev')} is the node before position ${c('left')}.`,
        `Set ${c('current = prev.next')} (the first node to reverse).`,
        `Repeat ${c('right - left')} times:`,
        `&nbsp;&nbsp;${c('next = current.next')} (the node to move).`,
        `&nbsp;&nbsp;${c('current.next = next.next')} (cut it out).`,
        `&nbsp;&nbsp;${c('next.next = prev.next')} and ${c('prev.next = next')} (put it at the front of the section).`,
        `Return ${c('dummy.next')}.`,
      ],
      complexity: { time: 'O(n)', space: 'O(1)', why: 'We walk to position right once, and each round does constant pointer work. Only a few pointers and one dummy node are used.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Reverse the nodes between positions left and right (1-based) and keep the rest of the list as it is.'],
    ['Dummy node', 'left can be 1, which changes the head. A dummy before head means prev always exists and I just return dummy.next.'],
    ['Find the start', 'Move prev left − 1 steps from the dummy so it sits right before the section. current = prev.next is the first node of the section.'],
    ['The trick', 'Instead of reversing and then reconnecting, I repeat right − left times: take the node after current and insert it right after prev. Each insertion grows the reversed front by one.'],
    ['Why it stays connected', 'current is always the last node of the reversed part, and its next always points to the rest of the list, so no fix-up is needed at the end.'],
    ['Complexity', 'O(n) time in one pass, O(1) extra space.'],
    ['Edge cases', 'left == right (loop runs zero times), left = 1 (dummy handles head change), right = n (next.next becomes null, which is fine).'],
  ],
};
