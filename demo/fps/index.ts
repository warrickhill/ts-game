import { Game } from "ts-game";
import { BALLOON_RADIUS_X, BALLOON_RADIUS_Y, BalloonMaze } from "./fps.js";

const WIDTH = 800;
const HEIGHT = 600;
const COLUMN = 4;
const PLANE = Math.tan(Math.PI / 6);
const PROJECTION = WIDTH / (2 * PLANE);
const game = new Game({
    width: WIDTH,
    height: HEIGHT,
    title: "Balloon Maze",
    fps: 60,
    relativeMouse: true,
});
let maze = new BalloonMaze();
let wasShooting = false;
let wasRestarting = false;

game.run((dt) => {
    if (game.isKeyDown("escape")) {
        game.close();
        return;
    }

    const restarting = game.isKeyDown("r");
    if (restarting && !wasRestarting) maze = new BalloonMaze();
    wasRestarting = restarting;

    const motion = game.consumeMouseMotion();
    maze.look(motion.x, motion.y);
    maze.move(
        dt,
        Number(game.isKeyDown("w") || game.isKeyDown("up")) -
            Number(game.isKeyDown("s") || game.isKeyDown("down")),
        Number(game.isKeyDown("d")) - Number(game.isKeyDown("a")),
    );
    const shooting = game.isKeyDown(" ") || game.isMouseButtonDown(1);
    if (shooting && !wasShooting) maze.shoot();
    wasShooting = shooting;

    const ctx = game.context;
    const horizon = HEIGHT / 2 + maze.pitch * PROJECTION;
    ctx.fillStyle = "#263955";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#26352f";
    ctx.fillRect(0, Math.max(0, horizon), WIDTH, Math.max(0, HEIGHT - horizon));

    const depths: number[] = [];
    for (let x = 0; x < WIDTH; x += COLUMN) {
        const offset = Math.atan(((x + COLUMN / 2 - WIDTH / 2) / (WIDTH / 2)) * PLANE);
        const depth = maze.castRay(maze.angle + offset) * Math.cos(offset);
        depths.push(depth);
        const height = PROJECTION / Math.max(depth, 0.01);
        const shade = Math.max(35, Math.floor(190 / (1 + depth * 0.18)));
        ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.9)}, ${Math.floor(shade * 0.76)})`;
        ctx.fillRect(x, horizon - height / 2, COLUMN, height);
    }

    const balloons = maze.balloons
        .map((balloon) => {
            const dx = balloon.x - maze.x;
            const dy = balloon.y - maze.y;
            return {
                ...balloon,
                depth: dx * Math.cos(maze.angle) + dy * Math.sin(maze.angle),
                side: -dx * Math.sin(maze.angle) + dy * Math.cos(maze.angle),
            };
        })
        .filter((balloon) => balloon.depth > 0.1)
        .sort((a, b) => b.depth - a.depth);

    for (const balloon of balloons) {
        const centerX = WIDTH / 2 + (balloon.side * PROJECTION) / balloon.depth;
        const radiusX = (BALLOON_RADIUS_X * PROJECTION) / balloon.depth;
        const radiusY = (BALLOON_RADIUS_Y * PROJECTION) / balloon.depth;
        const centerY = horizon - radiusY * 0.2;
        const start = Math.max(0, Math.floor((centerX - radiusX) / COLUMN));
        const end = Math.min(depths.length - 1, Math.floor((centerX + radiusX) / COLUMN));
        ctx.fillStyle = balloon.color;
        for (let column = start; column <= end; column++) {
            if (balloon.depth >= depths[column]) continue;
            const relativeX = (column * COLUMN + COLUMN / 2 - centerX) / radiusX;
            if (Math.abs(relativeX) >= 1) continue;
            const halfHeight = radiusY * Math.sqrt(1 - relativeX * relativeX);
            ctx.fillRect(column * COLUMN, centerY - halfHeight, COLUMN, halfHeight * 2);
        }
    }

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WIDTH / 2 - 9, HEIGHT / 2);
    ctx.lineTo(WIDTH / 2 + 9, HEIGHT / 2);
    ctx.moveTo(WIDTH / 2, HEIGHT / 2 - 9);
    ctx.lineTo(WIDTH / 2, HEIGHT / 2 + 9);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.font = "20px sans-serif";
    ctx.fillText(`Balloons: ${maze.score} / ${maze.score + maze.balloons.length}`, 20, 30);
    ctx.font = "16px sans-serif";
    ctx.fillText(
        "WASD move | Mouse look | Click or Space shoot | R new maze | Esc quit",
        20,
        HEIGHT - 20,
    );
    if (maze.balloons.length === 0) {
        ctx.textAlign = "center";
        ctx.font = "32px sans-serif";
        ctx.fillText("All balloons popped! Press R for a new maze", WIDTH / 2, 75);
    }
});
