# CLAUDE.md

## Branches

- Work happens on `calliope-main`: branch off it and merge back into it. It is
  the only Calliope branch (`main` and `feat-calliope` were merged into it on
  2026-11-23 and are no longer worked on).
- A tag `calliope-vX.Y.Z` goes live: the `calliope-build` workflow builds it
  onto `build-live` (`ki-training.calliope.cc`; Campus pins it). Every push to
  `calliope-main` builds onto `build-dev` (`ki-training-dev.calliope.cc`).
- Never commit to `build-live` or `build-dev` by hand; only the workflow
  writes them.
- calliope-ui and the connection widget follow the build's channel
  (`resolve-calliope-deps`); the pins in `package.json` are for local
  development: release tags, or a commit while no release has what is needed.
  Build info and the version line: `docs/build-info.md`.
- The trainer installs with pnpm (`packageManager` in `package.json`); npm
  ignores the folder in the widget's connection library and fails the check
  below. Packages from GitHub may only run build scripts when
  `pnpm.onlyBuiltDependencies` names them with their commit: a new `ml4f`
  version needs its new commit there.
- The fork `calliope-edu/makecode-embed` is pinned to a commit of its
  `calliope-main` in `package.json`. Do not pin the branch: the build installs
  with `--no-frozen-lockfile`, where pnpm moves a branch to its newest commit.
  A push to the fork's `calliope-main` commits the new pin here (the fork's
  `calliope-app-lockfile` workflow), which makes a dev build; the next tag
  takes it live.
- The connection widget brings its own `@microbit/microbit-connection` from the
  fork `calliope-edu/mini-connection`. `postinstall` fails, and so the build,
  when a widget version does not (v0.3.0 and older) or when the library lacks
  Calliope's changes (README, "The Calliope mini connection"). Do not skip or
  soften that check.
- The trainer's own older copy of that library is pinned to one commit in
  `package.json` (`c8d3eff3`, kept on the fork's branch `ki-training`) and is
  not moved: from 1.0.3 on the fork has another API, which the trainer's code
  does not run on. W3 in `docs/plan/02-from-chakra-to-calliope-ui.md` removes it.
- The plan behind this: calliope-campus `docs/design/2026-editor-channels.md`.

## Demos

- Demo pages use the shared Calliope demo design from calliope-campus's
  `.obeya/` (`theme.css`, `fonts/`, `calliope-mark.svg`) instead of a design
  of their own. This repository's `.obeya/` holds copies of those files;
  change them in calliope-campus and copy them here.
