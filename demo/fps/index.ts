import { Game } from "../../src/index.js"
import { Surface } from "../../src/surface.js"
import { BALLOON_RADIUS_X, BALLOON_RADIUS_Y, BalloonMaze } from "./fps.js"

const WIDTH = 1280
const HEIGHT = 720
const COLUMN = 4
const PLANE = Math.tan(Math.PI / 6)
const WALL_TEXTURE_SIZE = 64
const wallTexture = new Surface(WALL_TEXTURE_SIZE, WALL_TEXTURE_SIZE)
wallTexture.context.fillStyle = "#694c3b"
wallTexture.context.fillRect(0, 0, WALL_TEXTURE_SIZE, WALL_TEXTURE_SIZE)
for (let row = 0; row < 4; row++) {
    const offset = row % 2 ? -16 : 0
    for (let column = -1; column < 3; column++) {
        wallTexture.context.fillStyle = "#b7835f"
        wallTexture.context.fillRect(column * 32 + offset + 1, row * 16 + 1, 30, 14)
    }
}
const game = new Game({
    width: WIDTH,
    height: HEIGHT,
    title: "Balloon Maze",
    fps: 60,
    relativeMouse: true,
    resizable: true,
})
let maze = new BalloonMaze()
let wasShooting = false
let wasRestarting = false
let paused = false
let wasPausePressed = false
let wasMouseDown = false

