# Copilot Instructions

## Test-Driven Development

- Use test-driven development (TDD) for code changes: write a failing test before the implementation, confirm it fails for the missing behavior, add the minimal implementation, and run the relevant and full test suites.
- Keep test files adjacent to the file being tested. For example, place `foo.test.ts` beside `foo.ts`.

## Markdown

- In Markdown files, keep each sentence on one line; do not hard-wrap a sentence across multiple lines.

## Third-Party Packages and Code

- Before recommending, installing, or using a third-party package or source-code contribution, verify its exact SPDX license identifier and that its license permits use without attribution.
- Do not assume that a permissive license permits use without attribution; for example, MIT, Apache-2.0, and BSD licenses require preserving notices.
- Do not recommend, add, or incorporate packages or code whose license requires attribution, has unclear terms, or restricts the intended use without explicit human approval.
- Before adding a dependency, state its name and verified SPDX license identifier so a developer can review it.
- Prefer existing dependencies over adding new ones, and check the licenses of relevant transitive dependencies.
- Write original code rather than copying substantial third-party code; preserve existing copyright notices and SPDX license headers in files you edit.

## Demo Bug Fixes

- When fixing a bug in a demo, first check whether the root cause belongs in the shared library and fix it there when appropriate.
- Check whether the same issue affects the other demos, and update them when needed to keep behavior consistent.
