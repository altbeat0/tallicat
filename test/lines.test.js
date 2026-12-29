const test = require('node:test');
const assert = require('node:assert');
const T = require('../lines.js');
const all = [];
(function walk(x, path) { if (typeof x === 'string') all.push([x, path]); else for (const k of Object.keys(x)) walk(x[k], path ? path + '.' + k : k); })(T.LINES, '');

test('every line fits the bubble and is said only once in its list', () => {
  const seen = new Set();
  for (const [line, path] of all) {
    assert.ok(line.trim() === line && line.length > 0 && line.length <= 42, `${path}: ${line}`);
    const k = path.replace(/\.\d+$/, '') + '|' + line;
    assert.ok(!seen.has(k), `twice in ${path}: ${line}`); seen.add(k);
  }
});

test('blanks only appear in lists that fill them', () => {
  const name = /^(low|edge|planBad|fell|rose)\./, n = /^(streak|gaps|end|doneStreak|back)\./;
  for (const [line, path] of all) {
    if (line.includes('{name}')) assert.match(path, name, line);
    if (line.includes('{n}')) assert.match(path, n, line);
  }
});

test('there is something to say at every hour of the year', () => {
  for (let d = 0; d < 366; d++) for (const h of [0, 4, 8, 11, 14, 16, 19, 23]) {
    const at = new Date(2028, 0, 1 + d, h);
    for (const off of [true, false]) assert.ok(T.small(at, off));
    assert.ok(T.hello(at));
  }
});

test('an emptied list stays quiet', () => assert.equal(T.draw([]), ''));

test('nothing repeats until the list runs out', () => {
  const list = ['a', 'b', 'c', 'd', 'e'];
  assert.equal(new Set(Array.from({ length: 5 }, () => T.draw(list))).size, 5);
});

test('every scene has lines, a face and a place in the day', () => {
  const { SCENES, options } = require('../scenes.js');
  assert.deepEqual(Object.keys(SCENES).sort(), Object.keys(T.LINES.scene).sort());
  const seen = new Set();
  for (let d = 0; d < 366; d++) for (let h = 0; h < 24; h++) for (const off of [true, false]) {
    const o = options(new Date(2028, 0, 1 + d, h), off);
    assert.ok(Object.keys(o).length); Object.keys(o).forEach((k) => seen.add(k));
  }
  // It only turns its back when provoked.
  for (const k of Object.keys(SCENES)) assert.ok(seen.has(k) || k === 'away', k);
  // It drinks on weekend nights, but never by day.
  const has = (day, h) => 'drunk' in options(new Date(2027, 0, day, h), false);
  assert.ok(has(1, 23) && has(2, 1) && !has(1, 14));
  const { main } = require('../scenes.js'), lazy = ['loaf', 'lie', 'belly', 'stretch', 'curl'];
  assert.deepEqual([2, 8, 12, 15].map((h) => main(new Date(2028, 4, 10, h))), ['binge', 'sleepy', 'hungry', 'fat'])
  assert.ok('rain' in options(new Date(2028, 6, 10, 10), false) && !('rain' in options(new Date(2028, 11, 10, 10), false)));
  // An ordinary Wednesday: lazing about is more likely than everything else together, at every hour.
  for (let h = 0; h < 24; h++) { const o = Object.entries(options(new Date(2028, 4, 10, h), false)), n = (f) => o.filter(f).reduce((x, y) => x + y[1], 0); assert.ok(n((x) => lazy.includes(x[0])) > n((x) => !lazy.includes(x[0])), 'hour ' + h); }
});
