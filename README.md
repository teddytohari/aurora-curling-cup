# Aurora Curling Cup

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/teddytohari/aurora-curling-cup/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/teddytohari/aurora-curling-cup/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete curling game for desktop Chrome, built for the
[make.fun best curling game bounty](https://make.fun/bounty/best-curling-game-20261228-2125).
Static files under `game/`, no build step, no network request.

You skip **Crimson** against the Amber AI over 6 ends, 8 stones each.
Aim with the mouse, set curl with A/D, hold mouse or SPACE to charge
weight, release to deliver, then hold S to sweep — sweeping makes the
stone travel farther and curl less. Stones slide, curl, collide and
take each other out; the closest stone scores, and the hammer passes
to the team that did not score.

Run it by serving `game/` with any static server and opening
`index.html`. `node main.ts` writes the make.fun dossier to
`MAKEFUN_OUTPUT_DIR` (or `/output` in the grader).

MIT licensed. Original code, art and name.
