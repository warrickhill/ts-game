import sdl from "@kmamal/sdl";
import type { Sdl } from "@kmamal/sdl";
import { createCanvas } from "@napi-rs/canvas";

export interface GameOptions {
    width: number;
    height: number;
    title?: string;
    fps?: number;
    relativeMouse?: boolean;
}

export class Game {
    readonly width: number;
    readonly height: number;
    readonly context;
    readonly mouse = { x: 0, y: 0 };

    private readonly window: Sdl.Video.Window;
    private readonly fps: number | undefined;
    private readonly keys = new Set<string>();
    private readonly buttons = new Set<number>();
    private readonly mouseMotion = { x: 0, y: 0 };
    private timer: ReturnType<typeof setTimeout> | undefined;
    private running = false;
    private generation = 0;

    constructor({ width, height, title = "TS Game", fps, relativeMouse = false }: GameOptions) {
        if (!Number.isInteger(width) || width <= 0)
            throw new RangeError("width must be a positive integer");
        if (!Number.isInteger(height) || height <= 0)
            throw new RangeError("height must be a positive integer");
        if (fps !== undefined && (!Number.isFinite(fps) || fps <= 0))
            throw new RangeError("fps must be positive and finite");

        this.width = width;
        this.height = height;
        this.fps = fps;
        this.context = createCanvas(width, height).getContext("2d");
        this.window = sdl.video.createWindow({ width, height, title, vsync: 0 });
        if (relativeMouse) {
            try {
                this.window.setRelativeMouseMode(true);
            } catch (error) {
                this.window.destroy();
                throw error;
            }
        }
        this.window.on("keyDown", ({ key }) => {
            if (key !== null) this.keys.add(key);
        });
        this.window.on("keyUp", ({ key }) => {
            if (key !== null) this.keys.delete(key);
        });
        this.window.on("mouseMove", ({ x, y, dx, dy }) => {
            this.mouse.x = x;
            this.mouse.y = y;
            this.mouseMotion.x += dx;
            this.mouseMotion.y += dy;
        });
        this.window.on("mouseButtonDown", ({ button, x, y }) => {
            this.buttons.add(button);
            this.mouse.x = x;
            this.mouse.y = y;
        });
        this.window.on("mouseButtonUp", ({ button, x, y }) => {
            this.buttons.delete(button);
            this.mouse.x = x;
            this.mouse.y = y;
        });
        this.window.on("blur", () => {
            this.keys.clear();
            this.buttons.clear();
            this.mouseMotion.x = 0;
            this.mouseMotion.y = 0;
        });
        this.window.on("close", () => this.stop());
    }

    isKeyDown(key: string): boolean {
        return this.keys.has(key);
    }

    isMouseButtonDown(button: number): boolean {
        return this.buttons.has(button);
    }

    consumeMouseMotion(): { x: number; y: number } {
        const motion = { ...this.mouseMotion };
        this.mouseMotion.x = 0;
        this.mouseMotion.y = 0;
        return motion;
    }

    present(): void {
        const pixels = this.context.getImageData(0, 0, this.width, this.height).data;
        this.window.render(this.width, this.height, this.width * 4, "rgba32", Buffer.from(pixels));
    }

    run(frame: (dt: number) => void): void {
        if (this.window.destroyed) throw new Error("Game is closed");
        if (this.running) throw new Error("Game is already running");
        this.running = true;
        const generation = ++this.generation;
        let previous: number | undefined;
        const tick = () => {
            if (!this.running || generation !== this.generation) return;
            const now = performance.now();
            const dt = previous === undefined ? 0 : (now - previous) / 1000;
            previous = now;
            try {
                frame(dt);
                if (!this.running || generation !== this.generation) return;
                this.present();
                this.timer = setTimeout(
                    tick,
                    this.fps === undefined
                        ? 0
                        : Math.max(0, 1000 / this.fps - (performance.now() - now)),
                );
            } catch (error) {
                this.stop();
                throw error;
            }
        };
        tick();
    }

    stop(): void {
        this.running = false;
        this.generation++;
        clearTimeout(this.timer);
        this.timer = undefined;
    }

    close(): void {
        this.stop();
        if (!this.window.destroyed) this.window.destroy();
    }
}
