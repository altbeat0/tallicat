// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');
const T = '2027-01-20'; // a Wednesday

function make(rows) {
  const s = L.fresh('2027-01-04');
  const id = {};
  for (const [n, a, t] of rows) id[n] = L.addSubject(s, n, a, t).id;
  return { s, id };
}

test('rounding: 69.51 becomes 70, 69.49 becomes 69', () => {
  assert.equal(L.round(6951, 10000), 70);
  assert.equal(L.round(6950, 10000), 70);
  assert.equal(L.round(6949, 10000), 69);
  assert.equal(L.round(7451, 10000), 75);
  assert.equal(L.round(7449, 10000), 74);
  assert.equal(L.round(0, 0), 0);
});

test('can miss and must attend match a slow count', () => {
  for (let t = 1; t <= 60; t++) for (let a = 0; a <= t; a++) for (const p of [65, 70, 75]) {
    let m = 0; while (100 * a >= p * (t + m + 1)) m++;
    assert.equal(L.canMiss(a, t, p), 100 * a >= p * t ? m : 0, `miss ${a}/${t} ${p}`);
    let n = 0; while (100 * (a + n) < p * (t + n)) n++;
    assert.equal(L.mustAttend(a, t, p), n, `attend ${a}/${t} ${p}`);
  }
});

test('a new day shows every subject once, Monday to Saturday', () => {
  const { s } = make([['A'], ['B'], ['C']]);
  assert.equal(L.lecturesFor(s, T).length, 3);
  assert.equal(L.lecturesFor(s, '2027-01-24').length, 0);
});

test('swaps, cancelled and extra lectures are counted under the right subject', () => {
  const { s, id } = make([['A'], ['B'], ['C']]);
  s.days[T] = { l: [{ s: id.A, u: id.A, st: 'yes' }, { s: id.A, u: id.B, st: 'yes' }, { s: id.C, u: id.C, st: 'off' }, { s: id.A, u: null, st: 'no' }] };
  const by = L.totals(s);
  assert.deepEqual([by[id.A].a, by[id.A].t], [2, 3]);
  assert.equal(by[id.B].t, 0);
  assert.equal(by[id.C].t, 0);
});

test('a holiday counts nothing and can be undone', () => {
  const { s, id } = make([['A']]);
  s.days[T] = { l: [{ s: id.A, u: id.A, st: 'no' }], h: true };
  assert.equal(L.totals(s)[id.A].t, 0);
  delete s.days[T].h;
  assert.equal(L.totals(s)[id.A].t, 1);
});

test('medicals raise every subject missed that day and never pass 100%', () => {
  const { s, id } = make([['A', 1, 1], ['B', 9, 9]]);
  s.days[T] = { med: true, l: [{ s: id.A, u: id.A, st: 'no' }, { s: id.B, u: id.B, st: 'no' }] };
  const st = L.stats(s);
  assert.deepEqual(st.subjects.map((x) => x.pct), [50, 90]);
  assert.deepEqual(st.subjects.map((x) => x.mpct), [100, 100]);
});

test('eligibility follows the 70 / 65 rule', () => {
  const v = (rows) => L.stats(make(rows).s).verdict.code;
  assert.equal(v([['A', 0, 0]]), 'none');
  assert.equal(v([['A', 70, 100], ['B', 90, 100]]), 'safe');
  assert.equal(v([['A', 139, 200], ['B', 90, 100]]), 'safe'); // 69.5
  assert.equal(v([['A', 138, 200], ['B', 90, 100]]), 'possible'); // 69
  assert.equal(v([['A', 64, 100], ['B', 90, 100]]), 'under');
  assert.equal(v([['A', 66, 100], ['B', 69, 100]]), 'many');
  assert.equal(v([['A', 66, 100], ['B', 70, 100]]), 'overall');
});

test('a medical covers the one low subject', () => {
  const { s, id } = make([['A', 13, 18], ['B', 50, 50]]);
  s.days[T] = { med: true, l: [{ s: id.A, u: id.A, st: 'no' }] };
  assert.equal(L.stats(s).subjects[0].pct, 68);
  assert.equal(L.stats(s).verdict.code, 'covered');
});

