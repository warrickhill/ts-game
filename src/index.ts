import sdl from "@kmamal/sdl"
import type { Sdl } from "@kmamal/sdl"
import { createCanvas } from "@napi-rs/canvas"

export type Display = Sdl.Video.Display
export type WindowMode = "windowed" | "borderless" | "fullscreen"

export function getDisplays(): Display[] {
    return sdl.video.displays
}

export interface GameOptions {
    width: number
    height: number
    title?: string
    fps?: number
    relativeMouse?: boolean
    displayId?: number
    mode?: WindowMode
    resizable?: boolean
    vsync?: number
}

export class Game {
    readonly context
    readonly mouse = { x: 0, y: 0 }

    private readonly window: Sdl.Video.Window
    private readonly fps: number | undefined
    private readonly keys = new Set<string>()
    private readonly buttons = new Set<number>()
    private readonly mouseMotion = { x: 0, y: 0 }
    private timer: ReturnType<typeof setTimeout> | undefined
    private running = false
    private generation = 0

    constructor({
        width,
        height,
        title = "TS Game",
        fps,
        relativeMouse = false,
        displayId,
        mode = "windowed",
        resizable = false,
        vsync = 0,
    }: GameOptions) {
        if (!Number.isInteger(width) || width <= 0)
            throw new RangeError("width must be a positive integer")
        if (!Number.isInteger(height) || height <= 0)
            throw new RangeError("height must be a positive integer")
        if (fps !== undefined && (!Number.isFinite(fps) || fps <= 0))
            throw new RangeError("fps must be positive and finite")
        if (!["windowed", "borderless", "fullscreen"].includes(mode))
            throw new RangeError("invalid window mode")
        const display =
            displayId === undefined ? undefined : getDisplays().find(({ id }) => id === displayId)
        if (displayId !== undefined && !display) throw new RangeError("display not found")

        this.fps = fps
        this.context = createCanvas(width, height).getContext("2d")
        this.window = sdl.video.createWindow({
            width,
            height,
            title,
            display,
            fullscreen: mode === "fullscreen",
            borderless: mode === "borderless",
            resizable,
            vsync,
        })
        if (relativeMouse) {
            try {
                this.window.setRelativeMouseMode(true)
            } catch (error) {
                this.window.destroy()
                throw error
            }
        }
        this.window.on("keyDown", ({ key }) => {
            if (key !== null) this.keys.add(key)
        })
        this.window.on("keyUp", ({ key }) => {
            if (key !== null) this.keys.delete(key)
        })
        this.window.on("mouseMove", ({ x, y, dx, dy }) => {
            this.mouse.x = x
            this.mouse.y = y
            this.mouseMotion.x += dx
            this.mouseMotion.y += dy
        })
        this.window.on("mouseButtonDown", ({ button, x, y }) => {
            this.buttons.add(button)
            this.mouse.x = x
            this.mouse.y = y
        })
        this.window.on("mouseButtonUp", ({ button, x, y }) => {
            this.buttons.delete(button)
            this.mouse.x = x
            this.mouse.y = y
        })
        this.window.on("blur", () => {
            this.keys.clear()
            this.buttons.clear()
            this.mouseMotion.x = 0
            this.mouseMotion.y = 0
        })
        this.window.on("close", () => this.stop())
        this.resizeCanvas()
    }

    get width(): number {
        return this.context.canvas.width
    }

    get height(): number {
        return this.context.canvas.height
    }

    /** Draws a fixed-size scene, scaled and centred to fit the canvas without stretching. */
    drawScene(
        width: number,
        height: number,
        draw: (context: Game["context"]) => void,
        background = "black",
    ): void {
        const { scale, x, y } = this.fitScene(width, height)
        const context = this.context
        context.save()
        try {
            context.resetTransform()
            context.fillStyle = background
            context.fillRect(0, 0, this.width, this.height)
            context.setTransform(scale, 0, 0, scale, x, y)
            context.beginPath()
            context.rect(0, 0, width, height)
            context.clip()
            draw(context)
        } finally {
            context.restore()
        }
    }

    /** Converts a canvas position, such as `mouse`, to coordinates in a `drawScene` scene. */
    toScene(
        point: { x: number; y: number },
        width: number,
        height: number,
    ): { x: number; y: number } {
        const { scale, x, y } = this.fitScene(width, height)
        return { x: (point.x - x) / scale, y: (point.y - y) / scale }
    }

    get windowSize(): { width: number; height: number } {
        return { width: this.window.width, height: this.window.height }
    }

