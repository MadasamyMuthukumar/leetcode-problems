import { c, arr, note, flow, table, cap, kv, esc } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
class RandomizedSet {
  constructor() {
    this.mp = new Map();
    this.list = [];
  }
  search(val) {
    return this.mp.has(val);
  }
  insert(val) {
    if (this.search(val)) return false;
    this.list.push(val);
    this.mp.set(val, this.list.length - 1);
    return true;
  }
  remove(val) {
    if (!this.search(val)) return false;
    const index = this.mp.get(val);
    this.list[index] = this.list[this.list.length - 1];
    this.mp.set(this.list[index], index);
    this.list.pop();
    this.mp.delete(val);
    return true;
  }
  getRandom() {
    return this.list[Math.floor(Math.random() * this.list.length)];
  }
}

export function tests() {
  // Official example (getRandom checked for membership)
  const ops = ['insert', 'remove', 'insert', 'getRandom', 'remove', 'insert', 'getRandom'];
  const args = [[1], [2], [2], [], [1], [2], []];
  const expect = [true, false, true, 'R', true, false, 2];
  const rs = new RandomizedSet();
  const ref = new Set();
  for (let k = 0; k < ops.length; k++) {
    const r = rs[ops[k]](...args[k]);
    if (ops[k] === 'insert') ref.add(args[k][0]);
    if (ops[k] === 'remove') ref.delete(args[k][0]);
    if (expect[k] === 'R') { if (!ref.has(r)) return 'example getRandom not in set'; }
    else if (r !== expect[k]) return `example failed at op ${k}`;
  }
  // Random op sequences vs a JS Set; also check internal consistency
  for (let t = 0; t < 1500; t++) {
    const s = new RandomizedSet(), set = new Set();
    for (let k = 0; k < 40; k++) {
      const op = Math.random();
      const v = Math.floor(Math.random() * 8) - 3;
      if (op < 0.4) {
        if (s.insert(v) !== !set.has(v)) return `insert mismatch ${v}`;
        set.add(v);
      } else if (op < 0.8) {
        if (s.remove(v) !== set.has(v)) return `remove mismatch ${v}`;
        set.delete(v);
      } else if (set.size) {
        if (!set.has(s.getRandom())) return 'getRandom returned a value not in the set';
      }
      if (s.list.length !== set.size || s.mp.size !== set.size) return 'size mismatch';
      for (const [val, idx] of s.mp) if (s.list[idx] !== val) return 'map/list out of sync';
    }
  }
  return true;
}

function listView(list, hl = {}) {
  if (!list.length) return '<span class="kv">[ ] (empty)</span>';
  return arr(list, { hl, label: 'list' });
}

