import { expect, test } from "bun:test";

process.env.SDL_VIDEODRIVER = "dummy";

test("draws to a canvas and presents it to the window", async () => {
    const { Game } = await import("./index.ts");
    const game = new Game({ width: 32, height: 24, title: "Test" });
    try {
        game.context.fillStyle = "#ff0000";
        game.context.fillRect(0, 0, 10, 10);
        expect([...game.context.getImageData(5, 5, 1, 1).data]).toEqual([255, 0, 0, 255]);
        game.present();
    } finally {
        game.close();
    }
});

test("tracks keyboard and mouse state and clears held input on blur", async () => {
    const { default: sdl } = await import("@kmamal/sdl");
    const { Game } = await import("./index.ts");
    const game = new Game({ width: 32, height: 24 });
    const window = sdl.video.windows.at(-1);
    try {
        const key = {
            key: "left",
            scancode: 80,
            shift: false,
            ctrl: false,
            alt: false,
            super: false,
            altgr: false,
            capslock: false,
            numlock: false,
        };
        window.emit("keyDown", { type: "keyDown", ...key, repeat: false });
        window.emit("mouseButtonDown", {
            type: "mouseButtonDown",
            button: 1,
            x: 4,
            y: 7,
            touch: false,
            pen: false,
        });
        expect(game.isKeyDown("left")).toBe(true);
        expect(game.isMouseButtonDown(1)).toBe(true);
        expect(game.mouse).toEqual({ x: 4, y: 7 });
        window.emit("keyUp", { type: "keyUp", ...key });
        expect(game.isKeyDown("left")).toBe(false);
        window.emit("blur", { type: "blur" });
        expect(game.isMouseButtonDown(1)).toBe(false);
    } finally {
        game.close();
    }
});

test("relative mouse movement accumulates until read and is cleared on blur", async () => {
    const { default: sdl } = await import("@kmamal/sdl");
    const { Game } = await import("./index.ts");
    const game = new Game({ width: 32, height: 24, relativeMouse: true });
    const window = sdl.video.windows.at(-1);
    try {
        expect(window.relativeMouseMode).toBe(true);
        window.emit("mouseMove", {
            type: "mouseMove",
            x: 4,
            y: 7,
            dx: 4,
            dy: -3,
            touch: false,
            pen: false,
        });
        window.emit("mouseMove", {
            type: "mouseMove",
            x: 6,
            y: 9,
            dx: 2,
            dy: 5,
            touch: false,
            pen: false,
        });
        expect(game.consumeMouseMotion()).toEqual({ x: 6, y: 2 });
        expect(game.consumeMouseMotion()).toEqual({ x: 0, y: 0 });
        window.emit("mouseMove", {
            type: "mouseMove",
            x: 7,
            y: 9,
            dx: 1,
            dy: 0,
            touch: false,
            pen: false,
        });
        window.emit("blur", { type: "blur" });
        expect(game.consumeMouseMotion()).toEqual({ x: 0, y: 0 });
    } finally {
        game.close();
    }
});

test("runs frames with elapsed seconds and stops when closed", async () => {
    const { Game } = await import("./index.ts");
    const game = new Game({ width: 32, height: 24, fps: 60 });
    const deltas: number[] = [];
    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            game.close();
            reject(new Error("game loop did not run"));
        }, 1000);
        game.run((dt) => {
            deltas.push(dt);
            if (deltas.length === 2) {
                game.close();
                clearTimeout(timeout);
                resolve();
            }
        });
    });
    expect(deltas[0]).toBe(0);
    expect(deltas[1] > 0 && deltas[1] < 1).toBe(true);
    expect(() => game.run(() => {})).toThrow(/closed/i);
});

test("does not throttle frames when fps is omitted", async () => {
    const { Game } = await import("./index.ts");
    const game = new Game({ width: 32, height: 24 });
    const originalSetTimeout = globalThis.setTimeout;
    let scheduledDelay: number | undefined;
    globalThis.setTimeout = ((callback: () => void, delay?: number) => {
        scheduledDelay = delay;
        game.stop();
        return 1 as unknown as ReturnType<typeof setTimeout>;
    }) as typeof setTimeout;
    try {
        game.run(() => {});
        expect(scheduledDelay).toBe(0);
    } finally {
        globalThis.setTimeout = originalSetTimeout;
        game.close();
    }
});

test("a frame error stops the loop and is not swallowed", async () => {
    const { Game } = await import("./index.ts");
    const game = new Game({ width: 32, height: 24 });
    try {
        expect(() =>
            game.run(() => {
                throw new Error("frame failed");
            }),
        ).toThrow(/frame failed/);
        game.run(() => game.stop());
    } finally {
        game.close();
    }
});

test("rejects invalid window dimensions and frame rates", async () => {
    const { Game } = await import("./index.ts");
    expect(() => new Game({ width: 0, height: 20 })).toThrow(/width/i);
    expect(() => new Game({ width: 20, height: 20, fps: 0 })).toThrow(/fps/i);
});
