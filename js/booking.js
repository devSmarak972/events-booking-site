/* Browse, seating plan, hold timer, waitlist and ticket. Everything is kept in this browser only. */
(function () {
  'use strict';
  var L = window.HallLogic, P = window.Posters;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  function load(k) { try { var v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  var now = L.chicagoNow(), events = L.schedule(now);
  var live = function (x) { return x && L.findEvent(events, x.eventId); };
  var holds = load('qih-holds').filter(live), waits = load('qih-waitlist').filter(live);
  var active = load('qih-active').filter(function (h) { return live(h) && h.expires > Date.now(); })[0] || null;
  var ev = null, picked = [], floor = 0, note = '', shown = null, openTable = '';
  var filt = { type: 'all', date: '' };
  window.Hall = { events: events, now: now };

  /* ---------- poster wall ---------- */
  var wall = $('#bills');
  wall.innerHTML = L.ACTS.map(function (a) {
    var dates = events.filter(function (e) { return e.act.id === a.id; });
    if (!dates.length) return '';
    return '<li class="bill" data-id="' + a.id + '"><button type="button" class="bill-poster" data-ev="' + dates[0].id + '" aria-label="Choose seats for ' + esc(a.title) + ', ' + L.longDate(dates[0].date) + '"><span class="paper">' + P.svg(a, L.shortDate(dates[0].date).replace(' ', ', ')) + '<i class="curl" aria-hidden="true"></i><i class="tape" aria-hidden="true"></i></span></button>' +
      '<div class="bill-info"><h3>' + esc(a.title) + '</h3><p>' + esc(a.blurb) + ' ' + a.ages + '.</p><p class="bill-price">' + (Object.keys(a.price).length > 1 ? 'From ' : '') + L.usd(L.fromPrice(a)) + ', ' + (a.type === 'class' ? 'class' : a.type === 'supper' ? 'seating' : 'show') + ' ' + L.clock12(a.start) + '</p><div class="bill-dates"></div></div></li>';
  }).join('');
  $$('.bill').forEach(function (li) {
    var h = L.hash(li.dataset.id);
    li.style.setProperty('--tilt', ((h % 30) - 15) / 10 + 'deg');
  });
  function dateButtons(li, list) {
    $('.bill-dates', li).innerHTML = list.map(function (e) {
      var left = L.placesLeft(e, holds);
      return '<button type="button" class="date-btn' + (left ? '' : ' full') + '" data-ev="' + e.id + '"><b>' + L.shortDate(e.date) + '</b><span>' + (left ? left + ' left' : 'Full, join waitlist') + '</span></button>';
    }).join('');
  }

  var types = $('.types'), days = $('.days');
  $('.filters').hidden = false;
  types.innerHTML = [['all', 'Everything']].concat(Object.entries(L.TYPES)).map(function (t) { return '<button type="button" data-type="' + t[0] + '" aria-pressed="' + (t[0] === 'all') + '">' + t[1] + '</button>'; }).join('');
  var dayHtml = '';
  for (var i = 0; i < L.DAYS_AHEAD; i++) {
    var iso = L.addDays(now.date, i), some = events.some(function (e) { return e.date === iso; }), sd = L.shortDate(iso).split(' ');
    dayHtml += '<button type="button" data-date="' + iso + '" aria-pressed="false" aria-label="' + L.longDate(iso) + (some ? '' : ', closed') + '"' + (some ? '' : ' class="dark"') + '><span>' + sd[0] + '</span><b>' + sd[2] + '</b><span>' + (some ? sd[1] : 'closed') + '</span></button>';
  }
  days.innerHTML = dayHtml;

  function applyFilter() {
    var list = L.filterEvents(events, filt.type, filt.date);
    var Flip = window.Flip && document.documentElement.classList.contains('motion') ? window.Flip : null;
    var state = Flip && Flip.getState('.bill');
    $$('.bill').forEach(function (li) {
      var mine = list.filter(function (e) { return e.act.id === li.dataset.id; });
      li.hidden = !mine.length;
      if (mine.length) { dateButtons(li, mine); $('.bill-poster', li).dataset.ev = mine[0].id; }
    });
    $$('button', types).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.type === filt.type); });
    $$('button', days).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.date === filt.date); });
    wall.classList.toggle('filtered', filt.type !== 'all' || !!filt.date);
    var none = $('.none'); none.hidden = !!list.length;
    if (!list.length) {
      var next = L.filterEvents(events, filt.type, '').find(function (e) { return e.date > filt.date; }) || events[0];
      none.innerHTML = 'Nothing like that on ' + L.longDate(filt.date) + '. Next up is ' + esc(next.act.title) + ', ' + L.longDate(next.date) + '. <button type="button" class="link" data-reset>Show every night</button>';
    }
    $('.count').textContent = list.length + (list.length === 1 ? ' event' : ' events') + (filt.date ? ' on ' + L.longDate(filt.date) : ' from ' + L.longDate(now.date) + ' to ' + L.longDate(L.addDays(now.date, L.DAYS_AHEAD - 1)));
    if (Flip) Flip.from(state, { duration: 0.7, ease: 'power3.inOut', stagger: 0.02, absolute: true, onEnter: function (els) { return gsap.fromTo(els, { rotation: -14, scale: 0.6, opacity: 0 }, { rotation: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.8)' }); }, onComplete: function () { window.ScrollTrigger.refresh(); } });
  }
  types.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { filt.type = b.dataset.type; applyFilter(); } });
  days.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { filt.date = filt.date === b.dataset.date ? '' : b.dataset.date; applyFilter(); } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ev]'), a = e.target.closest('[data-act]');
    if (e.target.closest('[data-reset]')) { filt = { type: 'all', date: '' }; applyFilter(); }
    if (a) { var id = a.dataset.act; b = { dataset: { ev: (events.find(function (x) { return x.act.id === id && L.placesLeft(x, holds); }) || events.find(function (x) { return x.act.id === id; }) || events[0]).id } }; }
    if (!b) return;
    choose(b.dataset.ev);
    if (window.hallScroll) window.hallScroll('#seats'); else $('#seats').scrollIntoView();
    $('#night').focus({ preventScroll: true });
  });

  /* ---------- plan ---------- */
  var plan = $('#plan'), slip = $('#slip'), night = $('#night');
  night.innerHTML = events.map(function (e) { return '<option value="' + e.id + '">' + L.shortDate(e.date) + ', ' + esc(e.act.title) + '</option>'; }).join('');
  night.addEventListener('change', function () { choose(night.value); });
  L.SEATS.forEach(function (s) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'seat seat-' + s.zone; b.dataset.seat = s.id; b.setAttribute('aria-pressed', 'false');
    b.style.left = s.x / 10 + '%'; b.style.top = s.y / 7.6 + '%';
    var ang = s.zone === 'table' ? Math.atan2(s.y - s.ty, s.x - s.tx) * 180 / Math.PI + 90 : 90;
    b.innerHTML = '<i style="rotate:' + Math.round(ang) + 'deg"></i>';
    plan.appendChild(b);
  });
  // a phone cannot fit 53 finger-sized chairs, so there you tap a table or the bar and pick the chair below
  var tables = {}; L.SEATS.forEach(function (s) { var k = s.table || 'bar'; (tables[k] = tables[k] || []).push(s); });
  Object.keys(tables).forEach(function (k) {
    var b = document.createElement('button'), s = tables[k][0];
    b.type = 'button'; b.className = 'table-btn'; b.dataset.table = k; b.textContent = k === 'bar' ? '' : k;
    b.style.left = (k === 'bar' ? 14 : s.tx / 10) + '%'; b.style.top = (k === 'bar' ? 422 : s.ty) / 7.6 + '%';
    plan.appendChild(b);
  });
  function sight(id) {
    var s = id && L.seatById(id), el = $('.sight');
    el.setAttribute('d', s ? 'M' + s.x + ' ' + s.y + 'L' + (L.MIC.x - 70) + ' ' + L.MIC.y + 'L' + (L.MIC.x + 70) + ' ' + L.MIC.y + 'Z' : '');
  }
  plan.addEventListener('pointerover', function (e) { var b = e.target.closest('.seat'); sight(b && b.dataset.seat); if (b) tell(b.dataset.seat); });
  plan.addEventListener('focusin', function (e) { var b = e.target.closest('.seat'); sight(b && b.dataset.seat); if (b) tell(b.dataset.seat); });
  plan.addEventListener('pointerleave', function () { sight(picked[picked.length - 1]); });
  function tell(id) { var s = L.seatById(id), el = $('.slip-tell'); if (el) el.textContent = s.label + ', ' + s.feet + ' feet from the microphone.'; }
  plan.addEventListener('click', function (e) {
    var tb = e.target.closest('.table-btn'); if (tb) { if (!active && !shown) { openTable = tb.dataset.table; renderSlip(); } return; }
    var b = e.target.closest('.seat'); if (!b || b.getAttribute('aria-disabled') === 'true' || active) return;
    var id = b.dataset.seat, at = picked.indexOf(id);
    if (at >= 0) picked.splice(at, 1);
    else if (picked.length + floor >= L.MAX_SEATS) note = 'You can hold up to ' + L.MAX_SEATS + ' places at once.';
    else { picked.push(id); note = ''; }
    paintPlan(); renderSlip(); tell(id);
    if (window.gsap && document.documentElement.classList.contains('motion')) gsap.fromTo(b.firstChild, { scale: 1.6 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2,.4)' });
  });

  function choose(id) {
    if (active) { if (active.eventId !== id) note = 'You are holding places for another night. Save or release them first.'; id = active.eventId; }
    var next = L.findEvent(events, id) || events[0];
    if (next !== ev) { picked = []; floor = 0; if (!active) note = ''; shown = null; openTable = ''; }
    ev = next;
    if (active) { picked = active.seats.slice(); floor = active.floor; }
    night.value = ev.id;
    var a = ev.act, pr = a.price;
    $('#night-info').textContent = L.longDate(ev.date) + '. Doors ' + L.clock12(ev.doors) + ', starts ' + L.clock12(ev.start) + '. ' + a.ages + '. ' + (pr.floor ? 'Table ' + L.usd(pr.table) + ', bar stool ' + L.usd(pr.stool) + ', standing ' + L.usd(pr.floor) + ', estimated tax included.' : 'Table ' + L.usd(pr.table) + (!a.taxed ? ', no tax on classes.' : ', estimated tax included.'));
    paintPlan(); renderSlip();
  }
  function mineIds() { return [].concat.apply([], holds.filter(function (h) { return h.eventId === ev.id; }).map(function (h) { return h.seats; })); }
  function paintPlan() {
    var mine = mineIds();
    $$('.seat', plan).forEach(function (b) {
      var id = b.dataset.seat, s = L.seatById(id), closed = !ev.act.price[s.zone], taken = L.isTaken(ev, id), own = mine.indexOf(id) >= 0, on = picked.indexOf(id) >= 0;
      b.classList.toggle('closed', closed); b.classList.toggle('taken', taken && !closed && !own); b.classList.toggle('own', own); b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-disabled', closed || taken || own);
      b.setAttribute('aria-label', s.label + ', ' + (closed ? 'not used this night' : own ? 'already held by you' : taken ? 'taken' : L.usd(ev.act.price[s.zone]) + ', ' + s.feet + ' feet from the microphone'));
    });
    var left = L.floorLeft(ev, holds), full = L.STANDING - left, has = !!ev.act.price.floor;
    $('.plan-stand').style.opacity = has ? 1 : 0.15;
    $$('.standers > g').forEach(function (g, i) { g.setAttribute('class', i < full ? 'busy' : i < full + floor ? 'me' : ''); });
    $$('.table-btn', plan).forEach(function (b) {
      var k = b.dataset.table, set = tables[k], free = set.filter(function (s) { return ev.act.price[s.zone] && !L.isTaken(ev, s.id) && mine.indexOf(s.id) < 0; }).length;
      b.setAttribute('aria-label', (k === 'bar' ? 'Bar stools' : 'Table ' + k) + ', ' + free + ' free');
      b.classList.toggle('has', set.some(function (s) { return picked.indexOf(s.id) >= 0; })); b.classList.toggle('none-left', !free);
    });
    sight(picked[picked.length - 1]);
  }
  function chairs() {
    if (!openTable) return '';
    var mine = mineIds();
    return '<div class="chairs"><p>' + (openTable === 'bar' ? 'Bar stools' : 'Table ' + openTable) + '</p>' + tables[openTable].map(function (s) {
      var no = !ev.act.price[s.zone] || L.isTaken(ev, s.id) || mine.indexOf(s.id) >= 0;
      return '<button type="button" data-chair="' + s.id + '" aria-pressed="' + (picked.indexOf(s.id) >= 0) + '"' + (no ? ' disabled' : '') + ' aria-label="' + s.label + (no ? ', taken' : ', ' + L.usd(ev.act.price[s.zone])) + '">' + s.id.replace(/^T\d+-|^B/, '') + '</button>';
    }).join('') + '</div>';
  }

  /* ---------- slip ---------- */
  function lines() {
    var t = L.totals(ev, picked, floor), tab = picked.filter(function (id) { return id[0] === 'T'; }), bar = picked.filter(function (id) { return id[0] === 'B'; }), p = ev.act.price;
    var row = function (n, label, cents) { return n ? '<li><span>' + n + ' ' + label + '</span><span>' + L.usdFull(n * cents) + '</span></li>' : ''; };
    return '<ul class="slip-lines">' + picked.map(function (id) { return '<li class="slip-seat">' + L.seatById(id).label + '</li>'; }).join('') + row(tab.length, 'at a table', p.table) + row(bar.length, 'at the bar', p.stool) + row(floor, 'standing', p.floor) + '</ul>' +
      '<p class="slip-total"><span>Total</span><b>' + L.usdFull(t.total) + '</b></p><p class="slip-tax">' + (t.rate ? 'Includes ' + L.usdFull(t.tax) + ' estimated tax at ' + (t.rate * 100).toFixed(2).replace(/\.?0+$/, '') + '%. No booking fee.' : 'No tax on classes. No booking fee.') + '</p>';
  }
  function contactFields(btn, extra) {
    return '<form class="slip-form" novalidate><p><label for="c-name">Name</label><input id="c-name" name="name" autocomplete="name" aria-describedby="e-name"><span class="err" id="e-name"></span></p><p><label for="c-email">Email</label><input id="c-email" name="email" type="email" autocomplete="email" aria-describedby="e-email"><span class="err" id="e-email"></span></p>' + (extra || '') + '<button class="btn" type="submit">' + btn + '</button></form>';
  }
  function renderSlip() {
    var h = '', left = L.placesLeft(ev, holds), name = '<p class="slip-title">' + esc(ev.act.title) + '</p><p>' + L.longDate(ev.date) + ', ' + L.clock12(ev.start) + '</p>';
    if (shown) {
      h = ticket(shown);
    } else if (active) {
      h = name + '<div class="timer"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="timer-arc" cx="50" cy="50" r="44" pathLength="1" transform="rotate(-90 50 50)"/></svg><b class="timer-num" role="timer"></b><span>These places are yours until the clock runs out.</span></div>' + lines() + contactFields('Save this hold') + '<button type="button" class="link" data-do="release">Release these places</button>';
    } else if (!left) {
      var on = waits.filter(function (w) { return w.eventId === ev.id; });
      h = name + '<p class="slip-big">This night is full.</p>' + (on.length ? '<p>You are on the list for ' + on[0].size + '. It is saved on this device. Online booking is not switched on yet, so nothing was sent to the hall.</p><button type="button" class="link" data-do="unwait">Take me off the list</button>' :
        '<p>Leave your name and how many places you want.</p>' + contactFields('Join the waitlist', '<p><label for="c-size">Places</label><select id="c-size" name="size">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<option' + (n === 2 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select><span class="err" id="e-form"></span></p>'));
    } else {
      var fl = L.floorLeft(ev, holds);
      h = name + '<p class="slip-left">' + left + ' places left</p><p class="slip-tell">' + (picked.length ? '' : '<span class="on-wide">Tap a chair on the plan.</span><span class="on-phone">Tap a table or the bar, then choose a chair.</span>') + '</p>' + chairs() +
        '<div class="quick"><span>Seat us together</span>' + [2, 3, 4].map(function (n) { return '<button type="button" data-best="' + n + '" aria-label="Best ' + n + ' seats together">' + n + '</button>'; }).join('') + '</div>' +
        (fl ? '<div class="quick"><span>Standing, ' + fl + ' left</span><button type="button" data-floor="-1" aria-label="One fewer standing">&minus;</button><output>' + floor + '</output><button type="button" data-floor="1" aria-label="One more standing">+</button></div>' : '') +
        (picked.length + floor ? lines() + '<button class="btn" type="button" data-do="hold">Hold for 8 minutes</button>' : '');
    }
    var mine = holds.filter(function (x) { return x.eventId === ev.id && x !== shown; });
    if (!shown && mine.length) h += '<div class="slip-mine"><p>Saved on this device</p>' + mine.map(function (x) { return '<button type="button" class="link" data-show="' + esc(x.code) + '">' + esc(x.code) + ', ' + (x.seats.length + x.floor) + (x.seats.length + x.floor === 1 ? ' place' : ' places') + '</button>'; }).join('') + '</div>';
    slip.innerHTML = '<p class="slip-note" role="status">' + esc(note) + '</p>' + h;
    tick();
  }
  function ticket(h) {
    var e = L.findEvent(events, h.eventId), t = L.totals(e, h.seats, h.floor), g = L.codeGrid(h.code), r = '';
    g.forEach(function (row, y) { row.forEach(function (v, x) { if (v) r += 'M' + x + ' ' + y + 'h1v1h-1z'; }); });
    var where = h.seats.map(function (id) { return L.seatById(id).label; }).concat(h.floor ? [h.floor + ' standing'] : []).join('. ');
    return '<div class="ticket"><div class="ticket-main"><p class="ticket-hall">Quarter Inch Hall</p><p class="ticket-act">' + esc(e.act.title) + '</p><p>' + L.longDate(e.date) + '<br>Doors ' + L.clock12(e.doors) + ', starts ' + L.clock12(e.start) + '</p><p>' + esc(where) + '</p><p>Held for ' + esc(h.name) + '</p><p>' + L.usdFull(t.total) + ' to pay, estimated tax included</p></div><div class="ticket-stub"><svg viewBox="-2 -2 29 29" role="img" aria-label="Pattern for hold ' + esc(h.code) + ', not scannable"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/><path d="' + r + '"/></svg><b>' + esc(h.code) + '</b></div><p class="ticket-stamp">Hold, not a paid ticket</p></div>' +
      '<p>This hold is saved on this device. Online booking is not switched on yet, so nothing was sent to the hall, nothing was charged, and this will not get you in at the door.</p><button type="button" class="btn" data-do="more">Pick more places</button> <button type="button" class="link" data-do="drop">Delete this hold</button>';
  }
  function tick() {
    if (!active) return;
    var ms = L.msLeft(active, Date.now());
    if (!ms) { active = null; save('qih-active', []); picked = []; floor = 0; note = 'Eight minutes ran out, so those places were released. Pick again.'; paintPlan(); renderSlip(); return; }
    var n = $('.timer-num'), arc = $('.timer-arc');
    if (n) { n.textContent = L.clock(ms); arc.style.strokeDashoffset = 1 - ms / L.HOLD_MS; $('.timer').classList.toggle('low', ms < 60000); }
  }
  setInterval(tick, 500);
  setInterval(function () { // a show that starts while the page is open drops off the wall
    var n = L.chicagoNow(), fresh = L.schedule(n);
    if (fresh.length && fresh[0].id === events[0].id && n.date === now.date) return;
    if (!active) location.reload();
  }, 60000);

  slip.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var d = b.dataset;
    if (d.best) { var s = L.bestSeats(ev, +d.best, holds); note = s.length ? '' : 'There are not ' + d.best + ' seats left together.'; if (s.length) { picked = s; floor = 0; } }
    else if (d.chair) { var at = picked.indexOf(d.chair); if (at >= 0) picked.splice(at, 1); else if (picked.length + floor >= L.MAX_SEATS) note = 'You can hold up to ' + L.MAX_SEATS + ' places at once.'; else { picked.push(d.chair); note = ''; } }
    else if (d.floor) { var f = floor + (+d.floor); if (f >= 0 && f <= L.floorLeft(ev, holds) && picked.length + f <= L.MAX_SEATS) { floor = f; note = ''; } else if (f > 0) note = 'You can hold up to ' + L.MAX_SEATS + ' places at once.'; }
    else if (d.do === 'hold') { note = L.checkPick(ev, picked, floor, holds); if (!note) { active = L.startHold(ev, picked, floor, Date.now()); save('qih-active', [active]); } }
    else if (d.do === 'release') { active = null; save('qih-active', []); picked = []; floor = 0; note = 'Released.'; }
    else if (d.do === 'more') { shown = null; picked = []; floor = 0; }
    else if (d.do === 'drop') { holds = holds.filter(function (x) { return x !== shown; }); save('qih-holds', holds); shown = null; note = 'Hold deleted.'; applyFilter(); }
    else if (d.do === 'unwait') { waits = waits.filter(function (w) { return w.eventId !== ev.id; }); save('qih-waitlist', waits); note = 'You are off the list.'; }
    else if (d.show) { shown = holds.find(function (x) { return x.code === d.show; }) || null; }
    else return;
    var key = d.do ? '' : d.chair ? '[data-chair="' + d.chair + '"]' : d.best ? '[data-best="' + d.best + '"]' : d.floor ? '[data-floor="' + d.floor + '"]' : '';
    paintPlan(); renderSlip();
    var f2 = (key && $(key, slip)) || $('input, .btn', slip); if (f2) f2.focus({ preventScroll: true });
  });
  slip.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, c = { name: f.name.value, email: f.email.value }, errs;
    if (f.size && f.size.value) { c.size = +f.size.value; errs = L.checkWaitlist(ev, holds, c, waits); } else errs = L.checkContact(c);
    ['name', 'email', 'form'].forEach(function (k) { var el = $('#e-' + k, f); if (el) el.textContent = errs[k] || ''; if (f[k] && f[k].setAttribute) f[k].setAttribute('aria-invalid', !!errs[k]); });
    var first = ['name', 'email'].find(function (k) { return errs[k]; });
    if (Object.keys(errs).length) { if (first) f[first].focus(); if (window.gsap) gsap.fromTo($('.btn', f), { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(2,.2)' }); return; }
    if (c.size) {
      waits.push({ eventId: ev.id, name: c.name.trim(), email: c.email.trim(), size: c.size });
      note = save('qih-waitlist', waits) ? 'You are on the waitlist on this device.' : 'This browser blocked saving, so the list will be lost when you leave.';
    } else {
      if (!active || !L.msLeft(active, Date.now())) { tick(); return; }
      var h = { eventId: ev.id, seats: active.seats, floor: active.floor, name: c.name.trim(), email: c.email.trim(), code: L.code(active, c.name.trim()) };
      holds.push(h); shown = h; active = null; save('qih-active', []); picked = []; floor = 0;
      note = save('qih-holds', holds) ? 'Saved on this device.' : 'This browser blocked saving, so the hold will be lost when you leave.';
    }
    paintPlan(); applyFilter(); renderSlip();
    if (shown && window.gsap && document.documentElement.classList.contains('motion')) {
      gsap.timeline().from('.ticket', { clipPath: 'inset(0 0 100% 0)', yPercent: -20, duration: 1.1, ease: 'steps(14)' }).from('.ticket-stub', { rotation: -7, x: -8, transformOrigin: '0 0', duration: 0.6, ease: 'elastic.out(1,.4)' }).from('.ticket-stamp', { scale: 2.6, opacity: 0, duration: 0.25, ease: 'power4.in' }, '-=.3');
    }
    var b = $('.ticket + p + .btn, .btn', slip); if (b) b.focus({ preventScroll: true });
  });

  // the run sheet follows the next concert's real times
  var gig = events.find(function (e) { return e.act.type === 'concert'; }), runs = $$('.runsheet b');
  runs[3].textContent = L.clock12(gig.doors); runs[4].textContent = L.clock12(gig.start);
  applyFilter();
  choose(active ? active.eventId : (events.find(function (e) { return e.act.price.floor && L.placesLeft(e, holds) > 15; }) || events[0]).id);

  /* ---------- light desk ---------- */
  var deskEl = $('.rig-desk');
  deskEl.innerHTML = window.RIG.names.map(function (n, i) { return '<div class="ch"><input type="range" id="ch' + i + '" min="0" max="100" value="' + [80, 35, 95, 60, 20, 70][i] + '"><label for="ch' + i + '"><b style="background:' + window.RIG.gels[i] + '"></b>' + n + '</label></div>'; }).join('');
  window.paintRig = function () {
    if (window.hallRoom) $$('.rig-desk input').forEach(function (inp, i) { window.hallRoom.levels[i] = inp.value / 100; });
  };
  deskEl.addEventListener('input', window.paintRig);
})();