game.run((dt) => {
    if (game.isKeyDown("escape")) {
        game.close()
        return
    }

    const pausePressed = game.isKeyDown("p")
    if (pausePressed && !wasPausePressed) {
        paused = !paused
        game.setRelativeMouseMode(!paused)
    }
    wasPausePressed = pausePressed

    const mouseDown = game.isMouseButtonDown(1)
    if (paused) {
        const { x: mouseX, y: mouseY } = game.mouse
        const left = game.width / 2 - 90
        const right = game.width / 2 + 90
        const top = game.height / 2 + 28
        const bottom = top + 52
        if (
            mouseDown &&
            !wasMouseDown &&
            mouseX >= left &&
            mouseX <= right &&
            mouseY >= top &&
            mouseY <= bottom
        ) {
            paused = false
            game.setRelativeMouseMode(true)
            wasShooting = true
        }
        wasMouseDown = mouseDown
    } else {
        wasMouseDown = false
    }

    if (paused) {
        game.consumeMouseMotion()
    } else {
        const restarting = game.isKeyDown("r")
        if (restarting && !wasRestarting) maze = new BalloonMaze()
        wasRestarting = restarting

        const motion = game.consumeMouseMotion()
        maze.look(motion.x, motion.y)
        maze.move(
            dt,
            Number(game.isKeyDown("w") || game.isKeyDown("up")) -
                Number(game.isKeyDown("s") || game.isKeyDown("down")),
            Number(game.isKeyDown("d")) - Number(game.isKeyDown("a")),
        )
        const shooting = game.isKeyDown(" ") || game.isMouseButtonDown(1)
        if (shooting && !wasShooting) maze.shoot()
        wasShooting = shooting
    }

    const ctx = game.context
    const { width, height: viewHeight } = game
    // Scaling by height keeps the vertical view fixed; wider windows see more to the sides.
    const projection = (viewHeight * (WIDTH / HEIGHT)) / (2 * PLANE)
    const horizon = viewHeight / 2 + maze.pitch * projection
    ctx.fillStyle = "#263955"
    ctx.fillRect(0, 0, width, viewHeight)
    ctx.fillStyle = "#26352f"
    ctx.fillRect(0, Math.max(0, horizon), width, Math.max(0, viewHeight - horizon))

    const depths: number[] = []
    for (let x = 0; x < width; x += COLUMN) {
        const offset = Math.atan((x + COLUMN / 2 - width / 2) / projection)
        const rayAngle = maze.angle + offset
        const distance = maze.castRay(rayAngle)
        const depth = distance * Math.cos(offset)
        depths.push(depth)
        const height = projection / Math.max(depth, 0.01)
        const shade = Math.max(35, Math.floor(190 / (1 + depth * 0.18)))
        const hitX = maze.x + Math.cos(rayAngle) * distance
        const hitY = maze.y + Math.sin(rayAngle) * distance
        const wallCoordinate =
            Math.abs(hitX - Math.round(hitX)) < Math.abs(hitY - Math.round(hitY)) ? hitY : hitX
        const textureX = Math.floor(
            (wallCoordinate - Math.floor(wallCoordinate)) * WALL_TEXTURE_SIZE,
        )
        ctx.drawImage(
            wallTexture.canvas,
            textureX,
            0,
            1,
            WALL_TEXTURE_SIZE,
            x,
            horizon - height / 2,
            COLUMN,
            height,
        )
        ctx.fillStyle = `rgba(0, 0, 0, ${1 - shade / 190})`
        ctx.fillRect(x, horizon - height / 2, COLUMN, height)
    }

    const balloons = maze.balloons
        .map((balloon) => {
            const dx = balloon.x - maze.x
            const dy = balloon.y - maze.y
            return {
                ...balloon,
                depth: dx * Math.cos(maze.angle) + dy * Math.sin(maze.angle),
                side: -dx * Math.sin(maze.angle) + dy * Math.cos(maze.angle),
            }
        })
        .filter((balloon) => balloon.depth > 0.1)
        .sort((a, b) => b.depth - a.depth)

    for (const balloon of balloons) {
        const centerX = width / 2 + (balloon.side * projection) / balloon.depth
        const radiusX = (BALLOON_RADIUS_X * projection) / balloon.depth
        const radiusY = (BALLOON_RADIUS_Y * projection) / balloon.depth
        const centerY = horizon - radiusY * 0.2
        const start = Math.max(0, Math.floor((centerX - radiusX) / COLUMN))
        const end = Math.min(depths.length - 1, Math.floor((centerX + radiusX) / COLUMN))
        ctx.fillStyle = balloon.color
        for (let column = start; column <= end; column++) {
            if (balloon.depth >= depths[column]) continue
            const relativeX = (column * COLUMN + COLUMN / 2 - centerX) / radiusX
            if (Math.abs(relativeX) >= 1) continue
            const halfHeight = radiusY * Math.sqrt(1 - relativeX * relativeX)
            ctx.fillRect(column * COLUMN, centerY - halfHeight, COLUMN, halfHeight * 2)
        }
    }

    ctx.strokeStyle = "#ffffff"
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(width / 2 - 9, viewHeight / 2)
    ctx.lineTo(width / 2 + 9, viewHeight / 2)
    ctx.moveTo(width / 2, viewHeight / 2 - 9)
    ctx.lineTo(width / 2, viewHeight / 2 + 9)
    ctx.stroke()
    ctx.fillStyle = "#ffffff"
    ctx.textAlign = "left"
    ctx.font = "20px sans-serif"
    ctx.fillText(`Balloons: ${maze.score} / ${maze.score + maze.balloons.length}`, 20, 30)
    ctx.font = "16px sans-serif"
    ctx.fillText(
        "WASD move | Mouse look | Click or Space shoot | R new maze | Esc quit",
        20,
        viewHeight - 20,
    )
    if (maze.balloons.length === 0) {
        ctx.textAlign = "center"
        ctx.font = "32px sans-serif"
        ctx.fillText("All balloons popped! Press R for a new maze", width / 2, 75)
    }

    if (paused) {
        ctx.fillStyle = "rgba(23, 32, 51, 0.82)"
        ctx.fillRect(0, 0, width, viewHeight)
        ctx.fillStyle = "#ffffff"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.font = "48px sans-serif"
        ctx.fillText("Paused", width / 2, viewHeight / 2 - 38)

        const left = width / 2 - 90
        const top = viewHeight / 2 + 28
        ctx.fillStyle = "#65d4b0"
        ctx.fillRect(left, top, 180, 52)
        ctx.fillStyle = "#172033"
        ctx.font = "24px sans-serif"
        ctx.fillText("Resume", width / 2, top + 26)
        ctx.textBaseline = "alphabetic"
    }
})
