import { c, list, note, flow, table, cap } from '../helpers.mjs';

// ---- Small linked list helpers (local) ----
class ListNode {
  constructor(val, next = null) { this.val = val; this.next = next; }
}
const build = (a) => a.reduceRight((next, v) => new ListNode(v, next), null);
const toArr = (h) => { const out = []; while (h) { out.push(h.val); h = h.next; } return out; };

// ---- Faithful JS port of the user's Java code (with trace recording) ----
function solve(l1, l2, trace) {
  const dummy = new ListNode(-1);
  let current = dummy;
  let carry = 0;
  let digit = 0;
  while (l1 !== null || l2 !== null || carry !== 0) {
    const row = { carryIn: carry, a: '—', b: '—' };
    let sum = carry;
    if (l1 !== null) { sum += l1.val; row.a = l1.val; l1 = l1.next; }
    if (l2 !== null) { sum += l2.val; row.b = l2.val; l2 = l2.next; }
    carry = Math.trunc(sum / 10);
    digit = sum % 10;
    current.next = new ListNode(digit);
    current = current.next;
    Object.assign(row, { sum, digit, carry, result: toArr(dummy.next) });
    trace && trace.push(row);
  }
  return dummy.next;
}

// Reference: add the digit arrays (least significant first) with BigInt.
function ref(a, b) {
  const num = (x) => BigInt([...x].reverse().join('') || '0');
  return [...(num(a) + num(b)).toString()].reverse().map(Number);
}

export function tests() {
  const ex = [[[2, 4, 3], [5, 6, 4], [7, 0, 8]], [[0], [0], [0]], [[9, 9, 9, 9, 9, 9, 9], [9, 9, 9, 9], [8, 9, 9, 9, 0, 0, 0, 1]]];
  for (const [a, b, want] of ex) if (JSON.stringify(toArr(solve(build(a), build(b)))) !== JSON.stringify(want)) return `example failed ${a} + ${b}`;
  const rnd = () => {
    const n = 1 + Math.floor(Math.random() * 12);
    const d = Array.from({ length: n }, () => Math.floor(Math.random() * 10));
    if (n > 1 && d[n - 1] === 0) d[n - 1] = 1 + Math.floor(Math.random() * 9); // no leading zeros
    return d;
  };
  for (let k = 0; k < 3000; k++) {
    const a = rnd(), b = rnd();
    if (JSON.stringify(toArr(solve(build(a), build(b)))) !== JSON.stringify(ref(a, b))) return `random failed ${a} + ${b}`;
  }
  return true;
}

function dryRun() {
  const a = [9, 9, 9, 9, 9, 9, 9], b = [9, 9, 9, 9];
  const tr = [];
  const out = toArr(solve(build(a), build(b), tr));
  const rows = tr.map((r, k) => [k + 1, r.carryIn, r.a, r.b, `${r.carryIn} + ${r.a === '—' ? 0 : r.a} + ${r.b === '—' ? 0 : r.b} = <b>${r.sum}</b>`, `<b>${r.digit}</b>`, r.carry]);
  return `
<p>Input: ${c('l1 = [9,9,9,9,9,9,9]')} (the number 9,999,999) and ${c('l2 = [9,9,9,9]')} (the number 9,999). This example shows the uneven lengths and the final carry.</p>
${list(a, { label: 'l1' })}
${list(b, { label: 'l2' })}
${table(['step', 'carry in', 'l1 digit', 'l2 digit', 'sum', 'new node', 'carry out'], rows, { hlRows: [rows.length - 1] })}
${cap(`Steps 5–7: l2 is already null, so only l1's digit is added. Step 8: both lists are null, but carry is 1, so the loop runs once more and creates the last node.`)}
${list(out, { label: 'result', hl: { [out.length - 1]: 'good' } })}
<p><b>Output:</b> ${c('[' + out.join(',') + ']')}, which is 10,009,998 = 9,999,999 + 9,999. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 2,
  pattern: ['Linked List', 'Math', 'Dummy Node'],
  explain: `
<p>You get two linked lists. Each one stores a non-negative number, one digit per node, in <b>reverse order</b> (the ones digit comes first).</p>
<p>Add the two numbers and return the sum as a linked list in the same reverse format.</p>
<ul>
<li>${c('[2,4,3]')} means 342. ${c('[5,6,4]')} means 465. The sum 807 is returned as ${c('[7,0,8]')}.</li>
<li>The lists can have different lengths (1 to 100 nodes), so the numbers can be far too big for ${c('int')} or ${c('long')}.</li>
<li>There are no leading zeros, except the number 0 itself.</li>
</ul>`,

  intuition: `
<p>This is exactly how you add numbers by hand on paper: start from the ones digit, add column by column, and carry the 1 when a column goes past 9.</p>
<p>The reverse order is a gift: the ones digits are at the <b>heads</b>, so we can walk both lists from the start and add as we go.</p>
${list([2, 4, 3], { label: 'l1 (342)', hl: { 0: 'focus' } })}
${list([5, 6, 4], { label: 'l2 (465)', hl: { 0: 'focus' } })}
${list([7, 0, 8], { label: 'sum (807)', hl: { 0: 'good' } })}
${cap('Column 1: 2+5 = 7. Column 2: 4+6 = 10 → write 0, carry 1. Column 3: 3+4+1 = 8.')}
${flow(['sum = carry + digits', 'digit = sum % 10', 'carry = sum / 10', 'append digit node'])}
${note('key', `Keep looping while <b>either</b> list has nodes <b>or</b> there is still a carry. The carry check is what creates the extra leading 1 in cases like 99 + 1 = 100.`)}`,

  approaches: [
    {
      name: 'Digit-by-digit addition with carry',
      code: '2',
      algorithm: [
        `Create ${c('dummy')}, set ${c('current = dummy')} and ${c('carry = 0')}.`,
        `While ${c('l1 != null')} or ${c('l2 != null')} or ${c('carry != 0')}:`,
        `&nbsp;&nbsp;Start ${c('sum = carry')}. If ${c('l1')} has a node, add its value and move ${c('l1')} forward. Same for ${c('l2')}.`,
        `&nbsp;&nbsp;Set ${c('carry = sum / 10')} and ${c('digit = sum % 10')}.`,
        `&nbsp;&nbsp;Append a new node with ${c('digit')} and move ${c('current')} to it.`,
        `Return ${c('dummy.next')}.`,
      ],
      complexity: { time: 'O(max(m, n))', space: 'O(1) extra', why: 'One loop step per digit of the longer number (plus maybe one for the final carry). Apart from the output list, we only store carry, sum and a few pointers.' },
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Two numbers are stored as linked lists of digits, ones digit first. Return their sum in the same format.'],
    ['Why not convert to numbers', 'Lists can have 100 digits, which overflows long. So I add digit by digit, like on paper.'],
    ['The approach', 'Walk both lists at the same time with a carry. Each step: sum = carry + the two digits (0 if a list ended). The new node gets sum % 10 and the carry becomes sum / 10.'],
    ['Loop condition', 'I continue while l1, l2 or carry is non-zero. That handles different lengths and the extra final node, like 5 + 5 = 10 → [0,1].'],
    ['Dummy node', 'A dummy head avoids special-casing the first node. I return dummy.next.'],
    ['Complexity', 'O(max(m, n)) time. O(1) extra space besides the result list.'],
    ['Follow-up', 'If the digits were stored most significant first (LeetCode 445), I would reverse both lists first or push digits onto stacks.'],
  ],
};
