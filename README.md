Hello

## Scripts

- `bun run check`: runs `vp check`, the lint and type checks, without changing files.
- `bun run format`: runs `vp check --fix`, which applies the formatter and auto-fixes.
- `bun run test:scoped <filters>`: runs `vp test run`, the test files matching the given filters.
- `bun run test:full-fast`: runs `vp test run --project checks --project features`, the checks and features projects.
- `bun run test:full-complete`: runs `vp test run`, every test project.