test('plans never count as attendance, but show in the forecast', () => {
  const { s, id } = make([['A', 10, 15], ['B', 17, 20]]);
  assert.equal(L.forecast(s, T), null);
  assert.ok(L.planDay(s, '2027-01-28', T, 'no'));
  assert.ok(L.planDay(s, '2027-01-29', T, 'yes'));
  assert.equal(L.totals(s)[id.A].t, 15);
  const f = L.forecast(s, T);
  assert.equal(f.days, 2);
  const a = f.rows.find((x) => x.id === id.A);
  assert.deepEqual([a.before.a, a.before.t, a.a, a.t], [10, 15, 11, 17]);
  // The day comes and goes: still not counted until it is filled in.
  assert.equal(L.totals(s)[id.A].t, 15);
  assert.equal(L.forecast(s, '2027-01-30'), null);
  assert.equal(L.dayInfo(s, '2027-01-28', '2027-01-30').kind, 'empty');
  L.clearPlans(s);
  assert.deepEqual(s.days, {});
});

test('a plan for today gives way to what really happened', () => {
  const { s, id } = make([['A', 10, 15]]);
  s.days[T] = { f: [{ s: id.A, u: id.A, st: 'no' }] };
  assert.equal(L.forecast(s, T).days, 1);
  s.days[T].l = [{ s: id.A, u: id.A, st: 'yes' }];
  assert.equal(L.forecast(s, T), null);
  assert.equal(L.stats(s, T).subjects[0].a, 11);
});

test('only days still to come with lectures can be planned', () => {
  const { s } = make([['A']]);
  assert.equal(L.planDay(s, T, T, 'no'), false);
  assert.equal(L.planDay(s, '2027-01-24', T, 'no'), false); // Sunday
  s.days['2027-01-26'] = { h: true };
  assert.equal(L.planDay(s, '2027-01-26', T, 'no'), false);
});

test('plans made in the first version are carried over', () => {
  const { s } = make([['A'], ['B']]);
  s.days['2027-01-28'] = { plan: true };
  const c = L.clean(JSON.parse(JSON.stringify(s)), T);
  assert.deepEqual(c.days['2027-01-28'].f.map((x) => x.st), ['no', 'no']);
});

test('calendar day states', () => {
  const { s, id } = make([['A']]);
  const kind = (k) => L.dayInfo(s, k, T).kind;
  assert.equal(kind('2027-01-19'), 'empty');
  assert.equal(kind('2027-01-17'), 'blank'); // Sunday
  assert.equal(kind('2027-01-02'), 'blank'); // before starting
  assert.equal(kind(T), 'blank');
  s.days['2027-01-17'] = { l: [{ s: id.A, u: null, st: 'yes' }] };
  assert.equal(kind('2027-01-17'), 'marked');
});

test('semester end is optional', () => {
  const { s, id } = make([['A', 7, 10]]);
  assert.equal(L.remaining(s, T), null);
  s.end = '2027-01-30';
  s.days['2027-01-26'] = { h: true };
  assert.equal(L.remaining(s, T)[id.A], 9);
  assert.equal(L.missBySemesterEnd(7, 10, 9, 70), 2);
});

test('removing a subject clears it everywhere', () => {
  const { s, id } = make([['A'], ['B']]);
  s.days[T] = { l: [{ s: id.A, u: id.A, st: 'yes' }] };
  L.removeSubject(s, id.A);
  assert.equal(s.days[T], undefined);
  assert.equal(L.lecturesFor(s, T).length, 1);
});

test('backups survive a round trip and junk is refused', () => {
  const { s, id } = make([['A', 3, 4], ['B']]);
  s.days[T] = { l: [{ s: id.A, u: id.B, st: 'no' }], med: true, at: 5 };
  s.end = '2027-04-30';
  L.planDay(s, '2027-01-28', T, 'yes');
  assert.deepEqual(L.clean(JSON.parse(JSON.stringify(s)), T), s);
  for (const x of [null, 1, {}, { v: 1, subjects: [] }]) assert.equal(L.clean(x, T), null);
  const bad = L.clean({ v: 2, subjects: [{ id: '"><img>', name: 'x' }, { id: 'ok', name: 'y', a0: 5, t0: 2 }], days: { nope: {}, '2027-02-31': { h: 1 } } }, T);
  assert.equal(bad.subjects.length, 1);
  assert.equal(bad.subjects[0].t0, 5);
  assert.deepEqual(bad.days, {});
});

test('a new semester keeps the old results', () => {
  const { s } = make([['A', 3, 4]]);
  const n = L.newSemester(s, T);
  assert.equal(n.subjects.length, 0);
  assert.equal(n.past[0].a, 3);
  assert.deepEqual(L.clean(JSON.parse(JSON.stringify(n)), T), n);
});

test('dates use the phone clock', () => {
  assert.equal(L.key(new Date(2026, 11, 29, 1, 30)), '2026-12-29');
  assert.equal(L.addDays('2027-02-28', 1), '2027-03-01');
});
