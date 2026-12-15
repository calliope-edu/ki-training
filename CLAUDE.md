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
  (`resolve-calliope-deps`); the pins in `package.json` are release tags for
  local development. Build info and the version line: `docs/build-info.md`.
- The fork `calliope-edu/makecode-embed` comes from its `calliope-main` over
  https; `package-lock.json` pins its commit. A push to the fork's
  `calliope-main` commits the new pin here (the fork's `calliope-app-lockfile`
  workflow), which makes a dev build; the next tag takes it live.
- The fork `calliope-edu/mini-connection` is pinned to one commit in
  `package.json` (`c8d3eff3`, kept on the fork's branch `ki-training`) and is
  not moved automatically: from 1.0.3 on, its `calliope-main` has another API,
  which the trainer's code does not run on.
- The connection widget runs on a second copy of that library, which
  `postinstall` patches with a file from the widget's package. A widget
  version without that file makes the install fail, and so the build: the
  trainer must first move to the widget's library (README, "The Calliope mini
  connection"). Do not skip or soften that check.
- A local `npm install` writes GitHub dependencies as `git+ssh` again: commit
  them as `git+https` (the makecode-embed workflow also fixes them on its next
  run).
- The plan behind this: calliope-campus `docs/design/2026-editor-channels.md`.

## Demos

- Demo pages use the shared Calliope demo design from calliope-campus's
  `.obeya/` (`theme.css`, `fonts/`, `calliope-mark.svg`) instead of a design
  of their own. This repository's `.obeya/` holds copies of those files;
  change them in calliope-campus and copy them here.
