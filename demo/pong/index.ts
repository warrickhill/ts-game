import { Game } from "../../src/index.js"
import {
    BALL_SIZE,
    HEIGHT,
    LEFT_PADDLE,
    PADDLE_HEIGHT,
    PADDLE_WIDTH,
    Pong,
    RIGHT_PADDLE,
    WIDTH,
} from "./pong.js"

const game = new Game({ width: WIDTH, height: HEIGHT, title: "Pong", resizable: true })
const pong = new Pong()

game.run((dt) => {
    if (game.isKeyDown("escape")) {
        game.close()
        return
    }

    pong.update(dt, Number(game.isKeyDown("down")) - Number(game.isKeyDown("up")))

    game.drawScene(WIDTH, HEIGHT, (ctx) => {
        ctx.fillStyle = "#172033"
        ctx.fillRect(0, 0, WIDTH, HEIGHT)
        ctx.fillStyle = "#52617a"
        for (let y = 0; y < HEIGHT; y += 24) ctx.fillRect(WIDTH / 2 - 1, y, 2, 12)
        ctx.fillStyle = "#65d4b0"
        ctx.fillRect(LEFT_PADDLE, pong.playerY, PADDLE_WIDTH, PADDLE_HEIGHT)
        ctx.fillRect(RIGHT_PADDLE, pong.computerY, PADDLE_WIDTH, PADDLE_HEIGHT)
        ctx.fillRect(pong.ballX, pong.ballY, BALL_SIZE, BALL_SIZE)
        ctx.fillStyle = "#ffffff"
        ctx.textAlign = "center"
        ctx.font = "32px sans-serif"
        ctx.fillText(`${pong.playerScore}     ${pong.computerScore}`, WIDTH / 2, 42)
        ctx.textAlign = "left"
        ctx.font = "20px sans-serif"
        ctx.fillText(`FPS: ${dt > 0 ? Math.round(1 / dt) : "--"}`, 20, 28)
        ctx.fillText("Up / Down to move | Esc to quit", 20, HEIGHT - 15)
    })
})
