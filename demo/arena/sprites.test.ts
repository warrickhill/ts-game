import { expect, test } from "bun:test"
import { createEnemySprite } from "./sprites.ts"

test("creates polygons with 7 to 13 sides and varied side lengths", () => {
    expect(createEnemySprite(() => 0).vertices).toHaveLength(7)

    const values = [0.999, 0.05, 0.9, 0.1, 0.8, 0.2, 0.7, 0.3, 0.6, 0.4, 0.95, 0.15, 0.85, 0.25]
    let index = 0
    const sprite = createEnemySprite(() => values[index++ % values.length])
    const edgeLengths = sprite.vertices.map((vertex, vertexIndex) => {
        const next = sprite.vertices[(vertexIndex + 1) % sprite.vertices.length]
        return Math.hypot(next.x - vertex.x, next.y - vertex.y)
    })

    expect(sprite.vertices.length).toBe(13)
    expect(Math.max(...edgeLengths) - Math.min(...edgeLengths)).toBeGreaterThan(1)
})
