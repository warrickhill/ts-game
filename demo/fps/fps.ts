type Balloon = { x: number; y: number; color: string };

const SIZE = 15;
const COLORS = ["#ff6278", "#ffd166", "#73dcbb", "#b698ff", "#72c9ff"];
const RADIUS = 0.18;
export const BALLOON_RADIUS_X = 0.16;
export const BALLOON_RADIUS_Y = 0.2;

export class BalloonMaze {
    map: number[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(1));
    balloons: Balloon[] = [];
    x = 1.5;
    y = 1.5;
    angle = 0;
    pitch = 0;
    score = 0;

    constructor() {
        this.map[1][1] = 0;
        const stack = [[1, 1]];
        while (stack.length) {
            const [x, y] = stack[stack.length - 1];
            const neighbors = [
                [x + 2, y],
                [x - 2, y],
                [x, y + 2],
                [x, y - 2],
            ].filter(
                ([nx, ny]) =>
                    nx > 0 && ny > 0 && nx < SIZE - 1 && ny < SIZE - 1 && this.map[ny][nx] === 1,
            );
            if (!neighbors.length) {
                stack.pop();
                continue;
            }
            const [nx, ny] = neighbors[Math.floor(Math.random() * neighbors.length)];
            this.map[(y + ny) / 2][(x + nx) / 2] = 0;
            this.map[ny][nx] = 0;
            stack.push([nx, ny]);
        }

        const cells: [number, number][] = [];
        for (let y = 1; y < SIZE - 1; y++) {
            for (let x = 1; x < SIZE - 1; x++) {
                if (this.map[y][x] === 0 && Math.hypot(x - 1, y - 1) > 1) cells.push([x, y]);
            }
        }
        for (let i = 0; i < 12 && cells.length; i++) {
            const [x, y] = cells.splice(Math.floor(Math.random() * cells.length), 1)[0];
            this.balloons.push({ x: x + 0.5, y: y + 0.5, color: COLORS[i % COLORS.length] });
        }
    }

    castRay(angle: number): number {
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        let x = Math.floor(this.x);
        let y = Math.floor(this.y);
        const stepX = dx < 0 ? -1 : 1;
        const stepY = dy < 0 ? -1 : 1;
        const deltaX = Math.abs(1 / dx);
        const deltaY = Math.abs(1 / dy);
        let sideX = (dx < 0 ? this.x - x : x + 1 - this.x) * deltaX;
        let sideY = (dy < 0 ? this.y - y : y + 1 - this.y) * deltaY;
        while (true) {
            let distance: number;
            if (sideX < sideY) {
                x += stepX;
                distance = sideX;
                sideX += deltaX;
            } else {
                y += stepY;
                distance = sideY;
                sideY += deltaY;
            }
            if (this.map[y]?.[x] !== 0) return distance;
        }
    }

    look(dx: number, dy: number): void {
        this.angle += dx * 0.0025;
        this.pitch = Math.max(-0.7, Math.min(0.7, this.pitch - dy * 0.0025));
    }

    move(dt: number, forward: number, strafe: number): void {
        // shortcut: long frames slow movement; use swept collision for full catch-up.
        const distance = Math.min(Math.max(dt, 0), 0.05) * 2.8;
        const length = Math.hypot(forward, strafe) || 1;
        const dx =
            ((Math.cos(this.angle) * forward - Math.sin(this.angle) * strafe) / length) * distance;
        const dy =
            ((Math.sin(this.angle) * forward + Math.cos(this.angle) * strafe) / length) * distance;
        const open = (x: number, y: number) =>
            [-RADIUS, RADIUS].every((ox) =>
                [-RADIUS, RADIUS].every(
                    (oy) => this.map[Math.floor(y + oy)]?.[Math.floor(x + ox)] === 0,
                ),
            );
        if (open(this.x + dx, this.y)) this.x += dx;
        if (open(this.x, this.y + dy)) this.y += dy;
    }

    shoot(): void {
        const dx = Math.cos(this.angle);
        const dy = Math.sin(this.angle);
        const wall = this.castRay(this.angle);
        let nearest = wall;
        let target = -1;
        for (let i = 0; i < this.balloons.length; i++) {
            const balloon = this.balloons[i];
            const x = balloon.x - this.x;
            const y = balloon.y - this.y;
            const along = x * dx + y * dy;
            const across = Math.abs(x * dy - y * dx);
            const vertical = this.pitch * along - BALLOON_RADIUS_Y * 0.2;
            if (
                along > 0 &&
                along < nearest &&
                (across / BALLOON_RADIUS_X) ** 2 + (vertical / BALLOON_RADIUS_Y) ** 2 < 1
            ) {
                nearest = along;
                target = i;
            }
        }
        if (target !== -1) {
            this.balloons.splice(target, 1);
            this.score++;
        }
    }
}
