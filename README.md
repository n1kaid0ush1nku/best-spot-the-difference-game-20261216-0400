# Twin Postcards — a spot-the-difference tour

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/n1kaid0ush1nku/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/n1kaid0ush1nku/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Two postcards of the same place hang side by side. One is the original; the
other has been forged — a sail repainted coral, a cat's collar stolen, an
extra bird slipped into the sky. Find every difference before the post
leaves, and earn the DELIVERED stamp.

Built for the make.fun bounty
[Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).

## Play

Open `game/index.html` in a desktop browser — everything runs offline from
its own files, no network, no libraries, no image assets (every postcard is
painted from code at runtime). Or serve the folder:

```sh
node serve.ts        # then open http://localhost:8080
```

## How it works

- **Six postcards** — Canal Town at Noon, Balloon Meadow, Coral Lagoon,
  Autumn Tram Street, Alpine Cable Cars, Night Bazaar — each composed from
  ~35 vector element kinds (`game/src/paint.js`: trams, turtles, lanterns,
  cable cars…) into 560×440 pictures (`game/src/scenes.js`).
- **The forgery is data.** Each scene lists eight differences as operations
  (tint / hide / scale / flip / set / extra) applied to a copy of the
  element list, so the forged card can differ only exactly where intended —
  and every find can be named ("the cat's collar was stolen").
- **Flicker-compare**: hold `SPACE` (or the button) and the forged card
  blinks into the original; whatever jumps is a lie. The oldest trick in
  the spot-the-difference book, built in.
- **Three difficulties** — Cozy (5 differences, no clock), Classic (8,
  par time), Expert (8, tight clock, smaller targets, fewer hints).
  Combo scoring for quick finds, wrong guesses cost points and seconds,
  hints pulse a ring and cost 75, star ratings and best scores are saved.
- Mouse or keyboard: click either card, or move the ring with the arrow
  keys (`Tab` switches cards) and mark with `Enter`. `1–6` choose a
  postcard, `D` difficulty, `H` hint, `P` pause, `R` restart, `M` mute,
  `Esc` back to the rack. Screen-reader announcements for every find;
  synthesized WebAudio stamp thumps and chimes, nothing loaded.

## Layout

- `game/` — the game itself (index.html + ES modules, zero dependencies)
- `main.ts` — hands the game and screenshots to the grader, writes the dossier
- `serve.ts` — tiny static server for local play
- `shots.json` + `game/src/shots.js` — the frozen moments behind the screenshots
- `screenshots/` — menu, mid-game, and the delivered card
- `vendor/makefun-game.ts` — the kit's dossier builder

MIT licensed. Every postcard is drawn from code; no image assets.
