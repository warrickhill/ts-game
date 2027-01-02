import { Mask } from "../../src/mask.js"
import { createSurface } from "../../src/surface.js"
import type { Surface } from "../../src/surface.js"

export type EnemySprite = {
    surface: Surface
    vertices: { x: number; y: number }[]
    maskForPhase(phase: number): Mask
}

const rotationCount = 64

export function createEnemySprite(random: () => number = Math.random): EnemySprite {
    const sideCount = 7 + Math.floor(random() * 7)
    const vertices = Array.from({ length: sideCount }, (_, index) => {
        const angle = (index * Math.PI * 2) / sideCount
        const radius = 8 + random() * 8
        return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }
    })

    const surface = createSurface(32, 32)
    surface.context.translate(surface.width / 2, surface.height / 2)
    surface.context.fillStyle = "#ff6278"
    surface.context.beginPath()
    vertices.forEach(({ x, y }, index) => {
        if (index === 0) surface.context.moveTo(x, y)
        else surface.context.lineTo(x, y)
    })
    surface.context.closePath()
    surface.context.fill()
    surface.context.strokeStyle = "#ffbdc7"
    surface.context.lineWidth = 2
    surface.context.stroke()

    const masks: (Mask | undefined)[] = []
    const maskForPhase = (phase: number): Mask => {
        const rotation =
            ((Math.round((phase / (Math.PI * 2)) * rotationCount) % rotationCount) +
                rotationCount) %
            rotationCount
        return (masks[rotation] ??= createRotatedMask(surface, rotation))
    }

    return { surface, vertices, maskForPhase }
}

function createRotatedMask(surface: Surface, rotation: number): Mask {
    const rotated = createSurface(surface.width, surface.height)
    rotated.context.translate(rotated.width / 2, rotated.height / 2)
    rotated.context.rotate((rotation * Math.PI * 2) / rotationCount)
    rotated.context.drawImage(surface.canvas, -surface.width / 2, -surface.height / 2)
    return Mask.fromSurface(rotated)
}

export const bulletSurface = createSurface(6, 6)
bulletSurface.context.fillStyle = "#ffd166"
bulletSurface.context.fillRect(0, 0, bulletSurface.width, bulletSurface.height)
export const bulletMask = Mask.fromSurface(bulletSurface)
