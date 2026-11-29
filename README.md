[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/0xfari/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/0xfari/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Wreckyard — Physics Sandbox

Build it. Break it. Build it better.

Wreckyard is a 2D physics sandbox that runs entirely from static files, offline, in
a desktop browser. Spawn balls, crates, planks, wheels, bombs and a wrecking ball,
stack structures, then knock them down — across four scenes with goals of their own.

## How to play

- **Tools (keys 1–8):** Ball, Crate, Plank (drag end to end), Wheel, Bomb (click a
  planted bomb to set it off, or press B for all of them), Wrecker (a wrecking ball
  hung from the crane), Grab (drag any part around), Eraser.
- **Scenes:** Free Build (open sandbox, chaos earns points), Tower Takedown (knock
  80% of the tower off its stone platform), Bridge the Gap (span the gap with planks,
  then roll the test ball across), Domino Run (topple the whole chain).
- **Gravity:** Moon, Earth, Jupiter. **P** pauses, **B** booms every bomb.
- **Goal:** the green bar under the toolbar names the current scene's goal; the
  score counts hard impacts, combos and demolitions.

## The physics

A verlet engine written for this game (`game/src/physics.js`): particles joined by
distance constraints, circle and segment collisions, a speed cap so nothing tunnels
through the floor. Parts are built from the same pieces (`game/src/parts.js`): a
ball is one heavy particle, a crate is four corners held square, a plank is two ends
held apart, a wrecker is a chain of links ending in a heavy ball. Bombs shove
everything in a radius and snap nearby wood. Sound is synthesized with WebAudio —
no audio files, no network requests, ever.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are staged deterministically: `?shot=start|play|end&seed=1` plays the
real rules forward a fixed number of steps and paints one frame.

## Hand in

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see LICENSE.
