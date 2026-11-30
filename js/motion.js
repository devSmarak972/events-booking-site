/* Motion. Nothing is hidden or pinned unless GSAP loaded and the visitor has not asked for less motion. */
(function () {
  'use strict';
  var root = document.documentElement, L = window.HallLogic;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var motion = !reduce && window.gsap && window.ScrollTrigger && window.SplitText && window.Lenis;
  if (motion) root.classList.add('motion');

  // bulbs round the sign
  (function () {
    var b = document.createElement('div'), h = ''; b.className = 'sign-bulbs';
    for (var i = 0; i <= 24; i++) h += '<i style="left:' + (2 + i * 4) + '%;top:2.6%;--n:' + i % 3 + '"></i><i style="left:' + (2 + i * 4) + '%;top:97.4%;--n:' + (24 - i) % 3 + '"></i>';
    b.innerHTML = h; $('.sign-face').appendChild(b);
  })();

  var room = null, show = 0;
  import('./room.js').then(function (m) {
    room = m.createRoom($('.hero-room'));
    room.setShow(show);
    if (motion) { room.run(true); new IntersectionObserver(function (e) { room.run(e[0].isIntersecting && !document.hidden); }).observe($('.hero')); }
    else { room.still(0); addEventListener('resize', function () { room.still(0); }); }
    root.classList.add('room-on');
  }).catch(function () { /* no WebGL or no network: the drawn room stays */ });

  if (!motion) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  if (window.Flip) gsap.registerPlugin(Flip);
  ScrollTrigger.config({ ignoreMobileResize: true });
  var lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
  gsap.ticker.lagSmoothing(0);
  window.hallScroll = function (sel) { lenis.scrollTo(sel, { duration: 1.5 }); };
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = $(a.getAttribute('href')); if (!t) return;
      e.preventDefault(); lenis.scrollTo(t, { duration: 1.5 });
      t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
    });
  });
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', function (e) { if (room) room.pointer(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); });

  Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 4000); })]).then(start);

  function start() {
    var mm = gsap.matchMedia();
    /* ---------- the fader that tracks the page ---------- */
    var cap = $('.strip-cap');
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { gsap.set(cap, { x: s.progress * (innerWidth - 40) }); } });
    $$('.strip li a').forEach(function (a) {
      ScrollTrigger.create({ trigger: a.getAttribute('href'), start: 'top 50%', end: 'bottom 50%', onToggle: function (s) { if (s.isActive) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); } });
    });

    /* ---------- hero: the marquee, letter by letter, over the show ---------- */
    var next = window.Hall.events.find(function (e) { return e.act.type !== 'class'; }), act = next.act, today = next.date === window.Hall.now.date;
    function wrap(s, n) { var out = ['']; s.toUpperCase().split(' ').forEach(function (w) { var l = out[out.length - 1]; if ((l + ' ' + w).trim().length > n) out.push(w); else out[out.length - 1] = (l + ' ' + w).trim(); }); return out; }
    var name = wrap(act.title.replace(/:.*/, ''), 14), rows = $$('.sign-row');
    var day = today ? 'TONIGHT' : L.longDate(next.date).split(',')[0].toUpperCase();
    var states = [null, [day, name[0] || '', name.slice(1).join(' ')], ['DOORS ' + L.clock12(next.doors).toUpperCase(), 'SHOW ' + L.clock12(next.start).toUpperCase(), (Object.keys(act.price).length > 1 ? 'FROM ' : 'SEATS ') + L.usd(L.fromPrice(act))], ['HOLD A CHAIR', 'BEFORE WE', 'HIT THE LIGHTS']];
    function letters(el, s) { el.textContent = ''; s.split('').forEach(function (c) { var i = document.createElement('i'); i.textContent = c === ' ' ? ' ' : c; el.appendChild(i); }); return $$('i', el); }
    var sets = [rows.map(function (r) { var l = $('.line', r); return letters(l, l.textContent); })];
    for (var k = 1; k < 4; k++) sets.push(rows.map(function (r, i) { var l = document.createElement('span'); l.className = 'line'; r.appendChild(l); var q = letters(l, states[k][i]); gsap.set(q, { x: function () { return innerWidth * 1.1; } }); return q; }));
    gsap.from([].concat.apply([], sets[0]), { yPercent: -160, rotation: function () { return gsap.utils.random(-30, 30); }, duration: 0.7, ease: 'bounce.out', stagger: 0.035, delay: 0.3 });
    gsap.from('.sign', { yPercent: -110, rotation: 3, duration: 1.3, ease: 'elastic.out(.8,.5)' });
    gsap.from('.stub', { rotation: -18, y: 260, duration: 0.9, ease: 'back.out(1.4)', delay: 0.9 });

    var hero = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
    function swap(a, b, at, len) {
      rows.forEach(function (_, i) {
        var out = sets[a][i], inn = sets[b][i];
        out.forEach(function (c, n) { hero.to(c, { y: '1.5em', rotation: (n % 2 ? 1 : -1) * (14 + n * 3), duration: len * 0.22, ease: 'power2.in' }, at + i * len * 0.1 + n / out.length * len * 0.4); });
        inn.forEach(function (c, n) { hero.to(c, { x: 0, duration: len * 0.3, ease: 'power3.out' }, at + len * 0.22 + i * len * 0.1 + n / Math.max(1, inn.length) * len * 0.4); });
      });
    }
    hero.to({}, { duration: 1 }, 0);
    hero.to('.stub', { rotation: 16, y: 520, x: 50, duration: 0.07, ease: 'power2.in' }, 0.015);
    swap(0, 1, 0.04, 0.14);
    var small = innerWidth < 761;
    hero.to('.sign', { scale: small ? 0.74 : 0.56, duration: 0.14, ease: 'power1.inOut' }, 0.24);
    swap(1, 2, 0.47, 0.11);
    swap(2, 3, 0.7, 0.11);
    hero.to('.sign', { rotation: 1.2, duration: 0.2, ease: 'sine.inOut' }, 0.42).to('.sign', { rotation: -1.2, duration: 0.2, ease: 'sine.inOut' }, 0.62).to('.sign', { rotation: 0, duration: 0.14 }, 0.82).to('.sign', { yPercent: -125, duration: 0.07, ease: 'power2.in' }, 0.93);
    var CUES = [[0, 'Cue 1', 'House lights up, doors open'], [0.06, 'Cue 4', 'House to half, then out'], [0.2, 'Cue 7', 'Footlights glow, curtain go'], [0.33, 'Cue 11', 'Front cans, one at a time'], [0.42, 'Cue 14', 'Back light, haze on'], [0.56, 'Cue 22', 'Chase, colors, crowd up'], [0.78, 'Cue 31', 'All in, ticket confetti'], [0.94, 'Cue 40', 'House lights up, thank you']];
    var cueAt = 0, cueB = $('.cue b'), cueS = $('.cue span');
    hero.eventCallback('onUpdate', function () {
      var p = hero.progress(); show = p; if (room) room.setShow(p);
      if (small) $('.cue').style.opacity = p > 0.09 && p < 0.97 ? 1 : 0;
      var i = 0; CUES.forEach(function (c, n) { if (p >= c[0]) i = n; });
      if (i !== cueAt) { cueAt = i; cueB.textContent = CUES[i][1]; cueS.textContent = CUES[i][2]; gsap.fromTo('.cue', { scaleY: 0.2 }, { scaleY: 1, duration: 0.3, ease: 'back.out(3)' }); }
    });
    if (small) $('.cue').style.opacity = 0;

    /* ---------- posters: pasted up from the top, the roll running down the sheet ---------- */
    var t1 = new SplitText('#posters-title', { type: 'words,chars' });
    gsap.from(t1.chars, { clipPath: 'inset(0 100% 0 0)', rotation: -9, yPercent: 14, stagger: 0.05, ease: 'power2.out', scrollTrigger: { trigger: '.wall', start: 'top 80%', end: 'top 15%', scrub: 0.5 } });
    gsap.from('.types button', { rotation: function (i) { return i % 2 ? 24 : -24; }, scale: 0, stagger: 0.08, duration: 0.5, ease: 'back.out(2)', scrollTrigger: { trigger: '.filters', start: 'top 88%' } });
    gsap.from('.days button', { rotationX: -100, opacity: 0, stagger: 0.025, duration: 0.6, ease: 'back.out(1.6)', transformPerspective: 500, scrollTrigger: { trigger: '.days', start: 'top 92%' } });
    $$('.bill').forEach(function (li, i) {
      var svg = $('.paper svg', li), curl = $('.curl', li), paper = $('.paper', li), o = { v: 0 };
      var paint = function () { svg.style.clipPath = 'inset(0 -8% ' + (100 - o.v * 108) + '% -8%)'; gsap.set(curl, { y: o.v * paper.offsetHeight, scaleY: 1 - o.v * 0.8, opacity: o.v > 0.985 ? 0 : 1 }); };
      paint();
      gsap.to(o, { v: 1, ease: 'none', onUpdate: paint, scrollTrigger: { trigger: li, start: 'top ' + (96 - (i % 4) * 5) + '%', end: 'top ' + (46 - (i % 4) * 5) + '%', scrub: 0.4 } });
      gsap.from($$('h3, p, .bill-dates', li), { clipPath: 'inset(0 100% 0 0)', stagger: 0.08, duration: 0.6, ease: 'steps(8)', scrollTrigger: { trigger: $('h3', li), start: 'top 96%' } });
    });
    var flap = gsap.quickTo('.bill-poster', 'skewY', { duration: 0.5, ease: 'power3' });
    ScrollTrigger.create({ trigger: '.bills', start: 'top bottom', end: 'bottom top', onUpdate: function (s) { flap(gsap.utils.clamp(-4, 4, s.getVelocity() / -500)); } });
    ScrollTrigger.addEventListener('scrollEnd', function () { flap(0); });

    /* ---------- seats: the room is set, chairs come off a stack, tables roll in ---------- */
    var t2 = new SplitText('#seats-title', { type: 'words,chars' });
    gsap.from(t2.chars, { rotationX: -100, transformOrigin: '50% 100%', transformPerspective: 600, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '.seats', start: 'top 78%', end: 'top 20%', scrub: 0.5 } });
    var plan = $('#plan'), seatTl = gsap.timeline({ scrollTrigger: { trigger: plan, start: 'top 82%', end: 'top 8%', scrub: 0.6 } });
    seatTl.from('.plan-table', { x: function (i) { return i % 2 ? 900 : -700; }, rotation: function (i) { return i % 2 ? 300 : -300; }, svgOrigin: function (i, el) { var c = $('circle', el); return c.getAttribute('cx') + ' ' + c.getAttribute('cy'); }, duration: 0.5, stagger: 0.03, ease: 'power2.out' }, 0)
      .from('.seat i', { x: function (i, el) { return plan.offsetWidth * 0.93 - el.parentNode.offsetLeft; }, y: function (i, el) { return plan.offsetHeight * 0.88 - el.parentNode.offsetTop; }, rotation: function (i) { return 180 + i * 20; }, duration: 0.5, stagger: 0.012, ease: 'power2.out' }, 0.12)
      .from('.standers > g', { opacity: 0, duration: 0.05, stagger: 0.008 }, 0.5);
    gsap.from('.slip', { yPercent: -18, clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'steps(12)', scrollTrigger: { trigger: '.slip', start: 'top 82%' } });

    /* ---------- load-in: one cable runs through the day and powers each thing up ---------- */
    var cableSvg = $('.day-cable'), dayEl = $('.day');
    var t3 = new SplitText('#day-title', { type: 'words' });
    gsap.from(t3.words, { opacity: 0.12, duration: 0.5, ease: 'steps(3)', stagger: { each: 0.18 }, scrollTrigger: { trigger: '#day-title', start: 'top 78%', end: 'top 30%', scrub: 0.3 } });
    var cableST;
    function layCable() {
      if (cableST) cableST.kill();
      var box = dayEl.getBoundingClientRect(), w = box.width, h = box.height, m = w < 761;
      cableSvg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); cableSvg.setAttribute('preserveAspectRatio', 'none');
      var x0 = m ? w - 40 : w * 0.9, mid = m ? 14 : w / 2, d = 'M' + x0 + ' -20', pts = [], lis = $$('.day-list li');
      lis.forEach(function (li, i) {
        var r = li.getBoundingClientRect(), t = r.top - box.top, y = $('h3', li).getBoundingClientRect().top - box.top + 20, e = t + r.height;
        // loose swing in the gap between two rows, straight past the words
        if (!i) d += ' C' + x0 + ' ' + t * 0.55 + ' ' + mid + ' ' + t * 0.6 + ' ' + mid + ' ' + t;
        d += ' L' + mid + ' ' + e;
        var n = lis[i + 1];
        if (n) {
          var g = n.getBoundingClientRect().top - box.top, sx = m ? w * 0.8 : i % 2 ? w * 0.1 : w * 0.9, h2 = (g - e) / 2;
          d += ' C' + mid + ' ' + (e + h2) + ' ' + sx + ' ' + (e - h2 * 0.2) + ' ' + sx + ' ' + (e + h2) + ' S' + mid + ' ' + (g - h2) + ' ' + mid + ' ' + g;
        }
        pts.push(y);
      });
      d += ' L' + mid + ' ' + (h + 30);
      cableSvg.innerHTML = '<path d="' + d + '" fill="none" stroke="#1b0a19" stroke-width="20" pathLength="1" class="cb"/><path d="' + d + '" fill="none" stroke="#e23b28" stroke-width="12" stroke-linecap="round" pathLength="1" class="cb"/><path d="' + d + '" fill="none" stroke="#ff8f77" stroke-width="2.5" pathLength="1" class="cb" transform="translate(-3 -2)"/><g class="jack"><path d="M-70 -10h34v20h-34z" fill="#1b1018"/><path d="M-36 -17h52v34h-52z" fill="#c8ced1"/><path d="M-26 -17v34M-14 -17v34M-2 -17v34" stroke="#8d979c" stroke-width="3"/><path d="M16 -8h34v16h-34z" fill="#e9c77f"/><path d="M50 -8h5v16h-5z" fill="#1b1018"/><path d="M55 -8h14l12 8-12 8H55z" fill="#e9c77f"/></g>';
      var paths = $$('.cb', cableSvg), jack = $('.jack', cableSvg), p = paths[0], len = p.getTotalLength();
      paths.forEach(function (q) { q.style.strokeDasharray = 1; });
      // scroll maps to height on the page, so the plug stays in view as it runs
      var table = []; for (var i = 0; i <= 400; i++) table.push(p.getPointAtLength(len * i / 400).y);
      for (i = 1; i <= 400; i++) table[i] = Math.max(table[i], table[i - 1] + 0.01);
      var at = function (y) { for (var i = 1; i <= 400; i++) if (table[i] >= y) return (i - 1 + (y - table[i - 1]) / (table[i] - table[i - 1])) / 400; return 1; };
      var cur = { y: 0 };
      var draw = function () {
        var u = gsap.utils.clamp(0, 1, at(cur.y)), q = p.getPointAtLength(len * u), b = p.getPointAtLength(Math.max(0, len * u - 6));
        paths.forEach(function (c) { c.style.strokeDashoffset = 1 - u; });
        jack.setAttribute('transform', 'translate(' + q.x + ' ' + q.y + ') rotate(' + Math.atan2(q.y - b.y, q.x - b.x) * 57.3 + ')' + (m ? ' scale(.6)' : ''));
        $$('.day-list li').forEach(function (li, i) { li.classList.toggle('live', cur.y >= pts[i] - 4); });
      };
      draw();
      cableST = ScrollTrigger.create({ trigger: dayEl, start: 'top 62%', end: 'bottom 62%', onUpdate: function (s) { gsap.to(cur, { y: s.progress * h, duration: 0.45, ease: 'power2.out', overwrite: true, onUpdate: draw }); } });
    }
    layCable();
    var lastW = innerWidth; addEventListener('resize', function () { if (innerWidth !== lastW) { lastW = innerWidth; layCable(); } });
    var st = function (sel, start, end) { return { trigger: sel, start: start || 'top 85%', end: end || 'center 45%', scrub: 0.5 }; };
    gsap.from('.case-lid', { scaleY: 0, duration: 1, scrollTrigger: st('[data-gear=case]') });
    gsap.from('.case-amp', { y: 90, opacity: 0, duration: 1, scrollTrigger: st('[data-gear=case]') });
    gsap.from('[data-gear=case] svg', { x: function () { return -innerWidth * 0.4; }, rotation: -5, ease: 'power2.out', scrollTrigger: st('[data-gear=case]', 'top 98%', 'top 50%') });
    gsap.from('[data-gear=mic] svg > g:nth-of-type(2)', { rotation: 70, svgOrigin: '268 300', ease: 'back.out(1.5)', scrollTrigger: st('[data-gear=mic]') });
    gsap.fromTo('.waves path', { opacity: 0.1, x: 26 }, { opacity: 1, x: -10, stagger: { each: 0.16, repeat: -1, yoyo: true }, duration: 0.5, ease: 'sine.inOut' });
    gsap.fromTo('.cone', { scale: 0.95 }, { scale: 1.07, duration: 0.16, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.fromTo('.leds rect', { opacity: 0.18 }, { opacity: 1, duration: 0.12, stagger: { each: 0.045, repeat: -1, repeatDelay: 0.28, yoyo: true } });
    gsap.from('[data-gear=wedge] svg', { rotation: 14, y: 120, transformOrigin: '50% 100%', scrollTrigger: st('[data-gear=wedge]') });
    gsap.to('.spin', { rotation: -540, ease: 'none', scrollTrigger: st('[data-gear=roll]', 'top bottom', 'bottom top') });
    gsap.from('.par-beam', { opacity: 0, ease: 'steps(4)', scrollTrigger: st('[data-gear=par]', 'top 60%', 'top 30%') });
    gsap.fromTo('.par-head', { rotation: -9, svgOrigin: '225 110' }, { rotation: 9, svgOrigin: '225 110', duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    $$('.day-text').forEach(function (el, i) { gsap.from(el, { x: i % 2 ? 140 : -140, rotation: i % 2 ? 3 : -3, ease: 'none', scrollTrigger: st(el, 'top 100%', 'top 60%') }); });

    /* ---------- supper: the board turns, one course at a time ---------- */
    var t4 = new SplitText('#supper-title', { type: 'lines,chars' });
    gsap.from(t4.lines, { clipPath: 'inset(0 50% 0 50%)', stagger: 0.15, ease: 'none', scrollTrigger: { trigger: '.supper', start: 'top 75%', end: 'top 10%', scrub: 0.4 } });
    var items = $$('.courses li'), plates = $$('.plate-in');
    var turn = gsap.timeline({ defaults: { ease: 'power1.inOut', duration: 1 }, scrollTrigger: { trigger: '.supper', start: 'top top', end: 'bottom bottom', scrub: 0.6, onUpdate: function (s) { course(Math.min(3, Math.floor(s.progress * 4))); } } });
    function course(n) { items.forEach(function (li, i) { li.classList.toggle('now', i === n); }); }
    course(0);
    var desk = innerWidth > 760, base = desk ? 0 : 90;
    var spinTo = { a: base }, board = $('.turn');
    function spin() { board.setAttribute('transform', 'rotate(' + spinTo.a + ')'); plates.forEach(function (p) { p.setAttribute('transform', 'rotate(' + -spinTo.a + ')'); }); }
    spin(); turn.eventCallback('onUpdate', spin);
    [1, 2, 3].forEach(function (n) { turn.to(spinTo, { a: base - n * 90 }, (n - 1) * 1.3 + 0.35); });
    turn.to({}, { duration: 0.5 });
    gsap.from('.lazy', { rotation: 60, scale: 0.6, x: function () { return innerWidth * 0.4; }, ease: 'power2.out', scrollTrigger: { trigger: '.supper', start: 'top 95%', end: 'top top', scrub: 0.5 } });
    plates.forEach(function (p, i) { gsap.from(p.parentNode, { scale: 0, transformOrigin: '50% 50%', ease: 'back.out(1.6)', scrollTrigger: { trigger: '.supper', start: 'top ' + (60 - i * 12) + '%', end: 'top ' + (30 - i * 12) + '%', scrub: 0.4 } }); });
    gsap.to('.candle-glow', { scale: 1.2, opacity: 0.5, transformOrigin: '50% 50%', duration: 0.5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.to('.flame', { scaleY: 1.3, scaleX: 0.8, transformOrigin: '50% 80%', duration: 0.28, repeat: -1, yoyo: true, ease: 'sine.inOut' });

    /* ---------- desk: scroll rides the faders until you take over ---------- */
    var t5 = new SplitText('#desk-title', { type: 'words,chars' });
    gsap.from(t5.chars, { scaleY: function (i) { return 0.15 + Math.abs(Math.sin(i * 0.9)) * 0.5; }, transformOrigin: '50% 100%', stagger: 0.03, ease: 'sine.inOut', scrollTrigger: { trigger: '.desk', start: 'top 80%', end: 'top 15%', scrub: 0.5 } });
    var inputs = $$('.rig-desk input'), taken = false;
    $('.rig-desk').addEventListener('pointerdown', function () { taken = true; }); $('.rig-desk').addEventListener('keydown', function (e) { if (/Arrow|Page|Home|End/.test(e.key)) taken = true; });
    ScrollTrigger.create({ trigger: '.rig', start: 'top bottom', end: 'bottom top', onUpdate: function (s) { if (taken) return; inputs.forEach(function (inp, i) { inp.value = 50 + 50 * Math.sin(s.progress * 15 + i * 1.05); }); window.paintRig(); } });
    gsap.from('.rig-can', { y: -190, stagger: 0.08, ease: 'bounce.out', duration: 0.9, scrollTrigger: { trigger: '.rig', start: 'top 70%' } });
    gsap.fromTo('.rig-beam', { x: function (i) { return -70 + i * 12; } }, { x: function (i) { return 70 - i * 12; }, duration: 3, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.2 });
    gsap.from('.ch', { y: 120, stagger: 0.06, ease: 'power2.out', scrollTrigger: { trigger: '.rig-desk', start: 'top 100%', end: 'top 60%', scrub: 0.4 } });

    /* ---------- rules: the reel pays out, tickets tear ---------- */
    var t6 = new SplitText('#rules-title', { type: 'words' });
    gsap.from(t6.words, { rotation: function (i) { return i % 2 ? 7 : -7; }, yPercent: 60, clipPath: 'inset(0 0 100% 0)', stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.rules', start: 'top 75%', end: 'top 20%', scrub: 0.4 } });
    gsap.to('.reel', { rotation: 900, ease: 'none', scrollTrigger: { trigger: '.rules', start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
    $$('.tickets li').forEach(function (li, i) {
      var s = i % 2 ? -1 : 1;
      gsap.timeline({ scrollTrigger: { trigger: li, start: 'top 100%', end: 'top 12%', scrub: 0.4 } })
        .fromTo(li, { clipPath: 'inset(0 0 100% 0)', rotationX: -70, transformPerspective: 900, transformOrigin: '50% 0' }, { clipPath: 'inset(-10% -10% -10% -10%)', rotationX: 0, duration: 0.4, ease: 'power1.out' })
        .to(li, { duration: 0.2 }).to(li, { rotation: s * 2.2, x: s * 14, duration: 0.4, ease: 'back.out(3)' });
    });

    /* ---------- street: dusk falls, windows come on, the train goes over ---------- */
    var str = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.visit', start: 'top 90%', end: 'bottom 60%', scrub: 0.5 } });
    str.fromTo('.dusk', { opacity: 0 }, { opacity: 1, duration: 0.7 }, 0.05).fromTo('.train', { x: -1750, y: 110 }, { x: 1700, y: 110, duration: 1, ease: 'sine.inOut' }, 0).fromTo('.lit', { opacity: 0 }, { opacity: 1, duration: 0.04, ease: 'steps(2)', stagger: { amount: 0.5, from: 'random' } }, 0.2).fromTo('.spill', { opacity: 0 }, { opacity: 0.34, duration: 0.3 }, 0.5).fromTo('.far', { x: 60 }, { x: -60, duration: 1 }, 0);
    gsap.to('.train', { y: 112, duration: 0.09, repeat: -1, yoyo: true });
    var t7 = new SplitText('#visit-title', { type: 'words,chars' });
    gsap.from(t7.chars, { opacity: 0.1, color: '#e9b949', stagger: 0.04, ease: 'steps(2)', scrollTrigger: { trigger: '.visit-card', start: 'top 85%', end: 'top 35%', scrub: 0.3 } });
    gsap.from('.visit-card dl div', { x: 90, rotation: 2, stagger: 0.1, scrollTrigger: { trigger: '.visit-card', start: 'top 70%', end: 'top 25%', scrub: 0.4 } });

    /* ---------- footer: the ghost light, and a pool of light that follows the pointer ---------- */
    var t8 = new SplitText('.foot-name', { type: 'chars' });
    gsap.from(t8.chars, { opacity: 0.08, yPercent: 30, rotationX: 60, transformPerspective: 700, stagger: { each: 0.06, from: 'center' }, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top 60%', end: 'bottom bottom', scrub: 0.4 } });
    gsap.from('.ghost', { rotation: 24, y: 160, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.foot', start: 'top 85%', end: 'top 15%', scrub: 0.5 } });
    var glow = $('.foot-glow'), foot = $('.foot'), bulb = $('.ghost-bulb');
    function rest() { var f = foot.getBoundingClientRect(), b = bulb.getBoundingClientRect(); return [b.left - f.left + b.width / 2, b.top - f.top + b.height / 2]; }
    var gx = gsap.quickTo(glow, 'x', { duration: 0.9, ease: 'power3' }), gy = gsap.quickTo(glow, 'y', { duration: 0.9, ease: 'power3' });
    var park = function () { var r = rest(); gx(r[0]); gy(r[1]); };
    ScrollTrigger.create({ trigger: foot, start: 'top bottom', end: 'bottom top', onUpdate: park });
    foot.addEventListener('pointermove', function (e) { var f = foot.getBoundingClientRect(); gx(e.clientX - f.left); gy(e.clientY - f.top); });
    foot.addEventListener('pointerleave', park);
    gsap.to(glow, { opacity: 0.82, duration: 0.13, repeat: -1, yoyo: true, repeatDelay: 0.6, ease: 'steps(2)' });

    ScrollTrigger.refresh();
  }
})();
