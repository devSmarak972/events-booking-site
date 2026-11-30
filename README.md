# Quarter Inch Hall (events booking site)

A fictional portfolio project: a one-page site for an invented independent venue in Logan Square, Chicago, with concerts, comedy, supper clubs and classes. The hall, the acts, the prices and the rules are made up. There are no photos and no downloaded assets. The room, the posters, the gear, the food and the street are all drawn in code.

![Desktop](docs/desktop.png)

| Mid-scroll | Mobile, 390 px |
| --- | --- |
| ![The show during scroll](docs/scroll.png) | ![Mobile](docs/mobile.png) |

## Run and test

No build step and nothing to install.

```sh
python3 -m http.server 8000
npm test        # same as: node tests/logic.test.js
```

## What works

- **Dates** are generated for the next 28 days in Chicago time. A show disappears once it has started. Mondays, Dec 24, Dec 25 and Jan 1 are dark. The test runs every day of a year at four times of day and asserts no past event.
- **Browse** by kind of night and by date. An empty day names the next night.
- **Seating plan** with eleven tables of four, nine bar stools and sixty standing places. Every seat is a real button with its price and its distance from the microphone. A sightline shows on hover and focus. Suppers and classes only sell tables. "Seat us together" picks the closest free group.
- **Hold timer** of eight minutes. It survives a reload and releases the places when it runs out.
- **Totals** include an estimated tax, and the slip says how much of the total that is. The rate is one constant, `ESTIMATED_TAX_RATE` in `js/logic.js`. It is a placeholder, not tax advice. Classes are untaxed.
- **Waitlist** when a night is full.
- **Ticket** with a generated pattern in the manner of a QR code. It is not scannable and it is stamped "Hold, not a paid ticket". Everything stays in `localStorage`, and the page says that online booking is not switched on.

## The motion

| Where | What it does |
| --- | --- |
| Opening (sticky, 560vh) | A Three.js hall. House lights drop, footlights come up, a velvet curtain opens on a four-piece band, par cans snap on one at a time and sweep through haze, the crowd stands and puts its hands up, the camera moves over their heads, ticket confetti falls and the house lights come back. The marquee drops its letters and slides new ones in along the rails, one by one, for the next act, its times and its price. A cue caller names each cue. |
| Poster wall | Each bill is pasted up from the top with the paper roll running down the sheet. Sheets flap with scroll speed. Filters rearrange the wall with Flip. |
| Seating plan | Tables roll in and chairs fly off a stack by the side door. The slip prints out. |
| Load-in | One red cable runs the height of the section with a jack plug at its head, through five pieces of gear: a flight case opens, a mic stands up, a wedge thumps with its LEDs, a ticket roll spins, a par can swings. |
| Supper (sticky, 420vh) | A lazy Susan seen from above turns one course at a time. Plates stay upright. The candle flickers. |
| Light desk | Scroll rides six faders over a small stage until you touch one, then they are yours. |
| House rules | The reel turns and pays out tickets that tear off at their perforations. |
| Street | Dusk falls, windows come on in random order, the marquee lists the next three shows and the train crosses the elevated track. |
| Footer | The ghost light. Its pool follows the pointer. |
| Everywhere | The navigation is a mixing desk scribble strip. Its fader tracks the page. |

Libraries from jsDelivr at exact versions: GSAP 3.13.0 (ScrollTrigger, SplitText, Flip), Lenis 1.1.13, Three.js 0.170.0. With reduced motion nothing is pinned or hidden and the room is a still. Without WebGL or the CDN a drawn room stands in. Without JavaScript the bills and rules are still readable.

## Files

```
index.html
css/style.css
js/logic.js     pure rules: dates, seats, holds, totals, waitlist, code
js/posters.js   twelve posters
js/art.js       plan, gear, supper table, rig, reel, street
js/booking.js   wall, plan and slip
js/room.js      the Three.js hall
js/motion.js    scroll motion
tests/logic.test.js
```
