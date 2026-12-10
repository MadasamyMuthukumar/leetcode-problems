import { c, arr, note, flow, table, cap } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
class MinStack {
  constructor() {
    this.stack = [];
    this.minstack = [];
  }
  push(value) {
    this.stack.push(value);
    if (this.minstack.length === 0 || value <= this.minstack[this.minstack.length - 1]) this.minstack.push(value);
  }
  pop() {
    const val = this.stack.pop();
    if (val === this.minstack[this.minstack.length - 1]) this.minstack.pop();
  }
  top() {
    return this.stack[this.stack.length - 1];
  }
  getMin() {
    return this.minstack[this.minstack.length - 1];
  }
}

export function tests() {
  // Official example
  const ops = ['push', 'push', 'push', 'getMin', 'pop', 'top', 'getMin'];
  const args = [[-2], [0], [-3], [], [], [], []];
  const expect = [undefined, undefined, undefined, -3, undefined, 0, -2];
  const ms = new MinStack();
  for (let k = 0; k < ops.length; k++) if (ms[ops[k]](...args[k]) !== expect[k]) return `example failed at op ${k}`;
  // Duplicate minimums: the reason for "<=" in push
  const d = new MinStack();
  d.push(1); d.push(1); d.pop();
  if (d.getMin() !== 1) return 'duplicate minimum failed';
  // Random ops vs a plain array
  for (let t = 0; t < 1500; t++) {
    const s = new MinStack(), ref = [];
    for (let k = 0; k < 50; k++) {
      const r = Math.random();
      if (r < 0.5 || !ref.length) {
        const v = Math.floor(Math.random() * 7) - 3;
        s.push(v); ref.push(v);
      } else if (r < 0.75) { s.pop(); ref.pop(); }
      if (ref.length) {
        if (s.top() !== ref[ref.length - 1]) return 'top mismatch';
        if (s.getMin() !== Math.min(...ref)) return 'getMin mismatch';
      }
    }
  }
  return true;
}

const view = (st) => (st.length ? arr(st, { idx: false, hl: { [st.length - 1]: 'focus' } }) : '<span class="kv">[ ]</span>');

function dryRun() {
  const ops = [['push', 5], ['push', 3], ['push', 7], ['push', 3], ['getMin'], ['pop'], ['getMin'], ['pop'], ['pop'], ['getMin'], ['top']];
  const ms = new MinStack();
  const rows = ops.map(([op, v]) => {
    let what = '', ret = '—';
    if (op === 'push') {
      const m = ms.minstack[ms.minstack.length - 1];
      ms.push(v);
      what = m === undefined ? `minstack empty → push ${v} to both` : v <= m ? `${v} ≤ current min ${m} → push to both` : `${v} &gt; current min ${m} → only main stack`;
    } else if (op === 'pop') {
      const top = ms.top(), m = ms.getMin();
      ms.pop();
      what = top === m ? `popped ${top} equals min top → pop minstack too` : `popped ${top} ≠ min ${m} → minstack unchanged`;
    } else {
      ret = `<b>${ms[op]()}</b>`;
      what = op === 'getMin' ? 'peek minstack' : 'peek main stack';
    }
    return [c(op + (v !== undefined ? `(${v})` : '()')), what, ret, view([...ms.stack]), view([...ms.minstack])];
  });
  return `
<p>A sequence that includes a <b>repeated minimum</b> (3 is pushed twice). The highlighted cell is the top.</p>
${table(['call', 'what happens', 'returns', 'stack', 'minstack'], rows)}
${note('key', `Look at the second ${c('push(3)')}: it goes on the minstack again because of ${c('<=')}. When the first ${c('pop')} removes one 3, the other 3 is still on the minstack, so ${c('getMin()')} correctly stays 3. With ${c('<')} instead, the minimum would wrongly jump to 5.`)}
<h4>Official example</h4>
<p>${c('push(-2), push(0), push(-3), getMin(), pop(), top(), getMin()')} → ${c('[null,null,null,-3,null,0,-2]')}. ✔ Our tests replay it exactly.</p>`;
}

