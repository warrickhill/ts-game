import { expect, test } from "bun:test";
import { BalloonMaze } from "./fps.js";

test("generated balloons are in reachable open cells", () => {
    const game = new BalloonMaze();
    const visited = new Set(["1,1"]);
    const queue = [[1, 1]];
    for (let i = 0; i < queue.length; i++) {
        const [x, y] = queue[i];
        for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ]) {
            const key = `${x + dx},${y + dy}`;
            if (game.map[y + dy]?.[x + dx] === 0 && !visited.has(key)) {
                visited.add(key);
                queue.push([x + dx, y + dy]);
            }
        }
    }
    expect(game.balloons.length).toBeGreaterThan(0);
    for (const balloon of game.balloons) {
        expect(visited.has(`${Math.floor(balloon.x)},${Math.floor(balloon.y)}`)).toBe(true);
        expect(Math.hypot(balloon.x - game.x, balloon.y - game.y)).toBeGreaterThan(1);
    }
});

test("movement stops at walls and rays report their distance", () => {
    const game = new BalloonMaze();
    game.map = [
        [1, 1, 1, 1, 1],
        [1, 0, 0, 1, 1],
        [1, 1, 1, 1, 1],
    ];
    game.x = 1.5;
    game.y = 1.5;
    game.angle = 0;
    expect(game.castRay(0)).toBeCloseTo(1.5);
    for (let i = 0; i < 100; i++) game.move(0.05, 1, 0);
    expect(game.x).toBeGreaterThan(2);
    expect(game.x).toBeLessThan(3);
});

test("shooting pops only the nearest visible balloon", () => {
    const game = new BalloonMaze();
    game.map = [
        [1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 1],
        [1, 1, 1, 1, 1, 1],
    ];
    game.x = 1.5;
    game.y = 1.5;
    game.angle = 0;
    game.balloons = [
        { x: 4.5, y: 1.5, color: "#fff" },
        { x: 3.5, y: 1.5, color: "#fff" },
        { x: 2.5, y: 1.5, color: "#fff" },
        { x: 2.5, y: 1.9, color: "#fff" },
    ];
    game.shoot();
    expect(game.balloons.map((balloon) => balloon.x)).toEqual([4.5, 3.5, 2.5]);
    game.shoot();
    game.shoot();
    expect(game.balloons).toHaveLength(2);
    expect(game.score).toBe(2);
});

test("shooting requires aiming at the smaller balloon in both dimensions", () => {
    const game = new BalloonMaze();
    game.map = [
        [1, 1, 1, 1],
        [1, 0, 0, 1],
        [1, 1, 1, 1],
    ];
    game.x = 1.5;
    game.y = 1.5;
    game.angle = 0;
    game.balloons = [{ x: 2.5, y: 1.68, color: "#fff" }];
    game.shoot();
    expect(game.score).toBe(0);
    game.balloons[0].y = 1.5;
    game.look(0, -100);
    game.shoot();
    expect(game.score).toBe(0);
    game.look(0, 100);
    game.shoot();
    expect(game.score).toBe(1);
});
