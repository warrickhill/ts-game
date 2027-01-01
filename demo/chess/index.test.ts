import { expect, test } from "bun:test"

process.env.SDL_VIDEODRIVER = "dummy"

test("fits the chess scene into a wide window without stretching the board", async () => {
    const { Game } = await import("../../src/index.ts")
    const originalRun = Game.prototype.run
    const windowSize = Object.getOwnPropertyDescriptor(Game.prototype, "windowSize")
    const transforms: number[][] = []
    const canvasSizes: number[][] = []

    Game.prototype.run = function (frame) {
        const fillText = this.context.fillText.bind(this.context)
        this.context.fillText = (...args) => {
            const { a, b, c, d, e, f } = this.context.getTransform()
            transforms.push([a, b, c, d, e, f])
            return fillText(...args)
        }
        frame(0)
        canvasSizes.push([this.context.canvas.width, this.context.canvas.height])
        this.close()
    }
    Object.defineProperty(Game.prototype, "windowSize", {
        configurable: true,
        get: () => ({ width: 1280, height: 748 }),
    })

    try {
        await import("./index.ts")
        expect(transforms).toContainEqual([1, 0, 0, 1, 320, 0])
        expect(canvasSizes).toContainEqual([1280, 748])
    } finally {
        Game.prototype.run = originalRun
        if (windowSize) Object.defineProperty(Game.prototype, "windowSize", windowSize)
    }
})
