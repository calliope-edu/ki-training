# Plan: From Chakra UI to calliope-ui, step by step to a Svelte app

## Goal

The trainer (KI-Training) uses the same components as Calliope Campus: the same behaviour
and the same accessibility, maintained only in calliope-ui. It ends as a Svelte app without
React, Chakra UI and Emotion.

The Svelte app is built as a second app beside the React app, in this repository, one unit at
a time (the shell, the header, a dialog, a page). The React app stays what users get until the
switch (W18). No in-between state is released: the new app is reachable only in local and dev
builds until then. The work can stop after any workstream without harm to the React app; the
benefit comes with the switch.

Decisions already taken:

- The way there is step by step to Svelte, always in whole units. The alternatives are under
  [Rejected](#rejected).
- The target is the same components as in Campus, not only the same look.
- The upstream project (microbit-foundation/ml-trainer) is no longer merged. Single fixes are
  taken over by hand.
- W3, removing the unused dialogs and connections, is brought forward (decided on
  2026-12-15).
- No islands inside the React app: since no in-between state is released, the Svelte app is
  built beside the React app and starts with its shell (decided on 2026-12-17). This drops the
  bridges (W1) and moves the shell (W17) to the front.

## Current state

Checked on 2026-12-15.

**Trainer**: React 18 with Chakra UI 2.8.

- 122 files import Chakra. Most used: layout and text (`Text` in about 55 files, `VStack`
  50, `HStack` 45, `Box` 30), `Button` 40, `Modal` 25, `Menu` 6. The theme is small
  (`src/deployment/default`).
- The state is a zustand store (`src/store.ts`, about 1650 lines); its `getState` and
  `subscribe` work without React. It is persisted in the browser's storage. Machine
  learning, the model, recording and the device layer (`src/device/`) do not know React.
- The trainer keeps several projects (#40): `src/projects.ts` opens, renames and deletes
  them, and `src/project-archive.ts` keeps them with their models in IndexedDB. Neither
  knows React.
- Some state is not in the store but in React contexts (`src/App.tsx`): logging, consent,
  connection status and stage, connect actions, buffered sensor data, the project actions
  (`src/hooks/project-hooks.tsx`, about 500 lines, which also hold the MakeCode driver).
- Texts are compiled formatjs messages (`src/messages/`), read through react-intl. Svelte can
  read the same files through `@formatjs/intl`.
- Routes are in react-router (`createRouter` in `src/App.tsx`).
- MakeCode comes from `@microbit/makecode-embed/react`; the package also has a `vanilla`
  entry with the frame driver and the block renderer.
- The e2e page objects (`src/e2e/app/`) find elements almost only by role, label and text,
  so most of them carry over to another markup.

**Svelte already runs in the trainer**: the connection widget is mounted at `body`
(`src/widget/connection-widget.ts`), and Vite already has the Svelte plugin. Chakra's reset
is in a cascade layer of its own since #23 (`src/chakra-reset.css`), so calliope-ui keeps its
styles.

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

## How the new app grows

- **Two apps, one repository.** The React app stays at the root, the default on
  `calliope-main` until W18. The Svelte app is a second entry of the same Vite build, with its
  own router under a path of its own (working name `/next/`). Local and dev builds carry it;
  a live build from a tag leaves it out. Nothing links to it.
- **What does not know React is shared, unchanged.** The zustand store through `getState` and
  `subscribe`, machine learning, the model, recording, the device layer, the Campus host
  bridge, the compiled messages (through `@formatjs/intl`), `src/projects.ts` with the
  project archive, `src/project-name.ts` and the other plain modules. Both apps import the
  same files; there is no copy.
- **Logic in React contexts and hooks moves out once.** Where the new app needs something
  that lives in a context or hook today (logging, consent, connection status, buffered data,
  the project actions), its logic moves into a plain module that both apps use, and the React
  side keeps only a thin hook around it. The final app keeps these modules; nothing is built
  only for the time in between.
- **Both apps share the browser's storage.** A project opened in one shows in the other, which
  makes comparing them easy. A change to the persisted shape of the store or the project
  archive serves both apps in the same change.
- **Units are rebuilt, not ported.** Each unit is written anew with calliope-ui from what the
  React version does. The React version stays until W18.
- **Pages not rebuilt yet** are a plain placeholder in the new app with a link to the same
  page in the React app, so the new app can be walked from the start.
- **The React app gets only fixes until the switch.** A fix to a unit that is already rebuilt
  goes into both apps in the same change.
- **Behaviour stays.** Texts, shortcuts, the read-only state of a Campus room and the tour's
  class names (`tourElClassname` in `src/tours.tsx`) are kept. What looks different is what
  calliope-ui makes different.
- **A missing component or option goes into calliope-ui**, with a release there, not into a
  copy in the trainer.

A workstream is done when:

- the unit works in the new app, on the trainer's own page and in Campus mode
  (`?simulate=campus`), in German and English;
- its e2e page objects work against the new app (see below);
- keyboard and focus are checked: focus moves in, stays in, and returns to the element that
  opened the unit; Escape closes it;
- the React app is unchanged for users.

**The e2e tests move page by page.** Playwright gets a second project that runs against the new
app. When a page is rebuilt, its page object is made to work against the new app; a spec moves
to the new app's project once every page it walks through is rebuilt. A page object that has
to differ between the apps keeps both variants in one file, chosen by the project, until W18
deletes the React ones.

## Workstreams

Sizes are in steps of about half a day to a day. They are estimated from the size of the
code, about 30 to 35 steps in all: a few fewer than with islands, because the bridges and the
bookkeeping at each border go, while the shell at the start does more. W17 and W2 give the
first measured values.

The numbers are names kept from the first version of this plan, so cards and commits keep
pointing at the right one. The list is in the recommended order.

- [ ] **W3:** Remove the connection and download dialogs nobody sees, and the trainer's own
      copy of `@microbit/microbit-connection`. Comes first: it only deletes, and it shrinks
      the connection contexts that W17 takes apart. What it waited for, pnpm and the widget
      bringing its own connection library, landed on 2026-12-16 (#41). Size: 2–3.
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
        pages; they need a replacement for that, which the new app's tests use as well.
- [ ] **W17:** The Svelte app beside the React app: its shell. Settle the
      [open question](#open-question) first. The second entry in the Vite build under
      `/next/`, left out of live builds; the app root and a router with all of today's routes,
      each a placeholder until its page is rebuilt; the page frame (today
      `DefaultPageLayout.tsx`) without the header, which W7 fills. A readable for the zustand
      store with a selector; the texts through `@formatjs/intl` from the same compiled
      messages, following a language change; the logic of the React contexts moved into plain
      modules that both apps use (see above); the connection widget mounted as a component;
      the Campus host bridge running, so `?simulate=campus` works; one stacking order for the
      widget's button (`z-index: 1500`) and bits-ui's portals. A type and format check for
      `.svelte` files in the repository's checks, the second Playwright project with one spec
      that opens the new app, and a short `docs/svelte-app.md` with the rules above. Whether
      campus-dev can open the new app is settled here too. Nothing changes for users.
      Size: 4–5.
- [ ] **W2:** Pilot: the "Name project" dialog. `NameProjectDialog.tsx` becomes a Svelte
      dialog with `Dialog` and `TextField`, opened from the save flow in the new app's frame
      (and from the data samples menu once W13 is there). It tests focus, store, texts and
      validation in the new app. At the end, write the time W17 and W2 took and what was
      learned into this plan, and correct the sizes below. Size: 1.
- [ ] **W7:** Header and menus. `ActionBar`, `ActionBarItemsRight`, the settings, help and
      toolbar menus become `AppHeader` and `Menu` in the new app's frame. Comes before the
      other dialogs now: every page needs it, and the about, settings and language dialogs
      open from it. Menu entries whose dialog is not rebuilt yet open nothing until it is.
      The space for the widget's floating button (top right) stays free. Size: 2.
- [ ] **W4:** Dialogs around saving, opening and information. `SaveDialogs.tsx` with
      `SaveHelpDialog` and `SaveProgressDialog`, `ImportErrorDialog`,
      `NotCreateAiHexImportDialog`, `MakeCodeLoadErrorDialog`, `AboutDialog`, `FeedbackForm`.
      Size: 1–2.
- [ ] **W5:** Settings, language and confirmation. `SettingsDialog`, `LanguageDialog`,
      `ConfirmDialog`. The settings show a preview of the recording graph, so
      `RecordingGraph.tsx` (chart.js) is rebuilt here too, as a component the data samples
      page (W13) uses. Decide here whether calliope-ui's `LineChart` can draw it. Size: 2.
- [ ] **W6:** Training dialogs and "Connect first". `TrainModelFlowDialogs.tsx` with help,
      insufficient data, progress and error; `ConnectFirstDialog`. Size: 1.
- [ ] **W8:** Home page. `HomePage.tsx` with the buttons "New project" and "Open file" and the
      list of projects (`ProjectList.tsx`: open, rename, delete) from `src/projects.ts`. There
      is no video any more. The first page of the new app; its dialogs to rename and delete
      are the ones of W2 and W5. Size: 1–2.
- [ ] **W14:** Import and dropping a file. `ImportPage.tsx`, `ProjectDropTarget.tsx`
      (`NewPage.tsx` is gone: the home page does what it did). Moved up to follow the home
      page, so a project can be opened from a file in the new app early, and the e2e specs of
      these pages move early. The drop target becomes a listener in the frame instead of a
      wrapper around the pages. Size: 1.
- [ ] **W9:** Code page and MakeCode editor. `CodePage.tsx`, `EditCodeDialog.tsx` and
      `Editor.tsx` on the `vanilla` frame driver. The editor stays loaded in the background
      while other pages are open, as today; the shell holds its driver for the project
      actions. Size: 2.
- [ ] **W10:** Live graph. `LiveGraphPanel.tsx`, `LiveGraph.tsx` (smoothie) and
      `LiveGraphLabels.tsx`, with the estimated action in `PredictedAction.tsx`. The data
      samples page and the testing page both contain it, so it comes before either. Check the
      frame rate while recording against today's. Size: 2.
- [ ] **W11:** Testing page. `TestingModelPage.tsx`, `TestingModelTable.tsx`,
      `ActionCertaintyCard`, `ActionNameCard`, `CodeViewCard` with the MakeCode blocks through
      the `vanilla` block renderer. Size: 2.
- [ ] **W12:** Recording dialog. `RecordingDialog.tsx` with countdown, progress and recording
      several samples in a row. A unit of its own, because its timing matters. Size: 1–2.
- [ ] **W13:** Data samples page. `DataSamplesPage.tsx`, `DataSamplesTable.tsx` with rows and
      hints, `ActionDataSamplesCard.tsx`, `DataSamplesMenu.tsx`, the view of the data
      features. The largest page. Size: 3.
- [ ] **W15:** Shared project page. `OpenSharedProjectPage.tsx`. It shows the samples with
      the rows of W13, so it follows W13. Size: 1.
- [ ] **W16:** Tour. `Tour.tsx` and `TourOverlay.tsx`; the steps in `src/tours.tsx` stay, but
      their contents are React nodes today and become data. Size: 1–2.
- [ ] **W18:** Switch and remove React. Before the switch: the whole e2e suite against the new
      app, and a test round in a Campus room on the dev channel. Then the new app moves to the
      root as the default, and React, Chakra, Emotion, framer-motion, react-intl,
      react-router, react-icons, the thin React hooks, the React variants of the page objects,
      the strings only React used, the layered reset and the old theme go, with their build
      and lint settings. Compare bundle size and first load with the React app. Size: 2.

W1 (bridges between React and Svelte) is dropped. What it held besides the bridges (the store
readable, the texts in Svelte, the check for `.svelte` files) is part of W17.

## Order and dependencies

```
open question settled, W3 ──> W17 Svelte app beside React ──> W2 pilot ──> W7 header
W7 ──> W4, W5, W6 dialogs
W2, W5 ──> W8 home ──> W14 import
W10 live graph ──> W11 testing page
W5, W6, W10, W11, W12 ──> W13 data samples page ──> W15 shared project page
W9 code page, W16 tour: any time after W2
all ──> W18 switch and remove React
```

- The list is the recommended order. W3 comes first because it only deletes and leaves less
  for W17 to take apart. What it waited for (pnpm, the widget with its own connection
  library) has landed.
- The open question is settled before W17, because the answer decides where the new app is
  built.
- The header comes right after the pilot: the new app's pages need it, and the leaf rule that
  put it after the dialogs was a rule of islands.
- The home page uses the rename dialog (W2) and the confirmation (W5) for its project list.
- The live graph comes before the testing page and the data samples page, which contain it.
- W13 uses the recording graph (W5), the training dialogs (W6), `ActionNameCard` (W11) and
  the recording dialog (W12).

## Risks

- **Two apps to keep in step.** Until W18, a fix to a rebuilt unit has to go into both apps,
  and so do the upstream fixes recommended in
  [`docs/upstream-review-2026-12.md`](../upstream-review-2026-12.md) (best applied before the
  unit they touch is rebuilt). Keeping the React app to fixes and the time to the switch short
  keeps this small.
- **Everything reaches users at once.** No in-between state is released, so W18 brings the
  whole new app in one release. Against that: the dev build carries the new app the whole
  time, the e2e suite and a Campus test round run against it before the switch, and Campus
  pins the live build, so going back means pinning the previous tag.
- **Shared storage.** Both apps read and write the same persisted store. A change to its shape
  that one app cannot read breaks the other; such changes go into `src/store.ts` once, for
  both.
- **Logic moved out of React while React is the default.** Moving the logic of a context into a
  plain module (W17) changes the React app too. Each move is checked by the existing e2e
  tests against the React app.
- **Graphs.** smoothie and chart.js draw outside the component framework. They keep their
  logic and are rebuilt with the unit they belong to (W5, W10).

## Open question

Settle before W17: does the trainer stay an app of its own (`ki-training.calliope.cc`, in
Campus in an iframe), or does it become a route in Campus? Without the iframe, the Campus
host bridge (`src/device/campus-host.ts`) would go. This plan assumes an app of its own; if the
answer is a route in Campus, the new app is better built in calliope-campus than here, and the
plan changes again. Only W3 does not depend on the answer.

## Rejected

- **Only calliope-ui's tokens in the Chakra theme.** Gives a similar look, not the same
  components.
- **Islands inside the React app.** Each unit as a Svelte component mounted in its old place
  in the React tree, with React as the shell until the end (the first version of this plan,
  also in its smaller form for large areas only). The bridges, the props passed across each
  border and the rule that only leaves can move are scaffolding thrown away at the end, and
  mixing brings its own problems: focus fights between Chakra and bits-ui, one stacking order
  for both, two style systems on one page. Worth it only if in-between states were released.
- **A React adapter for each calliope-ui component.** The adapter layer would be thrown away
  with the move to Svelte.
- **calliope-ui as web components.** Slots exist only in the shadow DOM, where the cascade
  layers do not apply, and bits-ui's portals would be left without styles.
- **Rebuilding everything in one go, from scratch.** A new app with its own store, machine
  learning and device code, or a long branch shown only when finished. This plan does build
  the new interface as a whole before users see it, but on `calliope-main` beside a React app
  that can still be released, reusing everything that does not know React, and checkable page
  by page on the dev build. The first version of this plan rejected a rebuild because nothing
  could be released until the end; since no in-between state is to be released, that is no
  longer the reason.
- **Starting again from upstream**, which has left Chakra since summer 2026 (react-aria,
  Panda, `@microbit/ui`, React 19). Upstream is no longer merged regularly, and its
  components are not those of Campus.
