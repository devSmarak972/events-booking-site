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

- **Dates** are generated for the next 28 days in Chicago time. A show disappears once it has started. The hall is closed on Mondays, Dec 24, Dec 25 and Jan 1. The test runs every day of a year at four times of day and asserts no past event.
- **Browse** by kind of night and by date. An empty day names the next night.
- **Seating plan** with eleven tables of four, nine bar stools and sixty standing places. Every seat is a real button with its price and its distance from the microphone. A sightline shows on hover and focus. Suppers and classes only sell tables. "Seat us together" picks the closest free group.
- **Hold timer** of eight minutes. It survives a reload and releases the places when it runs out.
- **Totals** include an estimated tax, and the slip says how much of the total that is. The rate is one constant, `ESTIMATED_TAX_RATE` in `js/logic.js`. It is a placeholder, not tax advice. Classes are untaxed.
- **Waitlist** when a night is full.
- **Ticket** with a generated pattern in the manner of a QR code. It is not scannable and it is stamped "Hold, not a paid ticket". Everything stays in `localStorage`, and the page says that online booking is not switched on.

## The motion

One Three.js hall, one canvas. It moves to whichever of three places is on screen, so every drawn scene has the same light and the same hand. Reading text, prices and buttons never move. Headings finish within 400 ms.

| Where | What it does |
| --- | --- |
| Opening | The line-up on stage is the one on the bill. Scroll runs the show: house lights out, curtain, lamps through haze, crowd up, ticket confetti, house lights back. The marquee drops its letters and slides the next ones onto the rails. |
| Poster wall | Sheets of different sizes over torn older bills. Each rolls down the wall as it comes up from the bottom edge, a spot walks the wall, and the filters rearrange the sheets with Flip. |
| Seating plan | Tables and chairs are set out. |
| A concert day | The same hall at 2, 4, 5, 7 and 8 pm: road cases, a cable run to the microphone, a monitor with a live meter, the ticket roll as the crowd walks in, then house lights down. The run sheet marks the hour. |
| Supper club | A lazy Susan turns one course at a time and the menu marks it. |
| Lighting class | Six faders drive the lamps in the hall. Scroll rides them until you touch one. |
| House rules | On the box office counter, one prop for the rule you are reading: an ID card, a price card, a telephone, the side door, earplugs, a clock. |
| Street and footer | The front of the hall with its next three shows on the marquee, then the ghost light on the empty stage. |
| Everywhere | The header is a mixing desk scribble strip whose rail fills with the page. |

Libraries from jsDelivr at exact versions: GSAP 3.13.0 (ScrollTrigger, SplitText, Flip), Lenis 1.1.13, Three.js 0.170.0. With reduced motion nothing is pinned or hidden and each scene is a still. When WebGL is missing, refused, lost or too slow, photographs of the same hall take over (`stills/`, taken by `tools/stills.py`, under 1.5 MB and loaded only when needed), with the right band, marquee and beams laid over them. The live hall is retried three times. Without JavaScript the bills and rules are still readable.

## Files

```
index.html
css/style.css
js/logic.js     pure rules: dates, seats, holds, totals, waitlist, code
js/posters.js   twelve posters
js/art.js       seating plan
js/booking.js   wall, plan and slip
js/room.js      the Three.js hall and street
js/stills.js    photographs for when the hall cannot be drawn live
js/motion.js    scroll motion
tests/logic.test.js
```
