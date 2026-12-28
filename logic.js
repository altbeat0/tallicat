/* TallyKitten: dates and attendance maths. No screen code in here, so it can be tested on its own.

   Everything is saved in one object:
   subjects   [{ id, name, a0, t0 }]   a0 of t0 = lectures attended before using the app
   timetable  { 0..6: [subject ids] }  the usual lectures for each weekday, 0 = Sunday
   days       { "2027-01-20": { l: [{ s, u, st }], p: { subject id: n }, h, med, at } }
              s = subject that took place, u = the usual subject (null for an extra lecture)
              st = "yes" attended, "no" missed, "off" cancelled, "" not filled in
              l = what really happened, p = plan: how many lectures of each subject to attend. Plans never count.
              h = holiday, med = medical certificate, at = last marked
   planTo     last day of the plan, "" for the default */
(function (root) {
  'use strict';

  const pad = (n) => String(n).padStart(2, '0');
  // Always the phone's own date, never UTC, so a late night still counts as the right day.
  const key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
  const weekday = (k) => parse(k).getDay();

  // Normal rounding in whole numbers: 69.5 and up shows as 70, 69.49 shows as 69.
  const round = (a, t) => (t ? Math.floor((200 * a + t) / (2 * t)) : 0);
  const exact = (a, t) => (t ? ((a / t) * 100).toFixed(2) + '%' : '');

  // These two use the exact percentage, so the advice never leans on rounding.
  const canMiss = (a, t, p) => Math.max(0, Math.floor((100 * a - p * t) / p));
  const mustAttend = (a, t, p) => Math.max(0, Math.ceil((p * t - 100 * a) / (100 - p)));

  const newId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function fresh(today) {
    return { v: 2, created: today, subjects: [], timetable: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }, days: {}, need: 70, min: 65, end: '', planTo: '', past: [] };
  }

  function addSubject(s, name, a0, t0) {
    const sub = { id: newId(), name, a0: a0 || 0, t0: Math.max(t0 || 0, a0 || 0) };
    s.subjects.push(sub);
    for (let d = 1; d <= 6; d++) s.timetable[d].push(sub.id);
    return sub;
  }

  function removeSubject(s, id) {
    s.subjects = s.subjects.filter((x) => x.id !== id);
    for (let d = 0; d <= 6; d++) s.timetable[d] = s.timetable[d].filter((x) => x !== id);
    for (const k of Object.keys(s.days)) {
      const day = s.days[k];
      if (day.p) { delete day.p[id]; if (!Object.keys(day.p).length) delete day.p; }
      if (day.l) {
        day.l = day.l.filter((x) => x.s !== id).map((x) => (x.u === id ? { ...x, u: null } : x));
        if (!day.l.length) { delete day.l; delete day.med; delete day.at; }
      }
      tidy(s, k);
    }
  }

  function tidy(s, k) {
    const d = s.days[k];
    if (d && !d.l && !d.h && !d.p) delete s.days[k];
  }

  const usualFor = (s, k) => s.timetable[weekday(k)].map((id) => ({ s: id, u: id, st: '' }));
  const lecturesFor = (s, k) => (s.days[k] && s.days[k].l) || usualFor(s, k);

  function dayInfo(s, k, today) {
    const d = s.days[k] || {};
    const list = lecturesFor(s, k);
    const n = (st) => list.filter((x) => x.st === st).length;
    const info = { yes: n('yes'), no: n('no'), off: n('off'), left: n(''), total: list.length, med: !!d.med, plan: !!d.p, at: d.at || 0, future: k > today, today: k === today };
    const first = Object.keys(s.days).filter((x) => s.days[x].l).sort()[0];
    const start = first && first < s.created ? first : s.created;
    if (d.h) info.kind = 'holiday';
    else if (info.yes + info.no + info.off > 0) info.kind = 'marked';
    else if (k < today && k >= start && list.length) info.kind = 'empty';
    else info.kind = 'blank';
    return info;
  }

  function totals(s) {
    const by = {};
    for (const x of s.subjects) by[x.id] = { a: x.a0, t: x.t0, m: 0 };
    for (const k of Object.keys(s.days)) {
      const d = s.days[k];
      if (d.h || !d.l) continue;
      for (const x of d.l) {
        const b = by[x.s];
        if (!b) continue;
        if (x.st === 'yes') { b.a++; b.t++; }
        if (x.st === 'no') { b.t++; if (d.med) b.m++; }
      }
    }
    return by;
  }

  function measure(a, t, m, need) {
    return { a, t, m, pct: round(a, t), exact: exact(a, t), mpct: round(a + m, t), mexact: exact(a + m, t), miss: canMiss(a, t, need), attend: mustAttend(a, t, need), ok: !t || round(a, t) >= need, justRounded: t > 0 && round(a, t) >= need && 100 * a < need * t };
  }

  function stats(s) {
    const by = totals(s);
    const subjects = s.subjects.map((x) => ({ id: x.id, name: x.name, ...measure(by[x.id].a, by[x.id].t, by[x.id].m, s.need) }));
    const sum = (f) => subjects.reduce((n, x) => n + x[f], 0);
    const overall = measure(sum('a'), sum('t'), sum('m'), s.need);
    const counted = subjects.filter((x) => x.t > 0).sort((x, y) => x.a / x.t - y.a / y.t);
    return { subjects, overall, sorted: counted.concat(subjects.filter((x) => !x.t)), lowest: counted[0] || null, verdict: verdict(counted, overall, s.need, s.min) };
  }

  /* The college rule: every subject at 70%. One subject may be at 65% to 70% with a medical,
     if every other subject and the overall figure are at 70%. The principal decides. */
  function verdict(counted, overall, need, min) {
    const low = counted.filter((x) => !x.ok);
    if (!counted.length) return { code: 'none' };
    if (!low.length) return { code: 'safe' };
    if (low.length > 1) return { code: 'many', n: low.length };
    const x = low[0];
    if (x.pct < min) return { code: 'under', id: x.id };
    if (!overall.ok) return { code: 'overall', id: x.id };
    return { code: x.m && x.mpct >= need ? 'covered' : 'possible', id: x.id };
  }

  /* The plan. Every usual lecture from the next unmarked day up to the last day of the plan will count
     towards the total, whether attended or not. So for each subject there is one smallest number of
     lectures to attend that ends at the target. More than that is wasted, fewer falls short. */
  const planEnd = (s, today) => (s.planTo > today ? s.planTo : s.end > today ? s.end : addDays(today, 30));

  function plan(s, today) {
    const to = planEnd(s, today), by = totals(s), days = [], n = {}, picked = {};
    let k = s.days[today] && s.days[today].l && s.days[today].l.some((x) => x.st) ? addDays(today, 1) : today;
    for (let i = 0; i < 200 && k <= to; i++, k = addDays(k, 1)) {
      const d = s.days[k] || {}, has = {}, picks = {};
      for (const x of lecturesFor(s, k)) has[x.s] = (has[x.s] || 0) + 1;
      if (!Object.keys(has).length) continue;
      if (!d.h) for (const id of Object.keys(has)) {
        picks[id] = Math.min(has[id], (d.p && d.p[id]) || 0);
        n[id] = (n[id] || 0) + has[id];
        picked[id] = (picked[id] || 0) + picks[id];
      }
      days.push({ k, h: !!d.h, has, picks, going: Object.values(picks).some((x) => x > 0) });
    }
    const subjects = s.subjects.filter((x) => n[x.id]).map((x) => {
      const b = by[x.id], total = b.t + n[x.id], target = Math.max(0, Math.ceil((s.need * total - 100 * b.a) / 100));
      const can = target <= n[x.id], got = picked[x.id];
      return { id: x.id, name: x.name, n: n[x.id], target, got, can, short: Math.max(0, Math.min(target, n[x.id]) - got), extra: can ? Math.max(0, got - target) : 0, end: round(b.a + got, total), best: round(b.a + n[x.id], total), later: can ? 0 : mustAttend(b.a, b.t, s.need) };
    });
    const sum = (f) => subjects.reduce((x, y) => x + y[f], 0);
    return { to, days, subjects, short: sum('short'), extra: sum('extra'), got: sum('got'), stuck: subjects.filter((x) => !x.can), going: days.filter((d) => d.going).length, open: days.filter((d) => !d.h).length };
  }

  function setPick(s, k, id, n) {
    const d = s.days[k] || (s.days[k] = {}), p = { ...(d.p || {}) };
    if (n > 0) p[id] = n; else delete p[id];
    if (Object.keys(p).length) d.p = p; else delete d.p;
    tidy(s, k);
  }

  // Adds the fewest lectures that reach the target, on as few extra days as it can find.
  function pickRest(s, today) {
    const P = plan(s, today), left = {};
    P.subjects.forEach((x) => { left[x.id] = x.short; });
    const days = P.days.filter((d) => !d.h).map((d) => ({ ...d, free: Object.fromEntries(Object.keys(d.has).map((id) => [id, d.has[id] - d.picks[id]])) }));
    const gain = (d, need) => Object.keys(d.free).reduce((x, id) => x + Math.min(d.free[id], need[id] || 0), 0);
    const take = (d, need) => { for (const id of Object.keys(d.free)) need[id] = Math.max(0, (need[id] || 0) - d.free[id]); };
    const use = days.filter((d) => d.going), rest = days.filter((d) => !d.going), need = { ...left };
    use.forEach((d) => take(d, need));
    const added = [];
    while (Object.values(need).some((x) => x > 0)) {
      let best = null, top = 0;
      for (const d of rest) { const g = added.includes(d) ? 0 : gain(d, need); if (g > top) { top = g; best = d; } }
      if (!best) break;
      added.push(best); take(best, need);
    }
    // Drop any added day the others can cover between them.
    for (const d of added.slice()) {
      const others = use.concat(added.filter((x) => x !== d)), n = { ...left };
      others.forEach((x) => take(x, n));
      if (Object.values(n).every((x) => x <= 0)) added.splice(added.indexOf(d), 1);
    }
    for (const d of use.concat(added).sort((x, y) => (x.k < y.k ? -1 : 1))) for (const id of Object.keys(d.free)) {
      const x = Math.min(d.free[id], left[id] || 0);
      if (x > 0) { left[id] -= x; setPick(s, d.k, id, d.picks[id] + x); }
    }
  }

  function clearPlan(s) {
    for (const k of Object.keys(s.days)) { delete s.days[k].p; tidy(s, k); }
  }

  // Turns the plan for a day into real attendance, once the day has come.
  function asPlanned(s, k) {
    const p = { ...((s.days[k] && s.days[k].p) || {}) };
    return usualFor(s, k).map((x) => ({ ...x, st: p[x.s] > 0 && p[x.s]-- ? 'yes' : 'no' }));
  }

  // Lectures left per subject, only when a semester end date has been entered.
  function remaining(s, today) {
    if (!s.end || s.end < today) return null;
    const out = {};
    let k = dayInfo(s, today, today).kind === 'marked' ? addDays(today, 1) : today;
    for (let i = 0; i < 400 && k <= s.end; i++, k = addDays(k, 1)) {
      if (s.days[k] && s.days[k].h) continue;
      for (const id of s.timetable[weekday(k)]) out[id] = (out[id] || 0) + 1;
    }
    return out;
  }
  const missBySemesterEnd = (a, t, left, need) => Math.max(0, Math.min(left, Math.floor((100 * (a + left) - need * (t + left)) / 100)));

  // Checks a backup file and rebuilds it from known fields only. Returns null if it isn't one.
  function clean(raw, today) {
    if (!raw || typeof raw !== 'object' || raw.v !== 2 || !Array.isArray(raw.subjects)) return null;
    const isKey = (k) => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k) && key(parse(k)) === k;
    const num = (n) => (Number.isFinite(+n) && +n > 0 ? Math.min(9999, Math.floor(+n)) : 0);
    const pc = (n, d) => (num(n) >= 1 && num(n) <= 99 ? num(n) : d);
    const s = fresh(isKey(raw.created) ? raw.created : today);
    const ids = new Set();
    for (const x of raw.subjects.slice(0, 40)) {
      if (!x || typeof x.id !== 'string' || !/^[\w-]{1,40}$/.test(x.id) || ids.has(x.id)) continue;
      ids.add(x.id);
      s.subjects.push({ id: x.id, name: String(x.name || 'Subject').slice(0, 40), a0: num(x.a0), t0: Math.max(num(x.t0), num(x.a0)) });
    }
    for (let d = 0; d <= 6; d++) {
      const row = raw.timetable && raw.timetable[d];
      if (Array.isArray(row)) s.timetable[d] = row.filter((id) => ids.has(id)).slice(0, 20);
    }
    for (const k of Object.keys(raw.days || {})) {
      const d = raw.days[k];
      if (!isKey(k) || !d || typeof d !== 'object') continue;
      const o = {};
      const lectures = (list) => (Array.isArray(list) ? list : []).filter((x) => x && ids.has(x.s)).slice(0, 30).map((x) => ({ s: x.s, u: ids.has(x.u) ? x.u : null, st: ['yes', 'no', 'off'].includes(x.st) ? x.st : '' }));
      const l = lectures(d.l), p = {};
      if (l.length) { o.l = l; if (d.med) o.med = true; if (Number.isFinite(d.at)) o.at = d.at; }
      if (d.p && typeof d.p === 'object') for (const id of Object.keys(d.p)) if (ids.has(id) && num(d.p[id])) p[id] = Math.min(20, num(d.p[id]));
      // An earlier version kept a plan as a list of lectures.
      for (const x of lectures(d.f)) if (x.st === 'yes') p[x.s] = (p[x.s] || 0) + 1;
      if (Object.keys(p).length) o.p = p;
      if (d.h) o.h = true;
      s.days[k] = o;
      tidy(s, k);
    }
    s.need = pc(raw.need, 70);
    s.min = Math.min(pc(raw.min, 65), s.need);
    s.end = isKey(raw.end) ? raw.end : '';
    s.planTo = isKey(raw.planTo) ? raw.planTo : '';
    if (Array.isArray(raw.past)) s.past = raw.past.slice(-20).filter((p) => p && isKey(p.from) && isKey(p.to)).map((p) => ({ from: p.from, to: p.to, a: num(p.a), t: num(p.t), rows: (Array.isArray(p.rows) ? p.rows : []).slice(0, 40).map((r) => ({ name: String((r && r.name) || '').slice(0, 40), a: num(r && r.a), t: num(r && r.t) })) }));
    return s;
  }

  function newSemester(s, today) {
    const st = stats(s), keys = Object.keys(s.days).filter((k) => s.days[k].l).sort();
    const n = fresh(today);
    n.need = s.need; n.min = s.min; n.past = s.past.slice();
    if (st.overall.t) n.past.push({ from: keys[0] && keys[0] < s.created ? keys[0] : s.created, to: today, a: st.overall.a, t: st.overall.t, rows: st.subjects.map((x) => ({ name: x.name, a: x.a, t: x.t })) });
    return n;
  }

  const api = { key, parse, addDays, weekday, round, exact, canMiss, mustAttend, fresh, addSubject, removeSubject, tidy, lecturesFor, dayInfo, usualFor, totals, stats, planEnd, plan, setPick, pickRest, clearPlan, asPlanned, remaining, missBySemesterEnd, clean, newSemester };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TK = api;
})(typeof self !== 'undefined' ? self : this);
