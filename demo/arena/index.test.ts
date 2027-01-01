import { expect, spyOn, test } from "bun:test"

process.env.SDL_VIDEODRIVER = "dummy"

test("arena fits its fixed scene into a wide window", async () => {
    const { Game } = await import("../../src/index.ts")
    const originalRun = Game.prototype.run
    const setIcon = spyOn(Game.prototype, "setIcon").mockImplementation(() => {})
    const windowSize = Object.getOwnPropertyDescriptor(Game.prototype, "windowSize")
    const transforms: number[][] = []

    Game.prototype.run = function (frame) {
        const fillText = this.context.fillText.bind(this.context)
        this.context.fillText = (...args) => {
            const { a, b, c, d, e, f } = this.context.getTransform()
            transforms.push([a, b, c, d, e, f])
            return fillText(...args)
        }
        frame(0)
        this.close()
    }
    Object.defineProperty(Game.prototype, "windowSize", {
        configurable: true,
        get: () => ({ width: 1280, height: 720 }),
    })

    try {
        await import("./index.ts")
        expect(
            transforms.some(
                ([a, b, c, d, e, f]) =>
                    Math.abs(a - 4 / 3) < 0.0001 &&
                    b === 0 &&
                    c === 0 &&
                    Math.abs(d - 4 / 3) < 0.0001 &&
                    e === 0 &&
                    f === 0,
            ),
        ).toBe(true)
    } finally {
        Game.prototype.run = originalRun
        setIcon.mockRestore()
        if (windowSize) Object.defineProperty(Game.prototype, "windowSize", windowSize)
    }
})
