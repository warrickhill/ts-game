import { expect, spyOn, test } from "bun:test"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

process.env.SDL_VIDEODRIVER = "dummy"

test("loads, saves, copies, scales, and blits reusable surfaces", async () => {
    const { Surface, loadSurface, saveSurface } = await import("./index.ts")
    const source = new Surface(2, 2)
    source.context.fillStyle = "#ff0000"
    source.context.fillRect(0, 0, 1, 1)
    source.context.fillStyle = "#0000ff"
    source.context.fillRect(1, 0, 1, 1)
    source.context.fillStyle = "#00ff00"
    source.context.fillRect(0, 1, 1, 1)

    const copied = source.copy()
    const scaled = source.scale(4, 2)
    const destination = new Surface(4, 2)
    destination.blit(copied, 1, 0)
    destination.blit(scaled, 0, 0)
    expect([...destination.context.getImageData(0, 0, 1, 1).data]).toEqual([255, 0, 0, 255])
    expect([...destination.context.getImageData(3, 0, 1, 1).data]).toEqual([0, 0, 255, 255])

    const directory = await mkdtemp(join(tmpdir(), "ts-game-"))
    const pngPath = join(directory, "surface.png")
    const jpegPath = join(directory, "surface.jpg")
    try {
        await saveSurface(source, pngPath)
        await saveSurface(source, jpegPath)
        const png = await loadSurface(pngPath)
        const jpeg = await loadSurface(jpegPath)
        expect(png.width).toBe(2)
        expect(png.height).toBe(2)
        expect([...png.context.getImageData(0, 0, 1, 1).data]).toEqual([255, 0, 0, 255])
        expect(jpeg.width).toBe(2)
        expect(jpeg.height).toBe(2)
    } finally {
        await rm(directory, { recursive: true, force: true })
    }

    const withAlpha = new Surface(1, 1)
    withAlpha.context.fillStyle = "#ff0000"
    withAlpha.context.fillRect(0, 0, 1, 1)
    withAlpha.setAlpha(128)
    const alphaDestination = new Surface(1, 1)
    alphaDestination.context.fillStyle = "#0000ff"
    alphaDestination.context.fillRect(0, 0, 1, 1)
    alphaDestination.blit(withAlpha, 0, 0)
    expect(withAlpha.alpha).toBe(128)
    expect([...alphaDestination.context.getImageData(0, 0, 1, 1).data]).toEqual([128, 0, 126, 255])

    const colorKey = new Surface(2, 1)
    colorKey.context.fillStyle = "#ff00ff"
    colorKey.context.fillRect(0, 0, 2, 1)
    colorKey.setColorKey("#ff00ff")
    expect([...colorKey.context.getImageData(0, 0, 1, 1).data][3]).toBe(0)
})

test("draws to a canvas and presents it to the window", async () => {
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 32, height: 24, title: "Test" })
    try {
        game.context.fillStyle = "#ff0000"
        game.context.fillRect(0, 0, 10, 10)
        expect([...game.context.getImageData(5, 5, 1, 1).data]).toEqual([255, 0, 0, 255])
        game.present()
    } finally {
        game.close()
    }
})

test("presents a resized canvas at its current resolution", async () => {
    const { default: sdl } = await import("@kmamal/sdl")
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 32, height: 24 })
    const window = sdl.video.windows.at(-1)!
    try {
        game.context.canvas.width = 64
        game.context.canvas.height = 48
        const render = spyOn(window, "render").mockImplementation(() => {})

        game.present()

        expect(render).toHaveBeenCalledWith(64, 48, 64 * 4, "rgba32", expect.any(Buffer))
        render.mockRestore()
    } finally {
        game.close()
    }
})

test("resizes the canvas to the window between frames", async () => {
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 32, height: 24 })
    try {
        game.run(() => {
            game.stop()
            game.setWindowSize(80, 60)
        })
        game.run(() => {
            expect([game.width, game.height]).toEqual([80, 60])
            game.stop()
        })
    } finally {
        game.close()
    }
})

test("fits a scene into the canvas and maps points back into it", async () => {
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 80, height: 40 })
    const pixel = (x: number) => [...game.context.getImageData(x, 20, 1, 1).data]
    try {
        game.drawScene(10, 10, (context) => {
            context.fillStyle = "#ff0000"
            context.fillRect(-10, 0, 30, 10)
        })
        expect(pixel(10)).toEqual([0, 0, 0, 255])
        expect(pixel(40)).toEqual([255, 0, 0, 255])
        expect(pixel(70)).toEqual([0, 0, 0, 255])
        expect(game.toScene({ x: 20, y: 0 }, 10, 10)).toEqual({ x: 0, y: 0 })
        expect(game.toScene({ x: 60, y: 40 }, 10, 10)).toEqual({ x: 10, y: 10 })
    } finally {
        game.close()
    }
})

