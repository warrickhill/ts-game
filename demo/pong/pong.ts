export const WIDTH = 1280;
export const HEIGHT = 720;
export const PADDLE_WIDTH = 12;
export const PADDLE_HEIGHT = 80;
export const BALL_SIZE = 12;
export const LEFT_PADDLE = 20;
export const RIGHT_PADDLE = WIDTH - LEFT_PADDLE - PADDLE_WIDTH;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export class Pong {
    playerY = (HEIGHT - PADDLE_HEIGHT) / 2;
    computerY = (HEIGHT - PADDLE_HEIGHT) / 2;
    ballX = (WIDTH - BALL_SIZE) / 2;
    ballY = (HEIGHT - BALL_SIZE) / 2;
    velocityX = -260;
    velocityY = 160;
    playerScore = 0;
    computerScore = 0;

    update(dt: number, direction: number): void {
        // shortcut: long frames slow the simulation; use continuous collision detection for full catch-up.
        dt = Math.min(dt, 0.05);
        this.playerY = clamp(this.playerY + direction * 320 * dt, 0, HEIGHT - PADDLE_HEIGHT);
        const target = this.ballY + BALL_SIZE / 2 - PADDLE_HEIGHT / 2;
        this.computerY = clamp(
            this.computerY + clamp(target - this.computerY, -120 * dt, 120 * dt),
            0,
            HEIGHT - PADDLE_HEIGHT,
        );

        const previousX = this.ballX;
        this.ballX += this.velocityX * dt;
        this.ballY += this.velocityY * dt;

        if (this.ballY < 0 || this.ballY > HEIGHT - BALL_SIZE) {
            this.ballY = clamp(this.ballY, 0, HEIGHT - BALL_SIZE);
            this.velocityY *= -1;
        }

        if (
            this.velocityX < 0 &&
            previousX >= LEFT_PADDLE + PADDLE_WIDTH &&
            this.ballX <= LEFT_PADDLE + PADDLE_WIDTH &&
            this.ballY + BALL_SIZE >= this.playerY &&
            this.ballY <= this.playerY + PADDLE_HEIGHT
        ) {
            this.ballX = LEFT_PADDLE + PADDLE_WIDTH;
            this.velocityX = Math.abs(this.velocityX);
            this.velocityY =
                ((this.ballY + BALL_SIZE / 2 - this.playerY - PADDLE_HEIGHT / 2) /
                    (PADDLE_HEIGHT / 2)) *
                220;
        } else if (
            this.velocityX > 0 &&
            previousX + BALL_SIZE <= RIGHT_PADDLE &&
            this.ballX + BALL_SIZE >= RIGHT_PADDLE &&
            this.ballY + BALL_SIZE >= this.computerY &&
            this.ballY <= this.computerY + PADDLE_HEIGHT
        ) {
            this.ballX = RIGHT_PADDLE - BALL_SIZE;
            this.velocityX = -Math.abs(this.velocityX);
            this.velocityY =
                ((this.ballY + BALL_SIZE / 2 - this.computerY - PADDLE_HEIGHT / 2) /
                    (PADDLE_HEIGHT / 2)) *
                220;
        }

        if (this.ballX + BALL_SIZE < 0 || this.ballX > WIDTH) {
            if (this.ballX < 0) this.computerScore++;
            else this.playerScore++;
            this.ballX = (WIDTH - BALL_SIZE) / 2;
            this.ballY = (HEIGHT - BALL_SIZE) / 2;
            this.velocityY = 160;
        }
    }
}
