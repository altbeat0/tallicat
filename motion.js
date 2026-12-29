/* TalliCat movement. Three rules:
   1. Touch answers at once, and things follow the finger.
   2. Movement is short (about 0.2 to 0.4 seconds) and shows where something came from or what changed.
   3. With "Reduce Motion" on, nothing slides, bounces or pops. */
(function () {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const GLIDE = 'cubic-bezier(.22, 1, .36, 1)', SPRING = 'cubic-bezier(.34, 1.45, .5, 1)';
  const move = (el, frames, ms, easing, more) => (el && el.animate && !calm.matches ? el.animate(frames, { duration: ms, easing: easing || GLIDE, ...more }) : null);

  // New content arrives from the side it was reached from.
  function enter(el, x, y) { move(el, [{ opacity: 0, transform: `translate(${x}px, ${y}px)` }, { opacity: 1, transform: 'none' }], 300); }

  // A small pop on what was just marked. Several at once ripple down the list.
  function pop(els) {
    els.forEach((el, i) => move(el, [{ transform: 'scale(.78)' }, { transform: 'none' }], 340, SPRING, { delay: Math.min(i * 28, 220), fill: 'backwards' }));
    if (els.length && navigator.vibrate && !calm.matches) navigator.vibrate(8);
  }

  // Rings sweep from the old percentage to the new one, so the effect of a tap is easy to see.
  const last = new Map();
  function rings(root) {
    root.querySelectorAll('circle[data-ring]').forEach((c) => {
      const k = c.dataset.ring, to = c.getAttribute('stroke-dasharray'), from = last.has(k) ? last.get(k) : '0 ' + to.split(' ')[1];
      last.set(k, to);
      if (from !== to) move(c, [{ strokeDasharray: from }, { strokeDasharray: to }], 550);
    });
  }

  // Numbers roll to their new value along with the ring.
  const seen = new Map();
  function numbers(root) {
    root.querySelectorAll('[data-n]').forEach((el) => {
      const k = el.dataset.k, to = +el.dataset.n, from = seen.has(k) ? seen.get(k) : to;
      seen.set(k, to);
      if (from === to || calm.matches) return;
      const t0 = performance.now();
      const step = (t) => { const p = Math.min(1, (t - t0) / 450); el.textContent = Math.round(from + (to - from) * (1 - (1 - p) ** 3)) + '%'; if (p < 1 && el.isConnected) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  function shake(el) { move(el, [0, -7, 7, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 360, 'ease-out'); }
  // Paw prints walk across the bottom when a day is finished.
  function trail(box) {
    if (calm.matches) return;
    for (let i = 0; i < 8; i++) {
      const p = document.createElement('i');
      p.className = 'print'; p.style.left = 4 + i * 12 + '%'; p.style.bottom = `calc(100% + ${i % 2 ? 4 : 18}px)`;
      p.innerHTML = '<svg viewBox="0 0 24 24" fill="#C79A6B"><ellipse cx="6" cy="9" rx="2.600" ry="3.600"></ellipse><ellipse cx="12" cy="6.500" rx="2.600" ry="3.600"></ellipse><ellipse cx="18" cy="9" rx="2.600" ry="3.600"></ellipse><path d="M12 12c4 0 7 4 6 7s-4 1.500-6 1.500s-5 1.500-6-1.500s2-7 6-7z"></path></svg>';
      box.append(p);
      const a = move(p, [{ opacity: 0, transform: 'rotate(80deg) scale(.5)' }, { opacity: .85, transform: 'rotate(80deg) scale(1)', offset: .2 }, { opacity: .85, transform: 'rotate(80deg)', offset: .6 }, { opacity: 0, transform: 'rotate(80deg)' }], 1300, 'ease-out', { delay: i * 110, fill: 'both' });
      a.onfinish = () => p.remove();
    }
  }

  function hide(dialog) {
    if (!dialog.open || dialog.dataset.leaving) return;
    const from = dialog.style.transform || 'none';
    const a = move(dialog, [{ transform: from }, { transform: 'translateY(100%)' }], 200, 'cubic-bezier(.4, 0, 1, 1)', { fill: 'forwards' });
    const end = () => { delete dialog.dataset.leaving; dialog.classList.remove('leaving'); dialog.style.transform = ''; if (dialog.open) dialog.close(); if (a) a.cancel(); };
    if (!a) return end();
    dialog.dataset.leaving = '1'; dialog.classList.add('leaving');
    a.onfinish = end;
  }

  // Pull a sheet down to close it.
  function pullToClose(dialog) {
    let y0 = null, dy = 0, t0 = 0;
    dialog.addEventListener('touchstart', (e) => { y0 = dialog.scrollTop <= 0 && !dialog.dataset.leaving ? e.touches[0].clientY : null; dy = 0; t0 = e.timeStamp; }, { passive: true });
    dialog.addEventListener('touchmove', (e) => {
      if (y0 === null) return;
      dy = e.touches[0].clientY - y0;
      if (dy > 0 && dialog.scrollTop <= 0) { if (e.cancelable) e.preventDefault(); dialog.style.transform = `translateY(${dy}px)`; } else dialog.style.transform = '';
    }, { passive: false });
    const up = (e) => {
      if (y0 === null) return;
      y0 = null;
      if (dy > 110 || (dy > 30 && dy / Math.max(1, e.timeStamp - t0) > 0.5)) return hide(dialog);
      if (dy > 0) { const from = dialog.style.transform; dialog.style.transform = ''; move(dialog, [{ transform: from }, { transform: 'none' }], 320, SPRING); }
    };
    dialog.addEventListener('touchend', up); dialog.addEventListener('touchcancel', up);
  }

  // iPhones stretch at the ends by themselves. This gives other phones the same feel.
  function bounce(scroller, page, ios, far) {
    if (ios) { scroller.addEventListener('scroll', () => { if (scroller.scrollTop < -80) far(); }, { passive: true }); return; }
    let y = 0, off = 0, on = false;
    const max = () => scroller.scrollHeight - scroller.clientHeight;
    scroller.addEventListener('touchstart', (e) => { y = e.touches[0].clientY; on = e.touches.length === 1; off = 0; }, { passive: true });
    scroller.addEventListener('touchmove', (e) => {
      if (!on || calm.matches || scroller.dataset.sliding) return;
      const now = e.touches[0].clientY, d = now - y;
      if ((scroller.scrollTop <= 0 && d > 0) || (scroller.scrollTop >= max() - 1 && d < 0)) {
        const h = scroller.clientHeight, pull = Math.abs(d);
        off = Math.sign(d) * (1 - 1 / ((pull * 0.5) / h + 1)) * h;   // the further you pull, the more it resists
        page.style.transform = `translateY(${off.toFixed(1)}px)`;
        if (off > 80) far();
      } else { y = now; if (off) { off = 0; page.style.transform = ''; } }
    }, { passive: true });
    const up = () => {
      on = false;
      if (!off) return;
      const from = page.style.transform; page.style.transform = ''; off = 0;
      move(page, [{ transform: from }, { transform: 'none' }], 420);
    };
    scroller.addEventListener('touchend', up); scroller.addEventListener('touchcancel', up);
  }

  // Swipe sideways. The arrow buttons do the same thing, so nobody has to find this out.
  function swipe(el, on, go) {
    let x = 0, y = 0, t = 0;
    el.addEventListener('touchstart', (e) => { t = e.touches.length === 1 && on(e.target) && e.touches[0].clientX > 24 && e.touches[0].clientX < innerWidth - 24 ? e.timeStamp : 0; x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    // Once it's clearly sideways it's ours. Left to the browser, the next tap can go missing.
    el.addEventListener('touchmove', (e) => { const a = Math.abs(e.touches[0].clientX - x); if (t && a > 9 && a > 1.3 * Math.abs(e.touches[0].clientY - y) && e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      if (t && e.timeStamp - t < 600 && Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* Swipe between tabs. Both screens move with the finger, and letting go early puts them back.
     o.at = which tab is showing, o.look(i) = what tab i would show, o.go(i) = really go there, o.on = whether a swipe may start here. */
  function pager(screen, page, tabs, o) {
    let x = 0, y = 0, dx = 0, mode = '', side = 0, ghost = null, busy = false, trail = [];
    const w = () => screen.clientWidth, there = (i) => i >= 0 && i < o.count;
    const place = (d) => {
      page.style.transform = `translateX(${d.toFixed(1)}px)`;
      if (ghost) ghost.style.transform = `translateX(${(d + side * w()).toFixed(1)}px)`;
      tabs.style.setProperty('--at', Math.max(0, Math.min(o.count - 1, Math.min(o.at(), o.count - 1) - (ghost ? d / w() : 0))).toFixed(3));
    };
    const drop = () => { if (ghost) ghost.remove(); ghost = null; side = 0; };
    const next = (s) => {
      drop(); side = s;
      if (calm.matches || !there(o.at() + s)) return;
      const see = o.look(o.at() + s);
      ghost = page.cloneNode(false); ghost.inert = true; ghost.setAttribute('aria-hidden', 'true');
      ghost.className = see.cls; ghost.innerHTML = see.html;
      ghost.style.cssText = `position:absolute;left:0;right:0;top:${screen.scrollTop}px;transform:translateX(${s * w()}px)`;
      screen.append(ghost); rings(ghost); numbers(ghost);
    };
    const end = () => { drop(); page.style.transform = ''; tabs.classList.remove('drag'); delete screen.dataset.sliding; mode = ''; busy = false; };
    screen.addEventListener('touchstart', (e) => {
      mode = ''; if (busy || e.touches.length !== 1) return;
      const t = e.touches[0]; x = t.clientX; y = t.clientY; dx = 0;
      // The very edges belong to the phone's own back gesture. If it doesn't have one, nothing happens there.
      if (x <= 24 || x >= innerWidth - 24) mode = 'edge'; else if (o.on(e.target)) { mode = '?'; trail = [[e.timeStamp, x]]; }
    }, { passive: true });
    screen.addEventListener('touchmove', (e) => {
      if (!mode || mode === 'y' || busy) return;
      const t = e.touches[0]; dx = t.clientX - x;
      if (mode === 'edge') { if (Math.abs(dx) > 1.3 * Math.abs(t.clientY - y) && e.cancelable) e.preventDefault(); return; }
      if (mode === '?') {
        const a = Math.abs(dx), b = Math.abs(t.clientY - y);
        if (a < 9 && b < 9) return;
        if (a < 1.3 * b || !e.cancelable) { mode = 'y'; return; }
        mode = 'x'; screen.dataset.sliding = '1'; tabs.classList.add('drag'); x += Math.sign(dx) * 9; dx = t.clientX - x;
      }
      if (e.cancelable) e.preventDefault();
      trail.push([e.timeStamp, t.clientX]); if (trail.length > 6) trail.shift();
      const s = dx < 0 ? 1 : -1; if (s !== side) next(s);
      if (!calm.matches) place(there(o.at() + s) ? dx : dx * .22);
    }, { passive: false });
    const up = (e) => {
      if (mode !== 'x') { mode = ''; return; }
      busy = true;
      const [t0, x0] = trail[0], [t1, x1] = trail[trail.length - 1], v = e.timeStamp - t1 > 90 ? 0 : (x1 - x0) / Math.max(1, t1 - t0);
      const to = o.at() + side, yes = e.type === 'touchend' && there(to) && (Math.abs(dx) > w() * .38 || (Math.abs(v) > .35 && Math.sign(v) === -side && Math.abs(dx) > 24));
      const done = () => { if (yes) o.go(to); else o.stay(); end(); };
      if (calm.matches) return done();
      const from = page.style.transform, rest = yes ? -side * w() : 0, ms = Math.max(140, Math.min(300, Math.abs(rest - dx) / Math.max(1.1, Math.abs(v)))), g = ghost && ghost.style.transform;
      tabs.classList.remove('drag'); tabs.style.setProperty('--at', Math.max(0, Math.min(o.count - 1, yes ? to : Math.min(o.at(), o.count - 1))));
      if (ghost) move(ghost, [{ transform: g }, { transform: `translateX(${rest + side * w()}px)` }], ms, 'cubic-bezier(.2, .8, .3, 1)', { fill: 'forwards' });
      const a = move(page, [{ transform: from }, { transform: `translateX(${rest}px)` }], ms, 'cubic-bezier(.2, .8, .3, 1)', { fill: 'forwards' });
      if (yes && navigator.vibrate) navigator.vibrate(6);
      const finish = () => { done(); if (a) a.cancel(); };
      if (a) { a.onfinish = finish; } else finish();
    };
    screen.addEventListener('touchend', up); screen.addEventListener('touchcancel', up);
  }

  window.Motion = { pager, enter, pop, rings, numbers, shake, trail, hide, pullToClose, bounce, swipe, move, calm };
})();
