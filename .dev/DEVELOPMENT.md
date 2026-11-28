# Development notes – ioBroker.meter-statistics

Commands, tests, dev-server and release: see `../AGENTS.md`. The README chapter
"Developer manual" of `@iobroker/create-adapter` was removed; its still useful links:

- [ioBroker development and coding best practices](https://github.com/ioBroker/ioBroker.repositories#development-and-coding-best-practices)
- [Compile settings of `@iobroker/adapter-dev`](https://github.com/ioBroker/adapter-dev#compile-adapter-files) and [managing translations](https://github.com/ioBroker/adapter-dev#manage-translations)
- [release-script command line](https://github.com/AlCalzone/release-script#command-line)
- [Requirements for adapters in the ioBroker repositories](https://github.com/ioBroker/ioBroker.repositories#requirements-for-adapter-to-get-added-to-the-latest-repository)
- [`dev-server` command line](https://github.com/ioBroker/dev-server#command-line)

## Open tasks

From the former README section "Open Tasks":

- Insert translations
- ~~Create README~~ (done in the harmonization round 2026-11)
- Respect the start value date (`readingDateTime`)
- Automated update of the start value on year change

## Known issues

Found while writing the tests (2026-11). `src/` was not changed in that round; the affected
tests are marked `it.skip` with a reference to the bug.

- Total consumption 0 (e.g. first run) → share `0/0` → `costs` / `paid` / `balance` are `NaN`.
- Result states are written with `ack: false`; js-controller warns "Read-only state … written
  without ack-flag" for each of them.
- Runtime dependency `@iobroker/adapter-core` 2.x, `common.dependencies js-controller >=3.3.22`.
- Lint warnings in existing code (rules set to `warn` in `eslint.config.mjs`).
- Formatting with Prettier (`npm run format`) as a separate commit.
