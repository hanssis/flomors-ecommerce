/* ==========================================================
   FLOMORS — Product gallery + zoom viewer (no dependencies).
   Gallery: draggable wrap-around slider, peeking next slide,
            collapsible thumbnail dock, hover arrows.
   Viewer:  fullscreen, open/close morph from the slide,
            click / double-tap / pinch / ctrl+wheel to zoom,
            drag to pan, swipe to change, drag down to close.
   Usage:   const g = FlmGallery.mount(el, items)
            items: [{ html, thumb, src?, w?, h? }]
            g.destroy()
   Shopify: render slides in snippets/product-gallery.liquid,
            pass media JSON (src, width, height) to mount().
   ========================================================== */
window.FlmGallery = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mq = matchMedia('(max-width: 900px)');
  const expo = k => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
  const EASE = 'cubic-bezier(.4,0,.22,1)';
  const DUR = reduce ? 0 : 333;
  const I = {
    prev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 3 5 8l5 5"/></svg>',
    next: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m6 3 5 5-5 5"/></svg>',
    close: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>'
  };

  /* ======================= GALLERY ======================= */
  function mount(root, items) {
    const realN = items.length;
    let list = items.slice();
    if (realN > 1) while (list.length < 4) list = list.concat(items); // wrap-around needs >= 4 slides
    const N = list.length;

    root.classList.add('pg');
    root.innerHTML = `
      <div class="pg-viewport" tabindex="0" aria-roledescription="carousel" aria-label="Product images. Use arrow keys to browse, Enter to zoom.">
        ${list.map((it, i) => `<div class="pg-slide" role="group" aria-label="Image ${i % realN + 1} of ${realN}">${it.html}</div>`).join('')}
      </div>
      ${realN > 1 ? `
      <button type="button" class="pg-arrow prev" aria-label="Previous image">${I.prev}</button>
      <button type="button" class="pg-arrow next" aria-label="Next image">${I.next}</button>
      <div class="pg-dock">
        <button type="button" class="pg-dock-btn" aria-label="Show all images" aria-expanded="false"><i></i></button>
        <div class="pg-dock-inner">${items.map((it, i) => `<button type="button" class="pg-thumb sel-mark" data-t="${i}" aria-label="Show image ${i + 1}">${it.thumb}</button>`).join('')}</div>
      </div>` : ''}`;

    const vp = root.querySelector('.pg-viewport');
    const slides = [...vp.children];
    const thumbs = [...root.querySelectorAll('.pg-thumb')];
    const dock = root.querySelector('.pg-dock');
    const inner = root.querySelector('.pg-dock-inner');
    const dockBtn = root.querySelector('.pg-dock-btn');
    let pos = 0, target = 0, slideW = 0, gap = 0, raf = 0, cur = -1, dockOpen = false, drag = null;
    const step = () => slideW + gap;

    function measure() {
      const w = vp.clientWidth, m = mq.matches;
      gap = m ? 0 : 4;
      slideW = m || N === 1 ? w - 2 * gap : Math.round(w * 0.6885);
      slides.forEach(s => { s.style.width = slideW + 'px'; });
      if (dock) dock.style.setProperty('--dock-full', Math.min(23 + realN * 60 + (realN - 1) * 3, w - 80) + 'px');
      render();
    }
    function render() {
      slides.forEach((s, i) => {
        let d = i - pos;
        if (N > 1) { d = ((d % N) + N) % N; if (d >= N / 2) d -= N; }
        s.style.transform = `translate3d(${gap + d * step()}px,0,0)`;
        s.classList.toggle('is-current', Math.abs(d) < 0.5);
      });
    }
    const realIdx = p => ((((Math.round(p) % N) + N) % N) % realN);
    function setActive() {
      const i = realIdx(target);
      if (i === cur) return;
      cur = i;
      thumbs.forEach((t, k) => { t.classList.toggle('on', k === i); t.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      scrollDock();
    }
    function scrollDock(smooth = true) {
      const t = thumbs[cur]; if (!t || !inner) return;
      const left = mq.matches || dockOpen ? t.offsetLeft - inner.clientWidth / 2 + t.offsetWidth / 2 : t.offsetLeft;
      inner.scrollTo({ left, behavior: smooth && !reduce ? 'smooth' : 'auto' });
    }
    function animateTo(t, instant) {
      target = t; setActive(); cancelAnimationFrame(raf);
      if (instant || reduce) { pos = t; render(); return; }
      const from = pos, t0 = performance.now(), dur = 700;
      const tick = now => {
        const k = (now - t0) / dur;
        pos = from + (t - from) * expo(k); render();
        if (k < 1) raf = requestAnimationFrame(tick); else { pos = t; render(); }
      };
      raf = requestAnimationFrame(tick);
    }
    function nearest(i) { // closest slide position whose real index is i
      let best = null;
      for (let s = 0; s < N; s++) {
        if (s % realN !== i) continue;
        let d = ((s - target) % N + N) % N; if (d > N / 2) d -= N;
        if (best === null || Math.abs(d) < Math.abs(best)) best = d;
      }
      return Math.round(target) + (best || 0);
    }
    const go = (i, instant) => animateTo(nearest(i), instant);
    function slideFor(i) { // visible slide element for real index i
      const p = nearest(i), k = ((p % N) + N) % N;
      return slides[k];
    }
    function slideAt(x) {
      for (let k = 0; k < N; k++) { const r = slides[k].getBoundingClientRect(); if (x >= r.left && x <= r.right) return k; }
      return null;
    }
    const api = { go, slideFor, get index() { return cur; } };
    function openAt(k) {
      const el = slides[k];
      if (el.getBoundingClientRect().left > vp.getBoundingClientRect().left + 20) animateTo(nearest(k % realN));
      Viewer.open(items, k % realN, el, api);
    }

    /* ---- pointer: drag vs click ---- */
    vp.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, p: pos, v: 0, lx: e.clientX, lt: e.timeStamp, id: e.pointerId, axis: null };
      cancelAnimationFrame(raf);
    });
    vp.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.axis) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
        if (drag.axis === 'x') { try { vp.setPointerCapture(e.pointerId); } catch (_) {} vp.classList.add('grabbing'); }
      }
      if (drag.axis !== 'x' || N === 1) return;
      pos = drag.p - dx / step(); render();
      const dt = e.timeStamp - drag.lt;
      if (dt > 0) { drag.v = 0.8 * ((e.clientX - drag.lx) / dt) + 0.2 * drag.v; drag.lx = e.clientX; drag.lt = e.timeStamp; }
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null; vp.classList.remove('grabbing');
      if (d.axis === 'x' && N > 1) {
        const fling = Math.abs(d.v) > 0.3 ? -Math.sign(d.v) * 0.5 : 0;
        animateTo(Math.round(pos + fling));
        return;
      }
      if (d.axis) { animateTo(Math.round(pos)); return; }
      if (e.type === 'pointerup') { const k = slideAt(e.clientX); if (k !== null) openAt(k); }
      else animateTo(Math.round(pos));
    };
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);
    vp.addEventListener('dragstart', e => e.preventDefault());
    vp.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); animateTo(Math.round(target) + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); animateTo(Math.round(target) - 1); }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAt(((Math.round(target) % N) + N) % N); }
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.classList.contains('prev')) animateTo(Math.round(target) - 1);
      else if (b.classList.contains('next')) animateTo(Math.round(target) + 1);
      else if (b === dockBtn) {
        dockOpen = !dockOpen; dock.classList.toggle('open', dockOpen); b.setAttribute('aria-expanded', dockOpen);
        setTimeout(() => scrollDock(), 260);
      } else if (b.dataset.t) go(+b.dataset.t);
    });

    const onResize = () => { measure(); scrollDock(false); };
    window.addEventListener('resize', onResize);
    measure(); cur = -1; setActive(); scrollDock(false);
    api.destroy = () => { window.removeEventListener('resize', onResize); cancelAnimationFrame(raf); };
    return api;
  }

  /* ======================= VIEWER ======================= */
  const Viewer = (() => {
    let el, stage, item, bg, count, items = [], i = 0, gal = null, lastFocus = null;
    let fit = { x: 0, y: 0, w: 0, h: 0 }, Z = 2.4, s = 1, tx = 0, ty = 0;
    let isOpen = false, busy = false, idleT = 0;
    const ptrs = new Map(); let g = null, lastTap = 0, tapT = 0;

    function build() {
      if (el) return;
      el = document.createElement('div');
      el.className = 'lb'; el.hidden = true;
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Image viewer');
      el.innerHTML = `<div class="lb-bg"></div><div class="lb-stage"><div class="lb-item"></div></div>
        <div class="lb-ui"><span class="lb-count" aria-live="polite"></span>
          <button type="button" class="lb-btn lb-close" aria-label="Close (Esc)">${I.close}</button>
          <button type="button" class="lb-btn lb-prev" aria-label="Previous (arrow left)">${I.prev}</button>
          <button type="button" class="lb-btn lb-next" aria-label="Next (arrow right)">${I.next}</button></div>`;
      document.body.appendChild(el);
      stage = el.querySelector('.lb-stage'); item = el.querySelector('.lb-item'); bg = el.querySelector('.lb-bg'); count = el.querySelector('.lb-count');
      el.querySelector('.lb-close').addEventListener('click', close);
      el.querySelector('.lb-prev').addEventListener('click', () => change(-1));
      el.querySelector('.lb-next').addEventListener('click', () => change(1));
      stage.addEventListener('pointerdown', down);
      stage.addEventListener('pointermove', move);
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      stage.addEventListener('wheel', wheel, { passive: false });
      stage.addEventListener('dragstart', e => e.preventDefault());
      el.addEventListener('mousemove', wake);
      document.addEventListener('keydown', e => {
        if (!isOpen) return;
        if (e.key === 'Escape') { e.stopPropagation(); close(); }
        if (e.key === 'ArrowRight') change(1);
        if (e.key === 'ArrowLeft') change(-1);
        if (e.key === 'Tab') { // keep focus inside
          const f = [...el.querySelectorAll('button')].filter(b => b.offsetParent);
          if (!f.length) return;
          const a = f.indexOf(document.activeElement);
          if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
      }, true);
      window.addEventListener('resize', () => { if (isOpen) { layout(); s = 1; tx = ty = 0; apply(false); } });
    }

    /* ---- geometry ---- */
    function layout() {
      const it = items[i], ar = (it.w || 1440) / (it.h || 1920);
      const vw = innerWidth, vh = innerHeight, m = mq.matches;
      const padY = m ? 0 : 44, padX = m ? 0 : 72;
      let w = Math.min(vw - 2 * padX, (vh - 2 * padY) * ar), h = w / ar;
      fit = { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
      Object.assign(item.style, { left: fit.x + 'px', top: fit.y + 'px', width: w + 'px', height: h + 'px' });
      Z = Math.min(4, Math.max(2, (it.w || 1440) / w));
    }
    function bounds(sc) {
      const vw = innerWidth, vh = innerHeight, w = fit.w * sc, h = fit.h * sc;
      const bx = w <= vw ? [(vw - w) / 2 - fit.x, (vw - w) / 2 - fit.x] : [vw - w - fit.x, -fit.x];
      const by = h <= vh ? [(vh - h) / 2 - fit.y, (vh - h) / 2 - fit.y] : [vh - h - fit.y, -fit.y];
      return { bx, by };
    }
    const clampT = (sc, x, y) => { const { bx, by } = bounds(sc); return [Math.min(bx[1], Math.max(bx[0], x)), Math.min(by[1], Math.max(by[0], y))]; };
    function apply(anim, extra = '') {
      item.style.transition = anim && DUR ? `transform ${DUR}ms ${EASE}${extra}` : 'none';
      item.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${s})`;
      el.classList.toggle('zoomed', s > 1.01);
    }
    function zoomAt(ns, px, py, anim) {
      const lx = (px - fit.x - tx) / s, ly = (py - fit.y - ty) / s;
      s = ns;
      [tx, ty] = clampT(s, px - fit.x - lx * s, py - fit.y - ly * s);
      apply(anim);
    }
    function toggleZoom(px, py) {
      if (s > 1.01) { s = 1; tx = ty = 0; apply(true); }
      else zoomAt(Z, px, py, true);
    }

    /* ---- content ---- */
    function setItem(k) {
      i = (k + items.length) % items.length;
      const it = items[i];
      item.innerHTML = it.src ? `<img src="${it.src}" alt="">` : it.html;
      count.textContent = `${i + 1} / ${items.length}`;
      layout(); s = 1; tx = ty = 0;
    }
    function morph(fromEl) { // transform that maps the fitted item onto the gallery slide
      const r = fromEl.getBoundingClientRect();
      const sc = Math.max(r.width / fit.w, r.height / fit.h);
      const a = r.left + r.width / 2 - fit.x - fit.w * sc / 2;
      const b = r.top + r.height / 2 - fit.y - fit.h * sc / 2;
      const cx = Math.max(0, (fit.w * sc - r.width) / 2 / sc), cy = Math.max(0, (fit.h * sc - r.height) / 2 / sc);
      return { t: `translate3d(${a}px,${b}px,0) scale(${sc})`, clip: `inset(${cy}px ${cx}px ${cy}px ${cx}px)`, visible: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth };
    }

    function open(list, k, fromEl, galleryApi) {
      build(); if (isOpen || busy) return;
      items = list; gal = galleryApi; lastFocus = document.activeElement;
      el.hidden = false; isOpen = true; busy = true;
      document.documentElement.classList.add('lb-lock');
      setItem(k);
      const m = morph(fromEl);
      item.style.transition = 'none'; item.style.transform = m.t; item.style.clipPath = m.clip;
      el.classList.remove('open'); void el.offsetWidth;
      el.classList.add('open');
      item.style.transition = DUR ? `transform ${DUR}ms ${EASE}, clip-path ${DUR}ms ${EASE}` : 'none';
      item.style.transform = 'translate3d(0,0,0) scale(1)'; item.style.clipPath = 'inset(0px 0px 0px 0px)';
      setTimeout(() => { busy = false; item.style.clipPath = ''; }, DUR + 20);
      el.querySelector('.lb-close').focus({ preventScroll: true });
      wake();
    }
    function close() {
      if (!isOpen || busy) return;
      busy = true;
      let m = null;
      if (gal) { gal.go(i, true); const sl = gal.slideFor(i); if (sl) m = morph(sl); }
      el.classList.remove('open', 'idle');
      bg.style.opacity = '';
      if (m && m.visible) {
        item.style.transition = DUR ? `transform ${DUR}ms ${EASE}, clip-path ${DUR}ms ${EASE}` : 'none';
        item.style.clipPath = 'inset(0px 0px 0px 0px)'; void item.offsetWidth;
        item.style.transform = m.t; item.style.clipPath = m.clip;
      } else { item.style.transition = `opacity ${DUR}ms`; item.style.opacity = '0'; }
      setTimeout(() => {
        el.hidden = true; isOpen = false; busy = false;
        item.style.opacity = ''; item.style.clipPath = ''; item.innerHTML = '';
        document.documentElement.classList.remove('lb-lock');
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      }, DUR + 20);
    }
    function change(d) {
      if (busy || items.length < 2) return;
      busy = true;
      const vw = innerWidth, out = DUR ? 220 : 0;
      item.style.transition = out ? `transform ${out}ms ${EASE}, opacity ${out}ms` : 'none';
      item.style.transform = `translate3d(${tx - d * vw * 0.25}px,${ty}px,0) scale(${s})`; item.style.opacity = '0';
      setTimeout(() => {
        setItem(i + d);
        item.style.transition = 'none'; item.style.transform = `translate3d(${d * vw * 0.25}px,0,0) scale(1)`; void item.offsetWidth;
        item.style.transition = out ? `transform ${DUR}ms ${EASE}, opacity ${DUR}ms` : 'none';
        item.style.transform = 'translate3d(0,0,0) scale(1)'; item.style.opacity = '1';
        el.classList.remove('zoomed');
        setTimeout(() => { busy = false; }, DUR);
      }, out);
    }

    /* ---- gestures ---- */
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    function down(e) {
      if (busy) return;
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        g = { mode: 'pinch', d: dist(a, b), s, tx, ty, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      } else if (ptrs.size === 1) {
        g = { mode: null, x: e.clientX, y: e.clientY, tx, ty, t: e.timeStamp, v: 0, lx: e.clientX, ly: e.clientY, lt: e.timeStamp, type: e.pointerType };
      }
    }
    function move(e) {
      if (!ptrs.has(e.pointerId) || !g) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (g.mode === 'pinch' && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        const ns = Math.min(Z * 1.25, Math.max(0.75, g.s * dist(a, b) / g.d));
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const lx = (g.mx - fit.x - g.tx) / g.s, ly = (g.my - fit.y - g.ty) / g.s;
        s = ns; tx = mx - fit.x - lx * s; ty = my - fit.y - ly * s; apply(false);
        return;
      }
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.mode) {
        if (Math.hypot(dx, dy) < 6) return;
        g.mode = s > 1.01 ? 'pan' : Math.abs(dx) > Math.abs(dy) ? 'swipe' : 'pull';
        el.classList.add('dragging');
      }
      const dt = e.timeStamp - g.lt;
      if (dt > 0) { g.v = (g.mode === 'pull' ? e.clientY - g.ly : e.clientX - g.lx) / dt; g.lx = e.clientX; g.ly = e.clientY; g.lt = e.timeStamp; }
      if (g.mode === 'pan') {
        const { bx, by } = bounds(s);
        const rub = (v, lo, hi) => v < lo ? lo + (v - lo) * 0.35 : v > hi ? hi + (v - hi) * 0.35 : v;
        tx = rub(g.tx + dx, bx[0], bx[1]); ty = rub(g.ty + dy, by[0], by[1]); apply(false);
      } else if (g.mode === 'swipe') {
        tx = dx; apply(false);
      } else if (g.mode === 'pull') {
        ty = dy; apply(false);
        bg.style.opacity = String(Math.max(0, 1 - Math.abs(dy) / (innerHeight * 0.6)));
        el.classList.add('idle');
      }
    }
    function up(e) {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      el.classList.remove('dragging');
      if (!g) return;
      if (g.mode === 'pinch') {
        if (ptrs.size) { const [a] = [...ptrs.values()]; g = { mode: 'pan', x: a.x, y: a.y, tx, ty, v: 0, lx: a.x, ly: a.y, lt: e.timeStamp }; return; }
        if (s < 1) { s = 1; tx = ty = 0; } else { s = Math.min(s, Z); [tx, ty] = clampT(s, tx, ty); }
        apply(true); g = null; return;
      }
      const gg = g; g = null;
      if (e.type === 'pointercancel') { if (s <= 1.01) { tx = ty = 0; } else [tx, ty] = clampT(s, tx, ty); bg.style.opacity = ''; apply(true); return; }
      if (!gg.mode) { // tap / click
        if (gg.type === 'mouse') { toggleZoom(e.clientX, e.clientY); return; }
        const now = e.timeStamp;
        if (now - lastTap < 300) { clearTimeout(tapT); lastTap = 0; toggleZoom(e.clientX, e.clientY); }
        else { lastTap = now; tapT = setTimeout(() => el.classList.toggle('idle'), 300); }
        return;
      }
      if (gg.mode === 'pan') { [tx, ty] = clampT(s, tx, ty); apply(true); return; }
      if (gg.mode === 'swipe') {
        const dx = e.clientX - gg.x;
        if (dx < -80 || gg.v < -0.45) { change(1); return; }
        if (dx > 80 || gg.v > 0.45) { change(-1); return; }
        tx = 0; apply(true); return;
      }
      if (gg.mode === 'pull') {
        const dy = e.clientY - gg.y;
        if (Math.abs(dy) > 120 || Math.abs(gg.v) > 0.5) { close(); return; }
        ty = 0; bg.style.opacity = ''; el.classList.remove('idle'); apply(true);
      }
    }
    function wheel(e) {
      e.preventDefault();
      if (busy) return;
      if (e.ctrlKey) {
        const ns = Math.min(Z, Math.max(1, s * Math.exp(-e.deltaY * 0.01)));
        if (ns <= 1.001) { s = 1; tx = ty = 0; apply(false); } else zoomAt(ns, e.clientX, e.clientY, false);
      } else if (s > 1.01) {
        [tx, ty] = clampT(s, tx - e.deltaX, ty - e.deltaY); apply(false);
      }
    }
    function wake() {
      if (!el) return;
      el.classList.remove('idle'); clearTimeout(idleT);
      if (matchMedia('(hover:hover)').matches) idleT = setTimeout(() => el.classList.add('idle'), 4000);
    }
    return { open, close };
  })();

  return { mount, Viewer };
})();
export {};
