import { expect, test } from "bun:test"

process.env.SDL_VIDEODRIVER = "dummy"

test("the shooter pauses, releases the mouse, resumes, and exits on Escape", async () => {
    const { Game } = await import("../../src/index.ts")
    const { default: sdl } = await import("@kmamal/sdl")
    const { BalloonMaze } = await import("./fps.js")
    const originalRun = Game.prototype.run
    const originalKeyDown = Game.prototype.isKeyDown
    const originalMouseDown = Game.prototype.isMouseButtonDown
    const originalShoot = BalloonMaze.prototype.shoot
    let escaped = false
    let pausing = false
    let clicking = false
    let shot: { angle: number; pitch: number } | undefined
    const text: string[] = []
    let wallPixels = 0
    const centerWallColors = new Set<string>()
    BalloonMaze.prototype.shoot = function () {
        shot = { angle: this.angle, pitch: this.pitch }
        originalShoot.call(this)
    }
    Game.prototype.isKeyDown = (key) => (escaped && key === "escape") || (pausing && key === "p")
    Game.prototype.isMouseButtonDown = (button) => clicking && button === 1
    Game.prototype.run = function (frame) {
        const fillText = this.context.fillText.bind(this.context)
        this.context.fillText = (value, ...args) => {
            text.push(value)
            return fillText(value, ...args)
        }
        try {
            frame(0)
            const pixels = this.context.getImageData(0, this.height / 2, this.width, 1).data
            for (let x = 0; x < this.width; x++) {
                const offset = x * 4
                if (pixels[offset] > pixels[offset + 1] && pixels[offset + 1] > pixels[offset + 2])
                    wallPixels++
            }
            const center = this.context.getImageData(this.width / 2, 0, 1, this.height).data
            for (let y = 0; y < this.height; y++) {
                const offset = y * 4
                if (center[offset] > center[offset + 1] && center[offset + 1] > center[offset + 2])
                    centerWallColors.add(
                        `${center[offset]},${center[offset + 1]},${center[offset + 2]}`,
                    )
            }
            const window = sdl.video.windows.at(-1)!
            expect(window.relativeMouseMode).toBe(true)
            window.emit("mouseMove", {
                type: "mouseMove",
                x: 400,
                y: 300,
                dx: 100,
                dy: -100,
                touch: false,
                pen: false,
            })
            window.emit("mouseButtonDown", {
                type: "mouseButtonDown",
                button: 1,
                x: 400,
                y: 300,
                touch: false,
                pen: false,
            })
            clicking = true
            frame(0.016)
            clicking = false
            pausing = true
            frame(0.016)
            expect(window.relativeMouseMode).toBe(false)
            expect(text).toContain("Paused")
            window.emit("mouseMove", {
                type: "mouseMove",
                x: 640,
                y: 388,
                dx: 0,
                dy: 0,
                touch: false,
                pen: false,
            })
            clicking = true
            pausing = false
            frame(0.016)
            expect(window.relativeMouseMode).toBe(true)

            clicking = false
            pausing = true
            frame(0.016)
            expect(window.relativeMouseMode).toBe(false)
            this.setWindowSize(800, 540)
            this.present()
            pausing = false
            window.emit("mouseMove", {
                type: "mouseMove",
                x: 400,
                y: 420,
                dx: 0,
                dy: 0,
                touch: false,
                pen: false,
            })
            clicking = true
            frame(0.016)
            expect(window.relativeMouseMode).toBe(false)
            // The view reaches the corners instead of leaving bars.
            const corner = this.context.getImageData(0, 0, 1, 1).data
            expect([...corner]).not.toEqual([0, 0, 0, 255])
            clicking = false
            frame(0.016)
            window.emit("mouseMove", {
                type: "mouseMove",
                x: 400,
                y: 320,
                dx: 0,
                dy: 0,
                touch: false,
                pen: false,
            })
            clicking = true
            frame(0.016)
            expect(window.relativeMouseMode).toBe(true)
            escaped = true
            frame(0.016)
            expect(() => originalRun.call(this, () => {})).toThrow("Game is closed")
        } finally {
            this.close()
        }
    }
    try {
        await import("./index.ts")
        expect(wallPixels).toBeGreaterThan(100)
        expect(centerWallColors.size).toBeGreaterThan(1)
        expect(text.some((value) => value.includes("0 / 12"))).toBe(true)
        expect(shot?.angle).toBeGreaterThan(0)
        expect(shot?.pitch).toBeGreaterThan(0)
    } finally {
        Game.prototype.run = originalRun
        Game.prototype.isKeyDown = originalKeyDown
        Game.prototype.isMouseButtonDown = originalMouseDown
        BalloonMaze.prototype.shoot = originalShoot
    }
})
