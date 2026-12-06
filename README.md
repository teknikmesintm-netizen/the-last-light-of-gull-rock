# The Last Light of Gull Rock

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/teknikmesintm-netizen/the-last-light-of-gull-rock/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/teknikmesintm-netizen/the-last-light-of-gull-rock/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

An original point-and-click adventure, built for the make.fun
"Make the best point and click game" bounty.

Mara, apprentice keeper of the lighthouse on Gull Rock, has one stormy night
to relight the lamp before dawn — or the fishing fleet will not find its way
home. Three scenes (the shore, the keeper's cottage, the lamp room), an
inventory with combinable items, three multi-step puzzles, an NPC who
remembers what you did, and a win state. All art is painted in code, all
sound is synthesised with WebAudio, and the game plays fully offline in a
desktop browser.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Click the glowing rings to walk, talk, take and use things. Pick an item in
your satchel, then click the world to use it. Combine oil and wick in the
satchel to make an oiled wick. `M` mutes, `Esc` puts an item away.

## Layout

- `game/index.html` — the page and HUD
- `game/src/main.js` — boot, loop, HUD
- `game/src/world.js` — state, scenes, hotspots, puzzles
- `game/src/render.js` — every pixel, painted in code
- `game/src/input.js` — mouse, touch and keyboard
- `game/src/dialogue.js` — Tomas the fisherman, who remembers
- `game/src/inventory.js` — the satchel and its one combination
- `game/src/audio.js` — WebAudio sound board, no audio files
- `game/src/save.js` — autosave (localStorage, optional)
- `game/src/shots.js` — screenshot staging (`?shot=start|play|lamp|win`)
- `game/src/config.js` — items, objectives, tuning
- `main.ts` — the make.fun entry program (Node 22, stdlib only)
- `screenshots/` — real renders of the game's own code

## License

MIT — see LICENSE.
