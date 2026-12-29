/* TalliCat: dates and attendance maths. No screen code in here, so it can be tested on its own.

   Everything is saved in one object:
   subjects   [{ id, name, a0, t0 }]   a0 of t0 = lectures attended before using the app
   timetable  { 0..6: [subject ids] }  the usual lectures for each weekday, 0 = Sunday
   days       { "2027-01-20": { l: [{ s, u, st }], h, med, at } }
              s = subject that took place, u = the usual subject (null for an extra lecture)
              st = "yes" attended, "no" missed, "off" cancelled, "" not filled in
              h = holiday, med = medical certificate, at = last marked

   Planning ahead works on a separate copy of all this, so it can never touch real attendance. */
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
    return { v: 2, created: today, subjects: [], timetable: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }, days: {}, need: 70, min: 65, end: '', backup: '', quiet: false, past: [] };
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
      if (day.l) {
        day.l = day.l.filter((x) => x.s !== id).map((x) => (x.u === id ? { ...x, u: null } : x));
        if (!day.l.length) { delete day.l; delete day.med; delete day.at; }
      }
      tidy(s, k);
    }
  }

  function tidy(s, k) {
    const d = s.days[k];
    if (d && !d.l && !d.h) delete s.days[k];
  }

  const usualFor = (s, k) => s.timetable[weekday(k)].map((id) => ({ s: id, u: id, st: '' }));
  const lecturesFor = (s, k) => (s.days[k] && s.days[k].l) || usualFor(s, k);

  function dayInfo(s, k, today) {
    const d = s.days[k] || {};
    const list = lecturesFor(s, k);
    const n = (st) => list.filter((x) => x.st === st).length;
    const info = { yes: n('yes'), no: n('no'), off: n('off'), left: n(''), total: list.length, med: !!d.med, at: d.at || 0, future: k > today, today: k === today };
    const first = Object.keys(s.days).filter((x) => s.days[x].l).sort()[0];
    const start = first && first < s.created ? first : s.created;
    if (d.h) info.kind = 'holiday';
    else if (info.yes + info.no + info.off > 0) info.kind = 'marked';
    else if (k < today && k >= start && list.length) info.kind = 'empty';
    else info.kind = 'blank';
    return info;
  }

  // Days before today that still have lectures to fill in, oldest first.
  function gaps(s, today) {
    const first = Object.keys(s.days).filter((k) => s.days[k].l).sort()[0], out = [];
    for (let k = first && first < s.created ? first : s.created, i = 0; k < today && i < 400; k = addDays(k, 1), i++) {
      const d = s.days[k] || {};
      if (!d.h && lecturesFor(s, k).some((x) => !x.st)) out.push(k);
    }
    return out;
  }

  // How many days in a row, up to today, are filled in. Days without college don't break it.
  function streak(s, today) {
    let n = 0, k = today;
    for (let i = 0; i < 400; i++, k = addDays(k, -1)) {
      const d = s.days[k] || {}, list = lecturesFor(s, k);
      if (d.h || !list.length) continue;
      if (list.every((x) => x.st)) n++;
      else if (k !== today) break;
    }
    return n;
  }

  // Sets how many lectures of a subject a weekday usually has.
  function setUsual(s, day, id, n) {
    const row = s.timetable[day], had = row.filter((x) => x === id).length;
    for (let i = had; i < Math.min(9, n); i++) { const at = row.lastIndexOf(id); if (at < 0) row.push(id); else row.splice(at, 0, id); }
    for (let i = had; i > Math.max(0, n); i--) row.splice(row.lastIndexOf(id), 1);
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

  /* Planning ahead: the real past and today, with made-up days after today.
     "days" holds only the days after today, which is all that is saved for a plan. */
  function planCopy(s, days, today) {
    const c = JSON.parse(JSON.stringify(s));
    if (days) {
      for (const k of Object.keys(c.days)) if (k > today) delete c.days[k];
      const ok = clean({ ...c, days }, today).days;
      for (const k of Object.keys(ok)) if (k > today) c.days[k] = ok[k];
    }
    return c;
  }
  const planDays = (p, today) => Object.fromEntries(Object.entries(p.days).filter(([k]) => k > today));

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
      const l = lectures(d.l);
      if (l.length) { o.l = l; if (d.med) o.med = true; if (Number.isFinite(d.at)) o.at = d.at; }
      if (d.h) o.h = true;
      s.days[k] = o;
      tidy(s, k);
    }
    s.need = pc(raw.need, 70);
    s.min = Math.min(pc(raw.min, 65), s.need);
    s.end = isKey(raw.end) ? raw.end : '';
    s.backup = isKey(raw.backup) ? raw.backup : '';
    s.quiet = raw.quiet === true;
    if (Array.isArray(raw.past)) s.past = raw.past.slice(-20).filter((p) => p && isKey(p.from) && isKey(p.to)).map((p) => ({ from: p.from, to: p.to, a: num(p.a), t: num(p.t), rows: (Array.isArray(p.rows) ? p.rows : []).slice(0, 40).map((r) => ({ name: String((r && r.name) || '').slice(0, 40), a: num(r && r.a), t: num(r && r.t) })) }));
    return s;
  }

  function newSemester(s, today) {
    const st = stats(s), keys = Object.keys(s.days).filter((k) => s.days[k].l).sort();
    const n = fresh(today);
    n.need = s.need; n.min = s.min; n.backup = s.backup; n.quiet = s.quiet; n.past = s.past.slice();
    if (st.overall.t) n.past.push({ from: keys[0] && keys[0] < s.created ? keys[0] : s.created, to: today, a: st.overall.a, t: st.overall.t, rows: st.subjects.map((x) => ({ name: x.name, a: x.a, t: x.t })) });
    return n;
  }

  // The last day of the run of holidays that k is in.
  function holidayEnd(s, k) {
    let end = k;
    for (let i = 0; i < 400; i++) { const n = addDays(end, 1); if (!(s.days[n] && s.days[n].h)) break; end = n; }
    return end;
  }
  // Makes every day after k a holiday until "to", and ends a longer run early. Returns how many days changed, or null if it can't.
  function holidaysUntil(s, k, to) {
    if (!/^\d{4}-\d\d-\d\d$/.test(to || '') || to < k || to > addDays(k, 150)) return null;
    const was = holidayEnd(s, k); let n = 0;
    for (let d = addDays(k, 1); d <= (to > was ? to : was); d = addDays(d, 1)) {
      const day = s.days[d] || (s.days[d] = {}), on = d <= to;
      if (!!day.h !== on) n += on ? 1 : -1;
      if (on) day.h = true; else delete day.h;
      tidy(s, d);
    }
    return n;
  }
  // Attended and held after each day that counted, oldest first.
  function history(s, id) {
    const x = s.subjects.find((y) => y.id === id), out = [];
    if (!x) return out;
    let a = x.a0, t = x.t0;
    for (const k of Object.keys(s.days).sort()) {
      const d = s.days[k]; if (d.h || !d.l) continue;
      const mine = d.l.filter((y) => y.s === id && (y.st === 'yes' || y.st === 'no')); if (!mine.length) continue;
      a += mine.filter((y) => y.st === 'yes').length; t += mine.length; out.push({ k, a, t });
    }
    return out;
  }

  const api = { holidayEnd, holidaysUntil, history, key, parse, addDays, weekday, round, exact, canMiss, mustAttend, fresh, addSubject, removeSubject, tidy, lecturesFor, dayInfo, usualFor, gaps, streak, setUsual, totals, stats, planCopy, planDays, remaining, missBySemesterEnd, clean, newSemester };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TK = api;
})(typeof self !== 'undefined' ? self : this);
