import assert from "node:assert/strict";
import test from "node:test";

test("paddles move toward their targets without leaving the playfield", async () => {
    const { Pong } = await import("../dist/demo/pong.js");
    const pong = new Pong();
    pong.playerY = 1;
    pong.ballY = 0;
    pong.update(0.05, -1);
    assert.equal(pong.playerY, 0);
    assert.ok(pong.computerY < 200);
    pong.playerY = 399;
    pong.update(0.05, 1);
    assert.equal(pong.playerY, 400);
});

test("the ball bounces off walls and both paddles", async () => {
    const { Pong } = await import("../dist/demo/pong.js");
    const pong = new Pong();
    pong.ballY = 1;
    pong.velocityY = -160;
    pong.update(0.02, 0);
    assert.ok(pong.velocityY > 0);
    assert.ok(pong.ballY >= 0);

    pong.ballX = 34;
    pong.ballY = pong.playerY + 20;
    pong.velocityX = -260;
    pong.velocityY = 0;
    pong.update(0.02, 0);
    assert.ok(pong.velocityX > 0);
    assert.equal(pong.ballX, 32);
    assert.ok(pong.velocityY < 0);

    pong.ballX = 594;
    pong.ballY = pong.computerY + 20;
    pong.velocityX = 260;
    pong.update(0.02, 0);
    assert.ok(pong.velocityX < 0);
    assert.equal(pong.ballX, 596);
});

test("a missed ball awards a point and serves from the center", async () => {
    const { Pong } = await import("../dist/demo/pong.js");
    const pong = new Pong();
    pong.ballX = -11;
    pong.velocityX = -260;
    pong.update(0.02, 0);
    assert.equal(pong.computerScore, 1);
    assert.equal(pong.playerScore, 0);
    assert.equal(pong.ballX, 314);
    assert.equal(pong.ballY, 234);

    pong.ballX = 639;
    pong.velocityX = 260;
    pong.update(0.02, 0);
    assert.equal(pong.playerScore, 1);
    assert.equal(pong.computerScore, 1);
    assert.equal(pong.ballX, 314);
});
