/* Dental Haring — site interactions. Plain script, no build step. Requires gsap, ScrollTrigger, SplitText, Lenis. */
(() => {
  window.DH = true;
  const html = document.documentElement;
  const body = document.body;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = matchMedia('(min-width: 992px)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger && window.SplitText);
  const seen = html.classList.contains('seen');
  // Forms only really send on the live domain; previews (local file, staging links) just show the success state.
  const isLive = /(^|\.)dentalharing\.com$/.test(location.hostname);
  try { sessionStorage.setItem('dh-seen', '1'); } catch (e) {}

  if (hasGsap) gsap.registerPlugin(ScrollTrigger, SplitText);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis && hasGsap) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollToEl = el => lenis ? lenis.scrollTo(el, { offset: 0, duration: 1.4 }) : el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });

  /* ---------- page transitions ---------- */
  const wipe = $('.wipe');
  const norm = p => p.replace(/(index)?(\.html)?\/?$/, '');
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const href = a.getAttribute('href') || '';
    if (/^(tel:|mailto:)/.test(href)) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin && location.protocol !== 'file:') return;
    if (url.hash && norm(url.pathname) === norm(location.pathname)) {
      const el = url.hash.length > 1 && document.getElementById(url.hash.slice(1));
      if (el) { e.preventDefault(); closeMenu(); scrollToEl(el); history.replaceState(null, '', url.hash); }
      else if (url.hash === '#') e.preventDefault();
      return;
    }
    if (!hasGsap || reduce) return;
    e.preventDefault();
    closeMenu();
    gsap.fromTo(wipe, { yPercent: 100 }, { yPercent: 0, duration: .7, ease: 'expo.inOut', onComplete: () => { location.href = a.href; } });
  });
  addEventListener('pageshow', e => { if (e.persisted && hasGsap) gsap.set(wipe, { yPercent: 100 }); });
  const revealPage = () => {
    if (!seen || !hasGsap || reduce) { wipe.style.transform = 'translateY(100%)'; return; }
    gsap.fromTo(wipe, { yPercent: 0 }, { yPercent: -100, duration: .9, ease: 'expo.inOut', delay: .05 });
  };

  /* ---------- header ---------- */
  const hdr = $('.hdr'), mbar = $('.mbar'), prog = $('.progress');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    hdr.classList.toggle('solid', y > 40);
    if (!body.classList.contains('menu-open') && !$('.dd.open')) hdr.classList.toggle('hide', y > lastY && y > 300);
    mbar.classList.toggle('show', y > innerHeight * .5);
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Usluge panel: opens on hover/click; closes only after the pointer has been outside
  // both the button and the panel for a moment, so a diagonal move into the panel never closes it.
  const dd = $('.dd'), ddBtn = $('.dd > button');
  let ddTimer;
  const setDd = o => { clearTimeout(ddTimer); dd.classList.toggle('open', o); ddBtn.setAttribute('aria-expanded', o); };
  dd.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') setDd(true); });
  dd.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(ddTimer); ddTimer = setTimeout(() => setDd(false), 320); } });
  ddBtn.addEventListener('click', () => setDd(!dd.classList.contains('open')));
  document.addEventListener('click', e => { if (!dd.contains(e.target)) setDd(false); });

  const burger = $('.burger'), mnav = $('.mnav');
  function closeMenu() {
    if (!body.classList.contains('menu-open')) return;
    body.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    mnav.setAttribute('aria-hidden', 'true');
    lenis && lenis.start();
  }
  burger.addEventListener('click', () => {
    const open = body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
    mnav.setAttribute('aria-hidden', !open);
    if (open) {
      lenis && lenis.stop();
      if (hasGsap && !reduce) {
        gsap.fromTo('.mnav li>a', { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: .06, ease: 'expo.out', delay: .25 });
        gsap.fromTo('.mnav .sub, .mnav-foot', { opacity: 0 }, { opacity: 1, duration: .8, delay: .6 });
      }
    } else lenis && lenis.start();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { dd.classList.remove('open'); closeMenu(); } });

  /* ---------- mobile menu: Usluge opens on tap ---------- */
  $$('.has-sub').forEach(li => {
    const t = $('.msub-t', li);
    t.addEventListener('click', () => { const o = li.classList.toggle('open'); t.setAttribute('aria-expanded', o); });
  });

  /* ---------- green dot next to the phone only while the practice is open ---------- */
  const tel = $('.tel');
  if (tel) {
    let hours = []; try { hours = JSON.parse(tel.dataset.hours || '[]'); } catch (e) {}
    const dot = $('.open-dot', tel);
    const check = () => {
      if (!dot) return;
      if (!hours.length) return; // no hours configured yet: dot stays grey
      const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zagreb', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(p => [p.type, p.value]));
      const day = parts.weekday.slice(0, 2), mins = +parts.hour * 60 + +parts.minute;
      const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
      const open = hours.some(h => h.days.includes(day) && mins >= toMin(h.opens) && mins < toMin(h.closes));
      dot.classList.toggle('is-open', open);
      tel.title = open ? 'Ordinacija je trenutno otvorena' : 'Ordinacija je trenutno zatvorena';
    };
    check(); setInterval(check, 60000);
  }

  /* ---------- lines: draw in when they enter the viewport ---------- */
  const lineEls = $$('.rule, .draw');
  const markIn = el => el.classList.add('in');
  if (reduce || !('IntersectionObserver' in window)) lineEls.forEach(markIn);
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { markIn(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    lineEls.forEach(el => io.observe(el));
  }

  /* ---------- gallery: draggable carousel with arrows and dots (no scroll hijacking) ---------- */
  $$('.gal').forEach(gal => {
    const track = $('.gal-track', gal), figs = $$('figure', track), dotsEl = $('.gal-dots', gal);
    const prev = $('.gal-nav .prev', gal), next = $('.gal-nav .next', gal);
    const step = () => figs.length > 1 ? figs[1].offsetLeft - figs[0].offsetLeft : track.clientWidth;
    const maxIndex = () => Math.max(0, Math.round((track.scrollWidth - track.clientWidth) / step()));
    const current = () => Math.min(maxIndex(), Math.round(track.scrollLeft / step()));
    const go = i => track.scrollTo({ left: Math.max(0, Math.min(maxIndex(), i)) * step(), behavior: reduce ? 'auto' : 'smooth' });
    const buildDots = () => {
      dotsEl.innerHTML = '';
      for (let i = 0; i <= maxIndex(); i++) {
        const b = document.createElement('button');
        b.setAttribute('aria-label', 'Slika ' + (i + 1)); b.onclick = () => go(i); dotsEl.append(b);
      }
      update();
    };
    const update = () => {
      const c = current();
      $$('button', dotsEl).forEach((d, i) => d.setAttribute('aria-current', i === c ? 'true' : 'false'));
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 4;
    };
    prev.onclick = () => go(current() - 1);
    next.onclick = () => go(current() + 1);
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); } });
    // mouse drag (touch uses native swipe)
    let down = null;
    track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = { x: e.clientX, left: track.scrollLeft, moved: false }; track.setPointerCapture(e.pointerId); });
    track.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 3) { down.moved = true; track.classList.add('dragging'); }
      track.scrollLeft = down.left - dx;
    });
    const end = () => {
      if (!down) return;
      const moved = down.moved, dir = Math.sign(down.left - track.scrollLeft);
      down = null; track.classList.remove('dragging');
      if (moved) { const exact = track.scrollLeft / step(); go(dir > 0 ? Math.floor(exact) : dir < 0 ? Math.ceil(exact) : Math.round(exact)); }
    };
    track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
    buildDots();
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(buildDots, 150); });
  });

  /* ---------- accordions ---------- */
  $$('.acc-i').forEach(item => {
    const b = $('.acc-b', item);
    b.addEventListener('click', () => {
      const open = !item.classList.contains('open');
      item.classList.toggle('open', open);
      b.setAttribute('aria-expanded', open);
      setTimeout(() => hasGsap && ScrollTrigger.refresh(), 750);
    });
  });

  /* ---------- forms ---------- */
  $$('form.form').forEach(form => {
    const msg = $('.form-msg', form);
    const check = f => { const el = $('input,textarea', f); const ok = el.checkValidity(); f.classList.toggle('bad', !ok); return ok; };
    $$('.field', form).forEach(f => $('input,textarea', f).addEventListener('blur', () => f.classList.contains('bad') && check(f)));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const ok = $$('.field', form).map(check).every(Boolean);
      const consent = $('.consent input', form);
      if (!ok || (consent && !consent.checked)) {
        msg.className = 'form-msg no';
        msg.textContent = consent && !consent.checked && ok ? 'Molimo potvrdite privolu za obradu podataka.' : 'Molimo ispunite označena polja.';
        const bad = $('.field.bad input, .field.bad textarea', form); bad && bad.focus();
        return;
      }
      const btn = $('button[type=submit]', form);
      btn.disabled = true; msg.className = 'form-msg'; msg.textContent = '';
      let sent = false;
      if (!isLive) { await new Promise(r => setTimeout(r, 700)); sent = true; }
      else {
        try {
          const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
          sent = r.ok && (await r.json()).ok;
        } catch (err) { sent = false; }
      }
      btn.disabled = false;
      if (sent) {
        form.classList.add('sent');
        const done = form.nextElementSibling;
        if (done && hasGsap && !reduce) gsap.from(done.children, { y: 30, opacity: 0, stagger: .1, duration: 1, ease: 'expo.out' });
        if (done) scrollToEl(done);
      } else {
        msg.className = 'form-msg no';
        msg.textContent = 'Ups... Čini se da nešto nije u redu. Pokušajte ponovo ili nas nazovite.';
      }
    });
  });

  /* ---------- reviews slider ---------- */
  const initReviews = animate => {
    const quotes = $$('.quote'); if (!quotes.length) return;
    let qi = 0;
    const dots = $('.rev-dots'), counter = $('.rev-i');
    quotes.forEach((q, i) => {
      const b = document.createElement('button');
      b.setAttribute('aria-label', 'Recenzija ' + (i + 1)); b.innerHTML = '<i></i>'; b.onclick = () => show(i); dots.append(b);
      if (animate) q._s = SplitText.create(q, { type: 'words', wordsClass: 'w' });
      q.style.visibility = i ? 'hidden' : 'visible';
    });
    function show(n) {
      const cur = quotes[qi], nxt = quotes[(n + quotes.length) % quotes.length];
      if (cur === nxt) return;
      qi = quotes.indexOf(nxt);
      if (animate) {
        gsap.to(cur._s.words, { opacity: 0, y: -14, stagger: .008, duration: .4, ease: 'power2.in', onComplete: () => { cur.style.visibility = 'hidden'; } });
        nxt.style.visibility = 'visible';
        gsap.fromTo(nxt._s.words, { opacity: 0, y: 18 }, { opacity: 1, y: 0, stagger: .015, duration: .8, ease: 'expo.out', delay: .35 });
      } else { cur.style.visibility = 'hidden'; nxt.style.visibility = 'visible'; }
      counter.textContent = String(qi + 1).padStart(2, '0');
      run();
    }
    function run() {
      const bars = $$('.rev-dots i');
      if (!animate) { bars.forEach((d, i) => d.style.transform = `scaleX(${i <= qi ? 1 : 0})`); return; }
      gsap.killTweensOf(bars);
      bars.forEach((d, i) => gsap.set(d, { scaleX: i < qi ? 1 : 0 }));
      gsap.fromTo(bars[qi], { scaleX: 0 }, { scaleX: 1, duration: 7, ease: 'none', onComplete: () => show(qi + 1) });
    }
    $('.rbtn.next').onclick = () => show(qi + 1);
    $('.rbtn.prev').onclick = () => show(qi - 1);
    if (animate) ScrollTrigger.create({ trigger: '.rev', start: 'top 70%', once: true, onEnter: run });
    else run();
  };

  /* ---------- fit huge single-line titles to their box ---------- */
  const fit = el => {
    el.style.fontSize = '100px';
    const r = document.createRange(); r.selectNodeContents(el);
    const w = r.getBoundingClientRect().width;
    const cs = getComputedStyle(el);
    const avail = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    el.style.fontSize = Math.floor(99 * avail / w * 100) / 100 + 'px'; // 1% safety margin
  };
  const fits = $$('.wordmark, .f-word');
  const refit = () => fits.forEach(fit);
  refit();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(refit, 120); });

  if (!hasGsap || reduce) {
    initReviews(false);
    $$('.loader').forEach(l => l.remove());
    wipe.style.transform = 'translateY(100%)';
    return;
  }

  // Text gets split into lines/letters, so wait for the web font (preloaded, normally instant).
  const fontsReady = document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  fontsReady.then(() => { refit(); motion(); });

  function motion() {
    const loader = $('.loader');

    // Home hero
    const word = $('.wordmark');
    if (word) {
      const chars = SplitText.create(word, { type: 'chars', charsClass: 'ch' }).chars;
      const leads = $$('.hl');
      gsap.set(chars, { yPercent: 105 });
      if (leads.length) gsap.set(leads, { yPercent: 110 });
      gsap.set('.hero-media img', { scale: 1.1 });
      gsap.set('.est i', { scaleX: 0 });
      const intro = gsap.timeline({ defaults: { ease: 'expo.inOut' } });
      let t0 = 0;
      if (loader && !seen) {
        gsap.set(hdr, { yPercent: -100 });
        const lp = $('.loader-path'), len = lp.getTotalLength(), count = { v: 0 }, cEl = $('.loader .count');
        gsap.set(lp, { strokeDasharray: len, strokeDashoffset: len });
        intro.to(lp, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0)
          .to(count, { v: 100, duration: 1.4, ease: 'power2.inOut', onUpdate: () => { cEl.textContent = Math.round(count.v); } }, 0)
          .to(lp, { fill: '#b49f72', duration: .4 }, 1.1)
          .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.1 }, 1.6)
          .to(hdr, { yPercent: 0, duration: 1, ease: 'expo.out', clearProps: 'transform' }, 2.6);
        t0 = 2.05;
      } else {
        revealPage();
        t0 = seen ? .35 : 0;
      }
      intro.to(chars, { yPercent: 0, duration: 1.3, stagger: .035, ease: 'expo.out' }, t0)
        .to('.hero-media img', { scale: 1, duration: 1.8, ease: 'expo.out' }, t0 + .15)
        .to(leads.length ? leads : {}, { yPercent: 0, duration: 1, stagger: .1, ease: 'expo.out' }, t0 + .45)
        .to('.est i', { scaleX: 1, duration: 1 }, t0 + .45)
        .from('.scroll-hint', { opacity: 0, duration: .9, ease: 'expo.out' }, t0 + .9)
        .add(() => loader && loader.remove());
      gsap.to(word, { yPercent: 30, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=600', scrub: true } });
    } else {
      revealPage();
    }

    gsap.fromTo(hdr, { '--hl': 0 }, { '--hl': 1, duration: 1.6, ease: 'expo.inOut', delay: seen ? .3 : (loader ? 2.4 : .2) });

    // Full-width hero images: parallax only
    $$('.hero-media').forEach(m => gsap.fromTo($('img', m), { yPercent: 0 }, { yPercent: -5, ease: 'none', scrollTrigger: { trigger: m, start: 'top top', end: 'bottom top', scrub: true } }));

    // Inner page hero: title letters + image curtain
    const ptitle = $('.ptitle');
    if (ptitle) {
      gsap.from(ptitle, { clipPath: 'inset(0 0 100% 0)', y: 60, duration: 1.3, ease: 'expo.out', delay: seen ? .4 : .1 });
      gsap.from('.phero-r', { clipPath: 'inset(0 0 0 100%)', duration: 1.5, ease: 'expo.inOut', delay: seen ? .25 : 0 });
      gsap.from('.phero-r img', { scale: 1.2, duration: 2, ease: 'expo.out', delay: seen ? .35 : .1 });
      gsap.from('.crumbs, .phero-intro, .phero-tag', { y: 20, opacity: 0, duration: 1, stagger: .1, ease: 'expo.out', delay: seen ? .6 : .3 });
      gsap.to('.phero-r img', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.phero', start: 'top top', end: 'bottom top', scrub: true } });
    }
    // About hero title
    if ($('.atitle')) {
      gsap.from('.atitle .ln > span', { yPercent: 105, duration: 1.3, stagger: .12, ease: 'expo.out', delay: seen ? .4 : .1 });
      gsap.from('.ahero blockquote', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', delay: seen ? .9 : .6 });
      gsap.from('.ahero .hero-media img', { scale: 1.1, duration: 1.8, ease: 'expo.out', delay: seen ? .5 : .2 });
    }
    const legalH = $('.legal h1, .err404 .n');
    if (legalH) gsap.from(legalH, { y: 60, opacity: 0, duration: 1.3, ease: 'expo.out', delay: seen ? .4 : .1 });

    // Labels: gold line draws in
    $$('.reveal-label').forEach(l => gsap.fromTo(l, { '--s': 0, opacity: 0 }, { '--s': 1, opacity: 1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: l, start: 'top 90%' } }));

    // Headings: masked line reveal
    $$('.split').forEach(h => {
      const s = SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln' });
      gsap.from(s.lines, { yPercent: 105, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
    });

    // Fade-ups
    $$('.fade-up').forEach(el => gsap.from(el, { y: 30, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
    $$('.stagger').forEach(g => gsap.from(g.children, { y: 40, opacity: 0, duration: 1.1, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: g, start: 'top 88%' } }));

    // Statements: words light up while scrolling
    $$('.stmt').forEach(st => {
      const s = SplitText.create(st, { type: 'words', wordsClass: 'w' });
      gsap.to(s.words, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: st, start: 'top 80%', end: 'bottom 50%', scrub: true } });
    });

    // Service cards: clip-path wipe
    $$('.svc').forEach(g => $$('.ph', g).forEach((p, i) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: g, start: 'top 82%' } });
      tl.to(p, { clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'expo.inOut', delay: i * .12 })
        .to($('img', p), { scale: 1, duration: 1.8, ease: 'expo.out' }, '<.2');
    }));

    // Parallax, lists, counters
    $$('.par').forEach(img => gsap.fromTo(img, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('.feat').forEach(f => gsap.from($$('li', f), { '--s': 0, opacity: 0, x: -10, duration: 1, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 88%' } }));
    $$('.edu, .acc, .svc-rows').forEach(f => gsap.from(f.children, { y: 24, opacity: 0, duration: 1, stagger: .07, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 88%' } }));
    $$('[data-count]').forEach(el => {
      const end = +el.dataset.count, o = { v: 0 };
      el.textContent = '0';
      gsap.to(o, { v: end, duration: 2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' }, onUpdate: () => { el.textContent = Math.round(o.v); } });
    });
    $$('.stats').forEach(s => gsap.from($$('.stat', s), { y: 40, opacity: 0, stagger: .12, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 92%' } }));

    initReviews(true);

    // Homepage statement: photos open inside the sentence, then the second one fills the screen
    const st = $('.st');
    if (st) {
      gsap.from($$('.st-pill', st), { clipPath: 'inset(0% 50% 0% 50% round 999px)', duration: 1.3, stagger: .15, ease: 'expo.inOut', scrollTrigger: { trigger: st, start: 'top 75%' } });
      const inner = $('.st-in', st), layer = $('.st-layer', st), px = $('.st-pill-x', st), over = $('.st-over', st);
      const clip = () => {
        const a = inner.getBoundingClientRect(), b = px.getBoundingClientRect();
        return `inset(${b.top - a.top}px ${a.right - b.right}px ${a.bottom - b.bottom}px ${b.left - a.left}px round ${b.height / 2}px)`;
      };
      st.classList.add('is-pinned');
      ScrollTrigger.create({ trigger: st, start: 'top 80%', once: true, onEnter: () => $('.st-axis', st).classList.add('in') });
      gsap.timeline({ scrollTrigger: { trigger: st, start: 'top top', end: '+=200%', pin: true, scrub: .8, invalidateOnRefresh: true } })
        .set(layer, { visibility: 'visible' }, .3)
        .fromTo(layer, { clipPath: clip }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 1, ease: 'power3.inOut', immediateRender: false }, .3)
        .fromTo($('img', layer), { scale: 1.3 }, { scale: 1, duration: 1, ease: 'power3.inOut', immediateRender: false }, .3)
        .from(over.children, { yPercent: 60, opacity: 0, duration: .45, ease: 'power2.out' }, 1.05)
        .to({}, { duration: .5 });
      // the section label unscrambles as it comes in
      const lab = $('.scr', st), fin = lab.textContent, glyphs = 'ABCDEFGHIJKLMNOPRSTUVZ0123456789';
      ScrollTrigger.create({ trigger: lab, start: 'top 94%', once: true, onEnter: () => {
        let f = 0; const tick = () => { f++; const p = f / 20;
          lab.textContent = [...fin].map((c, i) => (/[\s·]/.test(c) || i / fin.length < p) ? c : glyphs[Math.random() * glyphs.length | 0]).join('');
          if (f < 20) requestAnimationFrame(tick); else lab.textContent = fin; };
        tick(); } });
    }

    // CTA + footer
    $$('.cta-bg').forEach(bg => gsap.fromTo(bg, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: bg.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    const fword = $('.f-word');
    if (fword) {
      const fchars = SplitText.create(fword, { type: 'chars', charsClass: 'ch' }).chars;
      gsap.from(fchars, { yPercent: 105, duration: 1.3, stagger: .035, ease: 'expo.out', scrollTrigger: { trigger: fword, start: 'top 95%' } });
    }

    // Desktop: cursor badge over cards
    if (desktop) {
      const cur = $('.cursor');
      const xTo = gsap.quickTo(cur, 'x', { duration: .5, ease: 'power3' }), yTo = gsap.quickTo(cur, 'y', { duration: .5, ease: 'power3' });
      addEventListener('mousemove', e => { xTo(e.clientX); yTo(e.clientY); });
      addEventListener('scroll', () => gsap.to(cur, { scale: 0, duration: .3, overwrite: 'auto' }), { passive: true });
      $$('[data-cursor]').forEach(el => {
        el.addEventListener('mouseenter', () => { cur.textContent = el.dataset.cursor; gsap.to(cur, { scale: 1, duration: .5, ease: 'expo.out' }); });
        el.addEventListener('mouseleave', () => gsap.to(cur, { scale: 0, duration: .4, ease: 'expo.out' }));
      });
    }

    refit(); // re-measure after titles were split into letters
    ScrollTrigger.refresh();
    addEventListener('load', () => ScrollTrigger.refresh());
  }
})();