function dryRun() {
  const ops = [['insert', 1], ['remove', 2], ['insert', 2], ['getRandom'], ['remove', 1], ['insert', 2], ['getRandom']];
  const rs = new RandomizedSet();
  const rows = [];
  for (const [op, v] of ops) {
    let what = '';
    let res;
    if (op === 'insert') {
      const had = rs.search(v);
      res = rs.insert(v);
      what = had ? `${v} is already in the map → return false` : `append ${v} to the end of list, map ${v} → index ${rs.list.length - 1}`;
    } else if (op === 'remove') {
      if (!rs.search(v)) {
        res = rs.remove(v);
        what = `${v} is not in the map → return false`;
      } else {
        const idx = rs.mp.get(v);
        const last = rs.list[rs.list.length - 1];
        res = rs.remove(v);
        what = last === v
          ? `${v} is at index ${idx}, which is also the last slot. Copy last onto itself, pop the end, delete ${v} from map`
          : `${v} is at index ${idx}. Move last value ${last} into index ${idx}, update map, pop the end, delete ${v}`;
      }
    } else {
      const n = rs.list.length;
      // Deterministic for the table: show the possible values instead of a random pick
      res = n === 1 ? rs.list[0] : `one of ${esc('[' + rs.list.join(',') + ']')}`;
      what = `pick a random index in 0..${n - 1} and return list[index]`;
    }
    rows.push([
      c(op + (v !== undefined ? `(${v})` : '()')),
      what,
      `<b>${res}</b>`,
      listView([...rs.list]),
      kv(new Map(rs.mp)),
    ]);
  }

  return `
<p>The official sequence of calls, starting from an empty set. After each call we show the ${c('list')} and the ${c('map')} (value → index in list).</p>
${table(['call', 'what happens', 'returns', 'list after', 'map after'], rows)}
<h4>The swap-with-last trick (bigger picture)</h4>
<p>Say the list is ${c('[10,20,30,40]')} and we call ${c('remove(20)')}:</p>
${arr([10, 20, 30, 40], { hl: { 1: 'bad', 3: 'warn' }, ptr: { 1: 'remove', 3: 'last' } })}
${cap('Step 1: find index of 20 using the map → index 1.')}
${arr([10, 40, 30, 40], { hl: { 1: 'warn', 3: 'dim' } })}
${cap('Step 2: copy the last value (40) into index 1. Update map: 40 → 1.')}
${arr([10, 40, 30], { hl: { 1: 'good' } })}
${cap('Step 3: pop the last slot (O(1)) and delete 20 from the map. Nothing had to shift.')}
<p><b>Output:</b> ${c('[null, true, false, true, 1 or 2, true, false, 2]')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 380,
  pattern: ['Design', 'HashMap + ArrayList'],
  explain: `
<p>Build a class ${c('RandomizedSet')} that stores a set of unique numbers with three operations, each in <b>average O(1)</b> time:</p>
<ul>
<li>${c('insert(val)')}: add ${c('val')} if it isn't there. Return ${c('true')} if added, ${c('false')} if it was already there.</li>
<li>${c('remove(val)')}: remove ${c('val')} if it is there. Return ${c('true')} if removed, ${c('false')} if it wasn't there.</li>
<li>${c('getRandom()')}: return a random element. Every element must have the <b>same chance</b>.</li>
</ul>`,

  intuition: `
<p>No single data structure does all three in O(1):</p>
${table(['structure', 'insert', 'remove', 'getRandom'], [
  ['HashSet', 'O(1) ✔', 'O(1) ✔', 'O(n) ✘ (no index access)'],
  ['ArrayList', 'O(1) ✔ (add at end)', 'O(n) ✘ (shifting)', 'O(1) ✔'],
  ['<b>HashMap + ArrayList</b>', '<b>O(1)</b>', '<b>O(1)</b>', '<b>O(1)</b>'],
], { compact: true })}
<p>So we use <b>both</b>:</p>
<ul>
<li>${c('list')} holds the values, so ${c('getRandom')} can pick a random index.</li>
<li>${c('map')} stores <b>value → its index in the list</b>, so we can find any value instantly.</li>
</ul>
<p>The tricky part is <b>remove</b>. Removing from the middle of a list shifts everything (O(n)). Instead, we <b>move the last element into the hole</b>, then delete the last slot, which is O(1).</p>
${flow(['find index of val (map)', 'copy last value into that index', 'update map for the moved value', 'pop last slot', 'delete val from map'])}
${note('key', `The order of elements in the list doesn't matter for a set. That's why we are allowed to move the last element around.`)}`,

  approaches: [
    {
      name: 'HashMap (value → index) + ArrayList',
      code: '380',
      algorithm: [
        `Keep a ${c('list')} of values and a ${c('map')} from each value to its index in the list.`,
        `<b>insert(val)</b>: if ${c('val')} is in the map, return ${c('false')}. Otherwise add it to the end of the list, store ${c('map[val] = list.size() - 1')}, return ${c('true')}.`,
        `<b>remove(val)</b>: if ${c('val')} is not in the map, return ${c('false')}. Get ${c('index = map[val]')}. Copy the last element into ${c('list[index]')} and set ${c('map[lastValue] = index')}. Remove the last slot of the list. Remove ${c('val')} from the map. Return ${c('true')}.`,
        `<b>getRandom()</b>: pick a random index from 0 to ${c('list.size() - 1')} and return ${c('list[index]')}.`,
      ],
      complexity: { time: 'O(1) average per operation', space: 'O(n)', why: 'HashMap lookups and list end operations are O(1) on average. We store each value twice (list + map).' },
      notes: note('warn', `Order matters inside ${c('remove')}: the code updates the map for the moved value <b>first</b> and deletes ${c('val')} <b>last</b>. When ${c('val')} is itself the last element, the "moved value" is ${c('val')}, and deleting it last makes sure it is really gone. Doing it in the other order would leave a stale entry. Small style note: ${c('new Random()')} is created on every ${c('getRandom')} call. It still works, but creating one ${c('Random')} as a field is cleaner.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Design a set with insert, remove and getRandom, all in average O(1), where getRandom is uniform.'],
    ['Why not one structure', 'A HashSet can’t give a random element in O(1). An ArrayList can’t remove from the middle in O(1).'],
    ['The approach', 'Combine them: an ArrayList for the values and a HashMap from value to its index in the list.'],
    ['Insert', 'If the value is in the map, return false. Otherwise append to the list and store its index in the map.'],
    ['Remove (the key trick)', 'Look up the index, overwrite it with the last element, update that element’s index in the map, pop the last slot, and delete the value from the map. No shifting.'],
    ['getRandom', 'Pick a random index in the list. Each element has equal chance because the list has no gaps.'],
    ['Complexity', 'All three operations are O(1) average. Space is O(n).'],
    ['Edge cases', 'Removing the last element itself: we copy it onto itself, then delete it from the map at the end, so the map stays correct.'],
  ],
};
