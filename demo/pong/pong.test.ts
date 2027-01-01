import { expect, test } from "bun:test"
import {
    BALL_SIZE,
    HEIGHT,
    LEFT_PADDLE,
    PADDLE_HEIGHT,
    PADDLE_WIDTH,
    Pong,
    RIGHT_PADDLE,
    WIDTH,
} from "./pong.ts"

test("paddles move toward their targets without leaving the playfield", () => {
    const pong = new Pong()
    const start = pong.computerY
    pong.playerY = 1
    pong.ballY = 0
    pong.update(0.05, -1)
    expect(pong.playerY).toBe(0)
    expect(pong.computerY).toBeLessThan(start)
    pong.playerY = HEIGHT - PADDLE_HEIGHT - 1
    pong.update(0.05, 1)
    expect(pong.playerY).toBe(HEIGHT - PADDLE_HEIGHT)
})

test("the ball bounces off walls and both paddles", () => {
    const pong = new Pong()
    pong.ballY = 1
    pong.velocityY = -160
    pong.update(0.02, 0)
    expect(pong.velocityY > 0).toBe(true)
    expect(pong.ballY >= 0).toBe(true)

    pong.ballX = LEFT_PADDLE + PADDLE_WIDTH + 2
    pong.ballY = pong.playerY + 20
    pong.velocityX = -260
    pong.velocityY = 0
    pong.update(0.02, 0)
    expect(pong.velocityX > 0).toBe(true)
    expect(pong.ballX).toBe(LEFT_PADDLE + PADDLE_WIDTH)
    expect(pong.velocityY < 0).toBe(true)

    pong.ballX = RIGHT_PADDLE - BALL_SIZE - 2
    pong.ballY = pong.computerY + 20
    pong.velocityX = 260
    pong.update(0.02, 0)
    expect(pong.velocityX < 0).toBe(true)
    expect(pong.ballX).toBe(RIGHT_PADDLE - BALL_SIZE)
})

test("a missed ball awards a point and serves from the center", () => {
    const pong = new Pong()
    pong.ballX = -11
    pong.velocityX = -260
    pong.update(0.02, 0)
    expect(pong.computerScore).toBe(1)
    expect(pong.playerScore).toBe(0)
    expect(pong.ballX).toBe((WIDTH - BALL_SIZE) / 2)
    expect(pong.ballY).toBe((HEIGHT - BALL_SIZE) / 2)

    pong.ballX = WIDTH - 1
    pong.velocityX = 260
    pong.update(0.02, 0)
    expect(pong.playerScore).toBe(1)
    expect(pong.computerScore).toBe(1)
    expect(pong.ballX).toBe((WIDTH - BALL_SIZE) / 2)
})