    get windowPosition(): { x: number; y: number } {
        return { x: this.window.x, y: this.window.y }
    }

    get display(): Display | null {
        return this.window.display
    }

    get vsync(): number | null {
        return this.window.vsync
    }

    setVsync(vsync: number): void {
        this.window.setVsync(vsync)
    }

    setWindowMode(mode: WindowMode): void {
        if (!["windowed", "borderless", "fullscreen"].includes(mode))
            throw new RangeError("invalid window mode")
        this.window.setFullscreen(mode === "fullscreen")
        if (this.window.borderless !== (mode === "borderless"))
            this.window.setBorderless(mode === "borderless")
    }

    setWindowSize(width: number, height: number): void {
        this.window.setSize(width, height)
    }

    setWindowPosition(x: number, y: number): void {
        this.window.setPosition(x, y)
    }

    setResizable(resizable: boolean): void {
        this.window.setResizable(resizable)
    }

    setRelativeMouseMode(relative: boolean): void {
        this.window.setRelativeMouseMode(relative)
    }

    setTitle(title: string): void {
        this.window.setTitle(title)
    }

    setIcon(width: number, height: number, pixels: Uint8Array): void {
        this.window.setIcon(width, height, width * 4, "rgba32", Buffer.from(pixels))
    }

    tileWindow(
        column: number,
        row: number,
        columns: number,
        rows: number,
        displayId = this.display?.id,
    ): void {
        if (
            !Number.isSafeInteger(columns) ||
            !Number.isSafeInteger(rows) ||
            columns <= 0 ||
            rows <= 0 ||
            !Number.isSafeInteger(column) ||
            !Number.isSafeInteger(row) ||
            column < 0 ||
            column >= columns ||
            row < 0 ||
            row >= rows
        )
            throw new RangeError("invalid tile grid or position")
        const display = getDisplays().find(({ id }) => id === displayId)
        if (!display) throw new RangeError("display not found")
        const { x, y, width, height } = display.usable
        if (columns > width || rows > height) throw new RangeError("tile is too small")
        const left = Math.floor((column * width) / columns)
        const top = Math.floor((row * height) / rows)
        const right = Math.floor(((column + 1) * width) / columns)
        const bottom = Math.floor(((row + 1) * height) / rows)
        this.setWindowMode("windowed")
        this.setWindowSize(right - left, bottom - top)
        this.setWindowPosition(x + left, y + top)
    }

    isKeyDown(key: string): boolean {
        return this.keys.has(key)
    }

    isMouseButtonDown(button: number): boolean {
        return this.buttons.has(button)
    }

    consumeMouseMotion(): { x: number; y: number } {
        const motion = { ...this.mouseMotion }
        this.mouseMotion.x = 0
        this.mouseMotion.y = 0
        return motion
    }

    present(): void {
        const { width, height } = this.context.canvas
        const pixels = this.context.getImageData(0, 0, width, height).data
        this.window.render(width, height, width * 4, "rgba32", Buffer.from(pixels))
        this.resizeCanvas()
    }

    run(frame: (dt: number) => void): void {
        if (this.window.destroyed) throw new Error("Game is closed")
        if (this.running) throw new Error("Game is already running")
        this.running = true
        const generation = ++this.generation
        let previous: number | undefined
        const tick = () => {
            if (!this.running || generation !== this.generation) return
            const now = performance.now()
            const dt = previous === undefined ? 0 : (now - previous) / 1000
            previous = now
            try {
                this.resizeCanvas()
                frame(dt)
                if (!this.running || generation !== this.generation) return
                this.present()
                this.timer = setTimeout(
                    tick,
                    this.fps === undefined
                        ? 0
                        : Math.max(0, 1000 / this.fps - (performance.now() - now)),
                )
            } catch (error) {
                this.stop()
                throw error
            }
        }
        tick()
    }

    stop(): void {
        this.running = false
        this.generation++
        clearTimeout(this.timer)
        this.timer = undefined
    }

    close(): void {
        this.stop()
        if (!this.window.destroyed) this.window.destroy()
    }

    // Assigning a canvas size clears it, so only call this between frames.
    private resizeCanvas(): void {
        if (this.window.destroyed) return
        const { width, height } = this.windowSize
        const canvas = this.context.canvas
        if (width <= 0 || height <= 0 || (canvas.width === width && canvas.height === height))
            return
        canvas.width = width
        canvas.height = height
    }

    private fitScene(width: number, height: number) {
        const scale = Math.min(this.width / width, this.height / height)
        return { scale, x: (this.width - width * scale) / 2, y: (this.height - height * scale) / 2 }
    }
}
