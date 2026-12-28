/* The cat. It sleeps on the tab bar and reacts to people and to their attendance.
   Faces: sleep, up, happy, peek (one eye open), shock. It only speaks when poked or when something matters. */
(function () {
  'use strict';
  const M = window.Motion;
  let el, bubble, nap, quiet, wants = () => [], pokes = 0, lastPoke = 0;

  function feel(face, ms) {
    el.dataset.face = face;
    clearTimeout(nap);
    if (face !== 'sleep') nap = setTimeout(() => { el.dataset.face = 'sleep'; }, ms || 1600);
  }
  function say(text, ms) {
    bubble.textContent = text;
    if (!bubble.classList.contains('on')) M.move(bubble, [{ opacity: 0, transform: 'translateY(6px) scale(.85)' }, { opacity: 1, transform: 'none' }], 240, 'cubic-bezier(.3, 1.4, .5, 1)');
    bubble.classList.add('on');
    clearTimeout(quiet); quiet = setTimeout(() => bubble.classList.remove('on'), ms || 1900);
  }
  function hop(px) {
    M.move(el.querySelector('.catface'), [{ transform: 'none' }, { transform: `translateY(${-px}px) rotate(-3deg)` }, { transform: 'none' }], 460, 'cubic-bezier(.3, 1.3, .5, 1)');
  }
  function flick() { M.move(el.querySelector('.tail'), [{ transform: 'none' }, { transform: 'rotate(13deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'none' }], 620); }
  function hearts(n) {
    if (M.calm.matches) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.className = 'heart'; s.textContent = '\u2665'; s.style.left = 14 + Math.random() * 22 + '%';
      el.append(s);
      const a = M.move(s, [{ opacity: 0, transform: 'translateY(0) scale(.5)' }, { opacity: 1, transform: 'translateY(-16px) scale(1)', offset: 0.3 }, { opacity: 0, transform: `translate(${Math.random() * 26 - 13}px, -52px) scale(.9)` }], 1100, 'ease-out', { delay: i * 130, fill: 'both' });
      if (a) a.onfinish = () => s.remove(); else s.remove();
    }
  }

  function poke() {
    const t = Date.now();
    pokes = t - lastPoke < 2500 ? pokes + 1 : 1; lastPoke = t;
    if (pokes >= 6) { feel('sleep'); say('hmph.'); flick(); return; }
    const lines = wants();
    poke.n = (poke.n || 0) + 1;
    feel('up', 2600); hop(6); say(lines[(poke.n - 1) % lines.length], 2400);
  }
  function purr() { feel('happy', 1900); say('purrr', 1700); hearts(2); if (navigator.vibrate) navigator.vibrate([12, 40, 12, 40, 12]); }

  function init(box, lines) {
    el = box; bubble = box.querySelector('#say'); wants = lines;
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
      const r = el.querySelector('.catface').getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
      el.querySelector('.look').style.transform = `translate(${(dx / d * 4).toFixed(1)}px, ${(dy / d * 3).toFixed(1)}px)`;
    }, { passive: true });
  }
  const wear = (item) => { if (item) el.dataset.wear = item; else delete el.dataset.wear; };

  window.Cat = {
    init, wear, say,
    attended() { feel('happy', 900); flick(); },
    missed() { feel('peek', 1300); },
    done() { feel('happy', 2200); hop(5); hearts(4); say('all done!'); },
    worried(text) { feel('shock', 2400); hop(8); say(text, 2600); },
    relieved(text) { feel('happy', 2200); hearts(3); say(text, 2400); }
  };
})();
