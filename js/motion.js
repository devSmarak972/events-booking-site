/* Motion. Reading text never waits for it: copy, prices and buttons stay put, and headings finish within 400 ms.
   Scroll drives the drawn hall. Nothing is pinned unless GSAP loaded and the visitor has not asked for less motion. */
(function () {
  'use strict';
  var Stills = window.Stills, root = document.documentElement, L = window.HallLogic;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var motion = !reduce && window.gsap && window.ScrollTrigger && window.SplitText && window.Lenis;
  if (motion) root.classList.add('motion');

  (function () { // bulbs round the sign
    var b = document.createElement('div'), h = ''; b.className = 'sign-bulbs';
    for (var i = 0; i <= 18; i++) h += '<i style="left:' + (2 + i * 5.33) + '%;top:3%;--n:' + i % 3 + '"></i><i style="left:' + (2 + i * 5.33) + '%;top:97%;--n:' + (18 - i) % 3 + '"></i>';
    for (i = 1; i < 9; i++) h += '<i style="left:1.8%;top:' + (3 + i * 10.4) + '%;--n:' + i % 3 + '"></i><i style="left:98.2%;top:' + (3 + i * 10.4) + '%;--n:' + (9 - i) % 3 + '"></i>';
    b.innerHTML = h; $('.sign-face').appendChild(b);
  })();

  // the sign already says the name, so the header keeps quiet while the sign is on screen
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { $('.strip').classList.toggle('signed', e[0].isIntersecting); }).observe($('.sign-name'));

  var shows = window.Hall.events.filter(function (e) { return e.act.type !== 'class'; }), next = shows[0];
  var parts = ['day', 'supper', 'classes', 'rules'].map(function (id) { return document.getElementById(id); });
  var hero = $('.hero'), heroStage = $('.hero-stage'), inside = $('.inside'), insideStage = $('.inside-stage'), outside = $('.outside'), outsideStage = $('.outside-stage'), foot = $('.foot');
  var room = null, live = false, gaveUp = false, tries = 0, rule = 0, hosts = { show: heroStage, inside: insideStage, out: outsideStage };
  var mode = '', onHero = function () {}, onInside = function () {};

  /* One hall, one canvas. It moves to whichever of the three places is on screen. */
  function through(el) { var r = el.getBoundingClientRect(), h = innerHeight; return clamp(-r.top / Math.max(1, r.height - h), 0, 1); }
  function across(el) { var r = el.getBoundingClientRect(); return clamp((innerHeight * 0.5 - r.top) / r.height, 0, 1); }
  var tickets = $$('.tickets li');
  function nearest() { var best = 0, d = 1e9, mid = innerHeight * 0.55; tickets.forEach(function (li, i) { var r = li.getBoundingClientRect(), k = Math.abs(r.top + r.height / 2 - mid); if (k <= d + 1) { d = Math.min(d, k); best = i; } }); tickets.forEach(function (li, i) { li.classList.toggle('now', i === best); }); return best; }
  function place() {
    var seen = function (el) { var r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
    var m = seen(hero) ? 'show' : seen(inside) && !(inside.getBoundingClientRect().bottom < innerHeight * 0.5) ? 'inside' : seen(outside) ? 'out' : '', p = 0;
    if (m === 'show') { p = through(hero); onHero(p); }
    if (m === 'inside') { p = across(parts[0]) + across(parts[1]) + across(parts[2]) + across(parts[3]); onInside(p); if (p > 2.8) { rule = nearest(); if (room) room.setRule(rule); } }
    if (m === 'out') { var v = $('#visit').getBoundingClientRect(), f = foot.getBoundingClientRect(), h = innerHeight; p = clamp((h * 0.5 - v.top) / (v.height - h * 0.4), 0, 1) + clamp((h * 0.9 - f.top) / f.height, 0, 1); }
    if (!live) { if (m && (gaveUp || m !== 'show' || p > 0.04)) Stills.show(m, hosts[m], p, rule); if (m) mode = ''; return; }
    if (m && m !== mode) { room.setShow(p, true); room.mount(m, hosts[m]); }
    if (m !== mode) { mode = m; room.run(!!m && !document.hidden); }
    if (m) room.setShow(p);
  }

  /* The live hall, or photographs of it. A lost or refused WebGL context falls back at once and is retried three times. */
  var fonts = document.fonts ? Promise.race([document.fonts.load('800 40px "Big Shoulders"', 'A¼'), new Promise(function (r) { setTimeout(r, 3000); })]) : Promise.resolve();
  var bill = { show: next.act.id, day: window.Hall.events.find(function (e) { return e.act.type === 'concert'; }).act.id };
  Stills.setup(bill, shows.slice(0, 3).map(function (e) { return (L.shortDate(e.date).split(' ')[0] + ' ' + e.act.title.replace(/:.*/, '')).toUpperCase(); }));
  function photos(forGood) {
    if (room) { try { room.kill(); } catch (e) { /* the context is already gone */ } }
    live = false; room = window.hallRoom = null; mode = ''; gaveUp = true; root.classList.remove('room-on');
    if (!forGood && tries < 3) { tries++; setTimeout(open, tries * 2500); }
    place();
  }
  function open() {
    Promise.all([import('./room.js'), fonts]).then(function (a) {
      var old = $('.hero-room') || $('.room-canvas'), cv = document.createElement('canvas');
      if (old) old.remove();
      cv.className = 'hero-room room-canvas'; cv.setAttribute('aria-hidden', 'true'); heroStage.prepend(cv);
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (live) photos(); });
      room = window.hallRoom = a[0].createRoom(cv, bill);
      room.onCrawl(function () { photos(true); });
      window.paintRig(); room.setMarquee(Stills.lines);
      live = true; gaveUp = false; Stills.hide(); root.classList.add('room-on');
      if (motion) { place(); return; }
      stillHall();
    }).catch(function () { live = false; gaveUp = true; place(); });
  }
  // less motion: one still in each place, and the desk still answers
  function stillHall() {
    function still(m, host, p, to) { var cv = room.still(m, host, p), im = to || host.appendChild(new Image()); im.alt = ''; im.src = cv.toDataURL('image/jpeg', 0.86); return im; }
    var desk = still('inside', insideStage, 2.6); still('out', outsideStage, 0.2); room.still('show', heroStage, 0);
    $('.rig-desk').addEventListener('change', function () { if (!live) return; still('inside', insideStage, 2.6, desk); room.still('show', heroStage, 0); });
  }
  document.addEventListener('visibilitychange', function () { if (motion && live) room.run(!!mode && !document.hidden); });
  if (!motion) { addEventListener('scroll', function () { if (!live) place(); }, { passive: true }); addEventListener('resize', function () { if (!live) place(); }); }
  open();

  if (!motion) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  if (window.Flip) gsap.registerPlugin(Flip);
  ScrollTrigger.config({ ignoreMobileResize: true });
  var lenis = new Lenis({ lerp: 0.12 });
  lenis.on('scroll', ScrollTrigger.update); lenis.on('scroll', place); addEventListener('resize', place);
  gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
  gsap.ticker.lagSmoothing(0);
  window.hallScroll = function (sel) { lenis.scrollTo(sel, { duration: 1.2 }); };
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = $(a.getAttribute('href')); if (!t) return;
      e.preventDefault(); lenis.scrollTo(t, { duration: 1.2 });
      t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
    });
  });
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', function (e) { if (room) room.pointer(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); });

  /* strip: hides going down, returns going up, and its rail fills with the page */
  var strip = $('.strip'), cap = $('.strip-rail i');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { gsap.set(cap, { scaleX: s.progress }); if (s.scroll() < 120 || s.getVelocity() < -250) strip.classList.remove('away'); else if (s.direction > 0) strip.classList.add('away'); } });
  $$('.strip li a').forEach(function (a) {
    ScrollTrigger.create({ trigger: a.getAttribute('href'), start: 'top 50%', end: 'bottom 50%', onToggle: function (s) { if (s.isActive) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); } });
  });

  /* marquee: letters drop off the rails and the next ones slide on, one by one, all inside 400 ms */
  var act = next.act, today = next.date === window.Hall.now.date, rows = $$('.sign-row'), shown = 0;
  function wrap(s, n) { var out = ['']; s.toUpperCase().split(' ').forEach(function (w) { var l = out[out.length - 1]; if ((l + ' ' + w).trim().length > n) out.push(w); else out[out.length - 1] = (l + ' ' + w).trim(); }); return out; }
  var name = wrap(act.title.replace(/:.*/, ''), 14);
  var states = [['A LOUD LITTLE', 'ROOM IN LOGAN', 'SQUARE'], [today ? 'TONIGHT' : L.longDate(next.date).split(',')[0].toUpperCase(), name[0] || '', name.slice(1).join(' ')], ['DOORS ' + L.clock12(next.doors).toUpperCase(), (act.type === 'supper' ? 'SUPPER ' : 'SHOW ') + L.clock12(next.start).toUpperCase(), (Object.keys(act.price).length > 1 ? 'FROM ' : 'SEATS ') + L.usd(L.fromPrice(act))]];
  function letters(el, s) { el.textContent = ''; s.split('').forEach(function (c) { var i = document.createElement('i'); i.textContent = c === ' ' ? ' ' : c; el.appendChild(i); }); return $$('i', el); }
  function setSign(n) {
    if (n === shown) return; shown = n;
    rows.forEach(function (r, k) {
      $$('.line.old', r).forEach(function (o) { o.remove(); });
      var old = $('.line', r), off = $$('i', old); if (!off.length) off = letters(old, old.textContent);
      old.classList.add('old');
      var l = document.createElement('span'); l.className = 'line'; r.appendChild(l);
      gsap.killTweensOf(off);
      gsap.to(off, { y: '1.5em', rotation: function (i) { return (i % 2 ? 1 : -1) * 24; }, duration: 0.14, ease: 'power2.in', stagger: { amount: 0.08 }, onComplete: function () { old.remove(); } });
      gsap.from(letters(l, states[n][k]), { x: 520, duration: 0.2, ease: 'power3.out', stagger: { amount: 0.12 }, delay: 0.06 });
    });
  }
  var CUES = [[0, 'Cue 1', 'House lights up'], [0.06, 'Cue 4', 'House lights out'], [0.2, 'Cue 7', 'Curtain'], [0.33, 'Cue 11', 'Front lamps'], [0.42, 'Cue 14', 'Back light and haze'], [0.56, 'Cue 22', 'Color chase'], [0.78, 'Cue 31', 'All lamps, ticket confetti'], [0.94, 'Cue 40', 'House lights up']], cueAt = 0;
  onHero = function (p) {
    setSign(p < 0.06 ? 0 : p < 0.5 ? 1 : p < 0.93 ? 2 : 1);
    var i = 0; CUES.forEach(function (c, n) { if (p >= c[0]) i = n; });
    if (i !== cueAt) { cueAt = i; $('.cue b').textContent = CUES[i][1]; $('.cue span').textContent = CUES[i][2]; }
  };
  gsap.fromTo('.sign', { rotation: 2.4 }, { rotation: 0, duration: 2.4, ease: 'elastic.out(1,.25)' });

  /* run sheet and menu: the line the hall is on gets marked */
  var runs = $$('.runsheet li'), dishes = $$('.courses li');
  onInside = function (p) {
    var r = p < 0.2 ? 0 : p < 0.42 ? 1 : p < 0.62 ? 2 : p < 0.84 ? 3 : 4, d = clamp(Math.floor((p - 1.0) / 0.25), 0, 3);
    runs.forEach(function (li, i) { li.classList.toggle('now', i === r); }); dishes.forEach(function (li, i) { li.classList.toggle('now', i === d); });
    if (p > 1.95 && !taken) { inputs.forEach(function (inp, i) { inp.value = 58 + 42 * Math.sin(p * 14 + i * 1.05); }); window.paintRig(); }
  };
  var inputs = $$('.rig-desk input'), taken = false, deskEl = $('.rig-desk');
  deskEl.addEventListener('pointerdown', function () { taken = true; }); deskEl.addEventListener('keydown', function (e) { if (/Arrow|Page|Home|End/.test(e.key)) taken = true; });

  fonts.then(function () {
    /* headings: each arrives its own way, and is whole within 400 ms */
    function head(sel, by, vars) {
      var t = new SplitText(sel, { type: 'words,chars' });
      gsap.from(t[by], Object.assign({ duration: 0.22, stagger: { amount: 0.14 }, ease: 'power2.out', scrollTrigger: { trigger: sel, start: 'top 100%', once: true } }, vars));
    }
    head('#posters-title', 'chars', { clipPath: 'inset(0 100% 0 0)', rotation: -8 });
    head('#seats-title', 'chars', { rotationX: -80, transformOrigin: '50% 100%', transformPerspective: 600 });
    head('#rules-title', 'words', { rotation: 5, yPercent: 24 });
    head('#day-title', 'words', { rotation: -2, scale: 1.12 });
    head('#supper-title', 'chars', { scaleX: 0.4 });
    head('#desk-title', 'chars', { scaleY: 0.3, transformOrigin: '50% 100%' });
    head('#visit-title', 'chars', { yPercent: 40 });
    head('.foot-name', 'chars', { yPercent: 18, stagger: { amount: 0.14, from: 'center' } });

    /* posters: each sheet rolls down the wall as it comes up from the bottom edge */
    $$('.bill').forEach(function (li) {
      var svg = $('.paper > svg', li), curl = $('.curl', li), paper = $('.paper', li), o = { v: 0.35 };
      var paint = function () { svg.style.clipPath = o.v >= 1 ? 'none' : 'inset(0 -8% ' + (100 - o.v * 100) + '% -8%)'; gsap.set(curl, { y: o.v * paper.offsetHeight, scaleY: 1.2 - o.v, opacity: o.v >= 1 ? 0 : 1 }); };
      ScrollTrigger.create({ trigger: li, start: 'top 100%', once: true, onEnter: function () { gsap.to(o, { v: 1, duration: 0.6, ease: 'power2.inOut', onStart: paint, onUpdate: paint }); } });
    });
    // sheets lift a little in the draft of a fast scroll and settle again
    var sway = gsap.quickTo('.bill-poster', 'y', { duration: 0.5, ease: 'power3' });
    ScrollTrigger.create({ trigger: '.bills', start: 'top bottom', end: 'bottom top', onUpdate: function (s) { sway(clamp(s.getVelocity() / -220, -12, 12)); } });
    ScrollTrigger.addEventListener('scrollEnd', function () { sway(0); });
    var spot = gsap.timeline({ defaults: { ease: 'sine.inOut' }, scrollTrigger: { trigger: '.wall', start: 'top bottom', end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true } });
    [[0.15, 0.06], [0.8, 0.36], [0.25, 0.64], [0.75, 0.94]].forEach(function (k, i) { var v = { x: function () { return innerWidth * k[0]; }, y: function () { return $('.wall').offsetHeight * k[1]; } }; if (i) spot.to('.wall-spot', v); else spot.set('.wall-spot', v); });

    /* seats: the floor is set */
    var plan = $('#plan');
    gsap.timeline({ scrollTrigger: { trigger: plan, start: 'top 92%', once: true } })
      .from('.plan-table', { x: function (i) { return i % 2 ? 420 : -420; }, duration: 0.45, stagger: 0.02, ease: 'power3.out' }, 0)
      .from('.seat i', { x: function (i, el) { return (plan.offsetWidth * 0.93 - el.parentNode.offsetLeft) * 0.6; }, y: function (i, el) { return (plan.offsetHeight * 0.88 - el.parentNode.offsetTop) * 0.6; }, rotation: function (i) { return 120 + i * 20; }, duration: 0.4, stagger: 0.006, ease: 'power3.out' }, 0.08);
    ScrollTrigger.refresh(); place();
  });
})();
