# Cozy Bakeshop

A winter bakery shift with holiday cookies: gingerbread people, snowflake sugar cookies, peppermint crinkles, linzer stars, candy-cane twists and cranberry shortbread squares.

## Play

From the repository root, run `just dev` and open http://127.0.0.1:5173/games/cozy-bakeshop/.

- **Start the shift:** six tickets at each of three stations, in order. Each station gets harder: tickets 1–2 use grade 6 numbers, 3–4 are in between, and 5–6 use grade 7 numbers.
- **Practice one station:** the same six-ticket ramp at a single station.
- **Getting around:** the top of each ticket shows the station number ("Station 2 of 3"), the ticket number and a dot for each ticket (green right, red wrong). The **← Menu** button asks first, then goes back to the start screen. The start screen estimates about 5 minutes per station (about 15 for a whole shift); that is an estimate, not timed with students.
- **Holiday Rush (advanced):** tickets from all three stations at mixed difficulty, in random order. Early tickets lean easy and hard ones get more likely as the rush goes on, but any level can come up at any time. Each ticket has an oven timer that starts at 45 seconds and drops by 2 seconds per ticket (never below 20); a "−2s" pops up each time it shrinks. The timer bar is green, turns amber past halfway, and in the last 5 seconds turns red, pulses, makes the ticket glow and ticks each second (muted with 🔊). A wrong answer or running out of time costs one of three lives. Streaks light the oven light. Register tickets in a Rush are multiple choice: the wrong answers come from common mistakes, and a wrong pick is marked "✗ Your answer" next to "✓ Answer", with a line saying which mistake it was (for example, "That's the amount saved. Subtract it from the price.").

Every ticket has a picture of the situation that never gives the answer away. A ticket answered right the first time earns a tip (Orders $1.00, Register $1.50, Packing $1.25): a gold coin drops into **your tip jar** at the top with a chime, so it looks and sounds different from tips inside a math problem. A wrong answer (or running out of time) plays a soft, low two-note "bwomp" that falls, the opposite of the bright rising chime; a packing "try again" plays one quieter low note. The 🔊 button turns all sounds off (that one setting is remembered on the device). A wrong answer shows the right one with a worked explanation. Answers that aren't numbers get a hint, with no penalty. The end of the shift shows each station's score and the skill to practice next. Nothing about students is saved.

## Stations

### Morning Orders: multiplying signed numbers

Students type one complete equation for the situation, like `(−3) × 12 = −36`. Any order of the numbers and either place for a negative is accepted, as long as the numbers and the number of negatives match the situation (for example, `12 × (−3) = −36` or `3 × (−12) = −36`); the result may also come first. Feedback says whether the setup (the multiplication) or the result is off. An equation without an = sign or a result gets a hint, with no penalty. Buttons type −, ×, parentheses and = on phones.

| Tier | Tickets |
| --- | --- |
| 0 | New orders, 3 × 12 |
| 1 | Canceled orders, (−3) × 12 |
| 2 | Undoing cancellations, (−4) × (−15); three factors, (−3) × 4 × 12; refunds with money, (−5) × $6.25 |

So each station run goes new orders first, then cancellations, then restored orders.

The picture is an order board above a Canceled pile, with a counter that shows "?" until the ticket is answered. Then the slips move one at a time while the counter steps:

- Canceled orders (−): slips move from the board into the Canceled pile, and the counter drops each time.
- Undoing cancellations (− × −): canceled slips start in the pile; they move back onto the board, their CANCELED stamps fall off, and the counter climbs each time.
- New orders (+): slips move from a New Orders tray onto the board, and the counter climbs.

### Register: percents

| Tier | Tickets |
| --- | --- |
| 0 | Coupon savings and tips: 10%, 20%, 25% or 50% of whole-dollar amounts |
| 1 | Price after a coupon, tips of 15–20%, totals with tips, and sales tax at whole-number rates |
| 2 | Coupon, then sales tax; percent change; totals with tax and tips |

Students can type the answer, or type the math (like `38.75 × 0.8 × 1.0625` or `45 × 20%`, using × ÷ + − ( ) and %) and the register works it out; a live line under the box shows the result, like `= $32.94`. Buttons type × ÷ + − ( ) % on phones.

Sales tax rates are whole numbers or end in .25, .5 or .75 (for example, 6%, 6.25%, 7.5%). Coupon discounts always come out to whole cents; tax and tips round to the nearest cent. The pictures show the scene only (cookies, price tag, coupon, receipt, tip jar, menu board), never the math.

### Packing: LCM and GCF

| Tier | Tickets |
| --- | --- |
| 0 | Gift boxes (GCF, numbers up to 40), decorating trays (GCF), and the decorating line (LCM up to 24) |
| 1 | Bigger numbers (up to 72), cookies in each box, and restocking supplies in packs (LCM up to 48) |
| 2 | Three cookie types (up to 120), three decorations on the line (LCM up to 72), and how many cookies get every decoration |

Nothing in the picture shows the answer before the ticket is answered. Then the game tries the student's number:

- **Gift boxes, trays and restocking:** it packs the way the student said. If that's wrong, the leftovers wobble in a dashed bin ("Packing 7 trays leaves 5 red hots and 3 candy holly leaves left over") and the student tries again, up to 3 tries.
- **Decorating line:** the belt actually runs to the student's cookie. As each cookie that gets a decoration comes up, its nozzle squeezes and the decoration falls out onto the cookie. Long runs (5 seconds or more) get a **Jump to end** button. Counting tickets keep a tally as the belt runs.

## Files

- `src/numbers.js`: GCF and LCM, money in whole cents, reading typed numbers and equations, and working out typed math for the register.
- `src/tickets.js`: the ticket generators for each station and tier.
- `src/shift.js`: a shift, practice or Holiday Rush: order of tickets, tips, lives, timer and the summary.
- `src/art.js`: the pictures, including the packing attempts with leftovers.
- `src/belt.js`: the running decorating line.
- `src/ui.js`: the screens.

Checks: `src/*.test.js` (run with `npm test` from the repository root).
