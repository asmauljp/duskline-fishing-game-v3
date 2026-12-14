# DUSKLINE — one golden day on the lake

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/asmauljp/duskline-fishing-game-v3/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/asmauljp/duskline-fishing-game-v3/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete fishing game in one HTML canvas: a single day on the lake from
06:00 to 20:00, with the sky, water and fish all changing as the light goes.
Built for the [make.fun best fishing game bounty](https://make.fun/c/best-fishing-game-20261213-1200).

## How to play

- **Hold SPACE** (or mouse / touch) to charge your cast, **release** to throw.
- Watch the bobber. Small dips are nibbles — striking then scares the fish.
  When it **dives with a !**, strike immediately.
- **Hold to reel, release to ease off.** Keep the line tension in the green
  zone: too slack and the fish slips away, too tight for too long and the
  line snaps.
- Every catch lands in the wooden **Today's Log** with its weight and coin
  value; the plaque tracks the day's worth.
- **1 / 2 / 3** — Reed Shallows, Deep Pool, Rocky Point.
- **S** — tackle shop: better rods cast further, braided line holds through
  surges, and glow grubs / royal lures tempt rarer fish.
- **P / Esc** pause, **M** mute.

Seven species (Sun Perch, River Trout, Mud Catfish, Glass Pike, Ember Bass,
Moon Koi at dusk, and the rare Golden Carp) plus the occasional old boot or
tin can. When night falls at 20:00 the day is summed up — press ENTER to
fish another dawn.

## Running locally

```
node serve.ts        # serves game/ on http://localhost:8080
node main.ts         # builds the dossier into $MAKEFUN_OUTPUT_DIR or /output
```

No build step, no dependencies, no network calls: plain ES modules and
procedural canvas art with a seeded RNG, so staged screenshots
(`?shot=catch&seed=7` etc.) render identically every time.
