/* The cat. It sleeps on the tab bar and reacts to people and to their attendance.
   Asleep it stretches, loafs, lies down, rolls belly up or curls up. Awake it is busy with a scene from scenes.js. */
(function () {
  'use strict';
  const M = window.Motion, T = window.CatTalk, talk = (k, fill) => T.draw(T.LINES[k], fill), X = window.CatScenes;
  let el, home, bubble, nap, hush, wants = () => [], pokes = 0, lastPoke = 0, calmCat = () => false, dayOff = () => false, moved = 0, sulk = 0;
  const $ = (q) => el.querySelector(q), tail = () => $(`[data-p="${el.dataset.pose}"] .tail, #sceneBack .tail`);

  function feel(face, ms) {
    el.dataset.face = face;
    clearTimeout(nap);
    if (face !== el.dataset.rest) nap = setTimeout(() => { el.dataset.face = el.dataset.rest; }, ms || 1600);
  }
  function say(text, ms) {
    if (!text) return;
    bubble.textContent = text;
    if (!bubble.classList.contains('on')) M.move(bubble, [{ opacity: 0, transform: 'translateY(6px) scale(.85)' }, { opacity: 1, transform: 'none' }], 240, 'cubic-bezier(.3, 1.4, .5, 1)');
    bubble.classList.add('on');
    clearTimeout(hush); hush = setTimeout(() => bubble.classList.remove('on'), ms || 1900);
  }
  function hop(px) {
    M.move($('.hop'), [{ transform: 'none' }, { transform: `translateY(${-px}px) rotate(-3deg)` }, { transform: 'none' }], 460, 'cubic-bezier(.3, 1.3, .5, 1)');
  }
  function flick() { M.move(tail(), [{ transform: 'none' }, { transform: 'rotate(13deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'none' }], 620); }
  function hearts(n) {
    if (M.calm.matches) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.className = 'heart'; s.textContent = '\u2665'; s.style.left = `calc(var(--hx) + ${(Math.random() * 20 - 12).toFixed(1)}%)`;
      el.append(s);
      const a = M.move(s, [{ opacity: 0, transform: 'translateY(0) scale(.5)' }, { opacity: 1, transform: 'translateY(-16px) scale(1)', offset: 0.3 }, { opacity: 0, transform: `translate(${Math.random() * 26 - 13}px, -52px) scale(.9)` }], 1100, 'ease-out', { delay: i * 130, fill: 'both' });
      if (a) a.onfinish = () => s.remove(); else s.remove();
    }
  }

  /* ---------- what it's doing ---------- */
  const SCENE = 'tallykitten:scene';
  const doing = () => (X.SCENES[el.dataset.pose] ? el.dataset.pose : '');
  function choose(d) {
    const o = X.options(d, dayOff());
    let old = el.dataset.pose; try { old = localStorage.getItem(SCENE) || old; } catch (e) { /* fine */ }
    const main = X.main(d); if (main && old !== main) { try { localStorage.setItem(SCENE, main); } catch (e) { /* fine */ } return main; }
    if (Object.keys(o).length > 1) delete o[old];   // something new each time, when there's a choice
    let n = Math.random() * Object.values(o).reduce((a, b) => a + b, 0);
    const p = Object.keys(o).find((k) => (n -= o[k]) < 0) || Object.keys(o)[0];
    try { localStorage.setItem(SCENE, p); } catch (e) { /* fine */ }
    return p;
  }
  let worn = Math.floor(Math.random() * 4);
  function put(p) {
    let s = X.SCENES[p];
    if (s && s.looks) s = s.looks[worn = (worn + 1 + Math.floor(Math.random() * (s.looks.length - 1))) % s.looks.length];
    // There is only one head. It goes home first, then into the place the new drawing has for it.
    const hop = $('.hop'); home.before(hop);
    $('#sceneBack').innerHTML = s ? s.art || s.back : ''; $('#sceneFront').innerHTML = (s && s.front) || ''; $('#hat').innerHTML = (s && s.hat) || '';
    const slot = $('.slot'); if (slot) slot.append(hop);
    for (const v of ['hx', 'ht']) if (s && s[v]) el.style.setProperty('--' + v, s[v] + '%'); else el.style.removeProperty('--' + v);
    el.dataset.pose = p; el.dataset.rig = s ? s.rig || 'sit' : 'nap';
    el.dataset.rest = s ? s.face : 'sleep';
    clearTimeout(nap); el.dataset.face = el.dataset.rest;
  }
  function pose(p) {
    if (el.dataset.pose === p) return;
    const down = M.move($('svg'), [{ transform: 'none' }, { transform: 'translateY(60%) scaleY(.6)' }], 170, 'ease-in');
    if (!down) return put(p);
    down.finished.then(() => { put(p); M.move($('svg'), [{ transform: 'translateY(60%) scaleY(.6)' }, { transform: 'none' }], 400, 'cubic-bezier(.3, 1.5, .5, 1)'); });
  }
  let hour = -1, since = 0;
  function settle(fresh) {
    const d = new Date(), h = d.getHours(), t = Date.now();
    el.classList.toggle('night', h < 5 || h >= 22);
    if (fresh !== true && ((t - moved < 80000) || (h === hour && t - since < 90000 && fresh !== 'new'))) return;
    const first = hour < 0; hour = h; since = t;
    if (first) { const asked = (/[?&]cat=(\w+)/.exec(location.search) || [])[1]; put(X.SCENES[asked] || ['curl', 'loaf', 'lie', 'belly', 'stretch'].includes(asked) ? asked : choose(d)); if (asked) moved = t + 6e5; } else pose(choose(d));
  }
  // Enough petting and it flops onto its back. When you stop, it gets up and carries on.
  let before = '', up2;
  function rollOver() {
    moved = Date.now(); clearTimeout(up2);
    up2 = setTimeout(() => { moved = Date.now() - 40000; const p = before; before = ''; pose(p); }, 9000);
    if (el.dataset.pose === 'belly') return;
    before = el.dataset.pose;
    const flop = () => { put('belly'); feel('blush', 6000); };
    const over = M.move($('svg'), [{ transform: 'none' }, { transform: 'translateX(-4%) rotate(-9deg) scaleY(.8)' }], 190, 'ease-in');
    if (!over) return flop();
    over.finished.then(() => { flop(); M.move($('svg'), [{ transform: 'translateX(5%) rotate(10deg) scaleY(.8)' }, { transform: 'translateX(-1%) rotate(-3deg) scaleY(1.05)', offset: .6 }, { transform: 'none' }], 520, 'cubic-bezier(.3, 1.2, .5, 1)'); });
  }

  /* ---------- things it does by itself ---------- */
  const busy = () => document.hidden || document.querySelector('dialog[open]') || el.dataset.face !== el.dataset.rest || calmCat();
  const readable = (text) => Math.max(1900, 1100 + text.length * 55);
  // Half dreams, half remarks about the time of day.
  function sleepTalk() {
    if (!busy()) {
      const t = doing() && Math.random() < .65 ? T.draw(T.LINES.scene[doing()]) : doing() || Math.random() < .5 ? T.small(new Date(), dayOff()) : talk(el.classList.contains('night') && Math.random() < .5 ? 'nightDream' : 'dream');
      say(t, readable(t)); if (Math.random() < .5) flick();
    }
    setTimeout(sleepTalk, 32000 + Math.random() * 30000);
  }
  // A butterfly by day, a firefly by night. The cat watches it go by.
  function visitor() {
    if (!busy() && !M.calm.matches) {
      const v = document.createElement('div'), night = el.classList.contains('night'), left = Math.random() < .5;
      v.className = 'visitor' + (night ? ' firefly' : '');
      v.innerHTML = night ? '' : '<svg viewBox="0 0 28 22"><g class="wings" fill="#B7A8E3" stroke="#5B4034" stroke-width="1.600"><path d="M14 11C10 0 0 1 2 9C3 14 9 14 14 11Z"></path><path d="M14 11C18 0 28 1 26 9C25 14 19 14 14 11Z"></path><path d="M14 11C9 12 4 16 8 20C12 21 14 16 14 11Z" fill="#CFE7F3"></path><path d="M14 11C19 12 24 16 20 20C16 21 14 16 14 11Z" fill="#CFE7F3"></path></g><path d="M14 6v11" stroke="#5B4034" stroke-width="2" stroke-linecap="round"></path></svg>';
      el.append(v);
      const w = el.clientWidth + 40, steps = 9;
      const a = M.move(v, Array.from({ length: steps }, (_, i) => ({ transform: `translate(${(left ? i : steps - 1 - i) * w / (steps - 1) - 30}px, ${-14 - 20 * Math.sin(i * 1.9) - (i % 2) * 9}px)` })), 8500, 'linear');
      feel('up', 8200); setTimeout(() => say(talk(night ? 'firefly' : 'butterfly')), 2500);
      const watch = setInterval(() => { const p = a.effect.getComputedTiming().progress; if (p === null) return clearInterval(watch); look((left ? p : 1 - p) * 2 - 1, -0.5); }, 200);
      a.onfinish = () => { v.remove(); clearInterval(watch); look(0, 0); };
    }
    setTimeout(visitor, 100000 + Math.random() * 90000);
  }
  function look(x, y) { const flip = el.dataset.pose === 'belly' ? -1 : 1; $('.look').style.transform = `translate(${(x * 4 * flip).toFixed(1)}px, ${(y * 3 * flip).toFixed(1)}px)`; }
  function greet() {
    if (busy()) return;
    // Remembers when it last saw you, on this phone only.
    const t = Date.now(); let seen = 0;
    try { seen = +localStorage.getItem('tallykitten:seen') || 0; localStorage.setItem('tallykitten:seen', t); } catch (e) { /* then it just says hello */ }
    const days = Math.floor((t - seen) / 864e5);
    const text = seen && days >= 3 ? talk('back', { n: days }) : seen && t - seen < 1200000 && Math.random() < .5 ? talk('again') : doing() && Math.random() < .5 ? T.draw(T.LINES.scene[doing()]) : T.hello(new Date());
    feel('up', 2900); hop(5); say(text, readable(text));
  }

  /* ---------- taps ----------
     Where you tap matters. The forehead and back get you useful things and chat. Everywhere else gets its own reaction. */
  /* ---------- for the bored ----------
     Keep tapping and it does something else every six taps. It gets through everything it knows before repeating. */
  let deck = [], round = 0, playing;
  function trick() {
    let all = false;
    if (!deck.length) {
      deck = Object.keys(X.SCENES).filter((p) => !['stroll', 'chase', 'away'].includes(p)).concat('curl', 'loaf', 'lie', 'belly', 'stretch').filter((p) => p !== el.dataset.pose);
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      all = round++ > 0;
    }
    const p = deck.pop(), text = all ? talk('tricks') : p === 'belly' ? talk('belly') : T.draw(T.LINES.scene[p] || T.LINES.dream);
    clearTimeout(up2); before = ''; moved = Date.now(); sulk = moved + 450; pose(p);
    setTimeout(() => { say(text, readable(text)); hearts(all ? 6 : 1); if (all) M.trail(el); }, 420);
  }
  // Counts taps that come one after another. While that goes on, near misses count too.
  function tapAgain() {
    const t = Date.now(); pokes = t - lastPoke < 4000 ? pokes + 1 : 1; lastPoke = t;
    el.classList.add('playing'); clearTimeout(playing); playing = setTimeout(() => el.classList.remove('playing'), 4000);
    if (pokes % 6) return false;
    trick(); return true;
  }

  let same = '', times = 0;
  function tapped(e) {
    const p = where(e), t = Date.now();
    if (t < sulk) return;
    times = p === same && t - lastPoke < 4000 ? times + 1 : 1; same = p;
    // Its tail is the one thing it minds.
    if (p === 'tail' && times > 2) { pokes = times = 0; sulk = t + 2500; say(talk('sulk')); return away('away', 0, 6000); }
    if (tapAgain()) return;
    ({ ear, nose, cheek, tail: tailTap, paw, prop, friend, head: poke, back: arch }[p.split('-')[0]])(e, p);
  }
  function where(e) {
    const n = e.target, on = (q) => n.closest && n.closest(q);
    if (on('.catface')) {
      if (el.dataset.face === 'back') return 'head';
      const m = $('.catface').getScreenCTM(); if (!m) return 'head';
      const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), near = (x, y, r) => Math.hypot(at.x - x, at.y - y) < r;
      return near(78, 82, 13) ? 'nose' : near(43, 86, 15) ? 'cheek' : near(113, 86, 15) ? 'cheek' : at.y < 42 && at.x < 62 ? 'ear-l' : at.y < 42 && at.x > 96 ? 'ear-r' : 'head';
    }
    return on('.tail') ? 'tail' : on('.paw, .paws, .swat, .tap, .scrub, .nudge') ? 'paw' : on('.friend') ? 'friend' : on('.prop, .roll, .dot, .think, .moon') ? 'prop' : 'back';
  }
  const tell = (k, face, ms) => { const t = talk(k); feel(face, ms || readable(t)); say(t, readable(t)); };
  function ear(e, p) { if (!M.calm.matches) el.querySelectorAll(p === 'ear-l' ? '.earl' : '.earr').forEach((a) => a.beginElement()); tell('ear', 'peek'); }
  function nose() {
    if (times > 2) {
      times = 0; tell('sneeze', 'squish');
      return void M.move($('.hop'), [{ transform: 'none' }, { transform: 'translateY(-6px) rotate(-8deg)', offset: .45 }, { transform: 'translateY(9px) rotate(7deg)', offset: .6 }, { transform: 'none' }], 700, 'ease-in-out');
    }
    tell('nose', 'boop'); M.move($('.hop'), [{ transform: 'none' }, { transform: 'translateY(4px) scale(1.05, .93)' }, { transform: 'none' }], 360, 'cubic-bezier(.3, 1.4, .5, 1)');
  }
  function cheek() { tell('cheek', 'squish'); M.move($('.hop'), [{ transform: 'none' }, { transform: 'translateX(-4px) scale(1.09, .92)', offset: .3 }, { transform: 'translateX(4px) scale(1.09, .92)', offset: .65 }, { transform: 'none' }], 620, 'ease-in-out'); }
  function tailTap() {
    tell('tail', 'shock'); hop(15); el.classList.add('puff'); setTimeout(() => el.classList.remove('puff'), 1500); flick();
    if (navigator.vibrate) navigator.vibrate(18);
  }
  // Its paw comes down on top of your finger. That's the rule.
  function paw(e) {
    if (el.dataset.pose === 'belly') return trap();
    tell('paw', 'happy');
    if (M.calm.matches) return;
    const r = el.getBoundingClientRect(), d = document.createElement('div'), high = Math.max(46, r.bottom - e.clientY + 24);
    d.className = 'pat'; d.style.left = e.clientX - r.left - 22 + 'px'; d.style.height = high + 'px';
    d.innerHTML = '<svg viewBox="0 0 44 170" fill="none" stroke="#5B4034" stroke-width="2.200" stroke-linecap="round"><path d="M9 170V24Q9 4 22 4Q35 4 35 24V170" fill="#FFF0D9"/><path d="M17 8v9M27 8v9"/></svg>';
    el.append(d);
    const s = d.firstChild, a = M.move(s, [{ transform: 'translateY(100%)' }, { transform: 'translateY(-4px)', offset: .22 }, { transform: 'translateY(4px)', offset: .3 }, { transform: 'none', offset: .36 }, { transform: 'none', offset: .8 }, { transform: 'translateY(100%)' }], 1500, 'ease-out');
    if (a) a.onfinish = () => d.remove(); else d.remove();
    if (navigator.vibrate) setTimeout(() => navigator.vibrate(12), 330);
  }
  // On its back, the paws are a trap.
  function trap() {
    tell('trap', 'hunt', 1700); moved = Date.now();
    M.move($('.paws'), Array.from({ length: 9 }, (_, i) => ({ transform: i === 0 || i === 8 ? 'none' : `translate(${i % 2 ? -9 : 5}px, ${i % 2 ? 7 : -3}px) rotate(${i % 2 ? -5 : 4}deg)` })), 1000, 'ease-in-out');
    if (navigator.vibrate) navigator.vibrate([10, 60, 10, 60, 10, 60, 10]);
  }
  function arch(e) { M.move($(`#sceneBack :is(.body, .jiggle, .wiggle, .plank, .gallop), [data-p="${el.dataset.pose}"] .body`), [{ transform: 'none' }, { transform: 'scaleY(1.13)' }, { transform: 'none' }], 620, 'ease-in-out'); if (el.dataset.pose === 'belly') trap(); else poke(e, 'back'); }
  function friend() { feel('shock', 2000); say(talk('friend'), 2200); M.move($('.friend'), [{ transform: 'none' }, { transform: 'translateY(-7px)' }, { transform: 'none' }], 380); hearts(2); }
  // Whatever is lying around gets knocked off the edge, by accident of course.
  function prop(e) {
    const p = el.dataset.pose, g = e.target.closest('.prop, .roll, .dot, .think, .moon');
    if (p === 'ball') { tell('fetch', 'hunt'); M.move(g, [{ transform: 'none' }, { transform: 'translateX(-190px)' }], 480, 'ease-in', { fill: 'forwards' }); return away('chase', 480, 7500); }
    if (p === 'box') { say(talk('hide')); el.querySelectorAll('.pop').forEach((x) => M.move(x, [{ transform: 'none' }, { transform: 'translateY(62px)', offset: .1 }, { transform: 'translateY(62px)', offset: .82 }, { transform: 'translateY(-9px)', offset: .92 }, { transform: 'none' }], 2300, 'ease-out')); return; }
    if (g.matches('.dot')) { tell('missed2', 'shock', 1500); M.move($('.wiggle'), [{ transform: 'none' }, { transform: 'translateX(-16px) rotate(-3deg)' }, { transform: 'none' }], 420); M.move(g, [{ transform: 'none' }, { transform: 'translate(60px, -30px)' }, { transform: 'translate(-20px, -44px)' }, { transform: 'none' }], 1400, 'steps(4)'); return; }
    if (g.matches('.moon')) { say(talk('moon'), 2200); return void M.move(g, [{ transform: 'none' }, { transform: 'scale(1.06)' }, { transform: 'none' }], 700); }
    tell('prop', 'peek');
    M.move(g, [{ transform: 'none' }, { transform: 'rotate(14deg)', offset: .06 }, { transform: 'rotate(24deg)', offset: .1 }, { transform: 'translate(14px, 95px) rotate(75deg)', offset: .22 }, { transform: 'translate(14px, 95px) rotate(75deg)', offset: .8 }, { transform: 'translateY(60px)', offset: .801 }, { transform: 'translateY(-5px)', offset: .92 }, { transform: 'none' }], 4200, 'ease-in');
    if (navigator.vibrate) setTimeout(() => navigator.vibrate(25), 850);
  }
  // Goes off to do something, then comes back to what it was doing.
  function away(p, wait, ms) { clearTimeout(up2); before = el.dataset.pose; moved = Date.now(); setTimeout(() => pose(p), wait); up2 = setTimeout(() => { moved = Date.now() - 40000; const b = before; before = ''; pose(b); }, wait + ms); }

  function poke() {
    // The first tap gets something useful. After that it's just chat.
    const facts = wants(), text = facts.length && pokes === 1 ? facts[(poke.n = (poke.n || 0) + 1, poke.n - 1) % facts.length] : doing() && Math.random() < .6 ? T.draw(T.LINES.scene[doing()]) : T.small(new Date(), dayOff());
    feel('up', readable(text) + 200); hop(6); say(text, readable(text));
  }

  /* ---------- holding and pulling ---------- */
  let held = 0, asleep = false, pulled = 0;
  // Keep a finger on it and it falls asleep under your hand.
  function doze() { asleep = true; feel('sleep', 6e5); el.dataset.face = 'sleep'; say(talk('held'), 2200); held = setInterval(() => { if (navigator.vibrate) navigator.vibrate([30, 90, 30]); if (Math.random() < .5) hearts(1); }, 1100); }
  function wake() { clearInterval(held); clearTimeout(held); if (!asleep) return false; asleep = false; tell('woken', 'half'); return true; }
  // Cats are mostly liquid.
  function pull(dy) {
    const k = Math.max(-1, Math.min(1, dy / 150)), s = $('svg'), was = pulled; pulled = k;
    s.style.transform = k > 0 ? `scale(${1 - k * .16}, ${1 + k * .85})` : `scale(${1 - k * .1}, ${1 + k * .45})`;
    if (el.dataset.face !== 'shock') feel('shock', 6e5);
    if (Math.abs(k) > .55 && Math.abs(was) <= .55) say(talk(k > 0 ? 'long' : 'flat'), 1500);
  }
  function letGo() {
    if (!pulled) return false;
    const s = $('svg'), from = s.style.transform, d = pulled; pulled = 0; s.style.transform = '';
    M.move(s, [{ transform: from }, { transform: `scale(${1 + d * .07}, ${1 - d * .2})`, offset: .3 }, { transform: `scale(${1 - d * .03}, ${1 + d * .09})`, offset: .55 }, { transform: `scale(1.01, ${1 - d * .03})`, offset: .78 }, { transform: 'none' }], 760, 'ease-out');
    feel('squish', 1300); if (navigator.vibrate) navigator.vibrate(20);
    return true;
  }

  let strokes = 0, lastRub = 0;
  function purr() {
    const t = Date.now(); strokes = t - lastRub < 8000 ? strokes + 1 : 1; lastRub = t;
    const down = el.dataset.pose === 'belly';
    feel('blush', down ? 5000 : 2600); say(talk(down ? 'belly' : 'stroke'), 1700); hearts(down ? 3 : 2);
    if (down || strokes > 2 || (strokes === 2 && Math.random() < .6)) rollOver();
    if (navigator.vibrate) navigator.vibrate([12, 40, 12, 40, 12]);
  }

  function init(box, o) {
    el = box; home = document.createComment('head'); box.querySelector('.hop').after(home); bubble = box.querySelector('#say'); wants = o.lines; calmCat = o.quiet; dayOff = o.dayOff;
    settle(true); setInterval(() => settle(false), 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) settle(Date.now() - since > 60000 ? 'new' : false); });
    setTimeout(greet, 1500); setTimeout(visitor, 16000); setTimeout(sleepTalk, 45000);
    // A tap is a poke. Rubbing back and forth is a stroke.
    let x = null, y = 0, y0 = 0, rubbed = 0, stroked = false;
    const down = (px, py) => { x = px; y = y0 = py; rubbed = 0; stroked = false; clearTimeout(held); held = setTimeout(doze, 650); };
    const rub = (px, py) => {
      if (x === null) return false;
      const dx = Math.abs(px - x), sideways = dx >= Math.abs(py - y);
      if (asleep) return true;
      if (dx > 3 || Math.abs(py - y0) > 6) clearTimeout(held);
      if (pulled || (!rubbed && Math.abs(y0 - py) > 14)) { stroked = true; pull(y0 - py); return true; }
      rubbed += dx; x = px; y = py;
      if (rubbed > 70) { rubbed = 0; stroked = true; purr(); }
      return sideways || stroked;
    };
    const up = () => { if (x === null) return; x = null; if (wake() || letGo()) stroked = true; };
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('touchstart', (e) => e.target !== $('svg') && down(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    // Sideways rubbing belongs to the cat, not to the page behind it.
    el.addEventListener('touchmove', (e) => { if (rub(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
    el.addEventListener('mousedown', (e) => down(e.clientX, e.clientY));
    document.addEventListener('mousemove', (e) => { if (e.buttons) rub(e.clientX, e.clientY); });
    document.addEventListener('mouseup', up);
    el.addEventListener('click', (e) => { if (!stroked) tapped(e); stroked = false; });
    // While awake, its eyes follow your finger.
    document.addEventListener('pointerdown', (e) => {
      if (el.dataset.face !== 'up' || M.calm.matches) return;
      const r = $('.catface').getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
      look(dx / d, dy / d);
    }, { passive: true });
  }
  const wear = (item) => { if (item) el.dataset.wear = item; else delete el.dataset.wear; };

  // With "Quiet cat" on, it still reacts to a poke but leaves people alone otherwise.
  const unless = (f) => (...a) => { if (!calmCat()) f(...a); };
  window.Cat = {
    init, wear, settle, pet: purr, show: (p) => { moved = Date.now() + 6e5; clearTimeout(up2); before = ''; pose(p); },
    attended: unless(() => { feel('happy', 900); flick(); if (Math.random() < .3) say(talk('attended'), 1400); }),
    missed: unless(() => { feel('peek', 1300); if (Math.random() < .4) say(talk('missed'), 1700); }),
    done: unless((text) => { feel('happy', 2400); hop(5); hearts(4); M.trail(el); say(text, 2600); }),
    dayOff: unless(() => { feel('peek', 2000); say(talk('allMissed'), 2200); }),
    worried: unless((text) => { feel('shock', 2400); hop(8); say(text, 2800); }),
    relieved: unless((text) => { feel('happy', 2200); hearts(3); say(text, 2600); }),
    planning: unless(() => { feel('up', 1800); say(talk('planning'), 2000); }),
    planOver: unless(() => { feel('up', 1400); say(talk('planOver'), 1600); }),
    holiday: unless(() => { feel('happy', 1800); say(talk('holiday'), 1900); }),
    whee: unless(() => { if (el.dataset.face !== 'shock') { feel('shock', 1000); say(talk('whee'), 1000); } })
  };
})();
