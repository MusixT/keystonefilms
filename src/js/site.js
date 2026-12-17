/* Dental Haring — behaviour + motion for the original Webflow design.
   Replaces the original inline scripts (Luxy smooth scroll, menu, Splide, language switch)
   and adds the motion: lines draw in, titles rise, images reveal, statement words light up. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var html = document.documentElement, body = document.body;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  setTimeout(function () { if (!window.DH_READY) html.classList.add('no-anim'); }, 4000); // failsafe

  /* ---------- smooth scroll (replaces Luxy) ---------- */
  var lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    if (hasGsap) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0); }
    else { var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }

  /* ---------- menu (desktop + mobile) ---------- */
  var popup = $('.popup-menu');
  var setMenu = function (open) {
    if (!popup) return;
    popup.classList.toggle('menu-open', open);
    body.classList.toggle('overflow__hidden', open);
    $$('.menu-wrapper, .menu-wrapper-mobile').forEach(function (b) { b.setAttribute('aria-expanded', String(open)); b.classList.toggle('is-open', open); });
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open && hasGsap && !reduce) gsap.from($$('.link-menu, .popup-menu .gold-line', popup), { y: 24, opacity: 0, duration: .8, stagger: .04, ease: 'expo.out' });
  };
  $$('.menu-wrapper, .menu-wrapper-mobile').forEach(function (b) {
    b.removeAttribute('id');
    b.setAttribute('role', 'button'); b.setAttribute('tabindex', '0'); b.setAttribute('aria-label', 'Izbornik'); b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', function () { setMenu(!popup.classList.contains('menu-open')); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && popup && popup.classList.contains('menu-open')) setMenu(false); });

  /* ---------- gallery slider (original Splide settings) ---------- */
  if (window.Splide) $$('.slider1').forEach(function (el) {
    new Splide(el, { perPage: 3, perMove: 1, focus: 0, type: 'slide', gap: '1em', arrows: 'slider', pagination: false, speed: 600, dragAngleThreshold: 30, autoWidth: false, rewind: true, rewindSpeed: 400, waitForTransition: false, updateOnMove: true, trimSpace: false,
      breakpoints: { 991: { perPage: 2, gap: '3vw' }, 767: { perPage: 1, gap: '3vw' }, 479: { perPage: 1, gap: '3vw' } } }).mount();
  });

  /* ---------- forms → /api/send.php ---------- */
  var live = /(^|\.)dentalharing\.com$/.test(location.hostname);
  $$('form[data-form]').forEach(function (f) {
    var ts = $('input[name=ts]', f); if (ts) ts.value = Date.now();
    var wrap = f.closest('.w-form'), done = wrap && $('.w-form-done', wrap), fail = wrap && $('.w-form-fail', wrap);
    var btn = $('input[type=submit]', f), label = btn && btn.value;
    f.setAttribute('novalidate', '');
    f.addEventListener('submit', function (e) {
      e.preventDefault(); e.stopImmediatePropagation();
      var bad = $$('[required]', f).filter(function (i) { var v = (i.value || '').trim(); return !v || (i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) || (i.type === 'tel' && v.replace(/\D/g, '').length < 6); });
      $$('.is-invalid', f).forEach(function (i) { i.classList.remove('is-invalid'); });
      if (bad.length) { bad.forEach(function (i) { i.classList.add('is-invalid'); }); bad[0].focus(); return; }
      if (btn) { btn.value = btn.getAttribute('data-wait') || 'Šaljem...'; btn.disabled = true; }
      var finish = function (ok) {
        if (btn) { btn.value = label; btn.disabled = false; }
        if (ok) { f.style.display = 'none'; if (done) done.style.display = 'block'; if (fail) fail.style.display = 'none'; }
        else if (fail) fail.style.display = 'block';
      };
      if (!live) { setTimeout(function () { finish(true); }, 600); return; } // preview: no mail is sent
      fetch(f.getAttribute('action'), { method: 'POST', body: new FormData(f) })
        .then(function (r) { return r.json(); }).then(function (j) { finish(!!j.ok); }).catch(function () { finish(false); });
    }, true);
  });

  /* ---------- motion ---------- */
  // lines draw left → right (vertical ones top → bottom) when they come into view
  var lines = $$('.gold-line, .line-black, .subtitle-line, .line-gold, .gold-line-vertical');
  if (reduce || !('IntersectionObserver' in window)) lines.forEach(function (l) { l.classList.add('is-in'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    lines.forEach(function (l) { if (!l.closest('.popup-menu')) io.observe(l); else l.classList.add('is-in'); });
  }
  window.DH_READY = true;
  if (!hasGsap || reduce) return;
  gsap.registerPlugin(ScrollTrigger);

  var go = function () {
    // page title (DENTAL HARING / PROTETIKA ...): letters rise
    var title = $('.text-size-display');
    if (title && window.SplitText) {
      var chars = SplitText.create(title, { type: 'chars', charsClass: 'ch', mask: 'chars' }).chars;
      gsap.from(chars, { yPercent: 110, duration: 1.3, stagger: .035, ease: 'expo.out', delay: .1 });
    }
    // hero photos settle in, then drift slowly while scrolling
    $$('.parallax-image').forEach(function (im) {
      gsap.fromTo(im, { scale: 1.15 }, { scale: 1, duration: 1.8, ease: 'expo.out', delay: .15 });
      gsap.to(im, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: im.parentElement, start: 'top top', end: 'bottom top', scrub: true } });
    });
    // statement under the title: words light up while scrolling
    $$('p.text-size-h1').forEach(function (p) {
      if (!window.SplitText) return;
      var w = SplitText.create(p, { type: 'words', wordsClass: 'st-word' }).words;
      gsap.to(w, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 82%', end: 'bottom 45%', scrub: true } });
    });
    // section titles: lines rise out of a mask
    $$('h2.text-size-h2, h1.text-size-h2').forEach(function (h) {
      if (!window.SplitText || h.closest('.popup-menu')) return;
      var l = SplitText.create(h, { type: 'lines', mask: 'lines' }).lines;
      gsap.from(l, { yPercent: 105, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
    });
    // photos wipe up from the bottom and settle
    $$('.usluge-image, .long-image, .short-image, .services-image, .team-member, .contact-image, .contact-image-2, .image-6, .cta-image').forEach(function (im) {
      gsap.timeline({ scrollTrigger: { trigger: im, start: 'top 90%' } })
        .from(im, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' })
        .from(im, { scale: 1.15, duration: 1.8, ease: 'expo.out' }, '<.1');
    });
    // body copy rises softly
    $$('section p:not(.text-size-h1), section .text-size-body-large, section .text-size-body, section .text-size-h3').forEach(function (el) {
      if (el.closest('.popup-menu, .is__footer, form, .w-form')) return;
      gsap.from(el, { y: 22, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
    });
    ScrollTrigger.refresh();
    addEventListener('load', function () { ScrollTrigger.refresh(); });
  };
  (document.fonts ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve()).then(go);
})();
