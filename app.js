/* TalliCat screens. The maths lives in logic.js. */
(function () {
  'use strict';
  const L = window.TK, M = window.Motion, Cat = window.Cat, talk = (k, fill) => window.CatTalk.draw(window.CatTalk.LINES[k], fill), STORE = 'tallykitten:v2', PLAN = 'tallykitten:plan';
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
  let sheet = null, installEvent = null, fromCalendar = false, showTotals = false;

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
    return `<div class="ring" style="--s:${size}px;font-size:${font}px"><svg aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--track)" stroke-width="${w}"/>${x.t && x.m ? arc((x.a + x.m) / x.t, 'var(--ring-med)', (x.id || 'all') + '-med') : ''}${x.t ? arc(x.a / x.t, color, x.id || 'all') : ''}<path d="M${p(35)}L${p(49)}" stroke="var(--ink)" stroke-width="3.500" stroke-linecap="round"/></svg><span ${x.t ? `data-n="${x.pct}" data-k="${x.id || 'all'}"` : ''}>${x.t ? x.pct + '%' : '\u2013'}</span></div>`;
  }

  function advice(x) {
    if (!x.t) return 'Nothing counted yet';
    if (!x.ok) return 'Attend the next ' + (x.attend === 1 ? 'one' : x.attend);
    if (x.justRounded) return S.need + '% only by rounding';
    return x.miss ? 'Can miss ' + x.miss : 'Can\u2019t miss any';
  }

  /* ---------- "add it to your Home Screen" ----------
     Comes up each time the site is opened in a browser, until someone says not to show it again. */
  const NOASK = 'tallykitten:noinstall', android = /Android/.test(navigator.userAgent);
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|Snapchat|Line\/|LinkedInApp|Twitter/.test(navigator.userAgent);
  const shareIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-5px"><path d="M12 3v12M8 6.500L12 3l4 3.500M7 10H5v11h14V10h-2"/></svg>';
  let asked = false;
  function askInstall(always) {
    if (standalone || $('sheet').open || (!always && asked)) return;
    if (!always) {
      if (!(iOS || android || installEvent)) return;
      try { if (localStorage.getItem(NOASK)) return; } catch (e) { /* ask anyway */ }
    }
    asked = true; sheet = { install: true }; $('sheet').style.transform = ''; drawInstall(); $('sheet').tabIndex = -1; $('sheet').showModal(); $('sheet').focus();
  }
  function drawInstall() {
    const steps = inApp ? [`Tap the <b>\u22EF</b> menu at the top of this screen`, `Choose <b>Open in ${iOS ? 'Safari' : 'Chrome'}</b> or <b>Open in browser</b>`, 'Then add it to your Home Screen from there']
      : iOS ? [`Tap <b>Share</b> ${shareIcon}. If you can\u2019t see it, tap <b>\u22EF</b> first`, 'Choose <b>Add to Home Screen</b>', 'Open TalliCat from your Home Screen']
        : ['Open your browser\u2019s menu <b>\u22EE</b>', 'Choose <b>Install app</b> or <b>Add to Home screen</b>', 'Open TalliCat from there'];
    const has = S.subjects.length && iOS && !inApp;
    $('sheet').innerHTML = `<div class="grab" aria-hidden="true"></div>
      <div class="row"><img src="icons/icon-192.png" alt="" width="64" height="64" style="border-radius:15px"><div class="grow"><h2>Put TalliCat on your Home Screen</h2><p class="soft">It opens like an app, works offline and keeps your attendance safer.</p></div></div>
      ${installEvent ? '<button class="btn main" data-act="install">Install</button>' : `<ol class="steps">${steps.map((x) => `<li><span>${x}</span></li>`).join('')}</ol>`}
      ${has ? '<div class="note row"><span class="grow">You already have attendance here. Back it up first, then restore it in the new app.</span><button class="btn pill" data-act="backup">Back up</button></div>' : iOS && !inApp ? '<p class="soft">Do this before you enter anything. What you type here may not carry over.</p>' : ''}
      <div class="btns"><button class="btn" data-act="noInstall">Don\u2019t show me this again</button><button class="btn ${installEvent ? '' : 'main'}" data-act="closeSheet">Not now</button></div>`;
  }

  /* ---------- screens ---------- */
  function subjectRows(rows, mid, live) {
    return rows.map((r, i) => `<div class="edit"><div class="row">
      <input class="grow" data-in="name" data-i="${i}" maxlength="40" enterkeyhint="next" autocomplete="off" autocapitalize="words" aria-label="Subject ${i + 1} name" placeholder="Subject ${i + 1}" value="${esc(r.name)}">
      <button class="round" data-act="${live ? 'dropSubject' : 'dropRow'}" data-i="${i}" aria-label="Remove ${esc(r.name || 'subject ' + (i + 1))}">${icon.no}</button></div>
      ${mid ? `<div class="so"><span>So far attended</span><input type="number" inputmode="numeric" min="0" max="9999" data-in="a" data-i="${i}" aria-label="Lectures attended in ${esc(r.name || 'subject ' + (i + 1))}" value="${esc(r.a)}" placeholder="0"><span>of</span><input type="number" inputmode="numeric" min="0" max="9999" data-in="t" data-i="${i}" aria-label="Total lectures in ${esc(r.name || 'subject ' + (i + 1))}" value="${esc(r.t)}" placeholder="0"></div>` : ''}
    </div>`).join('');
  }

  function setup() {
    return `<h1 style="margin-top:8px">What subjects do you have?</h1>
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

  const holidayCard = (k) => `<div class="note blue holiday"><h2>Holiday</h2><p>Nothing is counted.</p><button class="btn" data-act="holiday" data-k="${k}">Not a holiday</button></div>`;
  // Things people need now and then, kept out of the way of what they do every day.
  const quietRow = (k, d, medical) => `<div class="quiet"><button data-act="extra">Extra lecture</button><button data-act="holiday" data-k="${k}">Holiday</button>${medical ? `<button data-act="medical" data-k="${k}" aria-pressed="${!!d.med}">${d.med ? 'Medical \u2713' : 'Medical'}</button>` : ''}${d.l ? '<button data-act="clear">Clear</button>' : ''}</div>`;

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
    const missed = L.gaps(S, today).filter((k) => k !== date), done = d.h || (list.length && !info.left);
    const nudge = missed.length && (date === today || done) ? `<div class="note blue row"><span class="grow">${date === today ? `${plural(missed.length, 'earlier day')} not filled in` : `${plural(missed.length, 'day')} left to fill in`}</span><button class="btn pill" data-act="open" data-k="${missed[0]}">${date === today ? 'Fill in' : 'Next'}</button></div>` : '';
    const after = date === today && (d.h || !info.left) ? tomorrow(by) : '';
    const early = !d.h && date < S.created && S.subjects.some((x) => x.t0) ? `<p class="note">You entered totals when you started on ${shortDate(S.created)}. If they already include this day, don\u2019t add it again.</p>` : '';
    const some = info.left < list.length;
    return `<div class="head"><button class="round" data-act="go" data-v="-1" aria-label="Previous day">${icon.back}</button><h1>${longDate(date)}</h1><button class="round" data-act="go" data-v="1" aria-label="Next day" ${date >= today ? 'disabled' : ''}>${icon.next}</button></div>
      ${date !== today ? `<button class="link" data-act="${fromCalendar ? 'toCalendar' : 'now'}" style="align-self:center;margin:-10px 0 -8px">Back to ${fromCalendar ? 'calendar' : 'today'}</button>` : ''}
      ${top}
      <div class="slide set"><p class="soft">${status}</p>
      ${early}
      ${d.h ? holidayCard(date) : `<div class="list">${rows}${list.length ? '' : fullDay()}</div>
      ${list.length && info.left ? `<div class="btns"><button class="btn" data-act="fill" data-v="no">Missed ${some ? 'the rest' : 'all'}</button><button class="btn main" data-act="fill" data-v="yes">Attended ${some ? 'the rest' : 'all'}</button></div>` : ''}
      ${quietRow(date, d, false)}`}
      ${after}${nudge}</div>`;
  }
  // The next day with college, and which of its lectures can be skipped.
  function tomorrow(by) {
    let k = '';
    for (let i = 1; i < 11 && !k; i++) { const x = L.addDays(today, i); if (!(S.days[x] || {}).h && L.lecturesFor(S, x).length) k = x; }
    if (!k || !Object.values(by).some((x) => x.t)) return '';
    const count = {}; L.lecturesFor(S, k).forEach((x) => { count[x.s] = (count[x.s] || 0) + 1; });
    const ids = Object.keys(count), go = ids.filter((id) => by[id].miss < count[id]), names = (a) => a.map((id) => esc(by[id].name)).join(', ');
    const text = !go.length ? 'You could miss any of them.' : go.length === ids.length ? 'Don\u2019t miss any of them.' : `<b>Don\u2019t miss</b> ${names(go)}.<br><b>Could miss</b> ${names(ids.filter((id) => !go.includes(id)))}.`;
    return `<section class="card next"><div class="field"><h2>${k === L.addDays(today, 1) ? 'Tomorrow' : longDate(k)}</h2><span class="soft">${plural(L.lecturesFor(S, k).length, 'lecture')}</span></div><p>${text}</p></section>`;
  }

  function calendarScreen() {
    const C = now(), P = planning();
    const [y, m] = month.split('-').map(Number), len = new Date(y, m, 0).getDate(), lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    // Planning only needs the weeks still to come.
    const from = P && month === today.slice(0, 7) ? Math.max(1, +today.slice(8) - (new Date(y, m - 1, +today.slice(8)).getDay() + 6) % 7) : 1;
    let cells = from > 1 ? '' : '<span></span>'.repeat(lead);
    for (let n = from; n <= len; n++) {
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
    return `<div class="head"><button class="round" data-act="month" data-v="-1" aria-label="Previous month" ${P && month <= today.slice(0, 7) ? 'disabled' : ''}>${icon.back}</button><h1>${MONTHS[m - 1]} ${y}</h1><button class="round" data-act="month" data-v="1" aria-label="Next month">${icon.next}</button></div>
      <button class="switch" role="switch" aria-checked="${P}" data-act="togglePlan"><i></i><span>Plan ahead</span></button>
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
    if (d.h) { side = 'Holiday'; text = `Nothing is counted on this day.</div><label class="field"><span>Holiday until</span><input type="date" data-in="until" min="${k}" max="${L.addDays(k, 150)}" value="${L.holidayEnd(S, k)}"></label><div>`; btns = b('Not a holiday', 'holiday'); }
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
      <div class="slide set">${d.h ? holidayCard(k) : `${list.length && i.left ? `<div class="btns"><button class="btn" data-act="fill" data-v="no">Miss ${some ? 'the rest' : 'all'}</button><button class="btn main" data-act="fill" data-v="yes">Attend ${some ? 'the rest' : 'all'}</button></div>` : ''}
      <div class="list">${lectureRows(list, by)}${list.length ? '' : fullDay()}</div>
      ${quietRow(k, d, i.no > 0)}`}</div></section>`;
  }

  function backupNote() {
    const n = Object.values(S.days).filter((d) => d.l).length;
    if (n < 10 || (S.backup && L.addDays(S.backup, 30) > today)) return '';
    return `<div class="note blue row"><span class="grow">${S.backup ? 'Your last backup was over a month ago.' : 'Your attendance is only saved on this phone.'}</span><button class="btn pill" data-act="backup">Back up</button></div>`;
  }

  function subjectsScreen() {
    const st = L.stats(S), v = st.verdict, o = st.overall;
    const x = v.id && st.subjects.find((y) => y.id === v.id);
    const title = { none: 'Nothing counted yet', safe: 'Every subject is safe', many: `${v.n} subjects are under ${S.need}%` }[v.code] || `One subject is under ${S.need}%`;
    const note = {
      many: `A medical can only cover one subject, so the others need to reach ${S.need}% on their own.`,
      under: x && `<b>Medical not possible yet.</b> The subject has to be at ${S.min}% or more first.`,
      overall: `<b>Medical not possible yet.</b> Your overall attendance has to be at ${S.need}% too.`,
      possible: x && (x.m ? `<b>Medical possible, but not enough yet.</b> Your medical days take this to ${x.mpct}%.` : '<b>Medical possible.</b> Mark the days you have a certificate for on the calendar. The principal decides.'),
      covered: x && `<b>Medical could cover this.</b> It takes you to ${x.mpct}%. The principal decides.`
    }[v.code] || '';
    const count = (y) => (y.t ? `${y.a} of ${y.t}, ${y.exact}` : 'No lectures yet') + (y.m ? `<br>${y.mpct}% with medicals` : '');
    const big = st.sorted.filter((y) => y.t && !y.ok), rest = st.sorted.filter((y) => !y.t || y.ok);
    return `<div class="row">${ring(o, 90, 23)}<div class="grow"><h1 style="font-size:20px">${title}</h1><p class="soft">${o.t ? `Overall, exactly ${o.exact}` : 'Mark some lectures first'}${o.m ? `<br>${o.mpct}% with medicals` : ''}</p></div><button class="round" style="align-self:flex-start" data-act="settings" aria-label="Settings">${icon.gear}</button></div>
      ${note && v.code === 'many' ? `<p class="note">${note}</p>` : ''}
      ${big.map((y) => `<section class="card set" style="border-color:${y.pct >= S.min ? '#F5CF94' : 'var(--red)'}"><div class="row">${ring(y, 74, 19)}<div class="grow"><h2>${esc(y.name)}</h2><p>Attend the next ${y.attend === 1 ? 'one' : y.attend} to reach ${S.need}%</p><p class="soft">${count(y)}</p></div><button class="round" data-act="subject" data-k="${y.id}" aria-label="More about ${esc(y.name)}">${icon.next}</button></div>${note && v.code !== 'many' ? `<p class="note">${note}</p>` : ''}</section>`).join('')}
      <div class="grid">${rest.map((y) => `<button class="card sub" data-act="subject" data-k="${y.id}">${ring(y, 66, 17)}<b>${esc(y.name)}</b><span class="t">${advice(y)}</span><small>${y.t ? `${y.a} of ${y.t}, ${y.exact}` : 'No lectures yet'}</small></button>`).join('')}</div>
      ${backupNote()}`;
  }

  function settingsScreen() {
    return `<div class="head"><button class="round" data-act="tab" data-v="subjects" aria-label="Back">${icon.back}</button><h1>Settings</h1><span style="width:44px"></span></div>
      ${standalone ? '' : '<button class="btn main" data-act="howInstall">Add to Home Screen</button>'}
      <section class="card set"><h2>Subjects</h2>${subjectRows(S.subjects.map((x) => ({ name: x.name, a: x.a0 || '', t: x.t0 || '' })), showTotals, true)}<button class="btn dash" data-act="addSubject">Add a subject</button><button class="switch" role="switch" aria-checked="${showTotals}" data-act="totals"><i></i><span>Edit totals from before ${shortDate(S.created)}</span></button></section>
      <section class="card set"><h2>Usual week</h2><p class="soft">How many lectures each day normally has. Tap a day to change it.</p><div class="week7">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button class="chip day7 ${S.timetable[d].length ? '' : 'none'}" data-act="weekday" data-v="${d}" aria-label="${DAYS[d]}, ${plural(S.timetable[d].length, 'lecture')}"><span>${DAYS[d].slice(0, 3)}</span><b>${S.timetable[d].length || 'off'}</b></button>`).join('')}</div></section>
      <section class="card set"><h2>Attendance rule</h2>
        <label class="field"><span>Needed in every subject (%)</span><input type="number" inputmode="numeric" min="1" max="99" data-in="need" value="${S.need}"></label>
        <label class="field"><span>Lowest a medical can cover (%)</span><input type="number" inputmode="numeric" min="1" max="99" data-in="min" value="${S.min}"></label></section>
      <section class="card set"><h2>Semester</h2>
        <label class="field"><span>Last day, if you know it</span><input type="date" data-in="end" value="${S.end}"></label>
        <button class="btn" data-act="newSemester">Start a new semester</button>
        ${S.past.slice().reverse().map((p) => `<details><summary>${shortDate(p.from)} to ${shortDate(p.to)}: ${L.round(p.a, p.t)}%</summary>${p.rows.map((r) => `<p class="soft">${esc(r.name)}: ${r.a} of ${r.t}${r.t ? ', ' + L.exact(r.a, r.t) : ''}</p>`).join('')}</details>`).join('')}</section>
      <section class="card set"><h2>Backup</h2><p class="soft">Your attendance is only saved on this phone. Keep a backup in case you lose it or change phones.${S.backup ? ` Last backup: ${shortDate(S.backup)}.` : ''}</p><div class="btns"><button class="btn main" data-act="backup">Save a backup</button><button class="btn" data-act="restore">Restore</button></div></section>
      <section class="card"><button class="switch" role="switch" aria-checked="${S.quiet}" data-act="quiet"><i></i><span>Quiet cat<br><small class="soft">It only reacts when you poke it</small></span></button></section>
      <button class="btn warn" data-act="reset">Delete everything</button>
      <p class="soft" style="text-align:center">developed by @umr.salim</p>`;
  }

  /* ---------- drawing ---------- */
  const SCREENS = { day: dayScreen, calendar: calendarScreen, subjects: subjectsScreen, settings: settingsScreen };
  function mark(v) {
    for (const b of $('tabs').querySelectorAll('button')) {
      if (b.dataset.v === v || (v === 'settings' && b.dataset.v === 'subjects')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
  }
  function render(top, from) {
    const el = $('screen'), page = $('page'), y = el.scrollTop, a = document.activeElement;
    const focus = a && el.contains(a) && a.dataset.act ? [a.dataset.act, a.dataset.i, a.dataset.v, a.dataset.k] : null;
    const isSetup = !S.subjects.length;
    if (from && from.nodes) page.replaceChildren(...from.nodes); else page.innerHTML = isSetup ? setup() : SCREENS[view]();
    $('tabs').hidden = isSetup;
    $('app').classList.toggle('setup', isSetup);
    page.classList.toggle('planning', planning());
    const shown = S.subjects.length && (view === 'day' ? S.days[date] : view === 'calendar' ? now().days[picked] : S.days[today]);
    Cat.wear(shown && shown.h ? 'shades' : planning() ? 'specs' : '');
    $('tabs').style.setProperty('--at', { day: 0, calendar: 1 }[view] ?? 2); mark(view);
    el.scrollTop = top ? 0 : y;
    M.rings(page); M.numbers(page);
    if (from && from.still) { /* it's already where it should be */ } else if (from) M.enter(from.what ? page.querySelector(from.what) : page, from.x || 0, from.y || 0);
    else if (top) M.enter(page, 0, 10);
    edge(); keepBack();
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
  // The cat notices what matters most: a subject falling under or coming back, then a finished day.
  function react(before, v) {
    const after = L.stats(now()), was = {};
    before.subjects.forEach((x) => { was[x.id] = x; });
    const fell = after.subjects.find((x) => x.t > 3 && !x.ok && was[x.id].ok && was[x.id].t), rose = after.subjects.find((x) => x.ok && was[x.id].t && !was[x.id].ok);
    if (fell) return Cat.worried(talk('fell', { name: fell.name }));
    if (rose) return Cat.relieved(talk('rose', { name: rose.name }));
    if (v && view === 'day' && date === today && L.dayInfo(S, today, today).left === 0) {
      const n = L.streak(S, today), i = L.dayInfo(S, today, today), h = new Date().getHours();
      if (i.no && !i.yes) return Cat.dayOff();
      return Cat.done(n >= 3 ? talk('doneStreak', { n }) : talk(h >= 21 || h < 4 ? 'doneNight' : 'done'));
    }
    if (v === 'yes') Cat.attended(); else if (v === 'no') Cat.missed();
  }
  // What the cat says when poked. Useful first, silly after.
  function catLines() {
    if (!S.subjects.length) return [talk('setup')];
    const st = L.stats(now()), low = st.lowest, i = L.dayInfo(S, today, today), h = new Date().getHours(), out = [];
    if (planning()) return [low && !low.ok ? talk('planBad', { name: low.name }) : talk('planGood')];
    if (i.kind !== 'holiday' && i.total) { if (!i.left) out.push(talk('marked')); else if (h >= 13 || h < 4) out.push(talk(h >= 21 || h < 4 ? 'unmarkedNight' : 'unmarked')); }
    if (low) out.push(!low.ok ? talk('low', { name: low.name }) : !low.miss ? talk('edge', { name: low.name }) : talk(low.pct >= 85 ? 'great' : 'safe'));
    const n = L.streak(S, today), g = L.gaps(S, today).length;
    if (n >= 3) out.push(talk('streak', { n }));
    if (g >= 2) out.push(talk('gaps', { n: g }));
    if (S.end >= today) { const d = Math.round((L.parse(S.end) - L.parse(today)) / 864e5); if (d !== 1) out.push(d ? talk('end', { n: d }) : talk('endSoon')); }
    return out;
  }
  function startPlan() {
    plan = L.planCopy(S, null, today);
    if (picked <= today) picked = L.addDays(today, 1);
    month = picked.slice(0, 7);
    save();
  }

  // Everything about one subject, including which days were missed.
  function drawSubject() {
    const x = L.stats(S).subjects.find((y) => y.id === sheet.subject), left = (L.remaining(S, today) || {})[x.id];
    const missed = Object.keys(S.days).filter((k) => !S.days[k].h && (S.days[k].l || []).some((l) => l.s === x.id && l.st === 'no')).sort().reverse();
    const line = (a, b) => `<div class="field"><span>${a}</span><b>${b}</b></div>`, then = (a) => (a >= S.need ? '' : ' class="bad"');
    const yes = (x.a + 1) / (x.t + 1) * 100, no = x.a / (x.t + 1) * 100;
    $('sheet').innerHTML = `<div class="grab" aria-hidden="true"></div><div class="row">${ring({ ...x, id: x.id + '-sheet' }, 74, 19)}<div class="grow"><h2>${esc(x.name)}</h2><p>${advice(x)}</p></div><button class="round" data-act="closeSheet" aria-label="Close">${icon.no}</button></div>
      ${x.t ? `<div class="ifs"><div>Attend the next<b${then(yes)}>${yes.toFixed(1)}%</b></div><div>Miss the next<b${then(no)}>${no.toFixed(1)}%</b></div></div>` : ''}
      ${graph(x.id)}
      <div class="lines">${line('Attended', `${x.a} of ${x.t}`)}${x.t ? line('Exactly', x.exact) : ''}${x.m ? line('With medicals', x.mpct + '%') : ''}${left ? line('Left this semester', 'about ' + left) + line('Of those, can miss', L.missBySemesterEnd(x.a, x.t, left, S.need)) : ''}</div>
      ${missed.length ? `<h2>Missed</h2><div class="chips">${missed.map((k) => `<button class="chip small" data-act="openFromSheet" data-k="${k}">${longDate(k).slice(0, -(MONTHS[L.parse(k).getMonth()].length - 3) || undefined)}${S.days[k].med ? ' (medical)' : ''}</button>`).join('')}</div>` : ''}`;
  }
  // How one subject has gone so far, with the line it has to stay above.
  function graph(id) {
    const h = L.history(S, id);
    if (h.length < 4) return '';
    const v = h.map((p) => p.a / p.t * 100), lo = Math.max(0, Math.min(S.need, ...v) - 6), hi = Math.min(100, Math.max(S.need, ...v) + 6);
    const X = (i) => (6 + i * 296 / (v.length - 1)).toFixed(1), Y = (n) => (84 - (n - lo) / (hi - lo) * 76).toFixed(1), end = v.length - 1;
    const path = v.map((n, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(n)).join('');
    return `<figure class="graph"><svg viewBox="0 0 310 92" role="img" aria-label="From ${v[0].toFixed(0)}% to ${v[end].toFixed(0)}% over ${plural(v.length, 'day')}"><path d="${path}L${X(end)} 90L6 90Z" fill="var(--pale)" opacity=".7"/><path d="M6 ${Y(S.need)}H302" stroke="var(--edge)" stroke-width="1.5" stroke-dasharray="4 5"/><path d="${path}" fill="none" stroke="#4F9CBF" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(end)}" cy="${Y(v[end])}" r="5" fill="${v[end] >= S.need ? 'var(--ring-ok)' : 'var(--ring-low)'}" stroke="var(--ink)" stroke-width="2"/></svg><figcaption><span>${shortDate(h[0].k).slice(0, -5)}</span><span>Dashed line: ${S.need}%</span><span>Now</span></figcaption></figure>`;
  }
  function drawWeekday() {
    const d = sheet.weekday, row = S.timetable[d];
    $('sheet').innerHTML = `<div class="grab" aria-hidden="true"></div><div class="field"><h2>Usual ${DAYS[d]}</h2><button class="round" data-act="closeSheet" aria-label="Close">${icon.no}</button></div>
      <div class="set">${S.subjects.map((x) => { const n = row.filter((id) => id === x.id).length; return `<div class="row"><b class="grow" style="overflow-wrap:anywhere">${esc(x.name)}</b><button class="round" data-act="usual" data-k="${x.id}" data-v="-1" ${n ? '' : 'disabled'} aria-label="One fewer ${esc(x.name)}">\u2212</button><b class="count" aria-live="polite">${n}</b><button class="round" data-act="usual" data-k="${x.id}" data-v="1" aria-label="One more ${esc(x.name)}">+</button></div>`; }).join('')}</div>
      <div class="btns"><button class="btn" data-act="usualNone" ${row.length ? '' : 'disabled'}>No college</button><button class="btn" data-act="usualAll">Copy to Mon\u2013Sat</button></div>
      <p class="soft">Days you\u2019ve already filled in don\u2019t change.</p>`;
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
    const name = 'TalliCat backup ' + today + '.json';
    const file = new File([JSON.stringify({ ...S, backup: today })], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && (iOS || /Android/.test(navigator.userAgent))) {
      try { await navigator.share({ files: [file] }); return backedUp(); } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    backedUp();
  }
  function backedUp() { S.backup = today; save(); render(); toast('Backup saved'); }
  function restore() {
    const f = document.createElement('input');
    f.type = 'file'; f.accept = '.json,application/json'; f.hidden = true;
    document.querySelectorAll('input[data-restore]').forEach((x) => x.remove());
    f.dataset.restore = ''; document.body.append(f);
    f.onchange = async () => {
      let s = null;
      try { s = L.clean(JSON.parse(await f.files[0].text()), today); } catch (e) { /* not a backup */ }
      if (!s || (!s.subjects.length && !s.past.length)) return toast('That isn\u2019t a TalliCat backup.');
      if (S.subjects.length && !(await ask('Replace what\u2019s here?', 'The backup will replace everything now in the app.', 'Replace', true))) return;
      S = s; save(); view = 'day'; date = picked = today; month = today.slice(0, 7); render(true); toast('Backup restored');
    };
    f.click();
  }

  /* ---------- moving between tabs ---------- */
  const ORDER = ['day', 'calendar', 'subjects', 'settings'];
  function turnTo(v) {
    view = v;
    if (v === 'calendar') { picked = plan && date === today ? L.addDays(today, 1) : date; month = picked.slice(0, 7); }
    date = today; fromCalendar = false;
  }
  // What a tab would look like, without going there. Used while a finger is still deciding.
  function look(i) {
    const was = [view, date, picked, month, fromCalendar];
    turnTo(ORDER[i]);
    const out = { html: SCREENS[view](), cls: planning() ? 'planning' : '' };
    [view, date, picked, month, fromCalendar] = was;
    return out;
  }

  /* The phone's back button goes up one step at a time: a day opened from the calendar, then the calendar, then Today, then out.
     The browser's history is kept exactly as deep as the screen is. */
  let deep = 0, skip = false;
  const depth = () => (!S.subjects.length ? 0 : view === 'settings' || (view === 'day' && fromCalendar) ? 2 : view !== 'day' || date !== today ? 1 : 0);
  function keepBack() {
    if (skip) return;
    const want = depth();
    if (want < deep) { skip = true; const n = want - deep; deep = want; history.go(n); return; }
    while (deep < want) { deep++; history.pushState({ deep }, ''); }
  }
  window.addEventListener('popstate', (e) => {
    if (skip) { skip = false; return keepBack(); }
    deep = (e.state && e.state.deep) || 0;
    if ($('ask').open) { $('ask').close('no'); return keepBack(); }
    if ($('sheet').open) { M.hide($('sheet')); return keepBack(); }
    if (depth() <= deep) return keepBack();
    if (view === 'settings') { turnTo('subjects'); render(true, { x: -26 }); } else if (view === 'day' && fromCalendar) acts.toCalendar(); else { turnTo('day'); render(true, { x: -26 }); }
  });

  /* ---------- taps ---------- */
  const acts = {
    tab(b) {
      const was = ORDER.indexOf(view), to = ORDER.indexOf(b.dataset.v);
      turnTo(b.dataset.v); render(true, { x: Math.sign(to - was) * 26, y: was === to ? 10 : 0 });
    },
    toCalendar() { picked = date; month = date.slice(0, 7); date = today; fromCalendar = false; view = 'calendar'; render(true, { x: 26 }); },
    settings() { view = 'settings'; render(true, { x: 26 }); },
    go(b) { const k = L.addDays(date, +b.dataset.v); if (k <= today) { date = k; render(false, { what: '.slide', x: +b.dataset.v * 30 }); $('screen').scrollTop = 0; } },
    now() { date = today; fromCalendar = false; render(true); },
    mark(b) {
      const { i, v } = b.dataset, before = L.stats(now());
      let on = false;
      change(onDay(), (d) => { const x = d.l[+i]; x.st = x.st === v ? '' : v; on = x.st === v && !!v; });
      M.pop([...$('page').querySelectorAll(`.tick[data-i="${i}"][data-v="${v}"]`)]);
      react(before, on ? v : '');
    },
    fill(b) {
      const v = b.dataset.v, was = L.lecturesFor(now(), onDay()).map((x) => x.st), before = L.stats(now());
      change(onDay(), (d) => d.l.forEach((x) => { if (!x.st) x.st = v; }));
      M.pop([...$('page').querySelectorAll(`.tick[data-v="${v}"]`)].filter((t) => !was[+t.dataset.i]));
      react(before, v);
    },
    clear() {
      const C = now(), k = onDay(), d = C.days[k];
      if (!d) return;
      const old = JSON.stringify(d), v = view;
      delete d.l; delete d.at; delete d.med; L.tidy(C, k); save(); render();
      toast('Day cleared', () => { if (view !== v) return; now().days[k] = JSON.parse(old); save(); render(); });
    },
    fullDay() { change(onDay(), (d) => { d.l = S.subjects.map((x) => ({ s: x.id, u: null, st: '' })); }); },
    holiday(b) { const k = b.dataset.k; flag(k, 'h'); if ((now().days[k] || {}).h) Cat.holiday(); if (k === today) Cat.settle(); },
    medical(b) { flag(b.dataset.k, 'med'); },
    togglePlan() {
      if (!plan) { startPlan(); render(); return Cat.planning(); }
      const old = L.planDays(plan, today);
      plan = null; picked = today; month = today.slice(0, 7); save(); render();
      Cat.planOver();
      if (Object.keys(old).some((k) => old[k].l)) toast('Plan cleared', () => { plan = L.planCopy(S, old, today); view = 'calendar'; picked = Object.keys(old).sort()[0]; month = picked.slice(0, 7); save(); render(); });
    },
    planThis(b) { picked = b.dataset.k; startPlan(); render(); },
    planGo(b) { const k = L.addDays(picked, +b.dataset.v); if (k > today) { picked = k; month = k.slice(0, 7); render(false, { what: '.slide', x: +b.dataset.v * 30 }); } },
    open(b) { date = b.dataset.k; fromCalendar = view === 'calendar'; view = 'day'; render(true, { x: -26 }); },
    pick(b) { const x = b.dataset.k < picked ? -1 : 1, same = picked === b.dataset.k; picked = b.dataset.k; render(false, same ? null : { what: '.slide', x: x * 18 }); },
    month(b) { const [y, m] = month.split('-').map(Number); month = L.key(new Date(y, m - 1 + +b.dataset.v, 1, 12)).slice(0, 7); render(false, { what: '.month', x: +b.dataset.v * 30 }); },
    thisMonth() { month = today.slice(0, 7); picked = today; render(); },
    subject(b) { sheet = { subject: b.dataset.k }; $('sheet').style.transform = ''; drawSubject(); $('sheet').showModal(); M.rings($('sheet')); },
    openFromSheet(b) { M.hide($('sheet')); acts.open(b); },
    totals() { showTotals = !showTotals; render(); },
    weekday(b) { sheet = { weekday: +b.dataset.v }; $('sheet').style.transform = ''; drawWeekday(); $('sheet').showModal(); },
    usual(b) {
      const { k, v } = b.dataset, d = sheet.weekday;
      L.setUsual(S, d, k, S.timetable[d].filter((x) => x === k).length + +v); save(); drawWeekday(); render();
      const again = $('sheet').querySelector(`[data-act=usual][data-k="${k}"][data-v="${v}"]`); if (again && !again.disabled) again.focus();
    },
    usualNone() { S.timetable[sheet.weekday] = []; save(); drawWeekday(); render(); },
    usualAll() { for (let d = 1; d <= 6; d++) S.timetable[d] = S.timetable[sheet.weekday].slice(); save(); M.hide($('sheet')); render(); toast('Copied to Monday to Saturday'); },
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
      if (!rows.length) { const first = $('screen').querySelector('[data-in=name]'); first.focus(); M.shake(first); return toast('Type at least one subject.'); }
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
    async install() { const e = installEvent; M.hide($('sheet')); if (e) { e.prompt(); const c = await e.userChoice; if (c && c.outcome === 'accepted') installEvent = null; } },
    howInstall() { askInstall(true); },
    noInstall() { try { localStorage.setItem(NOASK, '1'); } catch (e) { /* it will ask again */ } M.hide($('sheet')); toast('Okay. It\u2019s in Settings if you change your mind.'); },
    quiet() { S.quiet = !S.quiet; save(); render(); }
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) acts[b.dataset.act](b);
  });
  $('screen').addEventListener('scroll', edge, { passive: true });
  Cat.init($('cat'), { lines: catLines, quiet: () => S.quiet, dayOff: () => new Date().getDay() === 0 || !!(S.days[today] || {}).h });
  M.pullToClose($('sheet'));
  M.bounce($('screen'), $('page'), iOS, () => Cat.whee());
  M.pager($('screen'), $('page'), $('tabs'), {
    count: 3, at: () => ORDER.indexOf(view), look, stay: () => $('tabs').style.setProperty('--at', Math.min(2, ORDER.indexOf(view))),
    on: (el) => S.subjects.length > 0 && !el.closest('input') && !onTitle(el),
    mark: (i) => mark(ORDER[i]), go: (i, nodes) => { turnTo(ORDER[i]); render(true, { still: true, nodes }); }
  });
  // On the title bar, a swipe changes the day or the month, like its arrows.
  function onTitle(el) { return (view === 'day' || view === 'calendar') && !!el.closest('#page > .head'); }
  M.swipe($('screen'), onTitle, (d) => {
    const b = { dataset: { v: String(d) } };
    if (!S.subjects.length) return;
    if (view === 'day') acts.go(b); else if (view === 'calendar' && !(planning() && d < 0 && month <= today.slice(0, 7))) acts.month(b);
  });
  $('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) M.hide($('sheet')); });

  /* ---------- typing ---------- */
  document.addEventListener('input', (e) => {
    const f = e.target.dataset && e.target.dataset.in;
    if (f && !S.subjects.length && draft.rows[+e.target.dataset.i]) draft.rows[+e.target.dataset.i][f] = e.target.value;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.dataset || !e.target.dataset.in) return;
    e.preventDefault();
    const all = [...$('page').querySelectorAll('[data-in]')], next = all[all.indexOf(e.target) + 1];
    if (next && next.type !== 'date') next.focus(); else e.target.blur();
  });
  document.addEventListener('change', (e) => {
    const el = e.target, f = el.dataset && el.dataset.in;
    if (!f || !S.subjects.length) return;
    if (f === 'until') {
      const old = JSON.stringify(S.days), n = L.holidaysUntil(S, picked, el.value);
      if (n === null) { el.value = L.holidayEnd(S, picked); return; }
      save(); render();
      if (n) toast(n > 0 ? plural(n, 'more holiday') + ' added' : plural(-n, 'holiday') + ' removed', () => { S.days = JSON.parse(old); save(); render(); });
      return;
    }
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
      if (f !== 'name' && box('a')) { box('a').value = x.a0 || ''; box('t').value = x.t0 || ''; }
    }
    save();
  });

  /* ---------- keeping up with the phone ---------- */
  function newDay() {
    const k = L.key(new Date());
    if (k === today) return;
    const was = today; today = k;
    if ($('sheet').open) $('sheet').close();
    if (plan) plan = L.planCopy(S, L.planDays(plan, today), today);
    if (date === was) date = k;
    if (picked === was) { picked = k; month = k.slice(0, 7); }
    if (view !== 'settings' && S.subjects.length) render();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) newDay(); });
  setInterval(newDay, 30000);
  // If the app is open twice, the other copy's changes show up here.
  window.addEventListener('storage', (e) => { if (e.key === STORE) { S = load(); plan = loadPlan(); if ($('sheet').open) $('sheet').close(); render(); } });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; if (sheet && sheet.install && $('sheet').open) drawInstall(); else askInstall(); });
  window.addEventListener('appinstalled', () => { installEvent = null; if ($('sheet').open) M.hide($('sheet')); });
  setTimeout(askInstall, 900);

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

  // The shortcuts on the app's icon open a tab directly.
  const go = (/[?&]go=(\w+)/.exec(location.search) || [])[1];
  if (go && S.subjects.length) { if (go === 'plan') { turnTo('calendar'); if (!plan) startPlan(); } else if (ORDER.includes(go)) turnTo(go); }
  history.replaceState({ deep: 0 }, '', go ? location.pathname : undefined);
  render(true);
})();
