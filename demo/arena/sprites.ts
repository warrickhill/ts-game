import { Mask } from "../../src/mask.js"
import { createSurface } from "../../src/surface.js"

export const enemySurface = createSurface(32, 32)
enemySurface.context.translate(16, 16)
enemySurface.context.strokeStyle = "#ff6278"
enemySurface.context.lineWidth = 4
enemySurface.context.beginPath()
for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8
    const radius = i % 2 ? 11 : 16
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (i === 0) enemySurface.context.moveTo(x, y)
    else enemySurface.context.lineTo(x, y)
}
enemySurface.context.closePath()
enemySurface.context.stroke()

// shortcut: 64 rotation steps, increase the count if hitboxes drift at intermediate angles.
const rotationCount = 64
const enemyMasks = Array.from({ length: rotationCount }, (_, index) => {
    const rotated = createSurface(enemySurface.width, enemySurface.height)
    rotated.context.translate(rotated.width / 2, rotated.height / 2)
    rotated.context.rotate((index * Math.PI * 2) / rotationCount)
    rotated.context.drawImage(enemySurface.canvas, -16, -16)
    return Mask.fromSurface(rotated)
})

export function enemyMaskForPhase(phase: number): Mask {
    const rotation = Math.round((phase / (Math.PI * 2)) * rotationCount) % rotationCount
    return enemyMasks[(rotation + rotationCount) % rotationCount]
}

export const bulletSurface = createSurface(6, 6)
bulletSurface.context.fillStyle = "#ffd166"
bulletSurface.context.fillRect(0, 0, bulletSurface.width, bulletSurface.height)
export const bulletMask = Mask.fromSurface(bulletSurface)
