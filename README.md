# TS Game

A small desktop game toolkit for Node.js and Bun, inspired by PyGame.
It provides a window, a Canvas 2D drawing context, keyboard and mouse input, and a frame loop.
It is a focused starting point rather than a complete or API-compatible PyGame port.

## Requirements

- Node.js 22.16 or newer, or Bun 1.5 or newer
- A desktop display
- macOS, Windows, or Linux

TS Game uses ES modules and native SDL and Canvas packages.
Keep the native packages for the platform and Node.js or Bun runtime that you installed.

## Install

For npm:

```sh
npm install @warrickhill/ts-game
```

For Bun:

```sh
bun add @warrickhill/ts-game
```

## Quick start

```ts
import { Game } from "@warrickhill/ts-game"

const game = new Game({
    width: 640,
    height: 480,
    title: "My game",
    fps: 60,
})

let x = 0

game.run((dt) => {
    if (game.isKeyDown("escape")) {
        game.close()
        return
    }

    if (game.isKeyDown("left")) x -= 200 * dt
    if (game.isKeyDown("right")) x += 200 * dt

    game.context.fillStyle = "black"
    game.context.fillRect(0, 0, game.width, game.height)
    game.context.fillStyle = "white"
    game.context.fillRect(x, 100, 40, 40)
})
```

Save it as `game.ts`, then run it with Bun or a Node.js TypeScript runner:

```sh
bun game.ts
# or
npx tsx game.ts
```

## API

### `new Game(options)`

`GameOptions`:

| Option          | Type      | Required | Description                                           |
| --------------- | --------- | -------- | ----------------------------------------------------- |
| `width`         | `number`  | Yes      | Positive integer window and canvas width              |
| `height`        | `number`  | Yes      | Positive integer window and canvas height             |
| `title`         | `string`  | No       | Window title; defaults to `"TS Game"`                 |
| `fps`           | `number`  | No       | Target frame rate; omit it to run as fast as possible |
| `relativeMouse` | `boolean` | No       | Enable captured relative mouse movement               |

### Frame loop

- `run(frame)` starts the loop. The callback receives elapsed seconds as `dt`;
  `dt` is `0` on the first frame.
- `stop()` pauses the loop.
- `run()` resumes a stopped loop.
- `close()` stops the loop and destroys the window.
- `present()` sends the current canvas pixels to the window. It is not needed
  when `run()` is active because every frame is presented automatically.

### Drawing

`game.context` is a Canvas 2D context, and `game.width` and `game.height` contain
the configured dimensions.

### Keyboard and mouse

- `isKeyDown(key)` checks a held key. SDL names include `"left"`, `"right"`,
  `" "` (space), and `"escape"`.
- `mouse` contains the latest window-relative `{ x, y }` position.
- `isMouseButtonDown(button)` checks a held SDL mouse button number
  (`1` is typically the left button).
- `consumeMouseMotion()` returns accumulated relative mouse movement and clears it.
  This is useful with `relativeMouse: true`.

Held keyboard and mouse state is cleared when the window loses focus.

## Demo games

Clone the repository and install Bun 1.5 or newer:

```sh
git clone https://github.com/warrickhill/ts-game.git
cd ts-game
bun install
```

Run the demos:

```sh
bun run demo:fps
bun run demo:pong
bun run demo:chess
```

- **FPS**: WASD moves, the mouse looks and aims, Space or left click shoots, and R creates a new maze.
- **Pong**: play against the computer.
- **Chess**: two-player chess. Click a piece, then its destination square.

Press Escape to quit a demo.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, test, build, and contribution instructions.

## License

TS Game is licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE).
