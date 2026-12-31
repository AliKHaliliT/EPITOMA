# Architecture

## Tech stack

| Layer | Choice |
| ----- | ------ |
| Framework | React 19 + TypeScript |
| Build tool | Vite 7 |
| Styling | Tailwind CSS v4 (design tokens in `src/app/styles/tokens.css`) |
| Rich text | `react-quill-new` (entry bodies are HTML) + `showdown` (Markdown seeding) |
| Animation | Framer Motion behind `LazyMotion` (`domMax`, strict) |
| Testing | Vitest (`npm test`) |

## The layers and their one rule

The builder is built as one-way sliced layers. Imports point downward, never up
or sideways:

```text
app  ->  pages  ->  features  ->  entities  ->  shared
```

- **app** is the composition root: the bootstrap, the provider stack, and the chrome.
- **pages** is the one page, plus everything only it composes: the document bar, the
  three panels, the section and entry editors, and the builder state hook.
- **features** is rendering a document out to a file (PDF, LaTeX, Word).
- **entities** are the domain nouns. `resume` owns the document model, its storage, its
  page geometry, and how it renders; `portfolio` owns the imported snapshot and the
  repository that can supply one.
- **shared** is the base: the cross-repo file contract, typed configuration, the small
  libraries, the UI kit, and the test helpers.

A slice is entered only through its `index.ts`, suites excepted. Two placements are
worth naming. The page geometry (`layout.ts`) sits with the resume entity rather than
with the exporters, because the on-screen preview and every exporter measure the same
sheet, and an entity may not import a feature. And the builder state hook lives with
the page, because it reaches both entities at once and the page is the layer allowed to
do that. The reasoning is recorded in
[decision 0004, Build the builder as one-way sliced layers](decisions/0004-build-the-builder-as-one-way-sliced-layers.md).

The portfolio contract lives in `shared/contract` rather than with the portfolio entity,
because the resume entity reads it too and same-layer slices may not import each other.
It is pure data with no dependencies, which is what makes that placement honest.

## The shape of the app

One page. `src/app/App.tsx` provides the ground and the reading rail;
`src/pages/builder/BuilderPage.tsx` is the whole product: a header, the `DocumentBar` (document
list, New, Import, Sync, Download), the Overview, Content, and Customize tabs, and a
persistent preview. The Customize tab's Region pane applies market and field presets
(`src/entities/resume/regions.ts`) as whole-document changes through the builder's update hook. There is no router and no server.
In a browser whose saved documents could not be read, a small notice at the foot of the
viewport names the key that still holds them.

```text
epitoma/
├── AGENTS.md                   # Agent entry point and the documentation index
├── index.html                  # The single page; mounts src/app/main.tsx
├── vite.config.ts              # Build, the @ -> src alias, and Vitest configuration
├── eslint.config.js            # Flat ESLint configuration; carries the layer and token rules
├── tsconfig.json               # Solution file referencing the app and node configs
├── tsconfig.app.json           # Compiler options for the browser bundle under src/
├── tsconfig.node.json          # Compiler options for the build tooling (vite.config.ts)
│
├── scripts/                    # Tracked repository tooling
│   ├── audit-docs.mjs          # The docs audit; the gate's Docs command
│   ├── audit-docs-selftest.mjs # Proves every rule of the audit against a planted defect
│   ├── cut-edition.mjs         # The edition tool; cuts the tree a public repository receives
│   └── save-work.mjs           # The save tool; keeps unfinished work where it outlives the machine
│
├── docs/                       # Technical documentation (indexed in AGENTS.md)
│
├── src/
│   ├── app/                    # Composition root: bootstrap, providers, chrome, tokens
│   ├── pages/                  # The one page: the document bar, the panels, the editors
│   ├── features/               # export-document (PDF, LaTeX, Word)
│   ├── entities/
│   │   ├── resume/             # Document model, storage, geometry, presets, preview
│   │   └── portfolio/          # The imported snapshot and the repository that supplies one
│   └── shared/                 # contract, config, lib, ui, testing
│
└── tests/                      # Vitest suites mirroring the src structure
    ├── setup.ts                # Refuses any connection that would leave the loopback
    └── src/
```

## The portfolio bridge

Content arrives exclusively as a `portfolio.json` file exported by the ecosystem's admin
panel, in the versioned `vita-portfolio` format. Three modules carry it.

| Module | Role |
| --- | --- |
| `src/entities/portfolio/source.ts` | Validates an imported file and persists it under `os_resume_portfolio` |
| `src/entities/portfolio/usePortfolio.ts` | Holds the snapshot for the UI |
| `src/shared/contract/portfolio.ts` | The app's **own copy of the contract**, whose `format` and `version` fields keep it honest against the exporter |

A snapshot arriving as a file is checked whole by `isPortfolioSnapshot` before it is
persisted or read back, and a file that fails says so in words the owner can act on.
The repository path is checked per item instead: seed files fetched from a site
repository are rebuilt into items one at a time, and each one now passes through
`validatePortfolioItem`, which throws a `PortfolioContractError` naming the fetched
file rather than asserting the shape. With no import, New
creates blank documents and Sync is disabled with guidance.

## Data model and sync

A `ResumeDocument` (`src/entities/resume/model.ts`) is `{ personal, sections[], style }` plus
metadata; each section holds entries whose `sourceId` links back to the portfolio item.

Documents live in localStorage under two keys, managed by `src/entities/resume/store.ts`
through the `useResumes` hook.

| Key | Holds |
| --- | --- |
| `os_resumes` | Every document, as one list |
| `os_resumes_active` | The id of the document open in the builder |

