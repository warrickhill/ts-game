import { expect, test } from "bun:test"
import { Arena, ARENA_HEIGHT, ARENA_WIDTH } from "./arena.ts"
import { createEnemySprite } from "./sprites.ts"

const createTestEnemySprite = () => createEnemySprite(() => 0.999)

test("movement is normalized and stays inside the arena", () => {
    const arena = new Arena()
    arena.invulnerable = 2
    arena.player.x = 1
    arena.player.y = 1
    arena.update(0.1, 1, 1, ARENA_WIDTH / 2, ARENA_HEIGHT / 2, false)
    expect(arena.player.x).toBe(arena.player.radius)
    expect(arena.player.y).toBe(arena.player.radius)

    arena.player.x = ARENA_WIDTH - 1
    arena.update(0.1, 0, 1, ARENA_WIDTH, ARENA_HEIGHT / 2, false)
    expect(arena.player.x).toBe(ARENA_WIDTH - arena.player.radius)
})

test("each enemy receives its own sprite", () => {
    const arena = new Arena()
    const sprites = arena.enemies.map((enemy) => enemy.sprite)

    expect(sprites.every((sprite) => sprite !== undefined)).toBe(true)
    expect(new Set(sprites).size).toBe(arena.enemies.length)
})

test("new waves spawn away from the player, even near an arena edge", () => {
    const arena = new Arena()
    const random = Math.random
    try {
        for (const value of [0, 0.16, 0.34, 0.51, 0.68, 0.84, 0.99]) {
            Math.random = () => value
            for (const [x, y] of [
                [24, 24],
                [936, 24],
                [24, 516],
                [936, 516],
                [480, 24],
                [936, 270],
                [480, 516],
                [24, 270],
                [480, 270],
            ]) {
                arena.player.x = x
                arena.player.y = y
                arena.enemies = []
                arena.wave = 1
                arena.update(0, 0, 0, x, y, false)
                expect(arena.enemies.length).toBeGreaterThan(0)
                for (const enemy of arena.enemies)
                    expect(Math.hypot(enemy.x - x, enemy.y - y)).toBeGreaterThanOrEqual(200)
            }
        }
    } finally {
        Math.random = random
    }
})

test("wave enemies occupy varied random positions on arena edges", () => {
    const arena = new Arena()
    const random = Math.random
    let value = 0
    try {
        Math.random = () => {
            value = (value + 0.137) % 1
            return value
        }
        arena.enemies = []
        arena.spawnWave()
        const positions = arena.enemies.map(({ x, y }) => `${x},${y}`)
        expect(new Set(positions).size).toBe(arena.enemies.length)
        expect(
            arena.enemies.every(
                ({ x, y }) =>
                    x >= 24 &&
                    x <= 936 &&
                    y >= 24 &&
                    y <= 516 &&
                    (x === 24 || x === 936 || y === 24 || y === 516),
            ),
        ).toBe(true)
        expect(arena.enemies.some(({ x }) => x === 24)).toBe(true)
        expect(arena.enemies.some(({ x }) => x === 936)).toBe(true)
        expect(arena.enemies.some(({ y }) => y === 24)).toBe(true)
        expect(arena.enemies.some(({ y }) => y === 516)).toBe(true)
    } finally {
        Math.random = random
    }
})

test("shooting creates a bullet and hitting an enemy scores", () => {
    const arena = new Arena()
    arena.enemies = [
        { x: 500, y: 270, radius: 16, speed: 0, phase: 0, sprite: createTestEnemySprite() },
    ]
    arena.player.x = 300
    arena.player.y = 270
    arena.update(0.01, 0, 0, 500, 270, true)
    expect(arena.bullets).toHaveLength(1)

    arena.bullets[0] = { x: 516, y: 270, dx: 0, dy: 0 }
    arena.update(0.01, 0, 0, 500, 270, false)
    expect(arena.enemies.some((enemy) => enemy.x === 500 && enemy.y === 270)).toBe(false)
    expect(arena.score).toBe(100)
})

test("shots outside the visible enemy sprite do not count as hits", () => {
    const arena = new Arena()
    arena.enemies = [
        { x: 500, y: 270, radius: 16, speed: 0, phase: 0, sprite: createTestEnemySprite() },
    ]
    arena.bullets = [{ x: 500, y: 290, dx: 0, dy: 0 }]

    arena.update(0, 0, 0, 0, 0, false)

    expect(arena.enemies).toHaveLength(1)
    expect(arena.bullets).toHaveLength(1)
    expect(arena.score).toBe(0)
})

test("rotated enemies use matching pixel collision masks", () => {
    const arena = new Arena()
    arena.enemies = [
        {
            x: 500,
            y: 270,
            radius: 16,
            speed: 0,
            phase: Math.PI / 4,
            sprite: createTestEnemySprite(),
        },
    ]
    arena.bullets = [{ x: 511, y: 281, dx: 0, dy: 0 }]

    arena.update(0, 0, 0, 0, 0, false)

    expect(arena.score).toBe(100)
    expect(arena.bullets).toHaveLength(0)
})
