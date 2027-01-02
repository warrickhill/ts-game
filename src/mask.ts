import type { Surface } from "./surface.js"

export class Mask {
    readonly width: number
    readonly height: number
    private readonly bits: Uint8Array

    private constructor(width: number, height: number) {
        if (!Number.isInteger(width) || width <= 0)
            throw new RangeError("width must be a positive integer")
        if (!Number.isInteger(height) || height <= 0)
            throw new RangeError("height must be a positive integer")
        this.width = width
        this.height = height
        this.bits = new Uint8Array(width * height)
    }

    static fromSurface(surface: Surface, threshold = 0): Mask {
        if (!Number.isInteger(threshold) || threshold < 0 || threshold > 255)
            throw new RangeError("threshold must be an integer between 0 and 255")
        const mask = new Mask(surface.width, surface.height)
        const pixels = surface.context.getImageData(0, 0, surface.width, surface.height)
        for (let index = 0; index < mask.bits.length; index++) {
            if ((pixels.data[index * 4 + 3] * surface.alpha) / 255 > threshold) mask.bits[index] = 1
        }
        return mask
    }

    getAt(x: number, y: number): boolean {
        return this.bits[this.index(x, y)] === 1
    }

    overlaps(other: Mask, x = 0, y = 0): boolean {
        return this.overlap(other, x, y) !== null
    }

    overlap(other: Mask, x = 0, y = 0): { x: number; y: number } | null {
        const bounds = this.overlapBounds(other, x, y)
        for (let row = bounds.top; row < bounds.bottom; row++) {
            for (let column = bounds.left; column < bounds.right; column++) {
                if (
                    this.bits[row * this.width + column] &&
                    other.bits[(row - y) * other.width + column - x]
                )
                    return { x: column, y: row }
            }
        }
        return null
    }

    overlapArea(other: Mask, x = 0, y = 0): number {
        const bounds = this.overlapBounds(other, x, y)
        let area = 0
        for (let row = bounds.top; row < bounds.bottom; row++) {
            for (let column = bounds.left; column < bounds.right; column++) {
                area +=
                    this.bits[row * this.width + column] *
                    other.bits[(row - y) * other.width + column - x]
            }
        }
        return area
    }

    intersection(other: Mask, x = 0, y = 0): Mask {
        const bounds = this.overlapBounds(other, x, y)
        const intersection = new Mask(this.width, this.height)
        for (let row = bounds.top; row < bounds.bottom; row++) {
            for (let column = bounds.left; column < bounds.right; column++) {
                const index = row * this.width + column
                intersection.bits[index] =
                    this.bits[index] * other.bits[(row - y) * other.width + column - x]
            }
        }
        return intersection
    }

    private index(x: number, y: number): number {
        if (!Number.isInteger(x) || x < 0 || x >= this.width)
            throw new RangeError("x must be an integer within the mask")
        if (!Number.isInteger(y) || y < 0 || y >= this.height)
            throw new RangeError("y must be an integer within the mask")
        return y * this.width + x
    }

    private overlapBounds(
        other: Mask,
        x: number,
        y: number,
    ): {
        left: number
        top: number
        right: number
        bottom: number
    } {
        if (!(other instanceof Mask)) throw new TypeError("other must be a Mask")
        if (!Number.isInteger(x) || !Number.isInteger(y))
            throw new RangeError("mask offset must use integer coordinates")
        return {
            left: Math.max(0, x),
            top: Math.max(0, y),
            right: Math.min(this.width, x + other.width),
            bottom: Math.min(this.height, y + other.height),
        }
    }
}
