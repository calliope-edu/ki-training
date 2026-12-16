# Upstream review: microbit-foundation/ml-trainer since #623

Date: 2026-12-15. Status: packages 1 (the recording buffer in #31, sized
for twice the longest recording length instead of 512 samples), 2 (#33), 3
(#34) and the "port" rows of 4 are ported; the optional changes are not.

## Scope

- Upstream: `microbit-foundation/ml-trainer`, branch `main`, tip `bfbd593c`
  (2026-12-15).
- Last upstream state merged here: `b1e2f9ac` (2025-10-21, #623 "Revised fix
  for cross-tab issues").
- Range reviewed: `b1e2f9ac..bfbd593c`, 665 commits (232 on the first-parent
  line, the rest inside the merged branches `beta` #737, `apps` #740,
  `experiment-rai` #937 and `en-us` #641).
- Decision already taken: we do not adopt upstream's migrations
  (react-aria-components, Panda CSS, `@microbit/ui`, React 19, Capacitor
  apps, ML web worker, multi-project IndexedDB storage, connection/download
  state machines). Single fixes are ported by hand onto our Chakra UI v2 /
  React 18 tree.

Every commit was looked at; candidates were checked against our `HEAD` (does
the affected code still exist in the same form, does the bug apply to us).
Nothing was reproduced in the running app; the findings rest on reading the
code. The four findings marked "checked" below were re-read in our tree to
confirm the bug.

Legend: effort S = under an hour, close to a cherry-pick; M = about half a day,
rewritten in Chakra; L = days. Conflict risk = overlap with Calliope's own
changes (Campus host, connection widget, firmware, branding, store).

## Recommendation

Port four small packages, in this order. Together roughly 3 to 4 days of
work. Everything else is optional or not worth it.

1. **Data and recording correctness** (about 1 day). Four bugs that silently
   lose or break user data, all small:
   recording buffer size (from #1125), new recordings missing in the saved
   hex (#640), ML blocks without actions after importing a hex (#1031),
   empty program after loading an unedited hex (#718), plus the Button B
   recording fixes (#807, #836).
2. **Crash with page translators** (half a day): #1133 plus setting
   `<html lang>` to the UI language, which upstream does not need but we do.
3. **Training and live graph** (half a day): pause the graph during training
   (#827, #835, with a fix for Campus auto-training), the duplicate recording
   start line, and the app-wide re-render in `ProjectProvider`.
4. **Accessibility batch** (1 to 1.5 days): about a dozen small fixes,
   most of them S, listed under "Accessibility" below. Best done as one card.

The `makecode-embed` fork should get the one-line `inert` fix (#970) on its
own `calliope-main`; see "Forks".

Several projects with a "recent projects" list: not by porting upstream's
storage rewrite, but as a smaller version of our own; see "Feature: several
projects" below.

Not recommended: the recording-session rewrite beyond the buffer fix, the
prediction animation rework, the narrow-screen grid, the react-router v7
move, and all migration, native, CI and marketing work.

## Package 1: data and recording correctness

| Change | Upstream | Benefit | Effort | Conflict risk |
| --- | --- | --- | --- | --- |
| Recording buffer too small for longer recordings (checked) | `7d27f5fd` #1125, buffer part | high | S | low |
| New recordings missing from the project and saved hex (checked) | `7f4665d5` #640 | high | S | low–medium |
| ML blocks offer no actions after importing a MakeCode hex (checked) | `2867f3c1` #1031 | high | S | low |
| Empty program after loading a hex of an unedited project | `c2060e5a` #718 | medium | S–M | medium |
| Button B: one sample, not behind dialogs, only for usable actions (checked) | `24723995` #807, `f54616fb` #836 | medium–high | S | low |

**Recording buffer (#1125, part a).** `src/buffered-data-hooks.tsx` creates
the app-wide sample buffer once with `dataWindow.minSamples * 2` samples (88
samples, about 1.76 s at the default window) and never resizes it. Calliope's
own recording-length setting (750–2500 ms) changes the data window during a
session. From about 1.76 s the start of each recording is cut off; from
about 2.0 s on (`minSamples` above 88) every recording fails the sample-count
check and shows the "disconnected during recording" error, until the page is
reloaded. Upstream gives the buffer a fixed capacity of 512 samples (about
10 s). For us this is a one-line fix to a bug in a Calliope feature.
The rest of #1125 (recording as an abortable session, gap-free continuous
recording, stale timeouts after closing the dialog) is optional, effort M,
conflict risk medium (`store.ts`, `RecordingDialog.tsx`, live graph marking);
its `recording-session.ts` is framework-free and could be taken nearly as is.

**#640.** `addActionRecordings` in `src/store.ts` updates `actions` but not
the MakeCode project (dataset and generated code), unlike every other action
mutation. Saving a hex right after recording can miss the newest recordings.
Campus works around it in `getProjectWithCurrentFiles()`; the standalone save
does not. About 8 lines: call `updateProject(...)` as the neighbouring
actions do.

**#1031.** `generateCustomFiles` in `src/makecode/utils.ts` adds the ML
extension to `pxt.json` dependencies but never adds `autogenerated.ts` and
`dataset.json` to `pxt.json.files`. For a hex made in MakeCode and imported
into the trainer, those files are not compiled, so the ML event blocks offer
no actions after training. A 4-line loop plus the upstream test.

**#718.** Loading a hex through the MakeCode `editorChange` path always sets
`projectEdited: true` (`store.ts`, "we can't know whether its edited"). A hex
saved from an untouched project then never gets the default ML blocks
regenerated after training: the user sees an empty program. Upstream stores
`projectEdited` in an `ml-metadata.json` inside the project and adds a
`setProjectEdited()` action. Touches `store.ts`, `project-hooks.tsx`,
`makecode/utils.ts` (and its snapshot); `loadCampusProject` passes its own
value and must keep doing so. Port before the MakeCode focus fix (ccb1c1c7),
which edits the same `openEditor` code.

**#807, #836.** The Button B listener in `src/components/DataSamplesTable.tsx`
reuses the last recording options (for example 10 samples), fires for an
unnamed empty action, and opens the recording dialog behind the training
dialog, the tour or settings. Upstream records exactly one sample, requires
a name or recordings, and checks `isNonConnectionDialogOpen()` (identical in
our store). We should also skip it when the project is read-only (Campus):
today the dialog opens and only the store write is blocked.

## Package 2: crash with page translators

| Change | Upstream | Benefit | Effort | Conflict risk |
| --- | --- | --- | --- | --- |
| Google Translate and similar crash React (`NotFoundError` on `removeChild`) | `8fbe9fd6` #1133 | medium–high | S–M | low–medium |

`index.html` declares `<html lang="en">` and nothing updates it, so Chrome
offers "translate from English" to German users looking at a German UI. When
they accept, React can crash on the next re-render. Upstream wraps
conditional text in spans and installs a guard from `@microbit/ui`, which we
do not have. For us: set `document.documentElement.lang` to the UI language
on every change (removes the main trigger), add a small guard (the known
`removeChild`/`insertBefore` patch from facebook/react#11538) and wrap the
spots upstream names that exist here (DownloadProgressDialog, tour texts and
buttons, FileDropTarget, ConnectionsProvider).

## Package 3: training and live graph

| Change | Upstream | Benefit | Effort | Conflict risk |
| --- | --- | --- | --- | --- |
| Pause the live graph and its labels during training | `5b5279bf` #827, `f9f9c291` #835 | medium | S | medium |
| Duplicate "recording start" line on the live graph | `785f4f45` (also `9c3eada3`) | low | S | low |
| `ProjectProvider` re-renders on every store change | side fix in `24e64349` #723 | medium | S | low |

**#827, #835.** Our training runs TensorFlow.js on the main thread while the
graph keeps animating; pausing it frees the CPU on weak school laptops. With
this change `trainModel()` leaves the dialog in "training in progress" and the
callers close it. `src/campus-room.ts` calls `trainModel()` directly for
Campus auto-training and must close the dialog itself, or it stays open.
`LiveGraphPanel.tsx` has Calliope changes.

**Duplicate start line.** `LiveGraph.tsx` uses Chakra's `usePrevious` in an
effect, so any re-render during a recording draws a second start line.
Upstream uses a ref. Our file is unchanged from the base; cherry-pick.

**ProjectProvider.** `project-hooks.tsx` selects
`(s) => () => s.setIsEditorTimedOutDialogOpen(true)`, a new function on every
store update, so the provider and every `useProject()` consumer re-render on
each prediction tick. About 6 lines; the iOS bond-state part of that commit
is not wanted.

## Package 4: accessibility

All Chakra-level fixes; files mostly unchanged by Calliope.

| Change | Upstream | Effort | Conflict risk | Recommendation |
| --- | --- | --- | --- | --- |
| Up/Down hotkeys hijack arrow keys page-wide on the data samples page (also inside the connection widget) | `ab2a903a` #813 | S | low | port |
| Focus lost to the hidden MakeCode iframe; return focus to "Edit in MakeCode" | `ccb1c1c7` | S–M | medium (`TestingModelPage.tsx`, `project-hooks.tsx`) | port |
| Dialog close buttons are announced in English ("Close"), 16 dialogs | `958b95a0` | S | low | port |
| Disabled testing cards stay in the tab order; threshold slider movable by keyboard while disconnected; slider value announced as a bare number | `3b1441a1`, `6e2fcf57` (slider part) | S | low | port |
| Faded live graph reachable by keyboard while disconnected (`inert`); header after content in tab order | `966703e0`, `bfcf1c88` (#968, tab-order part) | S | medium (`LiveGraphPanel.tsx`) | port |
| Language dialog shows a "Help translate" link without a target; warning icon contrast 2.3:1 | `e31411b3` (link part), `ff44565e`/#969 (icon) | S | low | port |
| Choose-Calliope-mini option cards: unselected border and checkbox nearly invisible (our theme maps `gray.500` to `#e5e5e5`) | `08b5d888` | S | low | port |
| Bigger hit area for delete buttons; LED icon itself opens the icon picker | `890996ba` #868 | S | low–medium (`ActionDataSamplesCard.tsx`) | port |
| Tour spotlight backdrop hidden from screen readers | `3dde08e3` | S | low | optional |
| Info tooltips: hover blocked after a click, tooltip closes when hovered (WCAG 1.4.13) | `ff44565e`/`04434e9f` #969 | M | low | optional |
| Tooltip text reachable by screen readers on tablets | `985769c2` #924 | S–M | low | optional (before #969) |
| Responsive tour popover; settings dialog initial focus; page titles as h1; dim content not cards (contrast) | `420086ef` #935, `48908fa8` #910, `dc2e0e1e` #1110, `7107e973` #1137 | S each | low; SettingsDialog medium | optional |

Calliope-only, found on the way: the recording-length slider in
`SettingsDialog.tsx` announces raw milliseconds ("1800"); give it
`getAriaValueText` in seconds together with the threshold slider.

## Optional, low priority

| Change | Upstream | Benefit | Effort | Note |
| --- | --- | --- | --- | --- |
| Share links of signed-in MakeCode users rejected | `7ecd286e` #628 | low–medium | S | the route regex alone is 2 lines; matters if makecode.calliope.cc users sign in and share |
| Shared-project preview uses the split layout when "graph and data features" is on | `ab5161eb` #873 | low | S | 2 lines |
| Smoother prediction display (no re-render per prediction) | `8b591aef` #797 | low–medium | M | needs zustand `subscribeWithSelector` inside our `persist`; `store.ts` conflict |
| Data samples / testing grid on narrow screens | `616f1eb1` #860 (+#870, #875) | low–medium | M | builds on a page restructure we lack; high conflict risk |
| In-context translation (`lol`) never loads | `be27446c` #636 | low | S | only if Calliope uses Crowdin in-context translation |
| Translations for shipped non-German languages | Crowdin syncs, e.g. `59836469`, `a83831af` | low | S (script) | 5 to 8 changed strings per language for keys whose English is unchanged; no German upstream; copy by script for unchanged English sources only |
| react-router 6.24 to 6.30.x (open-redirect advisories) | `d692dd0c` #1011, `0ccb43d7` #992 | low | S | not exploitable here: all navigation targets are constants, no SSR; bump within 6.x when touching dependencies, skip v7 |
| English typo "on to" → "onto" | `d539557a` (#641) | low | S | one string |

## Forks

These belong to our forks, not to this repository.

- **`calliope-edu/makecode-embed`** (based on upstream 0.6): add `inert` to the
  hidden blocks-render iframe (upstream makecode-embed `d1b0ad11`, pulled in by
  #970), one line in `createIframe()`. Also missing: upstream makecode-embed
  #10 `46f47e4a` (the embed adds an entry to the host page's history, so Back
  needs an extra press), which may matter for Campus embedding; and #12/#15
  (blocks alt text, screen-reader mode). Worth a look when the fork is next
  touched.
- **`calliope-edu/mini-connection`**: upstream's connection library went to
  1.0 (API renames, flashing via DFU only, connect retries, auto-reconnect,
  USB serial rework). This review did not cover the library; those changes
  matter only if the fork is rebased onto upstream 1.0.

## Feature: several projects ("recent projects" list)

Requested after the first draft of this report: instead of the single "last
session" card on `/new`, a list of recent projects on the start page, like the
room list on the Calliope Campus start page (name, date, a click opens it).

Built on 2026-12-16 as the smaller version recommended below: `src/projects.ts`
and `src/project-archive.ts` (plain IndexedDB, with the trained models), only
outside Campus rooms, and without `/new`.

**What upstream built.** #722 "Add support for multiple projects using
IndexedDB" (`c765589f`, merged in `d4633ddd` on 2026-02-24) plus about 50
follow-ups up to April 2026 (UI #744, storage error handling #828, renaming
MakeCode projects consistently #805/#809, settings split from project data,
cross-tab sync of deletes, legacy `ID`→`id` migration #834). It:

- replaces the zustand `persist` in localStorage with an IndexedDB database
  (`src/storage.ts`, about 1150 lines, `idb` package) holding projects,
  actions, recordings, MakeCode projects and settings in separate stores,
  with a one-time migration from localStorage;
- rewrites much of `store.ts` (about 2700 changed lines) so that the store
  loads and saves one project at a time from that database;
- adds a "My projects" row on the home page (`ProjectCard`, open, rename,
  duplicate, delete) and a `/projects` page with sorting and multi-select;
- removes `/new` (`NewPage.tsx`); new and imported projects go straight in.

It was built on Chakra before the migration, so the last Chakra version
(`c21ab1b1^1`) is a usable reference. The `/projects` page was later ported to
react-aria (`ac37991c`); the storage layer stayed the same.

**Porting it as is: not recommended.** Effort L (two to three weeks with the
follow-ups and tests), conflict risk high. Our `store.ts` carries Campus room
state, read-only mode, the recording-length setting and Campus project
hand-over (`loadCampusProject`, `getProjectWithCurrentFiles`), all written
against the localStorage store that #722 replaces. Most of the follow-ups fix
the rewrite itself.

**Recommended instead: our own smaller version** (effort M, about 4 to 6
days, conflict risk medium, `store.ts` and the home page):

- keep the zustand store as the working copy of the open project, as now;
- add a small IndexedDB archive of projects (with `idb`, as upstream): name,
  date, number of actions, the actions with recordings, the MakeCode project
  and the data window; snapshot the open project there whenever it is
  switched, replaced (new, import, Campus hand-over) or renamed, and on a
  timer;
- show "recent projects" on the start page in the style of the Campus room
  list (name, last change, number of actions; open, rename, delete) and keep
  "new project" and "open from file" next to it;
- opening a project from the list loads it through the existing
  `loadProject`/`loadDataset` paths and retrains or restores the model as
  loading a hex does now;
- take upstream's `ProjectCard`, delete dialog and storage error messages as
  references for the UI and texts.

This leaves the localStorage size limit for the open project as it is (about
5 MB, no quota handling), which upstream's rewrite also solved.

**Open questions before building it:**

- Campus room mode hands the project over from the room, so a local list
  makes no sense there. Does the list appear only on the standalone trainer
  (`ki-training.calliope.cc`, widget mode), or should projects belong to the
  Campus account, so that they show up on any device like rooms do (then the
  list comes from Campus and the work moves there)?
- Keep `/new` with "new project" and "open from file", or put both on the
  start page next to the list, as upstream did?
- How many projects to keep, and does a trained model have to be stored per
  project or is retraining on open acceptable?

## Not worth porting (grouped)

- **Migrations** (about 110 commits): react-aria-components, Panda CSS and
  `@microbit/ui` (#937 and its follow-ups), React 19, react-intl 12, Vitest 5,
  ESLint 9/10, i18n tools, shared ui-patterns components. Fixes inside #937
  for regressions the port itself caused (Chakra was already right) were
  skipped too.
- **Native apps** (about 100): Capacitor, iOS, Android, fastlane, SQLite
  storage, safe areas, sharing, deep links, app analytics and Firebase.
- **Code we do not have** (about 120): multi-project IndexedDB storage (#722),
  onboarding hints and welcome dialog (#629), connection and download state
  machines (#660, #643, #689), the 1.0 connection-library API (#784), the
  ML web worker (#927, #931), the custom live graph (#730). Their fixes fix
  code that only exists upstream. Multi-project as a feature: see the
  section above.
- **Legacy connection dialogs**: pairing pattern, reset-to-Bluetooth hints and
  animations (#926, #899, #957, #1010). In production Calliope always runs in
  Campus mode with the connection widget, which skips these dialogs.
- **micro:bit content**: home page, carousel, videos, banners, about page,
  lessons, micro:bit firmware and board animations.
- **Dependencies, CI, deploy, docs** (about 150): Renovate bumps, lock
  maintenance, Playwright, deploy to S3, Sentry. The TF.js 4.22 alignment
  (#1000) fixes a nested-version problem our lock does not have.

## Porting notes

- `store.ts` is the main conflict point: Calliope added Campus room state,
  read-only mode and the recording-length setting. Upstream fixes from before
  the migration (packages 1 and 3) touch untouched blocks of it and port by
  hand in minutes.
- Fixes from before August 2026 (beta branch, Chakra era) mostly
  cherry-pick; later ones (post-#937) have to be rewritten in Chakra, which
  for the ones recommended here is small.
- Each port should take the upstream test where there is one (#1031 has one).
