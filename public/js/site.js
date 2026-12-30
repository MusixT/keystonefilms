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

  /* ---------- booking pop-up: every link to /ugovori-termin opens it ---------- */
  const bk = $('.bk');
  if (bk) {
    const steps = $$('.bk-step', bk), ctrI = $('.bk-i', bk);
    const go = n => { steps.forEach((s, i) => s.classList.toggle('is-on', i === n)); if (ctrI) ctrI.textContent = '0' + (n + 1); };
    let cur = 0;
    const open = () => { cur = 0; go(0); bk.showModal(); document.body.classList.add('bk-open'); lenis && lenis.stop(); };
    const close = () => bk.close();
    bk.addEventListener('close', () => { document.body.classList.remove('bk-open'); lenis && lenis.start(); });
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]'); if (!a) return;
      const h = a.getAttribute('href') || '';
      if (/(^|\/)ugovori-termin(\.html)?\/?$/.test(h.split('#')[0]) && !(e.metaKey || e.ctrlKey || e.shiftKey)) {
        e.preventDefault(); e.stopPropagation(); closeMenu && closeMenu(); open();
      }
    }, true);
    $$('.bk-next', bk).forEach(b => b.addEventListener('click', () => { cur = Math.min(steps.length - 1, cur + 1); go(cur); }));
    $$('.bk-back', bk).forEach(b => b.addEventListener('click', () => { cur = Math.max(0, cur - 1); go(cur); }));
    $('.bk-x', bk).addEventListener('click', close);
    bk.addEventListener('click', e => { if (e.target === bk) close(); });
  }

  /* ---------- other services list: a small photo follows the pointer ---------- */
  const fl = $('.oth-float');
  if (fl && matchMedia('(hover: hover)').matches) {
    const fi = $('img', fl);
    $$('.oth-row').forEach(r => {
      r.addEventListener('mouseenter', () => { fi.src = r.dataset.img; fl.classList.add('on'); });
      r.addEventListener('mouseleave', () => fl.classList.remove('on'));
      r.addEventListener('mousemove', e => { fl.style.left = (e.clientX + 24) + 'px'; fl.style.top = (e.clientY - 100) + 'px'; });
    });
  }

  /* ---------- page transitions ---------- */
  const wipe = $('.wipe');
  const norm = p => p.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/+$/, '');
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

  /* ---------- header (original design + centre menu) ---------- */
  const mbar = $('.mbar'), prog = $('.progress');
  const navEl = $('#site-header'); let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    if (navEl) {
      const menuOpen = document.body.classList.contains('menu-open');
      if (menuOpen || y < 80 || y < lastY - 4) navEl.classList.remove('nav-hide');
      else if (y > lastY + 4) navEl.classList.add('nav-hide');
      lastY = y;
    }
    if (mbar) mbar.classList.toggle('show', y > innerHeight * .5);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (prog) prog.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Usluge panel: opens on hover (mouse) or tap/click; stays open while moving into the panel
  const dd = $('.dd'), ddBtn = $('.dd > button');
  let ddTimer;
  const setDd = o => { if (!dd) return; clearTimeout(ddTimer); dd.classList.toggle('open', o); ddBtn.setAttribute('aria-expanded', o); };
  if (dd) {
    dd.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') setDd(true); });
    dd.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(ddTimer); ddTimer = setTimeout(() => setDd(false), 320); } });
    ddBtn.addEventListener('click', e => { e.preventDefault(); setDd(!dd.classList.contains('open')); });
    document.addEventListener('click', e => { if (!dd.contains(e.target)) setDd(false); });
  }

  // phones: full-screen dark menu (v1), opened by the two-line button
  const mnav = $('.mnav');
  const toggles = $$('.menu-wrapper-mobile');
  const isOpen = () => body.classList.contains('menu-open');
  const setMenu = open => {
    if (!mnav) return;
    body.classList.toggle('menu-open', open);
    mnav.setAttribute('aria-hidden', String(!open));
    toggles.forEach(t => { t.setAttribute('aria-expanded', String(open)); t.classList.toggle('is-open', open); });
    if (open) {
      lenis && lenis.stop();
      if (hasGsap && !reduce) {
        gsap.fromTo('.mnav li>a', { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: .06, ease: 'expo.out', delay: .25 });
        gsap.fromTo('.mnav .sub, .mnav-foot', { opacity: 0 }, { opacity: 1, duration: .8, delay: .6 });
      }
    } else lenis && lenis.start();
  };
  function closeMenu() { if (isOpen()) setMenu(false); }
  toggles.forEach(t => {
    t.setAttribute('role', 'button'); t.setAttribute('tabindex', '0'); t.setAttribute('aria-label', 'Izbornik'); t.setAttribute('aria-expanded', 'false'); t.setAttribute('aria-controls', 'mnav');
    t.addEventListener('click', () => setMenu(!isOpen()));
    t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click(); } });
  });
  if (mnav) $$('a', mnav).forEach(a => a.addEventListener('click', () => setTimeout(closeMenu, 50)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { setDd(false); closeMenu(); } });

  // phone number dot: green while the practice is open (Croatian time), grey when closed
  const tel = $('.navbar .tel');
  if (tel) {
    let hours = []; try { hours = JSON.parse(tel.dataset.hours || '[]'); } catch (e) {}
    const dot = $('.open-dot', tel);
    const check = () => {
      if (!dot || !hours.length) return;
      const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zagreb', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(p => [p.type, p.value]));
      const day = parts.weekday.slice(0, 2), mins = +parts.hour * 60 + +parts.minute;
      const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
      const open = hours.some(h => h.days.includes(day) && mins >= toMin(h.opens) && mins < toMin(h.closes));
      dot.classList.toggle('is-open', open);
      tel.title = open ? 'Ordinacija je trenutno otvorena' : 'Ordinacija je trenutno zatvorena';
    };
    check(); setInterval(check, 60000);
  }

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

  /* ---------- clinic gallery: arrows + lightbox ---------- */
  const initGallery = () => $$('.gal2').forEach(g => {
    const track = $('.gal2-track', g), items = $$('.gal2-item', g), ctr = $('.gal2-i', g);
    const prev = $('.gal2-ctrl .prev', g), next = $('.gal2-ctrl .next', g);
    const pad = n => String(n).padStart(2, '0');
    const step = () => { const li = track.children[0]; return li ? li.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth; };
    const sync = () => {
      prev.disabled = track.scrollLeft <= 2; next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      if (ctr) ctr.textContent = pad(Math.min(items.length, Math.round(track.scrollLeft / step()) + 1));
    };
    prev.onclick = () => track.scrollBy({ left: -step(), behavior: 'smooth' });
    next.onclick = () => track.scrollBy({ left: step(), behavior: 'smooth' });
    track.addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync); sync();
    // lightbox
    const lb = $('.lb', g), img = $('.lb-img', lb), lctr = $('.lb-ctr', lb); let cur = 0;
    const show = i => {
      cur = (i + items.length) % items.length; const it = items[cur], th = $('img', it);
      img.src = it.dataset.full; img.alt = th ? th.alt : '';
      lctr.textContent = pad(cur + 1) + ' / ' + pad(items.length);
    };
    const close = () => { lb.close(); };
    items.forEach((it, i) => it.addEventListener('click', () => { show(i); lb.showModal(); lenis && lenis.stop(); }));
    lb.addEventListener('close', () => { lenis && lenis.start(); items[cur].focus({ preventScroll: true }); });
    $('.lb-x', lb).onclick = close;
    $('.lb-prev', lb).onclick = () => show(cur - 1);
    $('.lb-next', lb).onclick = () => show(cur + 1);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
  });
  initGallery();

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
    $('.rev .rbtn.next').onclick = () => show(qi + 1);
    $('.rev .rbtn.prev').onclick = () => show(qi - 1);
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
    const hdr = $('#site-header');
    const word = $('.wordmark, .hero-orig .text-size-display');
    const heroImg = '.hero-media img, .hero-orig .parallax-image';
    if (word) {
      const chars = SplitText.create(word, { type: 'chars', charsClass: 'ch', mask: word.classList.contains('text-size-display') ? 'chars' : undefined }).chars;
      const leads = $$('.hl');
      gsap.set(chars, { yPercent: 105 });
      gsap.set(leads, { yPercent: 110 });
      gsap.set(heroImg, { scale: 1.1 });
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
        .to(heroImg, { scale: 1, duration: 1.8, ease: 'expo.out' }, t0 + .15)
        .to(leads, { yPercent: 0, duration: 1, stagger: .1, ease: 'expo.out' }, t0 + .45)
        .to('.est i', { scaleX: 1, duration: 1 }, t0 + .45)
        .from('.hero-badge, .scroll-hint', { opacity: 0, scale: .6, duration: .9, ease: 'back.out(2)' }, t0 + .9)
        .add(() => loader && loader.remove());
      if (!word.classList.contains('text-size-display')) gsap.to(word, { yPercent: 30, opacity: .2, ease: 'none', scrollTrigger: { trigger: word.closest('section'), start: 'top top', end: '+=600', scrub: true } });
    } else if (loader && !seen) {
      // first page of the visit is not the homepage: same preloader, then the page
      const lp = $('.loader-path'), len = lp.getTotalLength(), count = { v: 0 }, cEl = $('.loader .count');
      gsap.set(lp, { strokeDasharray: len, strokeDashoffset: len });
      gsap.timeline({ defaults: { ease: 'expo.inOut' } })
        .to(lp, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0)
        .to(count, { v: 100, duration: 1.4, ease: 'power2.inOut', onUpdate: () => { cEl.textContent = Math.round(count.v); } }, 0)
        .to(lp, { fill: '#b49f72', duration: .4 }, 1.1)
        .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.1 }, 1.6)
        .add(() => loader.remove());
    } else {
      if (loader) loader.remove();
      revealPage();
    }

    // Full-width hero images: parallax only
    $$('.hero-media').forEach(m => gsap.fromTo($('img', m), { yPercent: 0 }, { yPercent: -10, ease: 'none', scrollTrigger: { trigger: m, start: 'top top', end: 'bottom top', scrub: true } }));

    // Inner page hero: title letters + image curtain
    const ptitle = $('.ptitle');
    if (ptitle) {
      const chars = SplitText.create(ptitle, { type: 'words', wordsClass: 'ch', mask: 'words' }).words;
      gsap.from(chars, { yPercent: 105, duration: 1.3, stagger: .03, ease: 'expo.out', delay: seen ? .4 : .1 });
      gsap.from('.phero-r', { clipPath: 'inset(0 0 0 100%)', duration: 1.5, ease: 'expo.inOut', delay: seen ? .25 : 0 });
      gsap.from('.phero-r img', { scale: 1.2, duration: 2, ease: 'expo.out', delay: seen ? .35 : .1 });
      gsap.from('.crumbs, .phero-intro, .phero-tag', { y: 20, opacity: 0, duration: 1, stagger: .1, ease: 'expo.out', delay: seen ? .6 : .3 });
      gsap.to('.phero-r img', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.phero', start: 'top top', end: 'bottom top', scrub: true } });
    }
    // About hero title
    if ($('.atitle')) {
      const ach = $$('.atitle .ln > span').flatMap(w => SplitText.create(w, { type: 'chars', charsClass: 'ch', mask: 'chars' }).chars);
      gsap.from(ach, { yPercent: 105, duration: 1.3, stagger: .035, ease: 'expo.out', delay: seen ? .4 : .1 });
      gsap.from('.ahero blockquote', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', delay: seen ? .7 : .4 });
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

    // Kontakt / Ugovori termin photos: wipe up, settle
    $$('.oc-ph').forEach(p => gsap.timeline({ scrollTrigger: { trigger: p, start: 'top 85%' } })
      .to(p, { clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'expo.inOut' })
      .to($('img', p), { scale: 1, duration: 1.8, ease: 'expo.out' }, '<.2'));

    // Column lines draw in from the top
    $$('.layers-lines').forEach(g => gsap.fromTo($$('i', g), { scaleY: 0 }, { scaleY: 1, transformOrigin: 'top', duration: 1.8, stagger: .12, ease: 'expo.inOut', scrollTrigger: { trigger: g.parentElement, start: 'top 80%' } }));

    // Parallax, lists, counters
    $$('.par').forEach(img => gsap.fromTo(img, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('.feat').forEach(f => gsap.from($$('li', f), { '--s': 0, opacity: 0, x: -10, duration: 1, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 88%' } }));
    $$('.edu, .acc').forEach(f => gsap.from(f.children, { y: 24, opacity: 0, duration: 1, stagger: .07, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 88%' } }));
    $$('[data-count]').forEach(el => {
      const end = +el.dataset.count, o = { v: 0 };
      el.textContent = '0';
      gsap.to(o, { v: end, duration: 2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' }, onUpdate: () => { el.textContent = Math.round(o.v); } });
    });
    $$('.stats').forEach(s => gsap.from($$('.stat', s), { y: 40, opacity: 0, stagger: .12, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 92%' } }));

    // Horizontal pinned galleries
    $$('.gal').forEach(gal => {
      const track = $('.gal-track', gal), figs = $$('figure', gal), ctr = $('.gal-i', gal), bar = $('.gal-bar i', gal);
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: gal, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true,
          onUpdate: s => {
            bar.style.transform = `scaleX(${s.progress})`;
            if (ctr) ctr.textContent = String(Math.min(figs.length, 1 + Math.floor(s.progress * figs.length))).padStart(2, '0');
          }
        }
      });
      figs.forEach(f => gsap.to($('img', f), { scale: 1, ease: 'none', scrollTrigger: { trigger: f, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } }));
    });

    initReviews(true);

    // CTA + footer
    $$('.cta-bg').forEach(bg => gsap.fromTo(bg, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: bg.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    const fword = $('.f-word');
    if (fword) {
      const fch = SplitText.create(fword, { type: 'chars', charsClass: 'ch', mask: 'chars' }).chars;
      gsap.from(fch, { yPercent: 110, duration: 1.3, stagger: .035, ease: 'expo.out', scrollTrigger: { trigger: fword, start: 'top 95%' } });
    }
    $$('.rule').forEach(r => gsap.fromTo(r, { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: r, start: 'top 92%' } }));

    // Homepage statement: photos in the line open from the centre; then the second photo grows to fill the screen
    const stm = $('.stm');
    if (stm) {
      gsap.from($$('.pill', stm), { clipPath: 'inset(0% 50% 0% 50% round 999px)', duration: 1.3, stagger: .15, ease: 'expo.inOut', scrollTrigger: { trigger: '.stm-h', start: 'top 80%' } });
      gsap.fromTo('.stm-axis', { scaleY: 0, transformOrigin: 'top' }, { scaleY: 1, duration: 1.8, ease: 'expo.inOut', scrollTrigger: { trigger: stm, start: 'top 75%' } });
      const inner = $('.stm-in', stm), layer = $('.stm-layer', stm), px = $('.pill-x', stm), over = $('.stm-over', stm);
      const clip = () => {
        const a = inner.getBoundingClientRect(), b = px.getBoundingClientRect();
        return `inset(${b.top - a.top}px ${a.right - b.right}px ${a.bottom - b.bottom}px ${b.left - a.left}px round ${b.height / 2}px)`;
      };
      stm.classList.add('is-pinned');
      const tl = gsap.timeline({ scrollTrigger: { trigger: stm, start: 'top top', end: '+=200%', pin: true, scrub: .8, invalidateOnRefresh: true } });
      tl.to({}, { duration: .3 })
        .set(layer, { visibility: 'visible' }, .3)
        .fromTo(layer, { clipPath: clip }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 1, ease: 'power3.inOut', immediateRender: false }, .3)
        .fromTo($('img', layer), { scale: 1.3 }, { scale: 1, duration: 1, ease: 'power3.inOut', immediateRender: false }, .3)
        .from(over.children, { yPercent: 40, opacity: 0, duration: .45, ease: 'power2.out' }, 1.05)
        .to({}, { duration: .5 });
    }
    // Services layers: photos wipe up, copy follows
    $$('.layer').forEach(l => {
      const t = gsap.timeline({ scrollTrigger: { trigger: l, start: 'top 88%' } });
      t.from($('.ph', l), { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' })
       .from($('.ph img', l), { scale: 1.2, duration: 1.8, ease: 'expo.out' }, '<.1')
       .from([$('.meta', l), $('p', l)], { y: 24, opacity: 0, duration: 1, stagger: .08, ease: 'expo.out' }, '<.4');
    });

    // O nama: the long line draws down as the page scrolls
    const ax = $('.o-axis-line');
    if (ax) gsap.fromTo(ax, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.o-axis', start: 'top 70%', end: 'bottom bottom', scrub: true } });

    // Desktop: cursor badge over cards
    if (desktop) {
      const cur = $('.cursor');
      const xTo = gsap.quickTo(cur, 'x', { duration: .5, ease: 'power3' }), yTo = gsap.quickTo(cur, 'y', { duration: .5, ease: 'power3' });
      // Shown only while the pointer is really over a [data-cursor] element: checked on every move and
      // on scroll (cards move away under a still pointer), hidden when the pointer leaves the window or the page changes.
      let px = -1, py = -1, on = null;
      const setCur = el => {
        if (el === on) return; on = el;
        if (el) { cur.textContent = el.dataset.cursor; gsap.to(cur, { scale: 1, duration: .5, ease: 'expo.out', overwrite: 'auto' }); }
        else gsap.to(cur, { scale: 0, duration: .35, ease: 'expo.out', overwrite: 'auto' });
      };
      const check = t => setCur(t && t.closest ? t.closest('[data-cursor]') : null);
      addEventListener('mousemove', e => { px = e.clientX; py = e.clientY; xTo(px); yTo(py); check(e.target); }, { passive: true });
      addEventListener('scroll', () => { if (px >= 0) check(document.elementFromPoint(px, py)); }, { passive: true });
      document.documentElement.addEventListener('mouseleave', () => setCur(null));
      addEventListener('blur', () => setCur(null));
      addEventListener('pagehide', () => { on = null; gsap.set(cur, { scale: 0 }); });
      addEventListener('pageshow', () => { on = null; gsap.set(cur, { scale: 0 }); });
    }

    refit(); // re-measure after titles were split into letters
    ScrollTrigger.refresh();
    addEventListener('load', () => ScrollTrigger.refresh());
  }
})();
