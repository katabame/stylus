# CLAUDE.md

`@katabame/stylus` is an independent fork of [Stylus](https://github.com/stylus/stylus) for modern environments (Node.js >= 22, Deno 2). It is not developed upstream: don't open PRs against stylus/stylus or cite upstream issue numbers as this project's.

- Modern CSS syntax is passed through (`@layer`, `@container`, `@scope`, `@starting-style`, media query ranges, CSS Color 4, `color-mix()`, `if()`, custom properties with arbitrary values...). Arithmetic the browser has to resolve becomes `calc()`. CSS math functions with arguments of different units (`min(92vw, 50vh)`) are kept as they are.
- Legacy support is dropped on purpose: no vendor prefixes (`vendors = official`), so `@keyframes` is output once, unprefixed.
- Breaking changes are acceptable when they are documented in `Changelog.md` (and in `docs/docs/` when they change the language).
- Existing `.styl` files and plugins should keep working: compare with upstream `stylus@0.64.0` when changing behavior.
- Keep the credits: the original MIT copyright notices in `LICENSE`, the upstream contributors in `package.json` and the credits in `Readme.md`.

## Commands

```bash
npm install
npm test                                     # mocha, all suites (--bail)
npx mocha test/run.js --require chai -g "atrules modern"   # one case (`.` and `-` of names are spaces)
npx tsc -p test/types                        # type definitions (needs typescript@7, @types/node)
node bm.js                                   # benchmark
deno run -A deno/test.ts                     # Deno (after `deno install`)
```

`deno install` rewrites `node_modules` in Deno's layout: `npm test` still works, but `npm ls` reports invalid packages until `npm install`.

CI (`.github/workflows/ci.yml`) runs the tests on Node.js 22/24/26 × Ubuntu/macOS/Windows, Deno 2, the types, the benchmark, a yarn install check and coverage. macOS jobs are sometimes `cancelled` with "The job was not acquired by Runner" (GitHub's runner capacity, not a test failure): check the job's annotations and re-run it.

## Architecture

`lib/renderer.js` drives the pipeline: Lexer → Parser → Evaluator → Normalizer → Compiler (or SourceMapper).

- `lib/lexer.js`: preprocesses the source in the constructor (joins continued lines, CSS `if()` branches, multi-line custom property values), then emits tokens.
- `lib/parser.js`: builds `lib/nodes/`. Selectors and properties are ambiguous in the indented syntax: `looksLikeSelector()` and `selectorToken()` decide with lookahead heuristics. `{...}` on one line is interpolation unless it looks like a block.
- `lib/visitor/evaluator.js`: evaluates expressions, mixins, functions and imports. Built-in functions are JS functions in `lib/functions/*.js` or defined in `lib/functions/index.styl` (marked `fn.builtin` on import; don't rely on `filename`).
- `lib/visitor/normalizer.js`: bubbles at-rules out of selectors, hoists imports, merges nested media queries with `QueryList#merge()` / `Query#merge()` (as Sass does): `undefined` when no media matches both (dropped), `Query.UNREPRESENTABLE` when they can't be a single query (kept nested, with the media queries within).
- `lib/visitor/compiler.js`: outputs CSS. `lib/visitor/sourcemapper.js` extends it.
- `lib/visitor/deps-resolver.js`: `stylus().deps()`, used by bundlers (Parcel) before compiling. It must not fail on any node that `render()` accepts.
- `lib/convert/css.js`: `stylus.convertCSS()` (CSS → Stylus), based on `@adobe/css-tools`.
- `lib/middleware.js`: Connect middleware. Request paths must stay inside `src` / `dest`.
- `index.d.ts`: TypeScript definitions of the public API, checked by `test/types/`.

Gotchas:

- `Parser.cache` is shared by the whole process and keyed by content only: cached nodes keep the `filename` they were first parsed with. Tests touching it must save and restore it.
- At-rules can have no block (`@layer a, b;`, `@custom-media`): check `node.block` before visiting it.
- `/` in property values is a separator (`font: 12px/1.5`); divisions need parentheses.
- Use `utils.parseURL()`, not `url.parse()` (deprecated, warns on Node.js 26).
- Upstream behaviors that look like bugs but are documented: `\` escapes characters in selectors too (`.sm\:flex` outputs `.sm:flex`; write `\\` to keep a backslash), and `@extend` within `@media` extends the selector outside of the media query.

## Tests

- `test/cases/<name>.styl` → `<name>.css`: integration cases, compiled with `test/images` and `test/cases/import.basic` in the paths. Name new cases after the feature (`atrules.modern`, `media.range`...); don't overwrite an existing case.
- `test/converter/`, `test/deps-resolver/` (`<name>.styl` → `<name>.deps`), `test/sourcemap/`: the other suites in `test/run.js`.
- `test/*.js`: unit tests (errors on broken input, URL parsing, the built-in cache), `test/middleware/`.
- `.gitignore` ignores directories named `css`: fixtures in such directories aren't committed.
- Add a regression test for every fix and check that it fails without the fix.
- Some expected outputs keep upstream bugs (`media.complex` lacked a media query): when a fix changes an existing case, check that the new output is the correct one and say so in the PR.
- To find bugs, compile all the cases with each option (`compress`, `sourcemap`, `linenos`...) and with `deps()`, and compare with upstream `stylus@0.64.0` installed in a scratch directory.

## Workflow

- Work on a branch (`fix/...`, `feat/...`, `docs/...`), never directly on `main`. Commit, push and open PRs only when the user asks.
- Commits: Conventional Commits in English (`fix:`, `feat:`, `fix(deps):`, `docs:`, `chore:`), one change per commit.
- `Changelog.md`: add entries under `Unreleased` at the top (`  * fix: ...`), describing the user-visible behavior. Branches made from the same `main` conflict there: rebase on `origin/main` before pushing and keep all the entries.
- PR description: **What** / **Why** / **Checklist** sections.
- The user merges PRs.

### Release

1. On an up-to-date `main`: bump `version` in `package.json`, rename `Unreleased` to `<version> / <YYYY-MM-DD>` in `Changelog.md`, run `npm test`.
2. Commit `chore: release <version>`, add an annotated tag `v<version>` (`@katabame/stylus <version>`), push `main` and the tag.
3. Note the `npm pack --dry-run` shasum and create a draft GitHub release `v<version>` (install command, Fixes / Features, Full Changelog link).
4. The user runs `npm publish` in their own terminal (2FA needs an interactive terminal; an E404 on publish means the login expired: `npm login`).
5. Check that npm's `latest` and `dist.shasum` match, install the package in an empty directory to check it, then publish the GitHub release as Latest. The registry can take 1–2 minutes to serve a new version (E404 / `notarget` meanwhile): retry before reporting a failed publish.
