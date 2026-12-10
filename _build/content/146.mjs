import { c, list, note, flow, table, cap, kv } from '../helpers.mjs';

// ---- Faithful JS port of the user's Java code ----
class Node {
  constructor(key, value) { this.key = key; this.value = value; this.prev = null; this.next = null; }
}
class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map();
    this.head = new Node(-1, -1);
    this.tail = new Node(-1, -1);
    this.head.next = this.tail;
    this.tail.prev = this.head;
    this.evicted = null; // trace only
  }
  removeNode(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }
  insertAfterHead(node) {
    node.prev = this.head;
    node.next = this.head.next;
    this.head.next.prev = node;
    this.head.next = node;
  }
  moveAfterHead(node) {
    this.removeNode(node);
    this.insertAfterHead(node);
  }
  get(key) {
    if (this.map.has(key)) {
      const node = this.map.get(key);
      this.moveAfterHead(node);
      return node.value;
    }
    return -1;
  }
  put(key, value) {
    this.evicted = null;
    if (this.map.has(key)) {
      const node = this.map.get(key);
      node.value = value;
      this.moveAfterHead(node);
    } else {
      const node = new Node(key, value);
      this.map.set(key, node);
      this.insertAfterHead(node);
      if (this.map.size > this.capacity) {
        const lru = this.tail.prev;
        this.removeNode(lru);
        this.map.delete(lru.key);
        this.evicted = lru.key;
      }
    }
  }
  // order from most recent (after head) to least recent (before tail)
  order() {
    const out = [];
    for (let n = this.head.next; n !== this.tail; n = n.next) out.push(n);
    return out;
  }
}

// Reference: JS Map keeps insertion order, so delete + set = "move to most recent".
class RefLRU {
  constructor(cap) { this.cap = cap; this.m = new Map(); }
  get(k) { if (!this.m.has(k)) return -1; const v = this.m.get(k); this.m.delete(k); this.m.set(k, v); return v; }
  put(k, v) { this.m.delete(k); this.m.set(k, v); if (this.m.size > this.cap) this.m.delete(this.m.keys().next().value); }
}

export function tests() {
  const ops = ['put', 'put', 'get', 'put', 'get', 'put', 'get', 'get', 'get'];
  const args = [[1, 1], [2, 2], [1], [3, 3], [2], [4, 4], [1], [3], [4]];
  const want = [null, null, 1, null, -1, null, -1, 3, 4];
  const lru = new LRUCache(2);
  for (let k = 0; k < ops.length; k++) {
    const r = lru[ops[k]](...args[k]);
    if ((r === undefined ? null : r) !== want[k]) return `example failed at op ${k}`;
  }
  for (let t = 0; t < 1500; t++) {
    const cap = 1 + Math.floor(Math.random() * 4);
    const a = new LRUCache(cap), b = new RefLRU(cap);
    for (let k = 0; k < 60; k++) {
      const key = Math.floor(Math.random() * 7);
      if (Math.random() < 0.5) {
        if (a.get(key) !== b.get(key)) return `get mismatch cap=${cap} key=${key}`;
      } else {
        const v = Math.floor(Math.random() * 100);
        a.put(key, v);
        b.put(key, v);
      }
      // the linked list order must equal the reference order (most recent first), and the map must match the list
      const ord = a.order().map((n) => n.key);
      const refOrd = [...b.m.keys()].reverse();
      if (JSON.stringify(ord) !== JSON.stringify(refOrd)) return `order mismatch cap=${cap}`;
      if (a.map.size !== ord.length || a.map.size > cap) return 'map size wrong';
      // backward links must mirror forward links
      let n = a.tail;
      const back = [];
      while (n.prev !== a.head) { n = n.prev; back.push(n.key); }
      if (JSON.stringify(back.reverse()) !== JSON.stringify(ord)) return 'prev pointers broken';
    }
  }
  return true;
}