The hook saves the
collection only once it differs from what the first read returned, so a visit that changes
nothing never writes. A store that does not parse to a list reads as no documents, and the
builder names its key in a notice until the first change saves over it
([decision 0023, Name an unreadable document store on the builder](decisions/0023-name-an-unreadable-document-store-on-the-builder.md)).

`createDocument(kind, now, snapshot)` builds a Resume or CV from
`DEFAULT_SECTION_SPECS[kind]` (`lib/resumeDefaults.ts`); the two kinds differ only in that
default set. `syncFromPortfolio(doc, now, snapshot)` refreshes synced sections by merging
on `sourceId`: surviving entries keep their hidden flag and order, removed items drop, new
items append, and custom sections, style, section order, visibility, and headings are all
preserved. Structure and style are yours while content tracks the portfolio.

## Preview and export

Page sizes come from one catalog (PAGE_DIMS in src/entities/resume/model.ts: A3, A4, A5,
Letter, Legal) that the preview, the PDF print window, the LaTeX class options, and the
Word page setup all read, so the dashed cut guides drawn in the preview sit exactly where
the printed page ends. A toolbar above the sheet reads out the format and the live page
count.

Entry descriptions are HTML (alignment and underline survive, which Markdown cannot
represent), edited via `ResumeRichText` and seeded from Markdown through Showdown. The
editor hands over only what a person changed, with ordinary spaces, and a description kept
from the time it wrote non-breaking ones is mended as it is read.
`preview/ResumePreview.tsx` renders the A4 page; `previewStyles.ts` maps a `ResumeStyle` to
CSS. The `.resume-page` is an always-white document, deliberately independent of the app
theme tokens.

Export (`src/features/export-document/`) is dependency-free in three formats: **PDF** (opens the
rendered page in a clean print window), **LaTeX** (a `.tex` file compilable with
`pdflatex`), and **Word** (a `.doc` via Word-compatible HTML).

## Licensing posture

Everything the app ships or names is permissively licensed, matching the sister repos:
the dependencies are MIT, ISC, BSD, or Apache, the document font catalog is entirely SIL
OFL or Apache 2.0 families loaded from Google Fonts at runtime, and the sample portrait
in the template cards is the ecosystem's own hand-drawn SVG. No proprietary font is
named anywhere, so documents render identically on every machine.

## Known constraints

- Everything is client-side; clearing browser storage deletes all documents.
- The imported snapshot is a point-in-time copy, so content edits in the ecosystem require a
  re-export and re-import, which is the deliberate cross-repo contract.
- Framer `Reorder` drag does not respond to synthetic test events; drive it with native
  `PointerEvent`s when testing.

## Adopting the owner's look

An imported portfolio.json may carry the owner's palette (the contract's optional
`palette` field). When it does, `shared/lib/palette.ts` applies it to the builder chrome as an
override style tag, persists it per browser, and re-applies it on boot, so the app keeps
matching the site between launches; clearing the imported portfolio clears the look too.
The `.resume-page` preview stays token-independent regardless. The Import button routes by
shape: a portfolio feeds content, and a previously exported Document (.json) comes back as
a new document with its styling intact.

## Testing

Five rules hold however broad the suite is. Suites live in `tests/`, mirroring the source
tree, one suite named after the unit it covers. A collaborator is replaced only at an
architectural seam, by a hand-written fake satisfying the contract it stands in for, never by
mocking a module's internals, since a test bound to an implementation voids the
substitutability the layering exists to provide. And no coverage threshold is imposed, because
a percentage gate buys assertions that assert nothing, so breadth stays a judgment call while
placement and substitution do not. And a test is proved by the failure it catches, named
before it is written, watched failing against a mutation after, and watched failing again when
the fix it guards is reverted, because a test that has never failed has proved only that it
runs. And no request leaves the loopback, `tests/setup.ts` refusing any connection to another
host before its socket opens and a test that must reach a host naming it in the open, because
an adapter that resolves its credentials from the environment is a working adapter on a
machine that has them. The suite runs in a shuffled order under a seed the run prints, so a
test that leans on its neighbor fails on the day it is written. `vite.config.ts` gives a case a
minute, because a case ends as soon as it is done, so the long limit costs a passing suite
nothing and a short one fails a sound suite on a busy machine.

The suites here are characterization and unit tests over the resume service, its headings,
pagination, and region presets, the portfolio source, a real snapshot, the export parity, the
description editor, the sanitizer, and the month library. The reasoning behind the rules is recorded in
[decision 0009, Adopt the style's test contract](decisions/0009-adopt-the-styles-test-contract.md),
and the rules themselves are owned by the style.

The workflow runs the suite as one job a share, beside the check job, through the test runner's
own `--shard`, and its list holds one share here. A share is added while the slowest test job
still outlasts the check job and no further, since past that point it buys only its own setup.
The times come from this repository's own runs, and the record of the change states them.

## Exemplars

The map says where things live; these files say how they read. An artifact of a kind listed
here is cut from its exemplar and rewritten, never written fresh from the rule, because the
rule names what must exist and only these bytes carry the dialect.

- The document model and its store: `src/entities/resume/model.ts` and `store.ts`.
- A pure preset table with the functions that apply it: `src/entities/resume/regions.ts`.
- The layout contract every renderer reads: `src/entities/resume/layout.ts`.
- A parity suite: `tests/src/features/export-document/parity.test.ts`, and a unit suite: `tests/src/entities/resume/headings.test.ts`.
- A decision record: `docs/decisions/0012-preset-the-cv-by-region-and-field.md`.
