/* TallyKitten: dates and attendance maths. No screen code in here, so it can be tested on its own.

   Everything is saved in one object:
   subjects   [{ id, name, a0, t0 }]   a0 of t0 = lectures attended before using the app
   timetable  { 0..6: [subject ids] }  the usual lectures for each weekday, 0 = Sunday
   days       { "2027-01-20": { l: [{ s, u, st }], f: [same], h, med, at } }
              s = subject that took place, u = the usual subject (null for an extra lecture)
              st = "yes" attended, "no" missed, "off" cancelled, "" not filled in
              l = what really happened, f = a plan for a day still to come. Plans never count as attendance.
              h = holiday, med = medical certificate, at = last marked */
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
    return { v: 2, created: today, subjects: [], timetable: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }, days: {}, need: 70, min: 65, end: '', past: [] };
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
      for (const f of ['l', 'f']) {
        if (!day[f]) continue;
        day[f] = day[f].filter((x) => x.s !== id).map((x) => (x.u === id ? { ...x, u: null } : x));
        if (!day[f].length) { delete day[f]; if (f === 'l') { delete day.med; delete day.at; } }
      }
      tidy(s, k);
    }
  }

  function tidy(s, k) {
    const d = s.days[k];
    if (d && !d.l && !d.h && !d.f) delete s.days[k];
  }

  // Pass today's date to get the plan for a day still to come.
  const usualFor = (s, k) => s.timetable[weekday(k)].map((id) => ({ s: id, u: id, st: '' }));
  const lecturesFor = (s, k, today) => {
    const d = s.days[k] || {};
    return (today && k > today ? d.f : d.l) || usualFor(s, k);
  };

  function dayInfo(s, k, today) {
    const d = s.days[k] || {};
    const list = lecturesFor(s, k, today);
    const n = (st) => list.filter((x) => x.st === st).length;
    const info = { yes: n('yes'), no: n('no'), off: n('off'), left: n(''), total: list.length, med: !!d.med, plan: !!d.f, at: d.at || 0, future: k > today, today: k === today };
    const first = Object.keys(s.days).filter((x) => s.days[x].l).sort()[0];
    const start = first && first < s.created ? first : s.created;
    if (d.h) info.kind = 'holiday';
    else if (k > today) info.kind = info.yes + info.no + info.off > 0 ? 'plan' : 'blank';
    else if (info.yes + info.no + info.off > 0) info.kind = 'marked';
    else if (k < today && k >= start && list.length) info.kind = 'empty';
    else info.kind = 'blank';
    return info;
  }

  // With a date for "plan", plans from that day on are added too, as if they had happened.
  function totals(s, plan) {
    const by = {};
    for (const x of s.subjects) by[x.id] = { a: x.a0, t: x.t0, m: 0 };
    for (const k of Object.keys(s.days)) {
      const d = s.days[k];
      const list = plan && (k > plan || (k === plan && !d.l)) ? d.f : d.l;
      if (d.h || !list) continue;
      for (const x of list) {
        const b = by[x.s];
        if (!b) continue;
        if (x.st === 'yes') { b.a++; b.t++; }
        if (x.st === 'no') { b.t++; if (d.med && list === d.l) b.m++; }
      }
    }
    return by;
  }

  function measure(a, t, m, need) {
    return { a, t, m, pct: round(a, t), exact: exact(a, t), mpct: round(a + m, t), mexact: exact(a + m, t), miss: canMiss(a, t, need), attend: mustAttend(a, t, need), ok: !t || round(a, t) >= need, justRounded: t > 0 && round(a, t) >= need && 100 * a < need * t };
  }

  function stats(s, plan) {
    const by = totals(s, plan);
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

  // Marks every lecture on a day still to come. st = "yes", "no", or "" to clear the plan.
  function planDay(s, k, today, st) {
    if (k <= today || (s.days[k] && s.days[k].h)) return false;
    const list = lecturesFor(s, k, today);
    if (!list.length) return false;
    const d = s.days[k] || (s.days[k] = {});
    if (st) d.f = list.map((x) => ({ ...x, st: x.st === 'off' ? 'off' : st })); else delete d.f;
    tidy(s, k);
    return true;
  }

  // Before and after, if everything planned from today on goes that way. Null when nothing is planned.
  function forecast(s, today) {
    let days = 0;
    for (const k of Object.keys(s.days)) {
      const d = s.days[k];
      if (d.f && !d.h && (k > today || (k === today && !d.l)) && d.f.some((x) => x.st === 'yes' || x.st === 'no')) days++;
    }
    if (!days) return null;
    const now = stats(s), then = stats(s, today);
    const before = {}; now.subjects.forEach((x) => { before[x.id] = x; });
    return { days, now, then, rows: then.sorted.filter((x) => x.t !== before[x.id].t).map((x) => ({ ...x, before: before[x.id] })) };
  }

  function clearPlans(s) {
    for (const k of Object.keys(s.days)) { delete s.days[k].f; tidy(s, k); }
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
      const l = lectures(d.l), f = lectures(d.f);
      if (l.length) { o.l = l; if (d.med) o.med = true; if (Number.isFinite(d.at)) o.at = d.at; }
      if (f.length) o.f = f;
      // The first version could only plan to miss a whole day.
      else if (d.plan) { const all = usualFor(s, k).map((x) => ({ ...x, st: 'no' })); if (all.length) o.f = all; }
      if (d.h) o.h = true;
      s.days[k] = o;
      tidy(s, k);
    }
    s.need = pc(raw.need, 70);
    s.min = Math.min(pc(raw.min, 65), s.need);
    s.end = isKey(raw.end) ? raw.end : '';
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

  const api = { key, parse, addDays, weekday, round, exact, canMiss, mustAttend, fresh, addSubject, removeSubject, tidy, lecturesFor, dayInfo, usualFor, totals, stats, planDay, forecast, clearPlans, remaining, missBySemesterEnd, clean, newSemester };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TK = api;
})(typeof self !== 'undefined' ? self : this);