test("tracks keyboard and mouse state and clears held input on blur", async () => {
    const { default: sdl } = await import("@kmamal/sdl")
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 32, height: 24 })
    const window = sdl.video.windows.at(-1)!
    try {
        const key = {
            key: "left",
            scancode: 80,
            shift: false,
            ctrl: false,
            alt: false,
            super: false,
            altgr: false,
            capslock: false,
            numlock: false,
        }
        window.emit("keyDown", { type: "keyDown", ...key, repeat: false })
        window.emit("mouseButtonDown", {
            type: "mouseButtonDown",
            button: 1,
            x: 4,
            y: 7,
            touch: false,
            pen: false,
        })
        expect(game.isKeyDown("left")).toBe(true)
        expect(game.isMouseButtonDown(1)).toBe(true)
        expect(game.mouse).toEqual({ x: 4, y: 7 })
        window.emit("keyUp", { type: "keyUp", ...key })
        expect(game.isKeyDown("left")).toBe(false)
        window.emit("blur", { type: "blur" })
        expect(game.isMouseButtonDown(1)).toBe(false)
    } finally {
        game.close()
    }
})

test("relative mouse movement accumulates until read and is cleared on blur", async () => {
    const { default: sdl } = await import("@kmamal/sdl")
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 32, height: 24, relativeMouse: true })
    const window = sdl.video.windows.at(-1)!
    try {
        expect(window.relativeMouseMode).toBe(true)
        game.setRelativeMouseMode(false)
        expect(window.relativeMouseMode).toBe(false)
        game.setRelativeMouseMode(true)
        expect(window.relativeMouseMode).toBe(true)
        window.emit("mouseMove", {
            type: "mouseMove",
            x: 4,
            y: 7,
            dx: 4,
            dy: -3,
            touch: false,
            pen: false,
        })
        window.emit("mouseMove", {
            type: "mouseMove",
            x: 6,
            y: 9,
            dx: 2,
            dy: 5,
            touch: false,
            pen: false,
        })
        expect(game.consumeMouseMotion()).toEqual({ x: 6, y: 2 })
        expect(game.consumeMouseMotion()).toEqual({ x: 0, y: 0 })
        window.emit("mouseMove", {
            type: "mouseMove",
            x: 7,
            y: 9,
            dx: 1,
            dy: 0,
            touch: false,
            pen: false,
        })
        window.emit("blur", { type: "blur" })
        expect(game.consumeMouseMotion()).toEqual({ x: 0, y: 0 })
    } finally {
        game.close()
    }
})

test("runs frames with elapsed seconds and stops when closed", async () => {
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 32, height: 24, fps: 60 })
    const deltas: number[] = []
    await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
            game.close()
            reject(new Error("game loop did not run"))
        }, 1000)
        game.run((dt) => {
            deltas.push(dt)
            if (deltas.length === 2) {
                game.close()
                clearTimeout(timeout)
                resolve()
            }
        })
    })
    expect(deltas[0]).toBe(0)
    expect(deltas[1] > 0 && deltas[1] < 1).toBe(true)
    expect(() => game.run(() => {})).toThrow(/closed/i)
})

test("does not throttle frames when fps is omitted", async () => {
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 32, height: 24 })
    const originalSetTimeout = globalThis.setTimeout
    let scheduledDelay: number | undefined
    globalThis.setTimeout = ((callback: () => void, delay?: number) => {
        scheduledDelay = delay
        game.stop()
        return 1 as unknown as ReturnType<typeof setTimeout>
    }) as typeof setTimeout
    try {
        game.run(() => {})
        expect(scheduledDelay).toBe(0)
    } finally {
        globalThis.setTimeout = originalSetTimeout
        game.close()
    }
})

test("a frame error stops the loop and is not swallowed", async () => {
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 32, height: 24 })
    try {
        expect(() =>
            game.run(() => {
                throw new Error("frame failed")
            }),
        ).toThrow(/frame failed/)
        game.run(() => game.stop())
    } finally {
        game.close()
    }
})

test("rejects invalid window dimensions and frame rates", async () => {
    const { Game } = await import("./index.ts")
    expect(() => new Game({ width: 0, height: 20 })).toThrow(/width/i)
    expect(() => new Game({ width: 20, height: 20, fps: 0 })).toThrow(/fps/i)
})

