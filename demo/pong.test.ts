import { expect, test } from "bun:test";

test("paddles move toward their targets without leaving the playfield", async () => {
    const { Pong } = await import("./pong.ts");
    const pong = new Pong();
    pong.playerY = 1;
    pong.ballY = 0;
    pong.update(0.05, -1);
    expect(pong.playerY).toBe(0);
    expect(pong.computerY < 200).toBe(true);
    pong.playerY = 399;
    pong.update(0.05, 1);
    expect(pong.playerY).toBe(400);
});

test("the ball bounces off walls and both paddles", async () => {
    const { Pong } = await import("./pong.ts");
    const pong = new Pong();
    pong.ballY = 1;
    pong.velocityY = -160;
    pong.update(0.02, 0);
    expect(pong.velocityY > 0).toBe(true);
    expect(pong.ballY >= 0).toBe(true);

    pong.ballX = 34;
    pong.ballY = pong.playerY + 20;
    pong.velocityX = -260;
    pong.velocityY = 0;
    pong.update(0.02, 0);
    expect(pong.velocityX > 0).toBe(true);
    expect(pong.ballX).toBe(32);
    expect(pong.velocityY < 0).toBe(true);

    pong.ballX = 594;
    pong.ballY = pong.computerY + 20;
    pong.velocityX = 260;
    pong.update(0.02, 0);
    expect(pong.velocityX < 0).toBe(true);
    expect(pong.ballX).toBe(596);
});

test("a missed ball awards a point and serves from the center", async () => {
    const { Pong } = await import("./pong.ts");
    const pong = new Pong();
    pong.ballX = -11;
    pong.velocityX = -260;
    pong.update(0.02, 0);
    expect(pong.computerScore).toBe(1);
    expect(pong.playerScore).toBe(0);
    expect(pong.ballX).toBe(314);
    expect(pong.ballY).toBe(234);

    pong.ballX = 639;
    pong.velocityX = 260;
    pong.update(0.02, 0);
    expect(pong.playerScore).toBe(1);
    expect(pong.computerScore).toBe(1);
    expect(pong.ballX).toBe(314);
});
