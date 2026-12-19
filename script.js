(() => {
  const site = document.querySelector('.site');
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;
  site.classList.add('js');

  /* ---------- Day / night mode ---------- */
  const btn = document.getElementById('themeBtn');
  const store = {
    get() { try { return localStorage.getItem('pks-theme'); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem('pks-theme', v); } catch (e) {} }
  };
  const setTheme = t => {
    site.dataset.theme = t;
    btn.setAttribute('aria-label', t === 'dark' ? 'Night mode on. Switch to day mode' : 'Day mode on. Switch to night mode');
  };
  setTheme(site.dataset.theme || store.get() || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));

  btn.addEventListener('click', () => {
    const next = site.dataset.theme === 'dark' ? 'light' : 'dark';
    const go = () => { setTheme(next); store.set(next); };
    if (reduce) { go(); return; }
    if (!document.startViewTransition) {
      site.classList.add('theming'); go();
      setTimeout(() => site.classList.remove('theming'), 550);
      return;
    }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(go);
    vt.ready.then(() => {
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + rad + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 700, easing: 'cubic-bezier(.7,0,.3,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  });

  /* ---------- Mobile menu ---------- */
  const pill = site.querySelector('.pill');
  const burger = document.getElementById('burger');
  const setMenu = open => {
    pill.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger.addEventListener('click', e => { e.stopPropagation(); setMenu(!pill.classList.contains('open')); });
  site.querySelectorAll('.menu-links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', e => { if (!pill.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 900) setMenu(false); }, { passive: true });

  /* ---------- Services accordion ---------- */
  const accs = [...site.querySelectorAll('.acc-item')];
  accs.forEach(item => {
    const b = item.querySelector('.acc-btn');
    b.addEventListener('click', () => {
      const was = item.classList.contains('open');
      accs.forEach(i => { i.classList.remove('open'); i.querySelector('.acc-btn').setAttribute('aria-expanded', 'false'); });
      if (!was) { item.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------- Run something once when an element scrolls into view ---------- */
  const observe = (els, cb, th) => {
    if (!els.length) return;
    if (reduce || !hasIO) { els.forEach(cb); return; }
    let fired = false;
    const io = new IntersectionObserver(es => {
      fired = true;
      es.forEach(e => { if (e.isIntersecting) { cb(e.target); io.unobserve(e.target); } });
    }, { threshold: th });
    els.forEach(el => io.observe(el));
    setTimeout(() => { if (!fired) els.forEach(cb); }, 3000);
  };

  /* Fade-in on scroll */
  observe([...site.querySelectorAll('.reveal')], el => el.classList.add('in'), .12);

  /* Counting numbers */
  const counters = [...site.querySelectorAll('[data-count]')];
  if (!reduce && hasIO) counters.forEach(el => { el.textContent = '0'; });
  observe(counters, el => {
    const end = +el.dataset.count;
    if (reduce) { el.textContent = end; return; }
    const t0 = performance.now();
    const step = t => {
      const p = Math.min((t - t0) / 1400, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, .5);

  /* Process timeline */
  const tl = document.getElementById('tl');
  const fill = document.getElementById('tlFill');
  let maxP = 0;
  observe([...site.querySelectorAll('.tl-item')], it => {
    it.classList.add('on');
    const p = Math.min(1, (it.offsetTop + 16) / tl.offsetHeight);
    if (p > maxP) { maxP = p; fill.style.transform = 'scaleY(' + p + ')'; }
  }, .6);

  /* ---------- Speed: pause animations that are off screen ---------- */
  if (hasIO && !reduce) {
    const po = new IntersectionObserver(es => {
      es.forEach(e => e.target.classList.toggle('paused', !e.isIntersecting));
    }, { rootMargin: '150px 0px' });
    site.querySelectorAll('.hero, .ribbons, .sec').forEach(el => po.observe(el));
  }

  /* ---------- Magnetic buttons (mouse only) ---------- */
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    site.querySelectorAll('.mag').forEach(m => {
      m.addEventListener('pointermove', e => {
        const r = m.getBoundingClientRect();
        m.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * .25 + 'px,' + (e.clientY - r.top - r.height / 2) * .25 + 'px)';
      });
      m.addEventListener('pointerleave', () => { m.style.transform = ''; });
    });
  }

  document.getElementById('y').textContent = new Date().getFullYear();
})();