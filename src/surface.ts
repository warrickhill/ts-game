import { createCanvas, loadImage } from "@napi-rs/canvas"
import type { Canvas, SKRSContext2D } from "@napi-rs/canvas"
import { writeFile } from "node:fs/promises"

export type SurfaceSource =
    string | URL | Buffer | ArrayBufferLike | Uint8Array | Parameters<typeof loadImage>[0]

export interface SurfaceRect {
    x: number
    y: number
    width: number
    height: number
}

export class Surface {
    readonly canvas: Canvas
    readonly context: SKRSContext2D
    private _alpha = 255

    constructor(width: number, height: number) {
        if (!Number.isInteger(width) || width <= 0)
            throw new RangeError("width must be a positive integer")
        if (!Number.isInteger(height) || height <= 0)
            throw new RangeError("height must be a positive integer")
        this.canvas = createCanvas(width, height) as Canvas
        this.context = this.canvas.getContext("2d")
    }

    get width(): number {
        return this.canvas.width
    }

    get height(): number {
        return this.canvas.height
    }

    get alpha(): number {
        return this._alpha
    }

    static async load(source: SurfaceSource): Promise<Surface> {
        const image = await loadImage(source as Parameters<typeof loadImage>[0])
        const surface = new Surface(image.width, image.height)
        surface.context.drawImage(image, 0, 0)
        return surface
    }

    async save(
        path: string,
        format?: "png" | "jpeg" | "jpg" | "webp" | "avif" | "gif",
    ): Promise<void> {
        await saveSurface(this, path, format)
    }

    copy(rect?: Partial<SurfaceRect>): Surface {
        const x = rect?.x ?? 0
        const y = rect?.y ?? 0
        const width = rect?.width ?? this.width
        const height = rect?.height ?? this.height
        if (
            !Number.isFinite(x) ||
            !Number.isFinite(y) ||
            !Number.isFinite(width) ||
            !Number.isFinite(height) ||
            width <= 0 ||
            height <= 0
        )
            throw new RangeError("invalid surface rectangle")
        const copy = new Surface(width, height)
        copy.setAlpha(this.alpha)
        copy.context.drawImage(this.canvas, x, y, width, height, 0, 0, width, height)
        return copy
    }

    scale(width: number, height: number): Surface {
        if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0)
            throw new RangeError("scaled surface dimensions must be positive integers")
        const scaled = new Surface(width, height)
        scaled.setAlpha(this.alpha)
        scaled.context.drawImage(this.canvas, 0, 0, width, height)
        return scaled
    }

    blit(source: Surface, x = 0, y = 0, sourceRect?: Partial<SurfaceRect>): void {
        if (!Number.isFinite(x) || !Number.isFinite(y))
            throw new RangeError("invalid blit position")
        this.context.save()
        try {
            this.context.globalAlpha = source.alpha / 255
            if (sourceRect === undefined) {
                this.context.drawImage(source.canvas, x, y)
                return
            }
            const sx = sourceRect.x ?? 0
            const sy = sourceRect.y ?? 0
            const width = sourceRect.width ?? source.width
            const height = sourceRect.height ?? source.height
            this.context.drawImage(source.canvas, sx, sy, width, height, x, y, width, height)
        } finally {
            this.context.restore()
        }
    }

    draw(destination: Surface, x = 0, y = 0, sourceRect?: Partial<SurfaceRect>): void {
        destination.blit(this, x, y, sourceRect)
    }

    setAlpha(alpha: number): void {
        if (!Number.isFinite(alpha) || alpha < 0 || alpha > 255)
            throw new RangeError("alpha must be between 0 and 255")
        this._alpha = Math.round(alpha)
    }

    setColorKey(color: string): void {
        const pixels = this.context.getImageData(0, 0, this.width, this.height)
        const key = createCanvas(1, 1)
        const keyContext = key.getContext("2d")
        keyContext.fillStyle = color
        keyContext.fillRect(0, 0, 1, 1)
        const [red, green, blue] = keyContext.getImageData(0, 0, 1, 1).data
        for (let index = 0; index < pixels.data.length; index += 4) {
            if (
                pixels.data[index] === red &&
                pixels.data[index + 1] === green &&
                pixels.data[index + 2] === blue
            )
                pixels.data[index + 3] = 0
        }
        this.context.putImageData(pixels, 0, 0)
    }
}

export function createSurface(width: number, height: number): Surface {
    return new Surface(width, height)
}

export async function loadSurface(source: SurfaceSource): Promise<Surface> {
    return Surface.load(source)
}

export async function loadImageSurface(source: SurfaceSource): Promise<Surface> {
    return Surface.load(source)
}

export async function saveSurface(
    surface: Surface,
    path: string,
    format?: "png" | "jpeg" | "jpg" | "webp" | "avif" | "gif",
): Promise<void> {
    const extension = format ?? path.split(".").pop()?.toLowerCase()
    let buffer: Buffer
    switch (extension) {
        case "jpg":
        case "jpeg":
            buffer = surface.canvas.toBuffer("image/jpeg")
            break
        case "webp":
            buffer = surface.canvas.toBuffer("image/webp")
            break
        case "avif":
            buffer = surface.canvas.toBuffer("image/avif")
            break
        case "gif":
            buffer = surface.canvas.toBuffer("image/gif")
            break
        case "png":
        case undefined:
            buffer = surface.canvas.toBuffer("image/png")
            break
        default:
            throw new RangeError("unsupported image format")
    }
    await writeFile(path, buffer)
}

export async function saveImage(
    surface: Surface,
    path: string,
    format?: "png" | "jpeg" | "jpg" | "webp" | "avif" | "gif",
): Promise<void> {
    await saveSurface(surface, path, format)
}
