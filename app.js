/* TallyKitten screens. The maths lives in logic.js. */
(function () {
  'use strict';
  const L = window.TK, M = window.Motion, STORE = 'tallykitten:v2', PLAN = 'tallykitten:plan';
  const $ = (id) => document.getElementById(id);
  const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  let today = L.key(new Date());
  let S = load();
  let view = 'day', date = today, month = today.slice(0, 7), picked = today;
  let draft = { rows: Array.from({ length: 5 }, () => ({ name: '', a: '', t: '' })), mid: false };
  let plan = loadPlan(); // a scratch copy of S while planning ahead, otherwise null
  let sheet = null, installEvent = null, fromCalendar = false;

  /* ---------- saving ---------- */
  function load() {
    let text = null;
    try { text = localStorage.getItem(STORE); } catch (e) { return L.fresh(today); }
    if (!text) return L.fresh(today);
    let s = null;
    try { s = L.clean(JSON.parse(text), today); } catch (e) { /* handled below */ }
    if (s) return s;
    // Never overwrite data that can't be read: keep a copy first.
    try { localStorage.setItem(STORE + ':unreadable', text); } catch (e) { /* nothing more to do */ }
    return L.fresh(today);
  }
  function loadPlan() {
    try { const t = localStorage.getItem(PLAN); return t ? L.planCopy(S, JSON.parse(t), today) : null; } catch (e) { return null; }
  }
  // Planning only happens on the calendar. Every other screen always shows and changes the real thing.
  const planning = () => !!plan && view === 'calendar' && S.subjects.length > 0;
  const now = () => (planning() ? plan : S);
  const onDay = () => (planning() ? picked : date);
  function save() {
    if (planning()) {
      try { localStorage.setItem(PLAN, JSON.stringify(L.planDays(plan, today))); } catch (e) { /* the plan still works until the app closes */ }
      return;
    }
    if (plan) plan = S.subjects.length ? L.planCopy(S, L.planDays(plan, today), today) : null;
    if (!plan) try { localStorage.removeItem(PLAN); } catch (e) { /* nothing to remove */ }
    try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { toast('Couldn\u2019t save. Your phone may be out of space.'); }
  }

  /* ---------- small pieces ---------- */
  const icon = {
    back: '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 4l-6 6 6 6"/></svg>',
    next: '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7.500 4l6 6-6 6"/></svg>',
    yes: '<svg aria-hidden="true" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11.500l4 4 8-9"/></svg>',
    no: '<svg aria-hidden="true" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l10 10M16 6L6 16"/></svg>',
    gear: '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 6h5M13 6h4M3 14h3M11 14h6"/><circle cx="10.500" cy="6" r="2.300"/><circle cx="8.500" cy="14" r="2.300"/></svg>'
  };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const longDate = (k) => { const d = L.parse(k); return DAYS[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
  const shortDate = (k) => { const d = L.parse(k); return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear(); };
  const nameOf = (id) => { const x = S.subjects.find((y) => y.id === id); return x ? x.name : ''; };

  function ring(x, size, font) {
    const c = 2 * Math.PI * 42, w = size < 60 ? 12 : 11;
    const arc = (r, color, name) => (r > 0 ? `<circle data-ring="${name}" cx="50" cy="50" r="42" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(Math.min(1, r) * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 50 50)"/>` : '');
    const color = !x.t || x.ok ? 'var(--ring-ok)' : x.pct >= S.min ? 'var(--ring-mid)' : 'var(--ring-low)';
    const g = S.need / 100 * 2 * Math.PI - Math.PI / 2, p = (r) => (50 + r * Math.cos(g)).toFixed(1) + ' ' + (50 + r * Math.sin(g)).toFixed(1);
    return `<div class="ring" style="--s:${size}px;font-size:${font}px"><svg aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--track)" stroke-width="${w}"/>${x.t && x.m ? arc((x.a + x.m) / x.t, 'var(--ring-med)', (x.id || 'all') + '-med') : ''}${x.t ? arc(x.a / x.t, color, x.id || 'all') : ''}<path d="M${p(35)}L${p(49)}" stroke="var(--ink)" stroke-width="3.500" stroke-linecap="round"/></svg><span>${x.t ? x.pct + '%' : '\u2013'}</span></div>`;
  }

  function advice(x) {
    if (!x.t) return 'Nothing counted yet';
    if (!x.ok) return 'Attend the next ' + (x.attend === 1 ? 'one' : x.attend);
    if (x.justRounded) return S.need + '% only by rounding';
    return x.miss ? 'Can miss ' + x.miss : 'Can\u2019t miss any';
  }

  function installCard() {
    if (standalone) return '';
    if (installEvent) return `<div class="note blue"><p>Install TallyKitten so it opens like an app and works offline.</p><button class="link" data-act="install">Install</button></div>`;
    if (iOS) return `<div class="note blue"><b>Add it to your Home Screen first.</b> In Safari, tap Share, then \u201cAdd to Home Screen\u201d, and open it from there. Do this before entering anything, because what you type in Safari may not carry over.</div>`;
    return '';
  }

  /* ---------- screens ---------- */
  function subjectRows(rows, mid, live) {
    return rows.map((r, i) => `<div class="edit"><div class="row">
      <input class="grow" data-in="name" data-i="${i}" maxlength="40" autocomplete="off" autocapitalize="words" aria-label="Subject ${i + 1} name" placeholder="Subject ${i + 1}" value="${esc(r.name)}">
      <button class="round" data-act="${live ? 'dropSubject' : 'dropRow'}" data-i="${i}" aria-label="Remove ${esc(r.name || 'subject ' + (i + 1))}">${icon.no}</button></div>
      ${mid ? `<div class="so"><span>So far attended</span><input type="number" inputmode="numeric" min="0" max="9999" data-in="a" data-i="${i}" aria-label="Lectures attended in ${esc(r.name || 'subject ' + (i + 1))}" value="${esc(r.a)}" placeholder="0"><span>of</span><input type="number" inputmode="numeric" min="0" max="9999" data-in="t" data-i="${i}" aria-label="Total lectures in ${esc(r.name || 'subject ' + (i + 1))}" value="${esc(r.t)}" placeholder="0"></div>` : ''}
    </div>`).join('');
  }

  function setup() {
    return `<h1 style="margin-top:8px">What subjects do you have?</h1>
      ${installCard()}
      <div class="set">${subjectRows(draft.rows, draft.mid, false)}</div>
      <button class="btn dash" data-act="addRow">Add a subject</button>
      <button class="switch" role="switch" aria-checked="${draft.mid}" data-act="mid"><i></i><span>The semester has already started</span></button>
      ${draft.mid ? '<p class="soft">Enter your totals up to yesterday. You can also skip this and fill in past days on the calendar, but don\u2019t do both for the same days.</p>' : ''}
      <button class="btn main" data-act="start">Start</button>
      <button class="link" data-act="restore">I have a backup file</button>`;
  }

  function lectureRows(list, by) {
    return list.map((x, i) => {
      const off = x.st === 'off', name = nameOf(x.s), n = i + 1;
      const small = off ? 'Free lecture, not counted' : x.u === null ? 'Extra lecture' : x.u !== x.s ? 'Instead of ' + esc(nameOf(x.u)) : advice(by[x.s]);
      return `<div class="lec ${off ? 'off' : ''}"><button class="name" data-act="lecture" data-i="${i}" aria-label="Change lecture ${n}, ${esc(name)}"><span class="num">${n}</span><span class="what"><b>${esc(name)}</b><small>${small}</small></span></button>${off ? `<button class="link" data-act="mark" data-i="${i}" data-v="">Undo</button>` : `<button class="tick yes" data-act="mark" data-i="${i}" data-v="yes" aria-pressed="${x.st === 'yes'}" aria-label="Attended lecture ${n}, ${esc(name)}">${icon.yes}</button><button class="tick no" data-act="mark" data-i="${i}" data-v="no" aria-pressed="${x.st === 'no'}" aria-label="Missed lecture ${n}, ${esc(name)}">${icon.no}</button>`}</div>`;
    }).join('');
  }
  // For Sundays and other days with nothing usual on them.
  const fullDay = () => '<button class="btn" data-act="fullDay">Add one lecture of every subject</button>';

  function dayScreen() {
    const info = L.dayInfo(S, date, today), st = L.stats(S), list = L.lecturesFor(S, date), d = S.days[date] || {};
    const by = {}; st.subjects.forEach((x) => { by[x.id] = x; });
    const low = st.lowest;
    let top;
    if (!low) top = `<div class="card"><h2>Nothing counted yet</h2><p class="soft">Mark your lectures below to begin.</p></div>`;
    else {
      const line = !low.ok ? `Attend the next ${low.attend === 1 ? 'one' : low.attend} to reach ${S.need}%` : low.justRounded ? `${S.need}% only by rounding, so don\u2019t miss any` : low.miss ? `You can miss ${low.miss} and stay at ${S.need}%` : 'You can\u2019t miss any right now';
      top = `<div class="row">${ring(low, 82, 21)}<div class="grow"><b style="font-size:17px;font-weight:900">${esc(low.name)} is your lowest</b><br>${line}<br><span class="soft">Exactly ${low.exact}${low.m ? ', ' + low.mpct + '% with medicals' : ''}</span></div></div>`;
    }
    const filled = list.length - info.left;
    const when = info.at ? new Date(info.at) : null;
    const clock = when ? when.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) + (L.key(when) === date ? '' : ' on ' + shortDate(L.key(when)).slice(0, -5)) : '';
    const status = d.h ? 'Saved as a holiday' : !list.length ? 'No usual lectures on ' + DAYS[L.weekday(date)] + 's' : !filled ? 'Not filled in yet' : info.left ? `${filled} of ${list.length} filled in` : `All filled in${clock ? ', ' + clock : ''}`;
    const rows = lectureRows(list, by);
    const early = !d.h && date < S.created && S.subjects.some((x) => x.t0) ? `<p class="note">You entered totals when you started on ${shortDate(S.created)}. If they already include this day, don\u2019t add it again.</p>` : '';
    const some = info.left < list.length;
    return `<div class="head"><button class="round" data-act="go" data-v="-1" aria-label="Previous day">${icon.back}</button><h1>${longDate(date)}</h1><button class="round" data-act="go" data-v="1" aria-label="Next day" ${date >= today ? 'disabled' : ''}>${icon.next}</button></div>
      ${date !== today ? `<button class="link" data-act="${fromCalendar ? 'toCalendar' : 'now'}" style="align-self:center;margin:-10px 0 -8px">Back to ${fromCalendar ? 'calendar' : 'today'}</button>` : ''}
      ${top}
      <div class="slide set"><div class="row"><p class="soft grow">${status}</p><button class="btn pill ${d.h ? 'on' : ''}" data-act="holiday" data-k="${date}" aria-pressed="${!!d.h}">Holiday</button></div>
      ${early}
      ${d.h ? '<div class="note blue" style="padding:24px 18px;text-align:center;border-radius:20px"><h2>Holiday</h2><p style="font-size:16px">Nothing is counted. Tap Holiday again to undo.</p></div>' : `<div class="list">${rows}<button class="btn dash" data-act="extra">Extra lecture</button>${list.length ? '' : fullDay()}</div>
      ${list.length ? `<div class="btns">${info.left ? `<button class="btn" data-act="fill" data-v="no">Missed ${some ? 'the rest' : 'all'}</button><button class="btn main" data-act="fill" data-v="yes">Attended ${some ? 'the rest' : 'all'}</button>` : '<button class="link" style="margin:auto" data-act="clear">Clear this day</button>'}</div>` : ''}`}</div>`;
  }

  function calendarScreen() {
    const C = now(), P = planning();
    const [y, m] = month.split('-').map(Number), len = new Date(y, m, 0).getDate(), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    let cells = '<span></span>'.repeat(lead);
    for (let n = 1; n <= len; n++) {
      const k = month + '-' + String(n).padStart(2, '0'), i = L.dayInfo(C, k, today), held = i.yes + i.no;
      let cls = '', sub = '', say = '';
      if (i.kind === 'holiday') { cls = 'off'; sub = 'off'; say = 'holiday'; }
      else if (i.kind === 'marked') {
        cls = !held ? 'cancelled' : i.no === 0 ? 'all' : i.yes === 0 ? 'none' : 'some';
        sub = held ? i.yes + '/' + held : 'free'; say = held ? `attended ${i.yes} of ${held}` : 'all lectures cancelled';
        if (i.left) { cls += ' gap'; say += ', not finished'; }
        if (i.med && i.no) { cls += ' med'; say += ', medical'; }
      } else if (i.kind === 'empty') { cls = 'gap'; say = 'not filled in'; }
      if (k === today) { cls += ' now'; say = 'today' + (say ? ', ' + say : ''); }
      if (k === picked) cls += ' sel';
      cells += `<button class="day ${cls}" data-act="pick" data-k="${k}" aria-pressed="${k === picked}" aria-label="${longDate(k)}${say ? ', ' + say : ''}"><b>${n}</b><small>${sub}</small></button>`;
    }
    return `<div class="head"><button class="round" data-act="month" data-v="-1" aria-label="Previous month">${icon.back}</button><h1>${MONTHS[m - 1]} ${y}</h1><button class="round" data-act="month" data-v="1" aria-label="Next month">${icon.next}</button></div>
      <button class="switch" role="switch" aria-checked="${P}" data-act="togglePlan"><i></i><span>Plan ahead${P ? '<br><small class="soft">Turning this off clears the plan</small>' : ''}</span></button>
      ${P ? planRings() : ''}
      <div class="week" aria-hidden="true"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
      <div class="month ${P ? 'small' : ''}">${cells}</div>
      ${P ? '' : `<div class="key" aria-hidden="true"><span><i style="background:var(--green)"></i>All</span><span><i style="background:var(--yellow)"></i>Some</span><span><i style="background:var(--red)"></i>None</span><span><i style="background:var(--pale)"></i>Holiday</span><span><i style="border:1.5px dashed #A08C7A"></i>Not filled in</span></div>`}
      ${picked.slice(0, 7) === month ? (P ? planDay() : dayCard()) : month !== today.slice(0, 7) ? '<button class="link" style="align-self:center" data-act="thisMonth">Back to this month</button>' : ''}`;
  }

  function dayCard() {
    const k = picked, d = S.days[k] || {}, i = L.dayInfo(S, k, today);
    const b = (label, act, on, main) => `<button class="btn ${on ? 'on' : ''} ${main ? 'main' : ''}" data-act="${act}" data-k="${k}" ${on === undefined ? '' : `aria-pressed="${!!on}"`}>${label}</button>`;
    const hol = b('Holiday', 'holiday', !!d.h);
    let side = '', text = '', btns = '';
    if (d.h) { side = 'Holiday'; text = 'Nothing is counted on this day.'; btns = hol; }
    else if (i.future) {
      side = i.total ? plural(i.total, 'usual lecture') : '';
      text = 'Turn on Plan ahead to try out what you could attend or miss.';
      btns = b('Plan this day', 'planThis', undefined, true) + hol;
    } else if (i.kind === 'marked') {
      side = i.med && i.no ? 'Medical' : i.left ? plural(i.left, 'lecture') + ' to fill in' : '';
      const held = i.yes + i.no;
      text = (held ? `Attended ${i.yes} of ${held}.` : 'No lectures took place.') + (i.off ? ` ${plural(i.off, 'free lecture')}.` : '');
      btns = b('Edit', 'open') + (i.no ? b('Medical', 'medical', !!d.med) : '') + hol;
    } else {
      side = i.today ? 'Today' : i.kind === 'empty' ? 'Not filled in' : '';
      text = i.plan ? 'You made a plan for this day. Fill in what really happened.' : i.today ? 'Fill this in once college is over.' : i.kind === 'empty' ? 'This day isn\u2019t counted yet.' : 'Nothing here. If you had college, add it.';
      btns = b('Fill in', 'open', undefined, true) + hol;
    }
    return `<section class="card set slide" aria-live="polite"><div class="field"><h2>${longDate(k)}</h2><span class="soft">${side}</span></div><div>${text}</div><div class="btns">${btns}</div></section>`;
  }

  // Subject names short enough for a narrow column, such as "Civil Proced."
  function shortName(name, columns) {
    const room = (Math.min(480, innerWidth) - 36) / columns - 8, max = Math.max(3, Math.floor(room / 6.6));
    const words = name.split(/\s+/).filter((w, i, all) => all.length < 3 || !/^(of|and|the|to|in|for|&)$/i.test(w));
    return words.slice(0, 2).map((w) => (w.length > max ? w.slice(0, max - 1) + '.' : w)).join(' ');
  }

  // Where every subject ends up with the plan as marked so far. Uses the exact percentage, not the rounded one.
  function planRings() {
    const list = L.stats(plan).subjects, n = list.length, cols = n > 6 ? Math.ceil(n / 2) : n;
    return `<div class="rings" style="--n:${cols}" role="group" aria-label="Where your plan leaves you">${list.map((x) => {
      const [cls, text] = !x.t ? ['', 'Nothing yet'] : x.attend ? ['less', 'Attend ' + x.attend] : x.miss ? ['more', 'Can miss ' + x.miss] : ['done', 'Just right'];
      return `<div class="goal ${cls}" aria-label="${esc(x.name)}: ${x.exact || 'nothing yet'}, ${text}">${ring(x, 46, 12)}<span>${esc(shortName(x.name, cols))}</span><b>${text}</b></div>`;
    }).join('')}</div>`;
  }

  // The same lecture list as the Today screen, for days after today.
  function planDay() {
    const k = picked, C = plan, d = C.days[k] || {}, i = L.dayInfo(C, k, today), list = L.lecturesFor(C, k);
    const by = {}; L.stats(C).subjects.forEach((x) => { by[x.id] = x; });
    if (k <= today) return `<section class="card"><h2>${longDate(k)}</h2><p>Pick a day after today to plan it.</p></section>`;
    const some = i.left < list.length;
    return `<section class="set"><div class="head"><button class="round" data-act="planGo" data-v="-1" aria-label="Previous day" ${L.addDays(k, -1) <= today ? 'disabled' : ''}>${icon.back}</button><h2>${longDate(k)}</h2><button class="round" data-act="planGo" data-v="1" aria-label="Next day">${icon.next}</button></div>
      <div class="slide set">${d.h ? '' : `${list.length && i.left ? `<div class="btns"><button class="btn" data-act="fill" data-v="no">Miss ${some ? 'the rest' : 'all'}</button><button class="btn main" data-act="fill" data-v="yes">Attend ${some ? 'the rest' : 'all'}</button></div>` : ''}
      <div class="list">${lectureRows(list, by)}<button class="btn dash" data-act="extra">Extra lecture</button>${list.length ? '' : fullDay()}</div>`}
      <div class="btns"><button class="btn ${d.h ? 'on' : ''}" data-act="holiday" data-k="${k}" aria-pressed="${!!d.h}">Holiday</button>${i.no && !d.h ? `<button class="btn ${d.med ? 'on' : ''}" data-act="medical" data-k="${k}" aria-pressed="${!!d.med}">Medical</button>` : ''}${d.l && !d.h ? '<button class="btn" data-act="clear">Clear day</button>' : ''}</div></div></section>`;
  }

  function subjectsScreen() {
    const st = L.stats(S), v = st.verdict, left = L.remaining(S, today), o = st.overall;
    const x = v.id && st.subjects.find((y) => y.id === v.id);
    const title = { none: 'Nothing counted yet', safe: 'Every subject is safe', many: `${v.n} subjects are under ${S.need}%` }[v.code] || `One subject is under ${S.need}%`;
    const note = {
      many: `A medical can only cover one subject, so the others need to reach ${S.need}% on their own.`,
      under: x && `<b>Medical not possible yet.</b> The subject has to be at ${S.min}% or more first.`,
      overall: `<b>Medical not possible yet.</b> Your overall attendance has to be at ${S.need}% too.`,
      possible: x && (x.m ? `<b>Medical possible, but not enough yet.</b> Your medical days take this to ${x.mpct}%.` : '<b>Medical possible.</b> Mark the days you have a certificate for on the calendar. The principal decides.'),
      covered: x && `<b>Medical could cover this.</b> It takes you to ${x.mpct}%. The principal decides.`
    }[v.code] || '';
    const semester = (y) => {
      if (!left || !left[y.id]) return '';
      const n = L.missBySemesterEnd(y.a, y.t, left[y.id], S.need);
      return `<small>${`About ${left[y.id]} left, ${n ? 'can miss ' + n : 'attend all'}`}</small>`;
    };
    const count = (y) => (y.t ? `${y.a} of ${y.t}, ${y.exact}` : 'No lectures yet') + (y.m ? `<br>${y.mpct}% with medicals` : '');
    const big = st.sorted.filter((y) => y.t && !y.ok), rest = st.sorted.filter((y) => !y.t || y.ok);
    return `<div class="row">${ring(o, 90, 23)}<div class="grow"><h1 style="font-size:20px">${title}</h1><p class="soft">${o.t ? `Overall, exactly ${o.exact}` : 'Mark some lectures first'}${o.m ? `<br>${o.mpct}% with medicals` : ''}</p></div><button class="round" style="align-self:flex-start" data-act="settings" aria-label="Settings">${icon.gear}</button></div>
      ${note && v.code === 'many' ? `<p class="note">${note}</p>` : ''}
      ${big.map((y) => `<section class="card set" style="border-color:${y.pct >= S.min ? '#F5CF94' : 'var(--red)'}"><div class="row">${ring(y, 74, 19)}<div class="grow"><h2>${esc(y.name)}</h2><p>Attend the next ${y.attend === 1 ? 'one' : y.attend} to reach ${S.need}%</p><p class="soft">${count(y)}</p>${semester(y)}</div></div>${note && v.code !== 'many' ? `<p class="note">${note}</p>` : ''}</section>`).join('')}
      <div class="grid">${rest.map((y) => `<section class="card sub">${ring(y, 66, 17)}<b>${esc(y.name)}</b><span class="t">${advice(y)}</span><small>${count(y)}</small>${semester(y)}</section>`).join('')}</div>`;
  }

  function settingsScreen() {
    return `<div class="head"><button class="round" data-act="tab" data-v="subjects" aria-label="Back">${icon.back}</button><h1>Settings</h1><span style="width:44px"></span></div>
      ${installCard()}
      <section class="card set"><h2>Subjects</h2><p class="soft">\u201cSo far\u201d is what you attended before you started using the app on ${shortDate(S.created)}.</p>${subjectRows(S.subjects.map((x) => ({ name: x.name, a: x.a0 || '', t: x.t0 || '' })), true, true)}<button class="btn dash" data-act="addSubject">Add a subject</button></section>
      <section class="card set"><h2>Attendance rule</h2>
        <label class="field"><span>Needed in every subject (%)</span><input type="number" inputmode="numeric" min="1" max="99" data-in="need" value="${S.need}"></label>
        <label class="field"><span>Lowest a medical can cover (%)</span><input type="number" inputmode="numeric" min="1" max="99" data-in="min" value="${S.min}"></label></section>
      <section class="card set"><h2>Semester</h2>
        <label class="field"><span>Last day, if you know it</span><input type="date" data-in="end" value="${S.end}"></label>
        <button class="btn" data-act="newSemester">Start a new semester</button>
        ${S.past.slice().reverse().map((p) => `<details><summary>${shortDate(p.from)} to ${shortDate(p.to)}: ${L.round(p.a, p.t)}%</summary>${p.rows.map((r) => `<p class="soft">${esc(r.name)}: ${r.a} of ${r.t}${r.t ? ', ' + L.exact(r.a, r.t) : ''}</p>`).join('')}</details>`).join('')}</section>
      <section class="card set"><h2>Backup</h2><p class="soft">Your attendance is only saved on this phone. Keep a backup in case you lose it or change phones.</p><div class="btns"><button class="btn main" data-act="backup">Save a backup</button><button class="btn" data-act="restore">Restore</button></div></section>
      <button class="btn warn" data-act="reset">Delete everything</button>
      <p class="soft" style="text-align:center">developed by @umr.salim</p>`;
  }

  /* ---------- drawing ---------- */
  function render(top, from) {
    const el = $('screen'), page = $('page'), y = el.scrollTop, a = document.activeElement;
    const focus = a && el.contains(a) && a.dataset.act ? [a.dataset.act, a.dataset.i, a.dataset.v, a.dataset.k] : null;
    const isSetup = !S.subjects.length;
    page.innerHTML = isSetup ? setup() : { day: dayScreen, calendar: calendarScreen, subjects: subjectsScreen, settings: settingsScreen }[view]();
    $('tabs').hidden = isSetup;
    $('app').classList.toggle('setup', isSetup);
    page.classList.toggle('planning', planning());
    $('tabs').style.setProperty('--at', { day: 0, calendar: 1 }[view] ?? 2);
    for (const b of $('tabs').querySelectorAll('button')) {
      if (b.dataset.v === view || (view === 'settings' && b.dataset.v === 'subjects')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    el.scrollTop = top ? 0 : y;
    M.rings(page);
    if (from) M.enter(from.what ? page.querySelector(from.what) : page, from.x || 0, from.y || 0);
    else if (top) M.enter(page, 0, 10);
    edge();
    if (top) el.focus({ preventScroll: true });
    else if (focus) {
      const same = [...el.querySelectorAll('[data-act]')].find((b) => b.dataset.act === focus[0] && b.dataset.i === focus[1] && b.dataset.v === focus[2] && b.dataset.k === focus[3]);
      if (same) same.focus({ preventScroll: true });
    }
  }

  // The top bar only turns to frosted glass once something is behind it.
  function edge() { $('app').classList.toggle('scrolled', $('screen').scrollTop > 6); }

  let toastTimer;
  function toast(t, undo) {
    const el = $('toast');
    el.textContent = t; el.classList.add('show'); el.classList.toggle('act', !!undo);
    if (undo) {
      const b = document.createElement('button');
      b.textContent = 'Undo'; b.onclick = () => { el.classList.remove('show', 'act'); undo(); };
      el.append(b);
    }
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show', 'act'), undo ? 6000 : 2800);
  }

  function ask(title, body, ok, danger) {
    const d = $('ask');
    d.innerHTML = `<h2>${title}</h2><p>${body}</p><div class="btns"><button class="btn" value="no">Cancel</button><button class="btn ${danger ? 'warn' : 'main'}" value="yes">${ok}</button></div>`;
    return new Promise((done) => {
      d.returnValue = '';
      d.onclick = (e) => { if (e.target === d) d.close('no'); else if (e.target.value) d.close(e.target.value); };
      d.onclose = () => done(d.returnValue === 'yes');
      d.showModal();
    });
  }

  /* ---------- changing a day ---------- */
  function change(k, fn) {
    const C = now(), d = C.days[k] || (C.days[k] = {});
    if (!d.l) d.l = L.lecturesFor(C, k).map((x) => ({ ...x }));
    fn(d);
    if (!d.l.length) { delete d.l; delete d.at; delete d.med; }
    else if (d.l.some((x) => x.st)) d.at = Date.now();
    else { delete d.at; delete d.med; }
    L.tidy(C, k); save(); render();
  }
  function flag(k, name) {
    const C = now(), d = C.days[k] || (C.days[k] = {});
    if (d[name]) delete d[name]; else d[name] = true;
    L.tidy(C, k); save(); render();
  }
  // The cat looks up when today is completely filled in.
  function cheer() {
    if (view === 'day' && date === today && L.dayInfo(S, today, today).left === 0) M.wake($('cat'), 1800);
  }
  function startPlan() {
    plan = L.planCopy(S, null, today);
    if (picked <= today) picked = L.addDays(today, 1);
    month = picked.slice(0, 7);
    save();
  }

  function drawSheet() {
    const list = L.lecturesFor(now(), onDay()), x = sheet.i === null ? null : list[sheet.i], wd = DAYS[L.weekday(onDay())];
    $('sheet').innerHTML = `<div class="grab" aria-hidden="true"></div><div class="field"><h2>${x ? 'Who took lecture ' + (sheet.i + 1) + '?' : 'Which subject was it?'}</h2><button class="round" data-act="closeSheet" aria-label="Close">${icon.no}</button></div>
      <div class="chips">${S.subjects.map((s) => `<button class="chip" data-act="choose" data-k="${s.id}" aria-pressed="${!!x && x.s === s.id}">${esc(s.name)}</button>`).join('')}</div>
      ${planning() ? '' : `<button class="switch" role="switch" aria-checked="${sheet.every}" data-act="every"><i></i><span>Make this the usual for every ${wd}</span></button>`}
      ${x ? `<button class="btn" data-act="cancelled">Nobody, it was a free lecture</button>${x.u === null ? '<button class="link" data-act="removeLecture">Remove this extra lecture</button>' : ''}` : ''}`;
  }
  function openSheet(i) { sheet = { i, every: false }; $('sheet').style.transform = ''; drawSheet(); $('sheet').showModal(); }
  // "Every week" changes the usual timetable for that weekday, one lecture at a time.
  function usual(from, to) {
    const row = S.timetable[L.weekday(date)], at = from === null ? -1 : row.indexOf(from);
    if (at < 0) { if (to) row.push(to); } else if (to) row[at] = to; else row.splice(at, 1);
  }

  /* ---------- backup ---------- */
  async function backup() {
    const name = 'TallyKitten backup ' + today + '.json';
    const file = new File([JSON.stringify(S)], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && (iOS || /Android/.test(navigator.userAgent))) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  function restore() {
    const f = document.createElement('input');
    f.type = 'file'; f.accept = '.json,application/json'; f.hidden = true;
    document.querySelectorAll('input[data-restore]').forEach((x) => x.remove());
    f.dataset.restore = ''; document.body.append(f);
    f.onchange = async () => {
      let s = null;
      try { s = L.clean(JSON.parse(await f.files[0].text()), today); } catch (e) { /* not a backup */ }
      if (!s || (!s.subjects.length && !s.past.length)) return toast('That isn\u2019t a TallyKitten backup.');
      if (S.subjects.length && !(await ask('Replace what\u2019s here?', 'The backup will replace everything now in the app.', 'Replace', true))) return;
      S = s; save(); view = 'day'; date = picked = today; month = today.slice(0, 7); render(true); toast('Backup restored');
    };
    f.click();
  }

  /* ---------- taps ---------- */
  const acts = {
    tab(b) {
      const order = ['day', 'calendar', 'subjects', 'settings'], was = order.indexOf(view);
      view = b.dataset.v; if (view === 'calendar') { picked = plan && date === today ? L.addDays(today, 1) : date; month = picked.slice(0, 7); } date = today; fromCalendar = false; render(true, { x: Math.sign(order.indexOf(view) - was) * 26, y: was === order.indexOf(view) ? 10 : 0 });
    },
    toCalendar() { picked = date; month = date.slice(0, 7); date = today; fromCalendar = false; view = 'calendar'; render(true, { x: 26 }); },
    settings() { view = 'settings'; render(true, { x: 26 }); },
    go(b) { const k = L.addDays(date, +b.dataset.v); if (k <= today) { date = k; render(false, { what: '.slide', x: +b.dataset.v * 30 }); $('screen').scrollTop = 0; } },
    now() { date = today; fromCalendar = false; render(true); },
    mark(b) {
      const { i, v } = b.dataset;
      change(onDay(), (d) => { const x = d.l[+i]; x.st = x.st === v ? '' : v; });
      M.pop([...$('page').querySelectorAll(`.tick[data-i="${i}"][data-v="${v}"]`)]);
      cheer();
    },
    fill(b) {
      const v = b.dataset.v, before = L.lecturesFor(now(), onDay()).map((x) => x.st);
      change(onDay(), (d) => d.l.forEach((x) => { if (!x.st) x.st = v; }));
      M.pop([...$('page').querySelectorAll(`.tick[data-v="${v}"]`)].filter((t) => !before[+t.dataset.i]));
      cheer();
    },
    clear() {
      const C = now(), k = onDay(), d = C.days[k];
      if (d) { delete d.l; delete d.at; delete d.med; L.tidy(C, k); save(); render(); }
    },
    fullDay() { change(onDay(), (d) => { d.l = S.subjects.map((x) => ({ s: x.id, u: null, st: '' })); }); },
    holiday(b) { flag(b.dataset.k, 'h'); },
    medical(b) { flag(b.dataset.k, 'med'); },
    togglePlan() {
      if (!plan) { startPlan(); return render(); }
      const old = L.planDays(plan, today);
      plan = null; picked = today; month = today.slice(0, 7); save(); render();
      if (Object.keys(old).some((k) => old[k].l)) toast('Plan cleared', () => { plan = L.planCopy(S, old, today); view = 'calendar'; picked = Object.keys(old).sort()[0]; month = picked.slice(0, 7); save(); render(); });
    },
    planThis(b) { picked = b.dataset.k; startPlan(); render(); },
    planGo(b) { const k = L.addDays(picked, +b.dataset.v); if (k > today) { picked = k; month = k.slice(0, 7); render(false, { what: '.slide', x: +b.dataset.v * 30 }); } },
    open(b) { date = b.dataset.k; view = 'day'; fromCalendar = true; render(true, { x: -26 }); },
    pick(b) { const x = b.dataset.k < picked ? -1 : 1, same = picked === b.dataset.k; picked = b.dataset.k; render(false, same ? null : { what: '.slide', x: x * 18 }); },
    month(b) { const [y, m] = month.split('-').map(Number); month = L.key(new Date(y, m - 1 + +b.dataset.v, 1, 12)).slice(0, 7); render(false, { what: '.month', x: +b.dataset.v * 30 }); },
    thisMonth() { month = today.slice(0, 7); picked = today; render(); },
    lecture(b) { openSheet(+b.dataset.i); },
    extra() { openSheet(null); },
    every() { sheet.every = !sheet.every; drawSheet(); $('sheet').querySelector('.switch').focus(); },
    closeSheet() { M.hide($('sheet')); },
    choose(b) {
      const id = b.dataset.k, { i, every } = sheet; M.hide($('sheet'));
      change(onDay(), (d) => {
        if (i === null) { if (every) usual(null, id); d.l.push({ s: id, u: every ? id : null, st: '' }); return; }
        const x = d.l[i]; x.s = id; if (x.st === 'off') x.st = '';
        if (every) { usual(x.u, id); x.u = id; }
      });
    },
    cancelled() {
      const { i, every } = sheet; M.hide($('sheet'));
      change(onDay(), (d) => { d.l[i].st = 'off'; if (every && d.l[i].u !== null) usual(d.l[i].u, null); });
    },
    removeLecture() { const { i } = sheet; M.hide($('sheet')); change(onDay(), (d) => { d.l.splice(i, 1); }); },
    addRow() { draft.rows.push({ name: '', a: '', t: '' }); render(); $('screen').querySelectorAll('[data-in=name]')[draft.rows.length - 1].focus(); },
    dropRow(b) { if (draft.rows.length > 1) { draft.rows.splice(+b.dataset.i, 1); render(); } },
    mid() { draft.mid = !draft.mid; render(); },
    start() {
      const rows = draft.rows.filter((r) => r.name.trim());
      if (!rows.length) { $('screen').querySelector('[data-in=name]').focus(); return toast('Type at least one subject.'); }
      S.created = today;
      rows.forEach((r) => L.addSubject(S, r.name.trim(), draft.mid ? +r.a || 0 : 0, draft.mid ? +r.t || 0 : 0));
      draft = { rows: Array.from({ length: 5 }, () => ({ name: '', a: '', t: '' })), mid: false };
      save(); view = 'day'; date = today; render(true);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    },
    addSubject() { L.addSubject(S, 'New subject'); save(); render(); const all = $('screen').querySelectorAll('[data-in=name]'); all[all.length - 1].focus(); all[all.length - 1].select(); },
    async dropSubject(b) {
      const x = S.subjects[+b.dataset.i];
      if (S.subjects.length === 1) return toast('Keep at least one subject.');
      if (!(await ask('Remove ' + esc(x.name) + '?', 'All its lectures will be deleted too. This can\u2019t be undone.', 'Remove', true))) return;
      L.removeSubject(S, x.id); save(); render();
    },
    async newSemester() {
      if (!(await ask('Start a new semester?', 'Your final percentages are kept in Settings. The subjects and calendar are cleared so you can start again.', 'Start new', false))) return;
      const old = S;
      S = L.newSemester(S, today); save();
      draft.rows = old.subjects.map(() => ({ name: '', a: '', t: '' })); view = 'day'; date = picked = today; render(true);
    },
    async reset() {
      if (!(await ask('Delete everything?', 'All subjects, days and past semesters will be deleted. This can\u2019t be undone.', 'Delete', true))) return;
      S = L.fresh(today); save(); view = 'day'; date = picked = today; render(true);
    },
    backup, restore,
    async install() { const e = installEvent; installEvent = null; if (e) { e.prompt(); await e.userChoice; } render(); }
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) acts[b.dataset.act](b);
  });
  $('screen').addEventListener('scroll', edge, { passive: true });
  $('cat').addEventListener('click', () => M.wake($('cat'), 2200));
  M.pullToClose($('sheet'));
  M.bounce($('screen'), $('page'), iOS);
  M.swipe($('screen'), (d) => {
    const b = { dataset: { v: String(d) } };
    if (!S.subjects.length) return;
    if (view === 'day') acts.go(b); else if (view === 'calendar') acts.month(b);
  });
  $('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) M.hide($('sheet')); });

  /* ---------- typing ---------- */
  document.addEventListener('input', (e) => {
    const f = e.target.dataset && e.target.dataset.in;
    if (f && !S.subjects.length && draft.rows[+e.target.dataset.i]) draft.rows[+e.target.dataset.i][f] = e.target.value;
  });
  document.addEventListener('change', (e) => {
    const el = e.target, f = el.dataset && el.dataset.in;
    if (!f || !S.subjects.length) return;
    const n = Math.max(0, Math.min(9999, Math.floor(+el.value) || 0));
    if (f === 'need' || f === 'min') {
      if (n >= 1 && n <= 99) S[f] = n;
      if (S.min > S.need) S.min = S.need;
      $('screen').querySelector('[data-in=need]').value = S.need; $('screen').querySelector('[data-in=min]').value = S.min;
    } else if (f === 'end') S.end = el.value;
    else {
      const x = S.subjects[+el.dataset.i], box = (k) => $('screen').querySelector(`[data-in=${k}][data-i="${el.dataset.i}"]`);
      if (f === 'name') { x.name = el.value.trim() || x.name; el.value = x.name; }
      if (f === 'a') { x.a0 = n; if (x.t0 < n) x.t0 = n; }
      if (f === 't') { x.t0 = n; if (x.a0 > n) x.a0 = n; }
      if (f !== 'name') { box('a').value = x.a0 || ''; box('t').value = x.t0 || ''; }
    }
    save();
  });

  /* ---------- keeping up with the phone ---------- */
  function newDay() {
    const k = L.key(new Date());
    if (k === today) return;
    const was = today; today = k;
    if (plan) plan = L.planCopy(S, L.planDays(plan, today), today);
    if (date === was) date = k;
    if (picked === was) { picked = k; month = k.slice(0, 7); }
    if (view !== 'settings' && S.subjects.length) render();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) newDay(); });
  setInterval(newDay, 30000);
  // If the app is open twice, the other copy's changes show up here.
  window.addEventListener('storage', (e) => { if (e.key === STORE) { S = load(); plan = loadPlan(); if ($('sheet').open) $('sheet').close(); render(); } });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; if (!S.subjects.length || view === 'settings') render(); });

  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    let done = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // A new version is ready. Everything is already saved, so reload unless someone is typing.
      if (!had || done || !S.subjects.length || view === 'settings' || $('sheet').open || $('ask').open) return;
      done = true; location.reload();
    });
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  render(true);
})();