test("exposes displays and controls window size, position, title, and icon", async () => {
    const { default: sdl } = await import("@kmamal/sdl")
    const { Game, getDisplays } = await import("./index.ts")
    const displays = getDisplays()
    expect(displays.length).toBeGreaterThan(0)
    expect(displays[0].geometry.width).toBeGreaterThan(0)
    const game = new Game({
        width: 32,
        height: 24,
        displayId: displays[0].id,
        resizable: true,
        vsync: 0,
    })
    const window = sdl.video.windows.at(-1)!
    try {
        expect(game.display?.id).toBe(displays[0].id)
        expect(window.resizable).toBe(true)
        expect(game.vsync).toBe(0)
        game.setWindowSize(80, 60)
        expect(game.windowSize).toEqual({ width: 80, height: 60 })
        // The window manager may move the window, so check the request rather than the result.
        const position = spyOn(window, "setPosition").mockImplementation(() => {})
        game.setWindowPosition(10, 20)
        expect(position).toHaveBeenCalledWith(10, 20)
        position.mockRestore()
        expect(game.windowPosition).toEqual({ x: window.x, y: window.y })
        game.present()
        expect([game.width, game.height]).toEqual([80, 60])
        game.setTitle("Changed")
        expect(window.title).toBe("Changed")
        const resizable = spyOn(window, "setResizable").mockImplementation(() => {})
        game.setResizable(false)
        expect(resizable).toHaveBeenCalledWith(false)
        resizable.mockRestore()
        const icon = spyOn(window, "setIcon").mockImplementation(() => {})
        game.setIcon(1, 1, new Uint8Array([1, 2, 3, 4]))
        expect(icon).toHaveBeenCalledWith(1, 1, 4, "rgba32", Buffer.from([1, 2, 3, 4]))
        icon.mockRestore()
        const vsync = spyOn(window, "setVsync").mockImplementation(() => {})
        game.setVsync(-1)
        expect(vsync).toHaveBeenCalledWith(-1)
        vsync.mockRestore()
    } finally {
        game.close()
    }
    expect(() => new Game({ width: 32, height: 24, displayId: -1 })).toThrow(/display/i)
})

test("switches window modes and validates invalid modes", async () => {
    const { default: sdl } = await import("@kmamal/sdl")
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 32, height: 24 })
    const window = sdl.video.windows.at(-1)!
    try {
        const fullscreen = spyOn(window, "setFullscreen").mockImplementation(() => {})
        const borderless = spyOn(window, "setBorderless").mockImplementation(() => {})
        game.setWindowMode("borderless")
        expect(fullscreen).toHaveBeenLastCalledWith(false)
        expect(borderless).toHaveBeenLastCalledWith(true)
        game.setWindowMode("fullscreen")
        expect(fullscreen).toHaveBeenLastCalledWith(true)
        game.setWindowMode("windowed")
        expect(fullscreen).toHaveBeenLastCalledWith(false)
        expect(() => game.setWindowMode("invalid" as never)).toThrow(/mode/i)
        fullscreen.mockRestore()
        borderless.mockRestore()
    } finally {
        game.close()
    }
    expect(() => new Game({ width: 32, height: 24, mode: "invalid" as never })).toThrow(/mode/i)
})

test("tiles windows within the selected display's usable area", async () => {
    const { default: sdl } = await import("@kmamal/sdl")
    const { Game } = await import("./index.ts")
    const game = new Game({ width: 32, height: 24 })
    const window = sdl.video.windows.at(-1)!
    const actualDisplay = sdl.video.displays[0]
    const displays = spyOn(sdl.video, "displays", "get").mockReturnValue([
        actualDisplay,
        { ...actualDisplay, id: 123, usable: { x: -101, y: 20, width: 101, height: 79 } },
    ])
    try {
        const size = spyOn(window, "setSize").mockImplementation(() => {})
        const position = spyOn(window, "setPosition").mockImplementation(() => {})
        game.tileWindow(1, 1, 2, 2, 123)
        expect(size).toHaveBeenCalledWith(51, 40)
        expect(position).toHaveBeenCalledWith(-51, 59)
        expect(() => game.tileWindow(2, 0, 2, 1, 123)).toThrow(/tile/i)
        expect(() => game.tileWindow(0, 0, 102, 1, 123)).toThrow(/tile/i)
        expect(() => game.tileWindow(0, 0, 1, 1, -1)).toThrow(/display/i)
        size.mockRestore()
        position.mockRestore()
    } finally {
        displays.mockRestore()
        game.close()
    }
})
