# Contributing to the Chromatic Notation Configurator

Thank you for looking. This page says how to set the Configurator up, where
things are in the source, how to run and add its tests, how the maintainer
would have the work done, and how a pull request from outside is taken.

- [Where to ask, and where to report](#where-to-ask-and-where-to-report)
- [The licence: CC0 1.0](#the-licence-cc0-10)
- [Setting up](#setting-up)
- [A map of the source](#a-map-of-the-source)
- [Running the tests](#running-the-tests)
- [Adding a test](#adding-a-test)
- [How the maintainer would have the work done](#how-the-maintainer-would-have-the-work-done)
- [A pull request from outside](#a-pull-request-from-outside)

## Where to ask, and where to report

- **A question**, or help getting started: open a thread in
  [Discussions](https://github.com/darndestdabbler/chromatic-notation-configurator/discussions).
- **A fault**, an idea, or a notation the Configurator should support: open an
  [issue](https://github.com/darndestdabbler/chromatic-notation-configurator/issues/new/choose).
  A fault says which browser, which config, and what happened.
- **A security fault**: report it privately, as [`SECURITY.md`](SECURITY.md)
  says, not in a public issue.

Everyone taking part keeps the [Code of Conduct](CODE_OF_CONDUCT.md).

## The licence: CC0 1.0

The Configurator is dedicated to the public domain under
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)
(see [`LICENSE`](LICENSE)). So:

- **A contribution is given to the public domain.** By opening a pull
  request you dedicate your change under CC0 1.0 as well, and waive your
  copyright in it to the extent the law allows.
- **Anyone may clone the code and build something else from it**, in this
  repository's direction or another, with no permission asked and none
  needed. A fork does not have to come back here.

The label font and the glyphs drawn from LilyPond's and TeX Gyre's fonts
stay under their own licences, kept in
[`cnb/assets/fonts/`](cnb/assets/fonts/): see *License* in the
[README](README.md#license).

## Setting up

You need git and [Node.js](https://nodejs.org/) 20 or later. There is no
build step: the page is plain JavaScript modules, and `npm install` fetches
only what the tests use.

```bash
git clone https://github.com/darndestdabbler/chromatic-notation-configurator.git
cd chromatic-notation-configurator
npm install
```

To try a change in the page, serve the repository and open
`http://localhost:3000/cnb/`, with its last slash:

```bash
npx serve .
```

To try one without the page, use the command the README describes under
[From a terminal](README.md#from-a-terminal).

## A map of the source

A notation is one JSON config. Everything here reads one, writes one or
draws one.

| Folder | What is in it |
|---|---|
| [`cnb/src/`](cnb/src/) | the config's defaults and checks, the drawing of each part of the staff, and the LilyPond export. Config in, drawing or text out: no events and no state |
| [`cnb/ui/`](cnb/ui/) | the page's steps, panels and editors, the SVG importer, and open and save. [`cnb/index.html`](cnb/index.html) puts them together |
| [`cnb/cli/`](cnb/cli/) | the command: `validate`, `export` and `render` |
| [`cnb/schemas/`](cnb/schemas/) | the config's JSON Schemas, as published |
| [`cnb/fixtures/`](cnb/fixtures/) | the reference notations, and the exports and drawings that tests hold the code to |
| [`cnb/tests/`](cnb/tests/) | the unit suite |
| [`cnb/uat/`](cnb/uat/) | the browser tests, which use the page as a person does |

Two documents say the rest: the
[architecture plan](docs/CNB-ARCHITECTURE-PLAN-v2.md), what each module does
and what each setting means, and the
[LilyPond export](docs/CNB-LY-EXPORT-SPEC.md), what the exported file holds.

**A new setting goes in three places**: the defaults in
`cnb/src/cnb-config.js`, the table in `cnb/src/cnb-config-keys.js`, and its
schema in `cnb/schemas/1.0/`. A test holds them together.

## Running the tests

The suites are named in [`dabbler.yaml`](dabbler.yaml) under
`testing.suites`. From the root of the repository:

| Suite | What it covers | Command |
|---|---|---|
| `cnb-unit` | every module, the schemas, the command, the example configs and the documents' links, with no browser | `node cnb/tests/run-tests.js` |
| `cnb-uat` | the page itself, in Chromium, Firefox and Edge | `npm run uat` |

The [CI workflow](.github/workflows/tests.yml) runs `cnb-unit`, with the same
command, on every pull request and every push to `main`. `npm test` is that
command too, and takes seconds. A pull request passes it.

**With the engine, `cnb-unit` does more.** When `lilypond` is on `PATH` and
the [engine](https://github.com/darndestdabbler/lilypond-chromatic-notation-base)
is cloned beside this repository, it also engraves the reference notations
and compares them with the preview, which takes some minutes. Without them
those tests are skipped, and say so. You need neither for most changes.

**`cnb-uat` needs browsers**, so CI does not run it and the maintainer does.
To run it yourself, install them once. Microsoft Edge is used from its
normal installation.

```bash
npx playwright-core install chromium firefox
```

One driver runs alone with `node cnb/uat/uat-<name>.mjs`.
[Maintaining](docs/maintaining.md#running-the-tests-and-uat) has the rest.

## Adding a test

A file's tests are in the test file named after it, in `cnb/tests/`:

- `cnb/src/cnb-stem.js` is tested by `cnb/tests/cnb-stem-tests.js`.
- `cnb/ui/clef-editor.js` is tested by `cnb/tests/cnb-clef-editor-tests.js`.

A new function gets a test there named after it; a changed one has its
tests updated; a removed one takes its tests with it. A new source file gets
a test file named after it, listed in `TEST_FILES` in
[`cnb/tests/run-tests.js`](cnb/tests/run-tests.js). A test file exports an
array:

```javascript
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export const tests = [
  { name: "what should be true", fn: () => { assert(1 + 1 === 2, "what went wrong"); } },
];
```

A change to what a person does in the page also goes in the browser driver
for that step, in `cnb/uat/`.

Some tests compare the export or the preview with a file in `cnb/fixtures/`,
byte for byte. When one fails, the change altered what every user's notation
looks like: if that was meant, say so in the pull request.

## How the maintainer would have the work done

The maintainer **strongly prefers** that a contributor work with
[dabbler-ai-orchestration](https://github.com/darndestdabbler/dabbler-ai-orchestration),
or with something equivalent. Equivalent means anything that ensures three
things:

1. **All work is cross-verified by another AI agent**, one that did not
   write it.
2. **All work is covered by automated tests.**
3. **All work is sufficiently documented**, for the person who uses the
   Configurator and for the next person who changes it.

This repository is already set up for dabbler-ai-orchestration:
[`AGENTS.md`](AGENTS.md) instructs the AI that runs a session,
[`dabbler.yaml`](dabbler.yaml) declares the test suites, and
[`docs/sessions/`](docs/sessions/) holds the session plan and the record
of every session so far.

It is a strong preference and **not a condition**: a pull request made
another way is still read, and is held to the same three things. The
maintainer is happy to help any developer get started with
dabbler-ai-orchestration; ask in
[Discussions](https://github.com/darndestdabbler/chromatic-notation-configurator/discussions).

## A pull request from outside

1. **Open it against `main`.** The pull request template asks how the
   change was cross-verified, which tests cover it, and what documents it.
2. **CI runs the unit suite** on it. A failing test is fixed in the pull
   request.
3. **The maintainer runs the browser tests, reviews it, and merges it
   between sessions**, never in the middle of one.
4. **A change too large to review in one reading is asked for in parts**,
   each its own pull request that can be read, tested and merged alone.

A change that alters what the Configurator does also says so in
[`CHANGELOG.md`](CHANGELOG.md), and in the README or the page of
[`docs/`](docs/) that describes it.
