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

Type-check the library, demos, and tests:

```sh
bun run typecheck
```

Run the test suite (GitHub Actions also runs it on pull requests and merge queue entries):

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

Changes reach `main` only through a pull request.
It needs code owner approval, a passing `test` check and a branch that is up to date with `main`. Admins can merge without approval, but not without passing tests. The Release workflow pushes its version commit using the `RELEASE_DEPLOY_KEY` secret.

1. Create a branch from `main`.
2. Make and test your changes.
3. Confirm `bun test`, `bun run build`, and `bun run format:check` pass.
4. Open a pull request with a concise description of the problem and solution.

## Releasing

Run the **Release** workflow from the Actions tab on `main`.
[semantic-release](https://semantic-release.gitbook.io/) picks the version from [Conventional Commits](https://www.conventionalcommits.org/) since the last release: `fix:` is a patch, `feat:` is a minor, and a `BREAKING CHANGE:` footer is a major.
The first release is `1.0.0`, and nothing is released without a qualifying commit.

It updates the version in `package.json`, creates the tag and GitHub release with notes, then starts the **Publish to npm** workflow.
If publishing fails, run **Publish to npm** manually on the release tag.

Publishing uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers), so no npm token is needed.
The package settings on npmjs.com must list GitHub Actions with user `warrickhill`, repository `ts-game` and workflow `publish-to-npm.yml`.

By contributing, you agree that your contributions will be licensed under the repository's GNU General Public License v3.0.