export default {
  id: 155,
  pattern: ['Stack', 'Design'],
  explain: `
<p>Build a stack class ${c('MinStack')} with four operations, each in <b>O(1)</b> time:</p>
<ul>
<li>${c('push(val)')}: put ${c('val')} on top.</li>
<li>${c('pop()')}: remove the top element.</li>
<li>${c('top()')}: return the top element.</li>
<li>${c('getMin()')}: return the <b>smallest</b> element currently in the stack.</li>
</ul>
${note('info', `The hard one is ${c('getMin')}. Scanning the whole stack would be O(n). After a ${c('pop')}, the minimum may change, so one variable is not enough.`)}`,

  intuition: `
<p>Keep a second stack, ${c('minstack')}, whose top is always the current minimum.</p>
<ul>
<li>When we push a value that is <b>≤ the current minimum</b>, it becomes the new minimum → push it on ${c('minstack')} too.</li>
<li>When we pop a value that <b>equals</b> the top of ${c('minstack')}, that minimum is leaving → pop ${c('minstack')} too. The previous minimum is right underneath.</li>
</ul>
${arr([5, 3, 7], { idx: false, label: 'stack', hl: { 2: 'focus' } })}
${arr([5, 3], { idx: false, label: 'minstack', hl: { 1: 'good' } })}
${cap('7 was not pushed to minstack because 7 > 3. getMin() = top of minstack = 3.')}
${flow(['push v', 'v ≤ min top?', 'yes: push to minstack too'])}
${note('key', `Why ${c('<=')} and not ${c('<')}: if the same minimum is pushed twice, we need two copies on ${c('minstack')}. Otherwise popping one copy would remove the minimum while the other copy is still in the stack.`)}`,

  approaches: [
    {
      name: 'Two stacks (values + running minimums)',
      code: '155',
      algorithm: [
        `Keep ${c('stack')} for all values and ${c('minstack')} for minimums.`,
        `<b>push(value)</b>: push to ${c('stack')}. If ${c('minstack')} is empty or ${c('value <= minstack.peek()')}, push to ${c('minstack')} too.`,
        `<b>pop()</b>: pop ${c('val')} from ${c('stack')}. If ${c('val == minstack.peek()')}, pop ${c('minstack')} too.`,
        `<b>top()</b>: return ${c('stack.peek()')}.`,
        `<b>getMin()</b>: return ${c('minstack.peek()')}.`,
      ],
      complexity: { time: 'O(1) per operation', space: 'O(n)', why: 'Every operation does a constant number of stack pushes, pops or peeks. In the worst case (decreasing pushes) both stacks hold n values.' },
      notes: note('tip', `${c('int val = stack.pop()')} is important. ${c('val == minstack.peek()')} then compares an ${c('int')} with an ${c('Integer')}, so Java unboxes and compares values. If you wrote ${c('stack.pop() == minstack.peek()')} (two ${c('Integer')} objects), ${c('==')} would compare references and fail for values outside −128…127.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'A stack with push, pop, top and getMin, all O(1).'],
    ['Why it is not trivial', 'A single min variable breaks on pop: when the minimum leaves, I don\'t know the previous minimum without scanning.'],
    ['The approach', 'A second stack holds the history of minimums. Push to it when the new value is ≤ its top. Pop from it when the popped value equals its top.'],
    ['Duplicates', 'Using ≤ keeps one copy per occurrence of the minimum, so popping one duplicate doesn\'t lose the minimum.'],
    ['Java pitfall', 'Compare with an int on one side. Comparing two Integer objects with == checks references and breaks for large values.'],
    ['Complexity', 'O(1) time per operation, O(n) space.'],
    ['Alternative', 'Store pairs (value, min so far) on one stack. Simpler logic, but always uses 2n slots.'],
  ],
};
