import { Game, createSurface } from "../../src/index.js"
import { ARENA_HEIGHT, ARENA_WIDTH, Arena } from "./arena.js"

const game = new Game({
    width: 1280,
    height: 720,
    title: "Arena",
    fps: 60,
    resizable: true,
    vsync: 0,
})
const arena = new Arena()

const shipSurface = createSurface(36, 36)
shipSurface.context.translate(18, 18)
shipSurface.context.beginPath()
shipSurface.context.moveTo(18, 0)
shipSurface.context.lineTo(-12, 12)
shipSurface.context.lineTo(-7, 7)
shipSurface.context.lineTo(-7, -7)
shipSurface.context.lineTo(-12, -12)
shipSurface.context.closePath()
shipSurface.context.fillStyle = "#65d4b0"
shipSurface.context.fill()

const enemySurface = createSurface(32, 32)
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

const icon = new Uint8Array(16 * 16 * 4)
for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
        const index = (y * 16 + x) * 4
        const inside = Math.hypot(x - 7.5, y - 7.5) < 7
        icon[index] = inside ? 101 : 23
        icon[index + 1] = inside ? 212 : 32
        icon[index + 2] = inside ? 176 : 51
        icon[index + 3] = 255
    }
}
game.setIcon(16, 16, icon)

let paused = false
let gameOver = false
let wasPausePressed = false
let wasFullscreenPressed = false
let wasBorderlessPressed = false
let wasVsyncPressed = false
let wasRestartPressed = false
let borderless = false
let vsync = 0

game.run((dt) => {
    if (game.isKeyDown("escape")) {
        game.close()
        return
    }

    const pausePressed = game.isKeyDown("p")
    if (pausePressed && !wasPausePressed) paused = !paused
    wasPausePressed = pausePressed

    const fullscreenPressed = game.isKeyDown("f")
    if (fullscreenPressed && !wasFullscreenPressed) {
        game.setWindowMode(game.display ? "fullscreen" : "windowed")
    }
    wasFullscreenPressed = fullscreenPressed

    const borderlessPressed = game.isKeyDown("b")
    if (borderlessPressed && !wasBorderlessPressed) {
        borderless = !borderless
        game.setWindowMode(borderless ? "borderless" : "windowed")
    }
    wasBorderlessPressed = borderlessPressed

    const vsyncPressed = game.isKeyDown("v")
    if (vsyncPressed && !wasVsyncPressed) {
        vsync = vsync === 0 ? 1 : 0
        game.setVsync(vsync)
    }
    wasVsyncPressed = vsyncPressed

    const restartPressed = game.isKeyDown("r")
    if (restartPressed && !wasRestartPressed) {
        Object.assign(arena, new Arena())
        paused = false
        gameOver = false
    }
    wasRestartPressed = restartPressed

    if (!paused && !gameOver) {
        const sceneMouse = game.toScene(game.mouse, ARENA_WIDTH, ARENA_HEIGHT)
        arena.update(
            dt,
            Number(game.isKeyDown("s") || game.isKeyDown("down")) -
                Number(game.isKeyDown("w") || game.isKeyDown("up")),
            Number(game.isKeyDown("d") || game.isKeyDown("right")) -
                Number(game.isKeyDown("a") || game.isKeyDown("left")),
            sceneMouse.x,
            sceneMouse.y,
            game.isMouseButtonDown(1) || game.isKeyDown(" "),
        )
        gameOver = arena.lives <= 0
    }
    game.setTitle(`Arena — Score ${arena.score} — Wave ${arena.wave}`)

    game.drawScene(ARENA_WIDTH, ARENA_HEIGHT, (ctx) => {
        ctx.fillStyle = "#172033"
        ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT)
        ctx.strokeStyle = "#263955"
        ctx.lineWidth = 1
        for (let x = 0; x <= ARENA_WIDTH; x += 40) {
            ctx.beginPath()
            ctx.moveTo(x, 0)
            ctx.lineTo(x, ARENA_HEIGHT)
            ctx.stroke()
        }
        for (let y = 0; y <= ARENA_HEIGHT; y += 40) {
            ctx.beginPath()
            ctx.moveTo(0, y)
            ctx.lineTo(ARENA_WIDTH, y)
            ctx.stroke()
        }

        for (const enemy of arena.enemies) {
            ctx.save()
            ctx.translate(enemy.x, enemy.y)
            ctx.rotate(enemy.phase)
            ctx.drawImage(enemySurface.canvas, -16, -16)
            ctx.restore()
        }

        ctx.fillStyle = "#ffd166"
        for (const bullet of arena.bullets) ctx.fillRect(bullet.x - 3, bullet.y - 3, 6, 6)

        ctx.fillStyle = "#b698ff"
        for (const particle of arena.particles) ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4)

        if (arena.invulnerable === 0 || Math.floor(arena.invulnerable * 10) % 2 === 0) {
            ctx.save()
            ctx.translate(arena.player.x, arena.player.y)
            ctx.rotate(arena.player.angle)
            ctx.drawImage(shipSurface.canvas, -18, -18)
            ctx.restore()
        }

        ctx.fillStyle = "#ffffff"
        ctx.font = "22px sans-serif"
        ctx.textAlign = "left"
        ctx.fillText(`Score: ${arena.score}`, 20, 32)
        ctx.textAlign = "right"
        ctx.fillText(`Lives: ${arena.lives}  Wave: ${arena.wave}`, ARENA_WIDTH - 20, 32)
        ctx.textAlign = "center"
        ctx.font = "16px sans-serif"
        ctx.fillText(
            "WASD / arrows move | Mouse aim | Click / Space fire | P pause | F fullscreen | B borderless | V vsync | R restart",
            ARENA_WIDTH / 2,
            ARENA_HEIGHT - 18,
        )

        if (paused) {
            ctx.fillStyle = "rgba(23,32,51,0.82)"
            ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT)
            ctx.fillStyle = "#ffffff"
            ctx.font = "48px sans-serif"
            ctx.textAlign = "center"
            ctx.fillText("Paused", ARENA_WIDTH / 2, ARENA_HEIGHT / 2)
        }
        if (gameOver) {
            ctx.fillStyle = "rgba(23,32,51,0.82)"
            ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT)
            ctx.fillStyle = "#ffffff"
            ctx.font = "48px sans-serif"
            ctx.textAlign = "center"
            ctx.fillText("Game Over", ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 20)
            ctx.font = "24px sans-serif"
            ctx.fillText("Press R to restart", ARENA_WIDTH / 2, ARENA_HEIGHT / 2 + 30)
        }
    })
})