function view(lru, hl = {}) {
  const nodes = lru.order();
  const vals = ['H', ...nodes.map((n) => `${n.key}=${n.value}`), 'T'];
  const h = { 0: 'dim', [vals.length - 1]: 'dim' };
  nodes.forEach((n, i) => { if (hl[n.key]) h[i + 1] = hl[n.key]; });
  const ptr = {};
  if (nodes.length) { ptr[1] = 'MRU'; ptr[nodes.length] = nodes.length === 1 ? ['MRU', 'LRU'] : 'LRU'; }
  return list(vals, { end: '', hl: h, ptr });
}

function dryRun() {
  const calls = [['put', 1, 1], ['put', 2, 2], ['get', 1], ['put', 3, 3], ['get', 2], ['put', 4, 4], ['get', 1], ['get', 3], ['get', 4]];
  const lru = new LRUCache(2);
  const rows = [];
  for (const [op, k, v] of calls) {
    let what, res = '—';
    const had = lru.map.has(k);
    if (op === 'get') {
      res = lru.get(k);
      what = had ? `found → move ${k} right after head` : 'not in map → return -1';
    } else {
      lru.put(k, v);
      what = had
        ? `key exists → update value, move after head`
        : `new node, insert after head${lru.evicted !== null ? `; size ${lru.map.size + 1} &gt; ${lru.capacity} → evict ${c('tail.prev')} = key <b>${lru.evicted}</b>` : ''}`;
    }
    const hl = {};
    if (op === 'put' || had) hl[k] = 'good';
    rows.push([
      c(op === 'get' ? `get(${k})` : `put(${k}, ${v})`),
      what,
      `<b>${res}</b>`,
      view(lru, hl),
      kv(new Map([...lru.map].map(([kk, n]) => [kk, 'node']))),
    ]);
  }
  return `
<p>The official example with ${c('capacity = 2')}. ${c('H')} and ${c('T')} are the dummy head and tail. The node right after ${c('H')} is the <b>most recently used</b> (MRU); the node right before ${c('T')} is the <b>least recently used</b> (LRU).</p>
${table(['call', 'what happens', 'returns', 'list after (H ⇄ … ⇄ T)', 'map keys after'], rows)}
<h4>Zoom in: ${c('put(3, 3)')} when the cache is full</h4>
${list(['H', '1=1', '2=2', 'T'], { end: '', hl: { 0: 'dim', 3: 'dim', 2: 'bad' }, ptr: { 1: 'MRU', 2: 'LRU' } })}
${cap(`Before: 1 was just used by ${c('get(1)')}, so 2 is the least recently used (red).`)}
${list(['H', '3=3', '1=1', '2=2', 'T'], { end: '', hl: { 0: 'dim', 4: 'dim', 1: 'good', 3: 'bad' } })}
${cap(`insertAfterHead(3). Now the map has 3 keys, more than capacity 2.`)}
${list(['H', '3=3', '1=1', 'T'], { end: '', hl: { 0: 'dim', 3: 'dim', 1: 'good' } })}
${cap(`removeNode(tail.prev) unlinks 2, and ${c('map.remove(lru.key)')} deletes key 2. That's why the node stores its key.`)}
<p><b>Output:</b> ${c('[null, null, null, 1, null, -1, null, -1, 3, 4]')}. ✔ Matches the expected answer.</p>`;
}

export default {
  id: 146,
  pattern: ['Design', 'HashMap + Doubly Linked List'],
  explain: `
<p>Build a class ${c('LRUCache')} with a fixed ${c('capacity')}. It stores key → value pairs.</p>
<ul>
<li>${c('get(key)')}: return the value, or ${c('-1')} if the key is not there. A get counts as "using" the key.</li>
<li>${c('put(key, value)')}: add or update the key (this also counts as using it). If there are now more keys than ${c('capacity')}, remove the <b>least recently used</b> key.</li>
<li>Both must run in <b>O(1)</b> average time.</li>
</ul>
${note('info', `"Least recently used" = the key whose last get/put was longest ago.`)}`,

  intuition: `
<p>We need two things fast:</p>
<ul>
<li><b>Find a key</b> in O(1) → a ${c('HashMap')}.</li>
<li><b>Keep keys ordered by last use</b>, and move any key to the "most recent" end in O(1) → a <b>doubly linked list</b>.</li>
</ul>
${table(['need', 'structure', 'why O(1)'], [
  ['look up a key', 'HashMap key → node', 'hashing'],
  ['move a node to the front', 'doubly linked list', 'a node knows prev and next, so it can unlink itself'],
  ['find the LRU node', 'tail.prev', 'the back of the list is always the oldest'],
], { compact: true })}
${list(['H', 'MRU', '…', 'LRU', 'T'], { end: '', hl: { 0: 'dim', 4: 'dim', 1: 'good', 3: 'bad' } })}
${cap('Recently used nodes go right after head. The node before tail is the next one to evict.')}
${flow(['get / put key', 'map finds node', 'unlink it', 'insert after head', 'too big? remove tail.prev + map key'])}
${note('key', `Dummy ${c('head')} and ${c('tail')} nodes mean every real node always has a real prev and next. So insert and remove never need null checks.`)}`,

  approaches: [
    {
      name: 'HashMap (key → node) + doubly linked list with dummy head/tail',
      code: '146',
      algorithm: [
        `Keep a ${c('map')} from key to ${c('Node')} and a doubly linked list between dummy ${c('head')} and ${c('tail')}. Each ${c('Node')} stores ${c('key')}, ${c('value')}, ${c('prev')}, ${c('next')}.`,
        `Helpers: ${c('removeNode(node)')} links its neighbours to each other. ${c('insertAfterHead(node)')} puts it right after ${c('head')}. ${c('moveAfterHead')} does both.`,
        `<b>get(key)</b>: if the key is in the map, move its node after head and return its value. Otherwise return ${c('-1')}.`,
        `<b>put(key, value)</b>: if the key exists, update the value and move the node after head.`,
        `&nbsp;&nbsp;Otherwise create a node, add it to the map, insert it after head.`,
        `&nbsp;&nbsp;If ${c('map.size() > capacity')}: take ${c('lru = tail.prev')}, remove it from the list and remove ${c('lru.key')} from the map.`,
      ],
      complexity: { time: 'O(1) average per get/put', space: 'O(capacity)', why: 'Map lookups are O(1) on average, and each list change touches a fixed number of pointers. We store at most capacity + 1 nodes (briefly, before eviction).' },
      notes: note('info', `Small details in your code: the constructor ${c('LRUCache(int capacity)')} has no ${c('public')} keyword. It still works on LeetCode because the test driver is in the same package, but write ${c('public LRUCache(int capacity)')} in an interview. The node keeps its ${c('key')} on purpose: when you evict ${c('tail.prev')}, you need its key to remove it from the map.`),
    },
  ],

  dryRun,

  interview: [
    ['Restate the problem', 'Design a key-value cache with a fixed capacity. get and put must be O(1), and when it overflows we evict the least recently used key.'],
    ['Why two structures', 'A HashMap finds keys in O(1) but has no order. A list keeps order, but finding a key in it is O(n). Together, the map points straight to the list node.'],
    ['Why doubly linked', 'To move a node to the front in O(1), it must unlink itself, which needs its prev pointer. A singly linked list would need a search for the previous node.'],
    ['Operations', 'get: look up, move the node after head, return the value. put: update and move if present; else insert after head, and if size exceeds capacity remove tail.prev and its key from the map.'],
    ['Dummy nodes', 'Head and tail sentinels remove every null check in insert and remove.'],
    ['Complexity', 'O(1) average for both operations, O(capacity) space.'],
    ['Alternative', 'In Java, LinkedHashMap with accessOrder = true and an overridden removeEldestEntry does the same in a few lines, but interviewers usually want the manual version.'],
  ],
};
