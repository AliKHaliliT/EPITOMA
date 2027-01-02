# Invariants

What must stay true about this builder, one row per claim, each bound to the holder that refuses a violation and graded by what its green is worth. The rulebook's section on the invariants ledger defines the columns and the five rungs; the docs audit holds that every holder is in the tree and prints every claim held by review alone on every run, and whether a claim is true stays with review.

| Claim | Held by | Rung |
| --- | --- | --- |
| Imports point downward only, from app through pages, features, and entities to shared, never back up. | `eslint.config.js` "Imports point downward only" | impossible |
| A slice is entered only through its `index.ts`. | `eslint.config.js` "Enter a slice through its index.ts" | impossible |
| Slices of one layer never import each other through the alias. | `eslint.config.js` "Slices of one layer never import each other" | impossible |
| No module outside `shared/config` and the portfolio entity reads `import.meta.env`. | `eslint.config.js` "Read the environment through shared/config" | impossible |
| No module outside the portfolio entity and `shared/config` calls `fetch`. | `eslint.config.js` "HTTP lives in its documented home" | impossible |
| Nothing in product code prints to the console. | `eslint.config.js` "no-console" | impossible |
| No raw palette class ships. | `scripts/audit-docs.mjs` "raw palette class" | impossible |
| Description HTML reaches the preview with no script, event handler, or `javascript:` link left in it. | `tests/src/shared/lib/sanitize.test.ts` "drops a script a record's markup carries" | listed cases |
| A description nobody touched in its editor is kept as it was written. | `tests/src/shared/ui/ResumeRichTextEditor.test.tsx` "says nothing while nobody has touched the text it opened" | listed cases |
| A description reaches the sheet with spaces its lines can break at. | `tests/src/shared/ui/ResumeRichTextEditor.test.tsx` "hands over typed words with spaces a line can break at" | listed cases |
| No test opens a connection to a host beyond this machine. | `tests/setup.ts` "refused a connection" | impossible |
| No comment in the tree defers work with a marker. | `eslint.config.js` "no-warning-comments" | impossible |
| No tracked text file carries an invisible character, a generated file apart. | `scripts/audit-docs.mjs` "checkInvisible" | impossible |
| No tracked text file holds a byte outside UTF-8, a generated file apart. | `scripts/audit-docs.mjs` "checkEncoding" | impossible |
| No two tracked names differ in capitals alone, and no two modules of a folder do once their endings are put aside, so the tree is the same on every system. | `scripts/audit-docs.mjs` "checkCapitals" | impossible |
| A word spelled in the other variety in living prose is named on every run where codespell is installed. | `scripts/audit-docs.mjs` "en-GB_to_en-US" | advised |
| No suite replaces a collaborator by patching a module's internals. | `scripts/audit-docs.mjs` "module mocking is banned" | impossible |
| An upstream entry carries no address, URL, email or absolute path, and no paragraph of one opens by saying what wrote it. | `scripts/audit-docs.mjs` "checkUpstream" | impossible |
| A record of this builder's own names the commit it is aligned to, the files its style carries verbatim stand as that alignment left them, and the alignment is within the horizon or postponed in writing by an entry that names that commit. | `scripts/audit-docs.mjs` "checkAlignment" | impossible |
| The upstream file stays in the tree while the last commit carries the style's records. | `scripts/audit-docs.mjs` "checkUpstreamKept" | impossible |
| Every install script the manifest approves belongs to a package the lock installs, at the version the lock installs. | `scripts/audit-docs.mjs` "checkApprovedScripts" | impossible |
| An edition below the snapshot holds no path the workshop withholds, and its silent version names nothing of the style. | `scripts/cut-edition.mjs` "proveSilent" | listed cases |
| A file stripped for an edition differs from its source in comments and docstrings alone. | `scripts/cut-edition.mjs` "proveStrips" | listed cases |
| A file that may be run and a symbolic link are still that in an edition committed as its cut says. | `scripts/cut-edition.mjs` "proveKinds" | listed cases |
| A save moves no branch and changes neither the index nor a file of the tree it saves. | `scripts/save-work.mjs` "proveUntouched" | listed cases |
| A save's branch that another hand has moved is never moved again by the session that made it. | `scripts/save-work.mjs` "proveOtherHands" | listed cases |
| Work brought back on another machine is the work that was saved. | `scripts/save-work.mjs` "proveBroughtBack" | listed cases |
| An imported file that is not a portfolio export is refused with a readable reason, and nothing is kept. | `tests/src/entities/portfolio/source.test.ts` "throws readable errors for invalid JSON and wrong formats" | listed cases |
| A stored portfolio that fails the contract reads as no portfolio instead of throwing. | `tests/src/entities/portfolio/source.test.ts` "ignores a malformed stored payload instead of throwing" | listed cases |
| A snapshot the site actually exported passes the contract this side validates against. | `tests/src/entities/portfolio/real-snapshot.test.ts` "satisfies the contract this side validates against" | listed cases |
| Sync refreshes a document's content while keeping its style, custom sections, hidden entries, and entry order. | `tests/src/entities/resume/store.test.ts` "preserves style, custom sections, per-entry hidden flags, and entry order" | listed cases |
| A saved document store that does not parse to a list reads as no documents, and its key is named. | `tests/src/entities/resume/store.test.ts` "names a store that does not parse, with its key and the parser's reason" | listed cases |
| An owner's own heading survives a change of the document's language. | `tests/src/entities/resume/headings.test.ts` "leaves an owner's own heading alone" | listed cases |
| A region preset never mutates the document it is applied to. | `tests/src/entities/resume/regions.test.ts` "never mutates the input" | listed cases |
| Pagination leaves no block straddling a page boundary, whatever offset the flow starts at. | `tests/src/entities/resume/pagination.test.ts` "keeps every block off a boundary, whatever offset the flow starts at" | listed cases |
| The LaTeX and Word exports follow the layout contract the preview reads. | `tests/src/features/export-document/parity.test.ts` "renderer follows the contract" | listed cases |
| A stored year outside the month picker's range is kept rather than dropped. | `tests/src/shared/lib/monthValue.test.ts` "keeps a stored year that falls outside the range" | listed cases |
| The sheet stays white and takes nothing from the app's theme tokens. | review | review |
| An unreadable document store stays in the browser, named by the builder's notice, until the first change saves over it. | review | review |
