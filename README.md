Hello

## Getting started

Run the demo locally with the mock backend:

1. Install dependencies: `bun install`
2. Start the mock dev server: `bun run mock:dev`
3. Open the URL it prints, then sign in with **Continue** and any 6-digit code.

## Scripts

Run these from the repository root with `bun run <script>`:

- `bun run check`: lints and type-checks the project (`vp check`).
- `bun run format`: runs the same checks and fixes what it can (`vp check --fix`).
- `bun run test:scoped <filters>`: runs the tests matching the given filters (`vp test run`).
- `bun run test:full-fast`: runs the `checks` and `features` test projects (`vp test run --project checks --project features`).
- `bun run test:full-complete`: runs the whole test suite (`vp test run`).
