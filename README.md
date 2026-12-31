# TS Game

A small desktop game toolkit for Node.js, inspired by PyGame. This is a
playable starting point, not a complete PyGame port or a compatible API.

## Get started

Install Bun 1.5 or later, then run:

```sh
bun install
bun run demo:fps
```

The first-person balloon maze uses WASD to move, the mouse to look and aim, and
Space or a click to shoot. Press R for a new maze. Run `bun run build` first
and then `bun run demo:pong` for Pong against the computer, or `bun run demo:chess`
for two-player chess. In chess, click a piece and then its destination square;
Escape quits any demo. SDL needs a working desktop display. The native SDL
and Canvas dependencies support macOS, Windows, and Linux; their platform-specific
binaries must be available during installation. The SDL binding currently uses
an SDL 3 prerelease.

## Make a game

```ts
import { Game } from "ts-game";

const game = new Game({ width: 640, height: 480, title: "My game", fps: 60 });
let x = 0;

game.run((dt) => {
    if (game.isKeyDown("escape")) {
        game.close();
        return;
    }
    if (game.isKeyDown("right")) x += 200 * dt;

    game.context.fillStyle = "black";
    game.context.fillRect(0, 0, game.width, game.height);
    game.context.fillStyle = "white";
    game.context.fillRect(x, 100, 40, 40);
});
```

`dt` is elapsed time in seconds (zero on the first frame). The loop runs as
fast as possible unless `fps` is provided. The loop presents the canvas after
each callback; `stop()` pauses it, `run()` can resume it,
and `close()` destroys the window. Closing the window also stops the loop.
`game.context` is a Canvas 2D context, and `present()` can be used to draw
without the loop. `isKeyDown()` accepts SDL key names such as `left`, `right`,
` ` (space), and `escape`. `mouse` holds window-relative coordinates and
`isMouseButtonDown(button)` checks SDL mouse button numbers (1 is left).
Set `relativeMouse: true` to capture the mouse for first-person controls;
`consumeMouseMotion()` returns the accumulated relative movement since its
previous call. Held input and pending movement are cleared when the window
loses focus.

Run `bun test` for the headless tests or `bun run build` to compile the library.
Audio, sprites, and the rest of PyGame's API are not implemented yet.
