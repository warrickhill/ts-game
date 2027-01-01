import { expect, test } from "bun:test"

test("npm package contains the built library, license, and documentation", () => {
    const result = Bun.spawnSync(["npm", "pack", "--dry-run", "--json"], {
        stdout: "pipe",
        stderr: "pipe",
    })
    expect(result.exitCode, result.stderr.toString()).toBe(0)

    const [pack] = JSON.parse(result.stdout.toString()) as {
        files: { path: string }[]
    }[]
    const paths = pack.files.map((file) => file.path)
    expect(paths).toContain("dist/index.js")
    expect(paths).toContain("dist/index.d.ts")
    expect(paths).toContain("dist/game.js")
    expect(paths).toContain("dist/game.d.ts")
    expect(paths).toContain("dist/surface.js")
    expect(paths).toContain("dist/surface.d.ts")
    expect(paths).toContain("LICENSE")
    expect(paths).toContain("README.md")
    expect(paths.some((path) => path.startsWith("demo/") || path.startsWith("src/"))).toBe(false)
})
