# Contributing

Thank you for helping improve TS Game.

## Prerequisites

- Bun 1.5 or newer
- A desktop display for integration tests and demos

## Setup

```sh
git clone https://github.com/warrickhill/ts-game.git
cd ts-game
bun install
```

## Development workflow

Build the package:

```sh
bun run build
```

Run the test suite:

```sh
bun test
```

Run the focused package tests:

```sh
bun test package.test.ts src/index.test.ts
```

Check formatting:

```sh
bun run format:check
```

Format the repository:

```sh
bun run format
```

Run a demo while developing:

```sh
bun run demo:fps
bun run demo:pong
bun run demo:chess
```

## Making changes

- Keep changes focused and add or update tests for behavior that changes.
- Run the smallest relevant test, then run `bun test` and `bun run build` before opening a pull request.
- Add public API changes to the README.
- Follow the existing TypeScript, formatting, and naming conventions.
- Do not add dependencies unless they are necessary.

## Pull requests

1. Create a branch from `main`.
2. Make and test your changes.
3. Confirm `bun test`, `bun run build`, and `bun run format:check` pass.
4. Open a pull request with a concise description of the problem and solution.

By contributing, you agree that your contributions will be licensed under the repository's GNU General Public License v3.0.
