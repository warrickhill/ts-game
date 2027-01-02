import { bulletMask, createEnemySprite } from "./sprites.js"
import type { EnemySprite } from "./sprites.js"

export const ARENA_WIDTH = 960
export const ARENA_HEIGHT = 540

export type Player = {
    x: number
    y: number
    radius: number
    angle: number
    shootCooldown: number
}

export type Enemy = {
    x: number
    y: number
    radius: number
    speed: number
    phase: number
    sprite: EnemySprite
}

export type Bullet = {
    x: number
    y: number
    dx: number
    dy: number
}

export type Particle = {
    x: number
    y: number
    dx: number
    dy: number
    life: number
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export class Arena {
    player: Player = {
        x: ARENA_WIDTH / 2,
        y: ARENA_HEIGHT / 2,
        radius: 18,
        angle: 0,
        shootCooldown: 0,
    }
    enemies: Enemy[] = []
    bullets: Bullet[] = []
    particles: Particle[] = []
    score = 0
    wave = 1
    lives = 3
    invulnerable = 0

    constructor() {
        this.spawnWave()
    }

    update(
        dt: number,
        forward: number,
        strafe: number,
        aimX: number,
        aimY: number,
        shooting: boolean,
    ): void {
        dt = Math.min(Math.max(dt, 0), 0.05)
        const length = Math.hypot(forward, strafe)
        if (length > 0) {
            const speed = 220
            this.player.x += (strafe / length) * speed * dt
            this.player.y += (forward / length) * speed * dt
        }
        this.player.x = clamp(this.player.x, this.player.radius, ARENA_WIDTH - this.player.radius)
        this.player.y = clamp(this.player.y, this.player.radius, ARENA_HEIGHT - this.player.radius)

        this.player.angle = Math.atan2(aimY - this.player.y, aimX - this.player.x)
        this.player.shootCooldown = Math.max(0, this.player.shootCooldown - dt)
        if (shooting && this.player.shootCooldown === 0) {
            const cos = Math.cos(this.player.angle)
            const sin = Math.sin(this.player.angle)
            this.bullets.push({
                x: this.player.x + cos * this.player.radius,
                y: this.player.y + sin * this.player.radius,
                dx: cos * 620,
                dy: sin * 620,
            })
            this.player.shootCooldown = 0.18
        }

        for (const bullet of this.bullets) {
            bullet.x += bullet.dx * dt
            bullet.y += bullet.dy * dt
        }
        this.bullets = this.bullets.filter(
            (bullet) =>
                bullet.x >= -20 &&
                bullet.x <= ARENA_WIDTH + 20 &&
                bullet.y >= -20 &&
                bullet.y <= ARENA_HEIGHT + 20,
        )

        for (const enemy of this.enemies) {
            enemy.phase += dt
            const dx = this.player.x - enemy.x
            const dy = this.player.y - enemy.y
            const distance = Math.hypot(dx, dy) || 1
            enemy.x += (dx / distance) * enemy.speed * dt
            enemy.y += (dy / distance) * enemy.speed * dt
        }

        for (let bulletIndex = this.bullets.length - 1; bulletIndex >= 0; bulletIndex--) {
            const bullet = this.bullets[bulletIndex]
            for (let enemyIndex = this.enemies.length - 1; enemyIndex >= 0; enemyIndex--) {
                const enemy = this.enemies[enemyIndex]
                const enemyMask = enemy.sprite.maskForPhase(enemy.phase)
                const enemyX = Math.floor(enemy.x - enemyMask.width / 2)
                const enemyY = Math.floor(enemy.y - enemyMask.height / 2)
                const bulletX = Math.floor(bullet.x - bulletMask.width / 2)
                const bulletY = Math.floor(bullet.y - bulletMask.height / 2)
                if (enemyMask.overlaps(bulletMask, bulletX - enemyX, bulletY - enemyY)) {
                    this.bullets.splice(bulletIndex, 1)
                    this.enemies.splice(enemyIndex, 1)
                    this.score += 100
                    for (let i = 0; i < 8; i++) {
                        const angle = (Math.PI * 2 * i) / 8
                        this.particles.push({
                            x: enemy.x,
                            y: enemy.y,
                            dx: Math.cos(angle) * 90,
                            dy: Math.sin(angle) * 90,
                            life: 0.5,
                        })
                    }
                    break
                }
            }
        }

        this.invulnerable = Math.max(0, this.invulnerable - dt)
        if (this.invulnerable === 0) {
            for (const enemy of this.enemies) {
                if (
                    Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y) <
                    enemy.radius + this.player.radius
                ) {
                    this.lives--
                    this.invulnerable = 1.5
                    this.player.x = ARENA_WIDTH / 2
                    this.player.y = ARENA_HEIGHT / 2
                    break
                }
            }
        }

        for (const particle of this.particles) {
            particle.x += particle.dx * dt
            particle.y += particle.dy * dt
            particle.life -= dt
        }
        this.particles = this.particles.filter((particle) => particle.life > 0)

        if (this.enemies.length === 0) {
            this.wave++
            this.spawnWave()
        }
    }

    spawnWave(): void {
        const padding = 24
        const width = ARENA_WIDTH - 2 * padding
        const height = ARENA_HEIGHT - 2 * padding
        const spawned: Omit<Enemy, "sprite">[] = []
        for (let i = 0; i < 5 + this.wave * 2; i++) {
            const position = Math.random() * 2 * (width + height)
            let x: number
            let y: number
            if (position < width) {
                x = padding + position
                y = padding
            } else if (position < width + height) {
                x = ARENA_WIDTH - padding
                y = padding + position - width
            } else if (position < 2 * width + height) {
                x = ARENA_WIDTH - padding - (position - width - height)
                y = ARENA_HEIGHT - padding
            } else {
                x = padding
                y = ARENA_HEIGHT - padding - (position - 2 * width - height)
            }
            // The opposite point is safely distant without retrying random samples.
            if (Math.hypot(x - this.player.x, y - this.player.y) < 200) {
                x = ARENA_WIDTH - x
                y = ARENA_HEIGHT - y
            }
            spawned.push({
                x,
                y,
                radius: 16,
                speed: 36 + this.wave * 5,
                phase: i * 0.3,
            })
        }
        this.enemies.push(...spawned.map((enemy) => ({ ...enemy, sprite: createEnemySprite() })))
    }
}
