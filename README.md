# ml-trainer

Train a machine learning model on movement data from the micro:bit's
accelerometer. Run it on your BBC micro:bit, building your own progam that uses
the machine learning model in Microsoft MakeCode.

Try it at https://createai.microbit.org

## History

This repository is derived from [ML-Machine](https://ml-machine.org)
([GitHub](https://github.com/microbit-foundation/cctd-ml-machine.)), a free and
open-source interactive machine-learning platform from the [Center for
Computational Thinking and Design at Aarhus University](https://cctd.au.dk/).

Significant changes have been made to align with the tech stack of other
Micro:bit Educational Foundation applications, add and remove features, and
revise the user experience for some features also in ML-Machine. We encourage
you to review both projects and see which best fits your needs.

## Branches and builds

`calliope-main` is the Calliope branch: a push builds onto `build-dev`
(`ki-training-dev.calliope.cc`), a tag `calliope-vX.Y.Z` onto `build-live`
(`ki-training.calliope.cc`), both by `.github/workflows/calliope-build.yml`.
Each build carries a `BUILD.json` and shows its version, with the states of
calliope-ui and the connection widget, at the bottom of the settings menu:
[`docs/build-info.md`](docs/build-info.md).

## Plans

Plan docs for larger changes live in [`docs/plan/`](docs/plan/):

- [Campus KI-Training gets motion data over USB too](docs/plan/01-campus-motion-data-over-usb.md)
- [From Chakra UI to calliope-ui, step by step to a Svelte app](docs/plan/02-from-chakra-to-calliope-ui.md)

## The Calliope mini connection

The trainer never connects the mini itself. The Calliope connection widget
([`@calliope-edu/mini-connection-widget`](https://github.com/calliope-edu/mini-connection-widget))
owns it: USB or Bluetooth, transferring programs, and the motion data the
trainer records.

- Embedded in Calliope Campus (`/ki-training`, `?controller=2&parentOrigin=…`),
  Campus' widget does this and the trainer asks Campus
  ([`src/device/campus-host.ts`](src/device/campus-host.ts)).
- On its own page (the static build, e.g. on Cloudflare Pages) the same widget
  sits on the trainer's page: its button top right, its banner and dialogs,
  and [`src/device/widget-host.ts`](src/device/widget-host.ts) plays Campus'
  part in the page ([`src/widget/`](src/widget/)).

The widget brings its own `@microbit/microbit-connection`, 1.0.3 from
[Calliope's fork](https://github.com/calliope-edu/mini-connection), as a
dependency on a folder of that repository (`&path:`). Only pnpm understands
that, so the trainer installs with pnpm. The e2e tests (mock devices) and
`?simulate=campus` run without the widget.

After every install, `postinstall` checks that the widget brings the library
itself and that it has Calliope's changes
([`bin/check-widget-connection.cjs`](bin/check-widget-connection.cjs)).
Otherwise the install stops with an error, and the `calliope-build` workflow
with it: the app would build, but the widget's Bluetooth search would not list a
"Calliope mini", for example. Widget versions up to v0.3.0 fail this check.

The trainer's own code still uses an older copy of the library, pinned in
`package.json` to a commit of the fork from before 1.0 (`c8d3eff3`, kept on the
fork's branch `ki-training`). The pin does not follow the fork's
`calliope-main`, whose API has changed since. It goes away with W3 of
[the plan to move to calliope-ui](docs/plan/02-from-chakra-to-calliope-ui.md).

## Building and running the app

Getting up and running:

1. Ensure you have a working [Node.js environment](https://nodejs.org/en/download/). We recommend using the LTS version of Node.
2. Checkout this repository with Git. GitHub have some [learning resources for Git](https://docs.github.com/en/get-started/quickstart/git-and-github-learning-resources) that you may find useful.
3. Install [pnpm](https://pnpm.io/installation) 10 (`package.json` names the version) and Yarn 1: `npm install -g pnpm yarn`. `ml4f` comes from GitHub and is built with Yarn while installing.
4. Install the dependencies by running `pnpm install` on the command line in the checkout folder. `npm install` does not work.
5. Choose from the scripts documented below. Try `pnpm start` if you're not sure.

### `pnpm dev`

Runs the app in the development mode.

Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.

This does not show TypeScript or lint errors.
Use the eslint plugin for your editor and consider also running `pnpm exec tsc --watch` to see full type checking errors.

### `pnpm test`

Launches the [test runner](https://vitest.dev/) in interactive mode (unless the `CI` environment variable is defined).
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `pnpm test:e2e:headless`

Runs the end-to-end tests (`src/e2e`, [Playwright](https://playwright.dev/))
in Chromium. Install the browser first, once per Playwright version:

```bash
pnpm exec playwright install chromium
```

The tests start the app themselves with `vite dev` on port 5173. If something
already answers on that port, they test that instead, so stop any other app
there first. They need an internet connection, as MakeCode comes from
makecode.calliope.cc.

`pnpm test:e2e` runs them in a visible browser window. Add a file name or
`-g "part of the test name"` to run only some of them, and open the report of
the last run with `pnpm exec playwright show-report`.

### `pnpm build`

Builds the app for production to the `dist` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

## Deployments

Most users should use the supported Foundation deployment at https://createai.microbit.org/

The editor is deployed by [GitHub actions](https://github.com/microbit-foundation/ml-trainer/actions).

## License

This software is under the MIT open source license.

[SPDX-License-Identifier: MIT](LICENSE)

Significant code is derived from ML-Machine (also MIT licensed) and is (c)
Center for Computational Thinking and Design at Aarhus University and
contributors. See individual file copyright notices for more details.

Conceptually this project draws heavily on the work done by the Center for Computational Thinking and Design at Aarhus University (see [CCTD.dk](https://cctd.au.dk)) and we're hugely grateful for their ongoing support and collaboration.

We use dependencies via the NPM registry as specified by the package.json file
under common Open Source licenses.

Full details of each package can be found by running `license-checker`:

```bash
$ pnpm dlx license-checker --direct --summary --production
```

Omit the flags as desired to obtain more detail.

The repository includes forks of Lancaster's micro:bit-samples repositories for
micro:bit [V1](https://github.com/lancaster-university/microbit-samples) and
[V2](https://github.com/lancaster-university/microbit-v2-samples). They are MIT
licensed.

## Code of Conduct

Trust, partnership, simplicity and passion are our core values we live and
breathe in our daily work life and within our projects. Our open-source
projects are no exception. We have an active community which spans the globe
and we welcome and encourage participation and contributions to our projects
by everyone. We work to foster a positive, open, inclusive and supportive
environment and trust that our community respects the micro:bit code of
conduct. Please see our [code of conduct](https://microbit.org/safeguarding/)
which outlines our expectations for all those that participate in our
community and details on how to report any concerns and what would happen
should breaches occur.
