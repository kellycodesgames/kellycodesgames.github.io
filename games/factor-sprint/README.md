# Factor Sprint

A playable speedskating math prototype in the Snowday Arcade. The player races a computer opponent with a variable pace around a three-lap oval.

## How to play

- Select **Start race**. You skate in orange on the outside; the computer skates in blue. Both lanes measure the same race distance.
- **Pause** freezes the race and boost timer. Leaving the tab pauses automatically. **Restart** starts a fresh race.
- Type each positive factor of the displayed number one at a time and press Enter. Factors include 1 and the number itself.
- A correct new factor increases the player's speed. An incorrect or repeated factor slows the player down.
- Find every factor to trigger a five-second speed burst. The burst multiplier grows with the number's total factor count.
- Type **N** or select **New number (N)** to skip to another target without a speed penalty.
- Finish three laps before the computer to win. Select **Race again** for another attempt.

### Following the race while you type

- On wider screens (at least 921 × 641), the number and answer box sit inside the oval's infield, so the skaters circle around where you type. The factors found, feedback, speed burst, clock and buttons sit in a strip under the track.
- The answer box glows orange while you lead and blue while the computer leads (no glow when the gap is under 2 m). The gap ("YOU +12 m") shows next to your number.
- Big moments pop up for two seconds next to your number: "You took the lead!", "The CPU passed you!", "Lap 2 of 3" and "Final lap!". The lead only changes hands once the other skater is 3 m ahead, so side-by-side skating does not flicker.
- On phones and short screens the layout stays stacked, with the same glow, gap and pop-ups.

The current target pool is 12–60 and favors composite numbers with varied factor counts. This is an early prototype: the opponent varies its pace and pushes harder on the last lap. Its race plan is independent of your lead. Targets are randomized; scores are not saved.

The main route is `/games/factor-sprint/`. The optional development demo at `/games/factor-sprint/race-preview.html` shares the same illustrated oval, animation and race rules.
