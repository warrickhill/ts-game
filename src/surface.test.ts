import { expect, test } from "bun:test"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

test("loads, saves, copies, scales, and blits reusable surfaces", async () => {
    const { Surface, loadSurface, saveSurface } = await import("./surface.ts")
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
