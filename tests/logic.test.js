const assert = require('node:assert/strict');
const L = require('../js/logic.js');

// never a past event, on any start day or time of a whole year
for (let i = 0; i < 366; i++) {
  const date = L.addDays('2026-01-01', i);
  for (const time of ['00:00', '18:30', '20:00', '23:59']) {
    const ev = L.schedule({ date, time });
    assert.ok(ev.length >= 18, date);
    ev.forEach((e) => assert.ok(e.date > date || (e.date === date && e.start > time), e.id + ' vs ' + date + ' ' + time));
    ev.forEach((e) => assert.notEqual(L.weekday(e.date), 1, 'closed on Mondays'));
    assert.ok(new Set(ev.map((e) => e.act.id)).size >= 11, 'a holiday can leave at most one act without a date');
    ev.forEach((e) => assert.ok(!['12-24', '12-25', '01-01'].includes(e.date.slice(5)), 'closed on ' + e.date));
    assert.equal(new Set(ev.map((e) => e.id)).size, ev.length);
    assert.deepEqual(ev.map((e) => e.date), ev.map((e) => e.date).sort());
  }
}

// Chicago clock, both sides of daylight saving and across the date line of midnight UTC
assert.deepEqual(L.chicagoNow(new Date('2026-07-04T03:30:00Z')), { date: '2026-07-03', time: '22:30' });
assert.deepEqual(L.chicagoNow(new Date('2026-12-01T05:59:00Z')), { date: '2026-11-30', time: '23:59' });
assert.deepEqual(L.chicagoNow(new Date('2026-12-01T06:00:00Z')), { date: '2026-12-01', time: '00:00' });

const now = { date: '2026-12-01', time: '12:00' };
const events = L.schedule(now);

// filters
assert.ok(L.filterEvents(events, 'comedy', '').every((e) => e.act.type === 'comedy'));
assert.equal(L.filterEvents(events, 'all', '2026-12-07').length, 0, 'Monday is dark');
assert.equal(L.filterEvents(events, '', '').length, events.length);

// the plan
assert.equal(L.SEATS.length, 53);
assert.equal(L.CAPACITY, 113);
assert.equal(new Set(L.SEATS.map((s) => s.id)).size, 53);
for (const a of L.SEATS) for (const b of L.SEATS) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 50, a.id + ' too close to ' + b.id);

// availability and picks
const open = events.find((e) => e.act.type === 'concert' && L.placesLeft(e, []) > 20);
const full = events.find((e) => L.placesLeft(e, []) === 0);
assert.ok(open && full, 'one open night and one full night');
const free = L.seatsLeft(open, []).map((s) => s.id);
assert.equal(L.checkPick(open, free.slice(0, 2), 0, []), '');
assert.ok(L.checkPick(open, [], 0, []));
assert.ok(L.checkPick(open, free.slice(0, 7), 0, []));
assert.ok(L.checkPick(open, free.slice(0, 5), 2, []));
assert.ok(L.checkPick(open, [free[0], free[0]], 0, []));
assert.ok(L.checkPick(open, ['nope'], 0, []));
assert.ok(L.checkPick(open, [], 1.5, []));
assert.ok(L.checkPick(full, ['T1-1'], 0, []));
const held = [L.startHold(open, free.slice(0, 2), 3, 0)];
assert.ok(L.checkPick(open, [free[0]], 0, held), 'your own hold counts as taken');
assert.equal(L.floorLeft(open, held), L.floorLeft(open, []) - 3);
const supper = events.find((e) => e.act.type === 'supper' && L.placesLeft(e, []) > 0);
assert.ok(L.seatsLeft(supper, []).every((s) => s.zone === 'table'), 'no stools at supper');
assert.equal(L.floorLeft(supper, []), 0);

// best seats
for (let n = 1; n <= 4; n++) {
  const b = L.bestSeats(open, n, []);
  assert.equal(b.length, n);
  assert.equal(L.checkPick(open, b, 0, []), '');
}
assert.deepEqual(L.bestSeats(full, 2, []), []);

// money, estimated tax included
const t = L.totals({ act: { price: { table: 3200, stool: 2600, floor: 2200 }, taxed: true } }, ['T1-1', 'B1'], 2);
assert.equal(t.total, 3200 + 2600 + 4400);
assert.equal(t.tax, 10200 - Math.round(10200 / (1 + L.ESTIMATED_TAX_RATE)));
assert.equal(L.totals({ act: { price: { table: 5500 }, taxed: false } }, ['T1-1'], 0).tax, 0);
assert.equal(L.usd(2200), '$22');
assert.equal(L.usdFull(842), '$8.42');

// hold timer
const h = L.startHold(open, [free[0]], 0, 1000);
assert.equal(L.clock(L.msLeft(h, 1000)), '8:00');
assert.equal(L.clock(L.msLeft(h, 1000 + 61000)), '6:59');
assert.equal(L.msLeft(h, 1000 + L.HOLD_MS + 5), 0);

// contact and waitlist
assert.deepEqual(L.checkContact({ name: "Zoë O'Neil", email: 'z@example.com' }), {});
assert.ok(L.checkContact({ name: '<b>', email: 'z@example.com' }).name);
assert.ok(L.checkContact({ name: 'Zoe', email: 'zexample.com' }).email);
const w = { name: 'Zoe Lin', email: 'z@example.com', size: 2 };
assert.deepEqual(L.checkWaitlist(full, [], w, []), {});
assert.ok(L.checkWaitlist(open, [], w, []).form);
assert.ok(L.checkWaitlist(full, [], { ...w, size: 9 }, []).size);
assert.ok(L.checkWaitlist(full, [], w, [{ eventId: full.id, email: 'Z@example.com' }]).email);

// ticket code
const c = L.code(h, 'Zoe');
assert.match(c, /^QI-[A-Z0-9]{6}$/);
assert.equal(c, L.code(h, 'Zoe'));
assert.notEqual(c, L.code(h, 'Zoa'));
const g = L.codeGrid(c);
assert.equal(g.length, 25);
assert.ok(g[0][0] && g[3][3] && !g[1][1] && g[0][24] && g[24][0] && !g[7][7]);
assert.notDeepEqual(g, L.codeGrid('QI-OTHER1'));

assert.equal(L.longDate('2026-12-01'), 'Tuesday, December 1');
assert.equal(L.clock12('19:30'), '7:30 pm');
console.log('All logic tests passed');
