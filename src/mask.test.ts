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

test("rejects invalid alpha thresholds", () => {
    const surface = new Surface(1, 1)

    expect(() => Mask.fromSurface(surface, -1)).toThrow(/threshold/i)
    expect(() => Mask.fromSurface(surface, 256)).toThrow(/threshold/i)
    expect(() => Mask.fromSurface(surface, 1.5)).toThrow(/threshold/i)
})

test("rejects pixels outside the mask or with fractional coordinates", () => {
    const surface = new Surface(2, 2)
    const mask = Mask.fromSurface(surface)

    expect(() => mask.getAt(-1, 0)).toThrow(/x/i)
    expect(() => mask.getAt(2, 0)).toThrow(/x/i)
    expect(() => mask.getAt(0, -1)).toThrow(/y/i)
    expect(() => mask.getAt(0, 2)).toThrow(/y/i)
    expect(() => mask.getAt(0.5, 0)).toThrow(/x/i)
    expect(() => mask.getAt(0, 0.5)).toThrow(/y/i)
})

test("rejects invalid masks and fractional overlap offsets", () => {
    const surface = new Surface(1, 1)
    const mask = Mask.fromSurface(surface)
    const invalidMask = {} as typeof mask

    expect(() => mask.overlaps(invalidMask)).toThrow(/other/i)
    expect(() => mask.overlap(invalidMask)).toThrow(/other/i)
    expect(() => mask.overlapArea(invalidMask)).toThrow(/other/i)
    expect(() => mask.intersection(invalidMask)).toThrow(/other/i)
    expect(() => mask.overlaps(mask, 0.5, 0)).toThrow(/offset/i)
    expect(() => mask.overlap(mask, 0, 0.5)).toThrow(/offset/i)
    expect(() => mask.overlapArea(mask, 0.5, 0)).toThrow(/offset/i)
    expect(() => mask.intersection(mask, 0, 0.5)).toThrow(/offset/i)
})
