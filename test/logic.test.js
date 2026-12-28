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

const subj = (s, name, today = T) => L.plan(s, today).subjects.find((x) => x.name === name);

test('the plan finds the smallest number of lectures that reaches 70%', () => {
  const { s, id } = make([['A', 10, 15], ['B', 17, 20]]);
  s.planTo = '2027-01-30'; // Wed 20 to Sat 30, no Sunday = 10 days
  assert.equal(subj(s, 'A').n, 10);
  assert.equal(subj(s, 'A').target, 8); // 18 of 25 = 72%, 17 of 25 = 68%
  assert.equal(subj(s, 'B').target, 4); // 21 of 30 = 70%
  L.setPick(s, '2027-01-21', id.A, 1);
  assert.equal(subj(s, 'A').short, 7);
  assert.equal(L.totals(s)[id.A].t, 15); // never counted as real
});

test('picking the rest gives nothing more and nothing less', () => {
  let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let i = 0; i < 300; i++) {
    const rows = Array.from({ length: 1 + rnd(6) }, (_, j) => { const t = rnd(40); return ['S' + j, rnd(t + 1), t]; });
    const { s, id } = make(rows);
    s.planTo = L.addDays(T, 1 + rnd(45));
    if (rnd(3) === 0) s.days[L.addDays(T, 1 + rnd(5))] = { h: true };
    if (rnd(3) === 0) s.timetable[4].push(id.S0);
    L.pickRest(s, T);
    const P = L.plan(s, T);
    assert.equal(P.short, 0); assert.equal(P.extra, 0);
    for (const x of P.subjects) {
      const b = L.totals(s)[x.id], total = b.t + x.n;
      if (!x.can) { assert.equal(x.got, x.n); assert.ok(100 * (b.a + x.n) < 70 * total); continue; }
      assert.ok(100 * (b.a + x.got) >= 70 * total);
      if (x.got) assert.ok(100 * (b.a + x.got - 1) < 70 * total);
    }
  }
});

test('picking the rest keeps what was already picked and uses few days', () => {
  const { s, id } = make([['A', 7, 10], ['B', 7, 10], ['C', 7, 10]]);
  s.planTo = '2027-01-30';
  L.setPick(s, '2027-01-29', id.A, 1);
  L.pickRest(s, T);
  assert.equal(s.days['2027-01-29'].p[id.A], 1);
  assert.equal(L.plan(s, T).going, 7);
});

test('a subject that cannot reach 70% in time says so', () => {
  const { s } = make([['A', 5, 15]]);
  s.planTo = '2027-01-23';
  const x = subj(s, 'A');
  assert.equal(x.can, false);
  assert.equal(x.best, 47);
  assert.equal(x.later, L.mustAttend(5, 15, 70));
});

test('holidays and today once marked are left out of the plan', () => {
  const { s, id } = make([['A', 7, 10]]);
  s.planTo = '2027-01-23';
  assert.equal(subj(s, 'A').n, 4);
  s.days['2027-01-22'] = { h: true };
  s.days[T] = { l: [{ s: id.A, u: id.A, st: 'yes' }] };
  assert.equal(subj(s, 'A').n, 2);
});

test('a plan becomes attendance only when confirmed', () => {
  const { s, id } = make([['A'], ['B']]);
  L.setPick(s, '2027-01-21', id.A, 1);
  assert.equal(L.totals(s)[id.A].t, 0);
  assert.deepEqual(L.asPlanned(s, '2027-01-21').map((x) => x.st), ['yes', 'no']);
  L.clearPlan(s);
  assert.deepEqual(s.days, {});
});

test('plans from the earlier version are carried over', () => {
  const { s, id } = make([['A'], ['B']]);
  s.days['2027-01-28'] = { f: [{ s: id.A, u: id.A, st: 'yes' }, { s: id.B, u: id.B, st: 'no' }] };
  s.days['2027-01-29'] = { plan: true };
  const c = L.clean(JSON.parse(JSON.stringify(s)), T);
  assert.deepEqual(c.days, { '2027-01-28': { p: { [id.A]: 1 } } });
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
  L.setPick(s, '2027-01-28', id.A, 1); s.planTo = '2027-02-10';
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
