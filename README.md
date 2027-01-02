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

| Option          | Type                                         | Required | Description                                           |
| --------------- | -------------------------------------------- | -------- | ----------------------------------------------------- |
| `width`         | `number`                                     | Yes      | Positive integer initial window width                 |
| `height`        | `number`                                     | Yes      | Positive integer initial window height                |
| `title`         | `string`                                     | No       | Window title; defaults to `"TS Game"`                 |
| `fps`           | `number`                                     | No       | Target frame rate; omit it to run as fast as possible |
| `relativeMouse` | `boolean`                                    | No       | Enable captured relative mouse movement               |
| `displayId`     | `number`                                     | No       | Display ID from `getDisplays()`                       |
| `mode`          | `"windowed" \| "borderless" \| "fullscreen"` | No       | Initial window mode; defaults to `"windowed"`         |
| `resizable`     | `boolean`                                    | No       | Allow interactive window resizing; defaults to false  |
| `vsync`         | `number`                                     | No       | SDL vsync interval; defaults to `0` (off)             |

### Frame loop

- `run(frame)` starts the loop. The callback receives elapsed seconds as `dt`; `dt` is `0` on the first frame.
- `stop()` pauses the loop.
- `run()` resumes a stopped loop.
- `close()` stops the loop and destroys the window.
- `present()` sends the current canvas pixels to the window. It is not needed when `run()` is active because every frame is presented automatically.

### Drawing

`game.context` is a Canvas 2D context, and `game.width` and `game.height` contain its current dimensions.
The canvas is resized to match the window before each frame and after each `present()`.
Resizing clears the canvas and resets context state such as `fillStyle`, `font`, and transforms, so set these every frame.

To use the whole window, position things relative to `game.width` and `game.height`.
To keep a fixed-size layout instead, draw it with `drawScene`, which scales and centres it without stretching, and use `toScene` to convert the mouse position:

```ts
game.run(() => {
    const mouse = game.toScene(game.mouse, 640, 480)
    game.drawScene(640, 480, (context) => {
        context.fillStyle = "white"
        context.fillRect(mouse.x - 5, mouse.y - 5, 10, 10)
    })
})
```

`drawScene(width, height, draw, background?)` clips drawing to the scene, fills the rest of the canvas with `background` (default `"black"`), and restores the context state afterwards.

### Images and surfaces

`Surface` provides reusable off-screen image surfaces:

```ts
import { loadSurface, saveSurface, Surface } from "@warrickhill/ts-game"

const sprite = await loadSurface("sprite.png")
const scaled = sprite.scale(64, 64)
const copy = sprite.copy({ x: 0, y: 0, width: 32, height: 32 })
scaled.setAlpha(128)

game.context.save()
game.context.globalAlpha = scaled.alpha / 255
game.context.drawImage(scaled.canvas, 10, 20)
game.context.restore()
await saveSurface(scaled, "scaled.jpg")
```

`loadSurface(source)` loads PNG, JPEG, and other formats supported by `@napi-rs/canvas`.
`saveSurface(surface, path, format?)` saves PNG or JPEG by extension, or to an explicit `"png"`, `"jpeg"`, `"jpg"`, `"webp"`, `"avif"`, or `"gif"` format.
`Surface.load`, `surface.save`, `surface.copy`, `surface.scale`, `surface.blit`, `surface.draw`, `surface.setAlpha`, and `surface.setColorKey` provide reusable surface operations.
Surface alpha is applied by `blit` and `draw`; when drawing its canvas directly, set the context's `globalAlpha` as shown above.

`Mask.fromSurface(surface, threshold?)` creates a binary mask from effective pixel alpha; pixels whose alpha is greater than the threshold are set.
The default threshold is `0`, so any visible pixel is included.
`mask.getAt(x, y)` reads a mask pixel.
`mask.overlaps(other, x?, y?)` checks for a pixel collision, `mask.overlap(other, x?, y?)` returns the first overlapping position in this mask or `null`, and `mask.overlapArea(other, x?, y?)` counts overlapping pixels.
`mask.intersection(other, x?, y?)` returns a mask of the intersection in this mask's coordinates; offsets position `other` relative to this mask.

### Window and displays

- `getDisplays()` returns the available SDL displays, including their IDs, names, geometry, usable bounds, scale, orientation, current mode, and supported modes.
  `game.display` is the current display or `null`.
  Display IDs can change when displays are disconnected.
- `setWindowMode(mode)` switches between `"windowed"` (decorated), `"borderless"` (undecorated window), and desktop `"fullscreen"`.
- `setWindowSize(width, height)` and `setWindowPosition(x, y)` request window size and desktop position in display points.
  `windowSize` and `windowPosition` report the actual window geometry.
  `setResizable(boolean)` controls interactive resizing.
- `setRelativeMouseMode(relative)` enables or disables captured relative mouse movement for games that switch between looking and UI interaction.
- `tileWindow(column, row, columns, rows, displayId?)` places a decorated window in a zero-based grid over the display's usable area.
  The current display is used when `displayId` is omitted.
- `setTitle(title)` updates the title.
  `setIcon(width, height, pixels)` accepts tightly packed RGBA bytes as a `Uint8Array`.
- `setVsync(interval)` selects an SDL renderer interval: `0` disables vsync, `1` synchronizes each refresh, `-1` requests adaptive vsync, and positive integers select refresh intervals.
  `game.vsync` reports the actual interval.

Display, window-manager, and renderer support varies by platform.
Unsupported operations may throw, and window geometry changes may be asynchronous or adjusted by the window manager.

### Keyboard and mouse

- `isKeyDown(key)` checks a held key. SDL names include `"left"`, `"right"`, `" "` (space), and `"escape"`.
- `mouse` contains the latest window-relative `{ x, y }` position in window points, which are also canvas coordinates.
  Use `toScene(mouse, width, height)` for coordinates inside a `drawScene` scene.
- `isMouseButtonDown(button)` checks a held SDL mouse button number (`1` is typically the left button).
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
bun run demo:arena
```

- **FPS**: WASD moves, the mouse looks and aims, Space or left click shoots, and R creates a new maze. The view fills the window, showing more to the sides as it gets wider.
- **Pong**: play against the computer.
- **Chess**: two-player chess. Click a piece, then its destination square.
- **Arena**: survive waves of enemies with WASD or arrows, mouse aiming, and click or Space to fire; shots collide with the visible enemy sprites. Use P to pause, F for fullscreen, B for borderless, V for vsync, and R to restart.

Press Escape to quit a demo.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, test, build, and contribution instructions.

## License

TS Game is licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE).
