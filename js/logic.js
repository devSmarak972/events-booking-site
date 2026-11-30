/* Pure rules for the calendar, the seating map, holds, totals and the waitlist. No DOM. Runs in the browser and in node.
   Dates are Chicago wall-clock strings (YYYY-MM-DD and HH:MM), so daylight saving never shifts a show. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HallLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TZ = 'America/Chicago';
  var DAYS_AHEAD = 28;
  var MAX_SEATS = 6;
  var HOLD_MS = 8 * 60 * 1000;
  var STANDING = 60;
  // shortcut: one estimate for every taxed night, replace with a tax table before anyone is charged
  var ESTIMATED_TAX_RATE = 0.09;

  var CLOSED = ['12-24', '12-25', '01-01'];
  var TYPES = { concert: 'Concerts', comedy: 'Comedy', supper: 'Supper clubs', class: 'Classes' };

  // weekday: 0 Sunday to 6 Saturday. slot picks which alternate week it plays. Prices are cents, estimated tax included.
  var ACTS = [
    { id: 'salt-lick', title: 'Salt Lick Telegraph', type: 'concert', weekday: 4, slot: 1, doors: '19:00', start: '20:00', ages: '21 and over', taxed: true, price: { table: 3200, stool: 2600, floor: 2200 },
      blurb: 'Five-piece honky-tonk with pedal steel, upright bass and a telegraph key on one song.' },
    { id: 'swans', title: 'The Municipal Swans', type: 'concert', weekday: 5, slot: 0, doors: '19:00', start: '20:00', ages: '18 and over', taxed: true, price: { table: 3600, stool: 3000, floor: 2500 },
      blurb: 'Chamber pop for voice, harmonium and string trio. They bring their own music stands.' },
    { id: 'grackle', title: 'Grackle Court', type: 'concert', weekday: 6, slot: 0, doors: '20:00', start: '21:00', ages: '18 and over', taxed: true, price: { table: 3000, stool: 2600, floor: 2000 },
      blurb: 'Three people, two bass amps, forty minutes. We hand out earplugs at the door.' },
    { id: 'odile', title: 'Odile Fontaine Quartet', type: 'concert', weekday: 3, slot: 0, doors: '18:30', start: '19:30', ages: 'All ages', taxed: true, price: { table: 3400, stool: 2800, floor: 2200 },
      blurb: 'Trumpet, piano, bass and drums. Two sets with a half hour between them.' },
    { id: 'tuba', title: 'Tuba Repair Society', type: 'concert', weekday: 6, slot: 1, doors: '19:00', start: '20:00', ages: 'All ages', taxed: true, price: { table: 3000, stool: 2600, floor: 2200 },
      blurb: 'Nine-piece street brass. They start at the front door and walk in through the crowd.' },
    { id: 'moth', title: 'Moth Radio', type: 'concert', weekday: 5, slot: 1, doors: '20:00', start: '21:00', ages: '18 and over', taxed: true, price: { table: 3200, stool: 2800, floor: 2300 },
      blurb: 'Slow organ, tape echo and an oil-wheel projector pointed at the back wall.' },
    { id: 'late-slip', title: 'Tardy Slip', type: 'comedy', weekday: 4, slot: 0, doors: '19:00', start: '20:00', ages: '18 and over', taxed: true, price: { table: 2400, stool: 2000, floor: 1600 },
      blurb: 'Six comics, ten minutes each. Arrive after eight and the host writes you one.' },
    { id: 'nadia', title: 'Nadia Quill: Adult Supervision', type: 'comedy', weekday: 3, slot: 1, doors: '18:30', start: '19:30', ages: '16 and over', taxed: true, price: { table: 2800, stool: 2400, floor: 2000 },
      blurb: 'One hour on being the only grown-up in a house of three grown-ups.' },
    { id: 'lakefront', title: 'Lakefront Supper', type: 'supper', weekday: 0, slot: 0, doors: '17:00', start: '17:30', ages: 'All ages', taxed: true, price: { table: 7800 },
      blurb: 'Four courses at shared tables. Smoked whitefish, rye and a pie. Piano between plates.' },
    { id: 'dumpling', title: 'Dumpling Cabaret', type: 'supper', weekday: 0, slot: 1, doors: '17:00', start: '17:30', ages: 'All ages', taxed: true, price: { table: 7200 },
      blurb: 'Twelve dumplings in four rounds, with a magician, a tap dancer and a saw player.' },
    { id: 'solder', title: 'Solder Your Own Cable', type: 'class', weekday: 2, slot: 0, doors: '18:15', start: '18:30', ages: '14 and over', taxed: false, price: { table: 5500 },
      blurb: 'Two hours at the bench. You leave with a ten foot guitar cable you made.' },
    { id: 'desk', title: 'First Night on the Desk', type: 'class', weekday: 2, slot: 1, doors: '18:15', start: '18:30', ages: '14 and over', taxed: false, price: { table: 4500 },
      blurb: 'Run our lighting desk for an evening. Patch, focus, then busk three songs.' }
  ];

  function toUTC(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    var d = new Date(iso + 'T00:00:00Z');
    return isNaN(d) || d.toISOString().slice(0, 10) !== iso ? null : d;
  }
  function addDays(iso, n) { return new Date(toUTC(iso).getTime() + n * 864e5).toISOString().slice(0, 10); }
  function weekday(iso) { return toUTC(iso).getUTCDay(); }

  function chicagoNow(date) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(date || new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { date: p.year + '-' + p.month + '-' + p.day, time: p.hour + ':' + p.minute };
  }

  // Weeks run Monday to Sunday, counted from a Monday in 1970.
  function weekSlot(iso) { return Math.floor((toUTC(iso).getTime() / 864e5 + 3) / 7) % 2; }

  function schedule(now, days) {
    var out = [];
    for (var i = 0; i < (days || DAYS_AHEAD); i++) {
      var date = addDays(now.date, i);
      if (CLOSED.indexOf(date.slice(5)) >= 0) continue;
      ACTS.forEach(function (a) {
        if (a.weekday !== weekday(date) || a.slot !== weekSlot(date)) return;
        if (i === 0 && a.start <= now.time) return; // already started
        out.push({ id: a.id + '_' + date, act: a, date: date, doors: a.doors, start: a.start });
      });
    }
    return out;
  }

  function filterEvents(events, type, date) {
    return events.filter(function (e) { return (!type || type === 'all' || e.act.type === type) && (!date || e.date === date); });
  }

  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }

  /* The room on a 1000 by 760 plan. Stage across the top, bar down the left, standing floor at the back. */
  var MIC = { x: 560, y: 92 };
  var FEET_PER_UNIT = 0.056;
  var SEATS = (function () {
    var s = [], rows = [[268, [290, 470, 650, 830]], [420, [290, 470, 650, 830]], [560, [380, 560, 740]]], n = 0;
    rows.forEach(function (r) {
      r[1].forEach(function (x) {
        n++;
        [[-33, -33], [33, -33], [-33, 33], [33, 33]].forEach(function (o, k) {
          s.push({ id: 'T' + n + '-' + (k + 1), zone: 'table', table: n, tx: x, ty: r[0], x: x + o[0], y: r[0] + o[1], label: 'Table ' + n + ', chair ' + (k + 1) });
        });
      });
    });
    for (var i = 0; i < 9; i++) s.push({ id: 'B' + (i + 1), zone: 'stool', x: 140, y: 222 + i * 50, label: 'Bar stool ' + (i + 1) });
    s.forEach(function (q) { q.feet = Math.round(Math.hypot(q.x - MIC.x, q.y - MIC.y) * FEET_PER_UNIT); });
    return s;
  })();
  var CAPACITY = SEATS.length + STANDING;

  function seatById(id) { return SEATS.find(function (s) { return s.id === id; }) || null; }

  function findEvent(events, id) { return events.find(function (e) { return e.id === id; }) || null; }

  // How full a night already is, 0 to 1. Grackle Court always sells out, so do about one in seven of the rest.
  function fill(event) {
    var h = hash(event.id);
    if (h % 7 === 0 || event.act.id === 'grackle') return 1;
    return 0.25 + (h % 50) / 100;
  }
  function isTaken(event, seatId) {
    var s = seatById(seatId);
    if (!s || !event.act.price[s.zone]) return true;
    return hash(event.id + seatId) % 1000 < fill(event) * 1000;
  }
  function ownIds(holds, eventId) {
    return holds.filter(function (h) { return h.eventId === eventId; });
  }
  function floorLeft(event, holds) {
    if (!event.act.price.floor) return 0;
    var mine = ownIds(holds || [], event.id).reduce(function (n, h) { return n + h.floor; }, 0);
    return Math.max(0, STANDING - Math.round(STANDING * fill(event)) - mine);
  }
  function seatsLeft(event, holds) {
    var mine = [].concat.apply([], ownIds(holds || [], event.id).map(function (h) { return h.seats; }));
    return SEATS.filter(function (s) { return !isTaken(event, s.id) && mine.indexOf(s.id) < 0; });
  }
  function placesLeft(event, holds) { return seatsLeft(event, holds).length + floorLeft(event, holds); }

  function checkPick(event, seats, floor, holds) {
    var n = seats.length + floor;
    if (!n) return 'Pick at least one place.';
    if (n > MAX_SEATS) return 'You can hold up to ' + MAX_SEATS + ' places at once.';
    if (!Number.isInteger(floor) || floor < 0 || floor > floorLeft(event, holds)) return 'There are not that many standing places left.';
    if (new Set(seats).size !== seats.length) return 'A seat is picked twice.';
    var free = seatsLeft(event, holds).map(function (s) { return s.id; });
    if (seats.some(function (id) { return free.indexOf(id) < 0; })) return 'One of those seats has gone. Pick another.';
    return '';
  }

  // Nearest free group: all at one table when possible, otherwise closest to the microphone.
  function bestSeats(event, n, holds) {
    var free = seatsLeft(event, holds), byTable = {};
    free.forEach(function (s) { if (s.table) (byTable[s.table] = byTable[s.table] || []).push(s); });
    var near = function (a, b) { return a.feet - b.feet || (a.id < b.id ? -1 : 1); };
    var groups = Object.keys(byTable).map(function (t) { return byTable[t].sort(near); }).filter(function (g) { return g.length >= n; });
    groups.sort(function (a, b) { return near(a[0], b[0]); });
    var pick = groups.length ? groups[0] : free.sort(near);
    return pick.length < n ? [] : pick.slice(0, n).map(function (s) { return s.id; });
  }

  // Prices already include the estimated tax. The tax line says how much of the total that is.
  function totals(event, seats, floor) {
    var total = floor * (event.act.price.floor || 0);
    seats.forEach(function (id) { total += event.act.price[seatById(id).zone]; });
    var rate = event.act.taxed ? ESTIMATED_TAX_RATE : 0;
    return { total: total, tax: total - Math.round(total / (1 + rate)), rate: rate };
  }
  function fromPrice(act) { return Math.min.apply(null, Object.values(act.price)); }
  function usd(cents) { return '$' + (cents / 100).toFixed(cents % 100 ? 2 : 0); }
  function usdFull(cents) { return '$' + (cents / 100).toFixed(2); }

  function startHold(event, seats, floor, nowMs) {
    return { eventId: event.id, seats: seats.slice(), floor: floor, expires: nowMs + HOLD_MS };
  }
  function msLeft(hold, nowMs) { return Math.max(0, hold.expires - nowMs); }
  function clock(ms) {
    var s = Math.ceil(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function checkContact(c) {
    var e = {};
    if (!/^[\p{L}][\p{L}\p{M}' .-]{1,59}$/u.test((c.name || '').trim())) e.name = 'Enter your name, letters only.';
    if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test((c.email || '').trim())) e.email = 'Enter an email like name@example.com.';
    return e;
  }
  function checkWaitlist(event, holds, c, list) {
    var e = checkContact(c);
    if (placesLeft(event, holds) > 0) e.form = 'This night still has places. Pick one on the plan.';
    if (!Number.isInteger(c.size) || c.size < 1 || c.size > MAX_SEATS) e.size = 'Choose 1 to ' + MAX_SEATS + '.';
    if (!e.email && list.some(function (w) { return w.eventId === event.id && w.email.toLowerCase() === c.email.trim().toLowerCase(); })) e.email = 'That email is already on the list for this night.';
    return e;
  }

  function code(hold, name) {
    var abc = 'ACDEFGHJKLMNPQRTUVWXY34679', h = hash(hold.eventId + hold.seats.join() + hold.floor + name + hold.expires), out = '';
    for (var i = 0; i < 6; i++) { out += abc[h % abc.length]; h = hash(out + h); }
    return 'QI-' + out;
  }
  // A picture of the code, in the manner of a QR code but not a scannable one. True means ink.
  function codeGrid(text) {
    var n = 25, g = [], inEye = function (x, y, ex, ey) { return x >= ex - 1 && x <= ex + 7 && y >= ey - 1 && y <= ey + 7; };
    for (var y = 0; y < n; y++) {
      g.push([]);
      for (var x = 0; x < n; x++) g[y].push(hash(text + ':' + x + ':' + y) % 100 < 48);
    }
    [[0, 0], [18, 0], [0, 18]].forEach(function (e) {
      for (var y = -1; y <= 7; y++) for (var x = -1; x <= 7; x++) {
        var r = g[e[1] + y];
        if (!r || r[e[0] + x] === undefined) continue;
        var d = Math.max(Math.abs(x - 3), Math.abs(y - 3));
        r[e[0] + x] = inEye(e[0] + x, e[1] + y, e[0], e[1]) && (d === 3 || d <= 1);
      }
    });
    return g;
  }

  var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function longDate(iso) { var d = toUTC(iso); return DAY[d.getUTCDay()] + ', ' + MONTH[d.getUTCMonth()] + ' ' + d.getUTCDate(); }
  function shortDate(iso) { var d = toUTC(iso); return DAY[d.getUTCDay()].slice(0, 3) + ' ' + MONTH[d.getUTCMonth()].slice(0, 3) + ' ' + d.getUTCDate(); }
  function clock12(hm) {
    var p = hm.split(':'), h = +p[0];
    return (h % 12 || 12) + (p[1] === '00' ? '' : ':' + p[1]) + (h < 12 ? ' am' : ' pm');
  }

  return { TZ: TZ, DAYS_AHEAD: DAYS_AHEAD, MAX_SEATS: MAX_SEATS, HOLD_MS: HOLD_MS, STANDING: STANDING, CAPACITY: CAPACITY, TYPES: TYPES, ACTS: ACTS, SEATS: SEATS, MIC: MIC, ESTIMATED_TAX_RATE: ESTIMATED_TAX_RATE,
    addDays: addDays, weekday: weekday, chicagoNow: chicagoNow, schedule: schedule, filterEvents: filterEvents, findEvent: findEvent, seatById: seatById, isTaken: isTaken, fill: fill,
    floorLeft: floorLeft, seatsLeft: seatsLeft, placesLeft: placesLeft, checkPick: checkPick, bestSeats: bestSeats, totals: totals, fromPrice: fromPrice, usd: usd, usdFull: usdFull,
    startHold: startHold, msLeft: msLeft, clock: clock, checkContact: checkContact, checkWaitlist: checkWaitlist, code: code, codeGrid: codeGrid, longDate: longDate, shortDate: shortDate, clock12: clock12, hash: hash };
});
