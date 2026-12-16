# Plan: From Chakra UI to calliope-ui, step by step to a Svelte app

## Goal

The trainer (KI-Training) uses the same components as Calliope Campus: the same behaviour
and the same accessibility, maintained only in calliope-ui. It gets there one unit at a time
(a dialog, the header, a page) and ends as a Svelte app without React, Chakra UI and Emotion.
Every workstream can be released on its own, and the work can stop after any of them.

Decisions already taken:

- The way there is step by step to Svelte, always in whole units. The alternatives are under
  [Rejected](#rejected).
- The target is the same components as in Campus, not only the same look.
- The upstream project (microbit-foundation/ml-trainer) is no longer merged. Single fixes are
  taken over by hand.
- W3, removing the unused dialogs and connections, is brought forward and no longer waits for
  W1 and W2 (decided on 2026-12-15).

## Current state

Checked on 2026-12-15.

**Trainer**: React 18 with Chakra UI 2.8.

- 122 files import Chakra. Most used: layout and text (`Text` in about 55 files, `VStack`
  50, `HStack` 45, `Box` 30), `Button` 40, `Modal` 25, `Menu` 6. The theme is small
  (`src/deployment/default`).
- The state is a zustand store (`src/store.ts`, about 1650 lines); its `getState` and
  `subscribe` work without React. Machine learning, the model, recording and the device layer
  (`src/device/`) do not know React.
- Some state is not in the store but in React contexts (`src/App.tsx`): logging, consent,
  connection status and stage, connect actions, buffered sensor data, the project actions.
- Texts are compiled formatjs messages (`src/messages/`), read through react-intl. Svelte can
  read the same files through `@formatjs/intl`.
- Routes are in react-router (`createRouter` in `src/App.tsx`).
- MakeCode comes from `@microbit/makecode-embed/react`; the package also has a `vanilla`
  entry with the frame driver and the block renderer.

**Svelte already runs in the trainer**: the connection widget is mounted at `body`
(`src/widget/connection-widget.ts`). Chakra's reset is in a cascade layer of its own since
#23 (`src/chakra-reset.css`), so calliope-ui keeps its styles.

**calliope-ui** (`@calliope-edu/ui`): 37 Svelte 5 components, shipped as Svelte source, among
them `Dialog`, `ConfirmDialog`, `Menu`, `Tooltip`, `Select`, `TextField`, `Checkbox`,
`Slider`, `Switch`, `Toast`, `AppHeader`, `StartCard`, `LineChart`. The composed ones build
on bits-ui (portals at `body`) and snippets. There are no layout components such as a stack
or a box; layout becomes plain CSS with the `--cui-*` tokens.

**The trainer's own connection and download dialogs are not shown to users any more.**
`isCampusMode()` in `src/device/campus-host.ts` is true in Campus, in the simulation and on
the trainer's own page; there the connection widget connects, transfers and reports errors.
Only the e2e tests with mock devices (cookie `mockDevice`) still reach these dialogs.

**Two copies of the connection library.** The widget has its own. The trainer's copy
(`@microbit/microbit-connection`, Calliope's fork, pinned to `c8d3eff3` from before 1.0)
only serves those dialogs; apart from them the trainer needs a few types, the connection
status and the event classes from it.

## How a unit moves

The React app stays the shell until the end. Each unit is built anew as a Svelte component
with calliope-ui and put in its old place through an island; the React version is deleted in
the same workstream.

- **No React inside Svelte.** An island is always a leaf of the React tree. A unit can move
  only once everything inside it has moved, which fixes the order below.
- **Data crosses the border only as props, store and callbacks.** React contexts do not reach
  an island. The React parent passes what comes from a context as a prop or a callback; a
  unit does not get a second copy of that state.
- **A moved part can still be used from React**, again through an island, as long as some
  React unit needs it.
- **Behaviour stays.** Texts, shortcuts, the read-only state of a Campus room and the tour's
  class names (`tourElClassname` in `src/tours.tsx`) are kept. What looks different is what
  calliope-ui makes different.
- **A missing component or option goes into calliope-ui**, with a release there, not into a
  copy in the trainer.

A workstream is done when:

- the React version and the strings only it used are gone;
- the e2e page objects (`src/e2e/app/`) match the new unit;
- keyboard and focus are checked: focus moves in, stays in, and returns to the element that
  opened the unit; Escape closes it;
- it works on the trainer's own page and in Campus mode (`?simulate=campus`), in German and
  English.

## Workstreams

Sizes are in steps of about half a day to a day. They are estimated from the size of the
code, about 30 to 40 steps in all; W2 gives the first measured value for moving a unit. The
list is in the recommended order.

- [ ] **W3:** Remove the connection and download dialogs nobody sees, and the trainer's own
      copy of `@microbit/microbit-connection`. Comes first: it only deletes, so it needs
      neither W1 nor W2. It starts once the trainer is on pnpm and on the widget with 1.0.3
      (a task of its own). Size: 2–3.
      - **Dialogs:** delete `ConnectionFlowDialogs.tsx`, `DownloadDialogs.tsx` and the dialogs
        only they use, with the steps in `connection-stage-actions.ts`,
        `get-next-connection-state.ts` and `download-hooks.tsx` that only lead to them. Check
        for each one first that Campus mode does not reach it. `ConnectFirstDialog.tsx` stays
        (W6).
      - **Library:** delete the USB, Bluetooth and radio connections the trainer creates but
        never uses (`src/App.tsx`, `src/connect-actions.ts`, `src/hooks/download-hooks.tsx`)
        and the mock devices (`src/device/mock*.ts`). Only the Campus device
        (`src/device/campusConnection.ts`) stays. What is still needed of the library (the
        connection status, the board version, the motion and button events with their event
        target) moves to one small file of the trainer's own. Then the dependency leaves
        `package.json`, and the branch `ki-training` in the fork can be deleted; the commit
        stays reachable from the fork's `calliope-main`, so older tags still install.
      - **Tests:** the e2e tests in `connection-flow.spec.ts` (skipped until then) are
        replaced by tests of connecting through `?simulate=campus`. The other e2e tests set the cookie
        `mockDevice` too (`src/e2e/app/home-page.ts`), which also keeps the widget off their
        pages; they need a replacement for that.
- [ ] **W1:** Bridges between React and Svelte. A React component `<SvelteIsland>` that
      mounts a Svelte component, updates its props and unmounts it (also under React's strict
      mode); an adapter that reads the zustand store from Svelte with a selector; the texts in
      Svelte through `@formatjs/intl`, from the same compiled messages, following a language
      change. Unit tests for all three, a type and format check for `.svelte` files in the
      repository's checks, and a short `docs/svelte-islands.md` with the rules above. Nothing
      changes for users. Size: 1–2.
- [ ] **W2:** Pilot: the "Name project" dialog. `NameProjectDialog.tsx` becomes a Svelte
      dialog with `Dialog` and `TextField`. It is used from `SaveDialogs.tsx` and
      `DataSamplesMenu.tsx`, so it tests focus, store, texts and validation across the border,
      and opening from a Chakra menu. At the end, write the time it took and what was
      learned into this plan, and correct the sizes below. Size: 1.
- [ ] **W4:** Dialogs around saving, opening and information. `SaveDialogs.tsx` with
      `SaveHelpDialog` and `SaveProgressDialog`, `ImportErrorDialog`,
      `NotCreateAiHexImportDialog`, `MakeCodeLoadErrorDialog`, `AboutDialog`, `FeedbackForm`.
      Size: 2.
- [ ] **W5:** Settings, language and confirmation. `SettingsDialog`, `LanguageDialog`,
      `ConfirmDialog`. The settings show a preview of the recording graph, so
      `RecordingGraph.tsx` (chart.js) moves here too; the data samples page uses it through an
      island until W13. Decide here whether calliope-ui's `LineChart` can draw it. Size: 2.
- [ ] **W6:** Training dialogs and "Connect first". `TrainModelFlowDialogs.tsx` with help,
      insufficient data, progress and error; `ConnectFirstDialog`. Size: 1–2.
- [ ] **W7:** Header and menus. `ActionBar`, `ActionBarItemsRight`, the settings, help and
      toolbar menus become `AppHeader` and `Menu`. `DefaultPageLayout.tsx` stays React and
      holds the header as an island next to the page. The space for the widget's floating
      button (top right) stays free. Size: 2–3.
- [ ] **W8:** Home page. `HomePage.tsx` with the buttons "New project" and "Open file" and the
      list of projects (`ProjectList.tsx`: open, rename, delete) from `src/projects.ts`, which
      does not know React. There is no video any more. The first whole page as an island; it
      also shows how a Svelte page navigates (a callback to react-router). Its dialogs to
      rename and delete are the ones of W2 and W5. Size: 1–2.
- [ ] **W9:** Code page and MakeCode editor. `CodePage.tsx`, `EditCodeDialog.tsx` and
      `Editor.tsx` on the `vanilla` frame driver. The editor stays loaded in the background
      while other pages are open, as today, and `project-hooks.tsx` keeps its driver.
      Size: 2.
- [ ] **W10:** Live graph. `LiveGraphPanel.tsx`, `LiveGraph.tsx` (smoothie) and
      `LiveGraphLabels.tsx`, with the estimated action in `PredictedAction.tsx`. The data
      samples page and the testing page both contain it, so it moves before either. Check the
      frame rate while recording against today's. Size: 2.
- [ ] **W11:** Testing page. `TestingModelPage.tsx`, `TestingModelTable.tsx`,
      `ActionCertaintyCard`, `ActionNameCard`, `CodeViewCard` with the MakeCode blocks through
      the `vanilla` block renderer. Size: 2–3.
- [ ] **W12:** Recording dialog. `RecordingDialog.tsx` with countdown, progress and recording
      several samples in a row. A unit of its own, because its timing matters. Size: 1–2.
- [ ] **W13:** Data samples page. `DataSamplesPage.tsx`, `DataSamplesTable.tsx` with rows and
      hints, `ActionDataSamplesCard.tsx`, `DataSamplesMenu.tsx`, the view of the data
      features. The largest page. Size: 3–4.
- [ ] **W14:** Import and dropping a file. `ImportPage.tsx`, `ProjectDropTarget.tsx`. The drop
      target wraps the pages, so it becomes a listener beside them instead of a wrapper.
      (`NewPage.tsx` is gone: the home page does what it did.) Size: 1–2.
- [ ] **W15:** Shared project page. `OpenSharedProjectPage.tsx`. It shows the samples with
      `DataSamplesTableRow`, so it follows W13. Size: 1.
- [ ] **W16:** Tour. `Tour.tsx` and `TourOverlay.tsx`; the steps in `src/tours.tsx` stay, but
      their contents are React nodes today and become data. Size: 1–2.
- [ ] **W17:** Svelte as the shell. Router and app root in Svelte, the React contexts become
      plain modules or Svelte state, the islands become ordinary components, the store is
      created without zustand's React part. Settle the open question below first. Size: 2–3.
- [ ] **W18:** Remove React. React, Chakra, Emotion, framer-motion, react-intl, react-router,
      react-icons, the bridges from W1, the layered reset and the old theme go, with their
      build and lint settings. Run the whole e2e suite and compare bundle size and first load
      with the state before W1. Size: 2–3.

## Order and dependencies

```
pnpm, widget with 1.0.3 (own task) ──> W3 remove unused dialogs and connections

W1 bridges ──> W2 pilot ──┬──> W4, W5, W6 dialogs ──> W7 header
                          ├──> W8 home, W9 code page
                          ├──> W10 live graph ──> W11 testing page
                          └──> W12 recording dialog ─┐
                               W5, W6, W10, W11 ─────┴──> W13 data samples page
W13 ──> W15 shared project page
W14 import, W16 tour: any time after W2
W3–W16 ──> W17 Svelte shell ──> W18 remove React
```

- The numbering is the recommended order, except for W3, which comes first. It only deletes,
  so it depends on no other workstream, only on the move to pnpm and to the widget with
  1.0.3, which is not part of this plan. Until that has landed, W3 waits; W1 and W2 do not
  depend on it and can start before.
- The live graph comes before the testing page, because that page contains it.
- W7 waits for the dialogs that the header opens (about, settings, language, connect first).
- W13 uses `ActionNameCard` from W11.

## Risks

- **Focus at the borders.** Chakra and bits-ui each keep the focus inside their open dialog.
  With one of each open, they can fight over it. Dialogs that open on top of each other
  therefore move together, and each workstream checks keyboard and focus.
- **Two libraries at once.** Until W18 both runtimes and both style systems are loaded. Svelte
  is loaded already for the connection widget, so the extra weight is mostly components. In
  between, pages of old and new look stand side by side.
- **Stacking.** Chakra's dialogs, the header, the widget's button (`z-index: 1500`) and
  bits-ui's portals share one page. W1 writes down one order for them.
- **Graphs.** smoothie and chart.js draw outside the component framework. They keep their
  logic and move with the unit they belong to (W5, W10).
- **Upstream fixes** meet more and more files that no longer exist here and have to be carried
  over into the Svelte version by hand. The fixes recommended in
  [`docs/upstream-review-2026-12.md`](../upstream-review-2026-12.md) are best applied before
  the unit they touch moves.

## Open question

Settle before W17: does the trainer stay an app of its own (`ki-training.calliope.cc`, in
Campus in an iframe), or does it become a route in Campus? Without the iframe, the Campus
host bridge (`src/device/campus-host.ts`) would go. W1 to W16 do not depend on the answer.

## Rejected

- **Only calliope-ui's tokens in the Chakra theme.** Gives a similar look, not the same
  components.
- **Islands for large areas only.** Contained in this plan as its beginning.
- **A React adapter for each calliope-ui component.** The adapter layer would be thrown away
  with the move to Svelte.
- **calliope-ui as web components.** Slots exist only in the shadow DOM, where the cascade
  layers do not apply, and bits-ui's portals would be left without styles.
- **Rebuilding the app in one go.** The same target, but nothing can be released until the end.
- **Starting again from upstream**, which has left Chakra since summer 2026 (react-aria,
  Panda, `@microbit/ui`, React 19). Upstream is no longer merged regularly, and its
  components are not those of Campus.
