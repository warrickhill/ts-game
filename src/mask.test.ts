import { expect, test } from "bun:test"
import * as api from "./index.ts"
import { Surface } from "./surface.ts"

const { Mask } = api

test("creates a binary mask from surface transparency and alpha threshold", () => {
    const surface = new Surface(2, 1)
    surface.context.fillStyle = "#ff0000"
    surface.context.fillRect(0, 0, 2, 1)
    surface.context.clearRect(1, 0, 1, 1)
    surface.setAlpha(128)

    const mask = Mask.fromSurface(surface, 127)
    expect(mask.getAt(0, 0)).toBe(true)
    expect(mask.getAt(1, 0)).toBe(false)
    expect(Mask.fromSurface(surface, 128).getAt(0, 0)).toBe(false)
})

test("reports pixel overlap and returns the intersection mask", () => {
    const firstSurface = new Surface(3, 2)
    firstSurface.context.fillStyle = "#fff"
    firstSurface.context.fillRect(1, 0, 2, 2)
    const secondSurface = new Surface(2, 2)
    secondSurface.context.fillStyle = "#fff"
    secondSurface.context.fillRect(0, 0, 2, 2)

    const first = Mask.fromSurface(firstSurface)
    const second = Mask.fromSurface(secondSurface)
    expect(first.overlaps(second, 1, 0)).toBe(true)
    expect(first.overlap(second, 1, 0)).toEqual({ x: 1, y: 0 })
    expect(first.overlapArea(second, 1, 0)).toBe(4)

    const intersection = first.intersection(second, 1, 0)
    expect(intersection.getAt(1, 0)).toBe(true)
    expect(intersection.getAt(2, 1)).toBe(true)
    expect(intersection.getAt(0, 0)).toBe(false)
    expect(first.overlaps(second, -2, 0)).toBe(false)
})
