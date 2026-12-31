import { expect, test } from "bun:test";

process.env.SDL_VIDEODRIVER = "dummy";

test("demo displays FPS from frame time, including the first frame", async () => {
    const { Game } = await import("../../dist/index.js");
    const originalRun = Game.prototype.run;
    const readouts: string[] = [];
    Game.prototype.run = function (frame) {
        const fillText = this.context.fillText.bind(this.context);
        this.context.fillText = (text, ...args) => {
            if (text.startsWith("FPS:")) readouts.push(text);
            return fillText(text, ...args);
        };
        try {
            frame(0);
            frame(0.02);
        } finally {
            this.close();
        }
    };
    try {
        await import("../../dist/demo/pong/index.js");
        expect(readouts).toEqual(["FPS: --", "FPS: 50"]);
    } finally {
        Game.prototype.run = originalRun;
    }
});
