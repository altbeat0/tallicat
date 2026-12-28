/* The cat. It sleeps on the tab bar and reacts to people and to their attendance.
   Faces: sleep, up, happy, peek (one eye open), shock.
   Positions change with the time of day: stretch, loaf, lie, belly, curl. */
(function () {
  'use strict';
  const M = window.Motion;
  let el, bubble, nap, hush, wants = () => [], pokes = 0, lastPoke = 0, calmCat = () => false, dayOff = () => false, moved = 0, sulk = 0;
  const $ = (q) => el.querySelector(q), tail = () => $(`[data-p="${el.dataset.pose}"] .tail`);

  function feel(face, ms) {
    el.dataset.face = face;
    clearTimeout(nap);
    if (face !== 'sleep') nap = setTimeout(() => { el.dataset.face = 'sleep'; }, ms || 1600);
  }
  function say(text, ms) {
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

  /* ---------- where it sleeps ---------- */
  function poseFor(d) {
    const h = d.getHours();
    if (h < 5 || h >= 22) return 'curl';
    if (h < 8) return 'stretch';
    if (dayOff()) return 'belly';
    return h < 12 ? 'loaf' : h < 16 ? 'lie' : h < 20 ? 'belly' : 'loaf';
  }
  function pose(p) {
    if (el.dataset.pose === p) return;
    const down = M.move($('svg'), [{ transform: 'none' }, { transform: 'translateY(38%) scaleY(.7)' }], 150, 'ease-in');
    if (!down) { el.dataset.pose = p; return; }
    down.finished.then(() => {
      el.dataset.pose = p;
      M.move($('svg'), [{ transform: 'translateY(38%) scaleY(.7)' }, { transform: 'none' }], 380, 'cubic-bezier(.3, 1.5, .5, 1)');
    });
  }
  function settle(first) {
    const d = new Date(), p = poseFor(d);
    el.classList.toggle('night', d.getHours() < 5 || d.getHours() >= 22);
    if (Date.now() - moved < 300000) return;   // it was disturbed and picked its own spot
    if (first) el.dataset.pose = p; else pose(p);
  }
  function rollOver() {
    const all = ['lie', 'loaf', 'belly', 'curl'], next = all[(all.indexOf(el.dataset.pose) + 1) % all.length];
    moved = Date.now(); pose(next);
  }

  /* ---------- things it does by itself ---------- */
  const busy = () => document.hidden || document.querySelector('dialog[open]') || el.dataset.face !== 'sleep' || calmCat();
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function sleepTalk() {
    if (!busy()) { say(pick(['mmm... fish', 'zzz... present, sir...', 'five more minutes...', '...proxy...', '*snore*', 'no... not a Saturday lecture...']), 2300); if (Math.random() < .5) flick(); }
    setTimeout(sleepTalk, 55000 + Math.random() * 50000);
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
      feel('up', 8200);
      const watch = setInterval(() => { const p = a.effect.getComputedTiming().progress; if (p === null) return clearInterval(watch); look((left ? p : 1 - p) * 2 - 1, -0.5); }, 200);
      a.onfinish = () => { v.remove(); clearInterval(watch); look(0, 0); };
    }
    setTimeout(visitor, 100000 + Math.random() * 90000);
  }
  function look(x, y) { const flip = el.dataset.pose === 'belly' ? -1 : 1; $('.look').style.transform = `translate(${(x * 4 * flip).toFixed(1)}px, ${(y * 3 * flip).toFixed(1)}px)`; }
  function greet() {
    if (busy()) return;
    const h = new Date().getHours();
    feel('up', 2600); hop(5); say(h < 5 ? 'still awake?' : h < 12 ? 'morning!' : h < 17 ? 'oh, hello' : h < 22 ? 'evening!' : 'go to sleep', 2400);
  }

  function poke() {
    const t = Date.now();
    if (t < sulk) return;
    pokes = t - lastPoke < 2500 ? pokes + 1 : 1; lastPoke = t;
    if (pokes >= 6) { pokes = 0; sulk = t + 2500; feel('sleep'); say('hmph.'); rollOver(); return; }
    const lines = wants();
    poke.n = (poke.n || 0) + 1;
    feel('up', 2600); hop(6); say(lines[(poke.n - 1) % lines.length], 2400);
  }
  function purr() { feel('happy', 1900); say('purrr', 1700); hearts(2); if (navigator.vibrate) navigator.vibrate([12, 40, 12, 40, 12]); }

  function init(box, o) {
    el = box; bubble = box.querySelector('#say'); wants = o.lines; calmCat = o.quiet; dayOff = o.dayOff;
    settle(true); setInterval(settle, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) settle(); });
    setTimeout(greet, 1500); setTimeout(visitor, 16000); setTimeout(sleepTalk, 45000);
    // A tap is a poke. Rubbing back and forth is a stroke.
    let x = null, y = 0, rubbed = 0, stroked = false;
    const down = (px, py) => { x = px; y = py; rubbed = 0; stroked = false; };
    const rub = (px, py) => {
      if (x === null) return false;
      const dx = Math.abs(px - x), sideways = dx >= Math.abs(py - y);
      rubbed += dx; x = px; y = py;
      if (rubbed > 70) { rubbed = 0; stroked = true; purr(); }
      return sideways || stroked;
    };
    const up = () => { x = null; };
    el.addEventListener('touchstart', (e) => down(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    // Sideways rubbing belongs to the cat, not to the page behind it.
    el.addEventListener('touchmove', (e) => { if (rub(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
    el.addEventListener('mousedown', (e) => down(e.clientX, e.clientY));
    el.addEventListener('mousemove', (e) => { if (e.buttons) rub(e.clientX, e.clientY); });
    el.addEventListener('mouseup', up); el.addEventListener('mouseleave', up);
    el.addEventListener('click', () => { if (!stroked) poke(); stroked = false; });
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
    init, wear, settle,
    attended: unless(() => { feel('happy', 900); flick(); }),
    missed: unless(() => { feel('peek', 1300); if (Math.random() < .3) say(pick(['I saw that', 'nap instead?', 'bold.']), 1500); }),
    done: unless((text) => { feel('happy', 2400); hop(5); hearts(4); M.trail(el); say(text, 2400); }),
    worried: unless((text) => { feel('shock', 2400); hop(8); say(text, 2600); }),
    relieved: unless((text) => { feel('happy', 2200); hearts(3); say(text, 2400); }),
    planning: unless(() => { feel('up', 1800); say(pick(['let me get my glasses', 'ooh, scheming', 'planning time']), 1900); }),
    holiday: unless(() => { feel('happy', 1800); say(pick(['holiday!', 'finally', 'nap day']), 1800); }),
    whee: unless(() => { if (el.dataset.face !== 'shock') { feel('shock', 1000); say('wheee', 1000); } })
  };
})();
