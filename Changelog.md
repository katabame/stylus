Unreleased
===================
  * fix: `stylus -p` failed with `write ENOTCONN` on macOS when its output was closed early by the process that started it, e.g. an editor or a build tool

0.7.0 / 2026-12-03
===================
  * fix: minified nested CSS failed to parse (`unexpected "eos"`) when a rule starting with `&` follows another one: `.a{&:hover{b:c}&:focus{d:e}}`. Libraries such as daisyUI can be compiled
  * fix: `@media` within `@layer`, `@supports`, `@container`... within `@media` was moved out of the at-rule, which was lost: `@media print { @layer a { @media (hover) { ... } } }` output `@media print and (hover)` without the layer. So was `@media` within `@media` directly in an at-rule. They're now output nested
  * fix: `url()` with double quotes in its value, e.g. `url('data:image/svg+xml,<svg xmlns="...">')`, was output between double quotes, which is invalid CSS
  * fix: `compress` removed the unit of zeros where it's required: `clamp(0px, 5vw, 1rem)` (`clamp(0,5vw,1rem)` is invalid), custom properties (`--gap: 0px` used in `calc()`), fallback values, `@property` and units other than lengths (`0turn`, `0dppx`)
  * fix: `compress` removed the `;` between the declarations of an at-rule and its nested rules: `@page{margin:1cm@top-left{...}}`
  * fix: numbers in scientific notation were split: `1e5px` was output `1e 5px`
  * fix: `/` in the fallback value of `var()`, `env()` and `attr()` is a separator, as in property values: `var(--font, 12px/1.5 serif)` was computed as `8px serif`. Wrap divisions in parens: `var(--a, (n / 2))`
  * fix: custom properties whose value is only punctuation, e.g. `--leader: .` or `--separator: /`, failed to parse or were empty
  * fix: one-line blocks: `.a { mixin(); }`, `.a { @extend .b }` and empty nested rules (`.a { .b {} }`) failed to parse, and `if`, `unless` and `for` after a `;` applied to the declaration before it: `.a { b: c; if false { d: e } }` output nothing
  * fix: `&` within the strings of attribute selectors was replaced with the parent selector: `[href*="?a&b"]`
  * fix: `/*! */` comments of rules with declarations were output twice, within the rule and after it
  * fix: `stylus.convertCSS()` lost the backslashes of selectors (`.sm\:flex`), output vendor-prefixed `@keyframes` as unprefixed ones, and output empty rules as invalid Stylus. Empty rules are now dropped
  * fix: `type()` within `image-set()` was evaluated as the built-in function: `image-set("a.avif" type("image/avif"))` output `'string'` instead of the type
  * fix: `/` between the radii of `inset()`, `rect()` and `xywh()` was a division: `inset(0 round 10px / 20px)` output `inset(0 round 0.5px)`
  * fix: nested selectors with `:focus-visible`, `:focus-within`, `:user-invalid`, `:autofill`, `details:open`, `video:paused`... were parsed as properties: `button:focus-visible > .icon` within a rule failed or output `button: ;`
  * fix: in minified CSS, values named like a pseudo-class failed to parse: `a{scroll-marker-group:after}`
  * fix: nested blocks without indentation nor a space before `{` failed to parse (`expected "}", got "newline"`), and frames of `@keyframes` were dropped
  * fix: `@supports at-rule(@layer)` failed with an internal error
  * fix: Tailwind CSS: `--color-*: initial` and `a{@apply b c}` failed to parse, and `@variant` within a rule lost its selector
  * fix: `sin()`, `cos()` and `tan()` took angles in `turn` and `grad` as radians: `sin(0.25turn)` was 0.247 instead of 1
  * feat: `range()` with a negative step returns a descending list: `range(10, 1, -3)` is `10 7 4 1`. `range(1, 10, -1)` never ended
  * fix: built-in functions failed with internal errors (`Cannot read properties of undefined`): color functions like `alpha()` and `red()` with other values report them, `slice()` accepts lists with a single value, and `basename()`, `dirname()` and `extname()` accept identifiers
  * fix: line comments ending with `and` or `or` commented out the next line: `// this and` removed the declaration below
  * fix: source maps and error messages pointed to wrong lines after comments on the line of a declaration, and after selectors, lists and hashes on several lines with blank lines or comments between them
  * fix: variables whose value is their own name (`auto = auto`, `foo = convert('foo')`) failed with `Maximum call stack size exceeded` when used: they are the CSS keyword
  * fix: `--watch` didn't watch files whose first compilation failed
  * fix: `--sourcemap` with `--ext` linked a source map that doesn't exist
  * fix: the command line reports missing arguments and plugins without the JavaScript stack
  * fix: undefined mixins called with the result of a function, e.g. `gradient(rgba(0,0,0,.5))`, removed the declarations before them and output the colors
  * fix: `@require` of CSS files within a rule was lost when followed by `if`, `for` or a mixin
  * fix: rules with many `if`, `for` and mixins were evaluated again from their start after each of them, which took quadratic time
  * fix: an unclosed block with an interpolation (`.a { .{b} `) ran out of memory
  * fix: thousands of blank lines failed with `Maximum call stack size exceeded`, and took quadratic time
  * fix: internal errors of `@extend` outside of a rule, `not` and `?` without operand, blocks without selector, declarations without selector in nested media queries and `current-media()` outside of a block
  * fix: `define()` with arrow functions without parens (`x => x`) failed, default values and comments broke the names of the parameters, and rest parameters only got one argument
  * fix: inline source maps failed when the `filename` isn't on disk, e.g. with bundlers
  * fix: `json()` reads files with a byte order mark
  * fix: grid line names without a space before them failed to parse, as in minified CSS: `grid-template-columns:[a] 1fr[b]`
  * fix: declarations without value broke the next one: `color: ; width: 1px` output `color` and `width: 1px` without separator. They are dropped
  * fix: undefined block mixins (`+foo()`) output `foo()`, which broke the next declaration or rule, and the previous one with `compress`. They output nothing, like `foo()`
  * fix: values on several lines failed to parse with tabs, when a `,` was followed by a tab or a blank line
  * fix: `compress` output rounding errors: `.30000000000000004px` instead of `.3px`
  * fix: rules extending themselves or each other failed with `Maximum call stack size exceeded`
  * fix: `b: [1]` failed with an internal error
  * fix: rules after an indented `@block` failed to parse (`foo = @block` without braces)
  * fix: `deps()` missed or confused files with the same name in different directories (`@import 'text'` found `normalize/text.styl` instead of `text/index.styl`), and missed files of packages imported with their extension
  * fix: `filter: progid:...` failed to parse
  * fix: `deno.lock` is no longer published in the package
  * fix: assignments to a value (`1px = 2`) failed with an internal error or output a wrong value
  * fix: rendering with the same `options` object was slower each time (6ms, then 38ms after 200 renders): it's no longer changed
  * fix: rendering again with the same renderer kept the changes to the values given to `define()`, e.g. with `push()`, and added its plugins, imports and paths again
  * fix: errors of plugins and of the `compile` function of the middleware were thrown instead of given to the callback, which could stop the server
  * fix: the memory cache kept the keys of the entries it removed

0.6.1 / 2026-12-03
===================
  * fix: units of CSS Values 4 (`cqi`, `cqw`... `lh`, `rlh`, `cap`, `ic`, `rex`, `rch`, `rcap`, `ric`, `Q`) after a parenthesized expression were output with a space: `(n)cqi` was `3 cqi`
  * fix: `null` values of `json()` files were empty objects with `{ hash: true }` (`typeof()` was `'object'`), and didn't define their variable without it
  * fix: media queries nested within a media query of a selector were output after the following media queries of the selector, which changed the cascade: in `.a` with `@media (min-width: 1px)` containing `@media (orientation: landscape)`, followed by `@media print`, the landscape rule came after the print rule
  * fix: `stylus.convertCSS()` output the margin boxes of `@page` (`@top-left`...) as `@page-margin-box top-left`
  * fix: `stylus --css` reports invalid CSS as `ParseError: <file>:<line>:<column>: <reason>`; from stdin, it failed with an unhandled error that printed the minified source of `@adobe/css-tools`
  * fix: `stylus.middleware()` didn't compile files whose URL is percent-encoded, such as names with spaces or non-ASCII characters (`/my%20file.css` looked for `my%20file.styl`)
  * fix: `stylus().deps()` failed with `Maximum call stack size exceeded` on recursive functions, and with a `TypeError` on imports of computed paths (`@import dir + '/file'`), which are skipped
  * fix: interpolated colors were empty: `for c in red blue` with `.text-{c}` output `.text-` twice, now `.text-red` and `.text-blue` (also in property names and `@keyframes` names); other colors are interpolated as written (`#abc`) or as computed
  * fix: custom property names starting with an interpolation, `--{name}: value`, failed to parse (`expected ":", got "}"`); `--color-{name}` already worked
  * fix: interpolations within a block on one line failed to parse: `.a { border-{side}: 0 }` (`expected ":", got "}"`), while the same block on several lines worked
  * fix: nested media queries that can't be merged into a single query are output nested (`@media not print { @media (hover) { ... } }`); they were dropped, e.g. `@media (hover)` within `@media not print`. Media queries are merged as Sass does: `screen` within `all` is `screen` (it was dropped), and `not screen and (a)` within `not screen and (b)` is kept nested (it was merged into `not screen and (a) and (b)`, which matches other media)

0.6.0 / 2026-12-02
===================
  * feat: `@import` of a package looks up `node_modules` in the parent directories of the importing file too, like Node.js (a file in `src/` couldn't import packages of the project's `node_modules`), and imports files of packages: `@import 'pkg/sub/file'` (`node_modules/pkg/sub/file.styl`) and subpath `exports` (`"./theme": { "style": "./src/theme.styl" }`, `"./themes/*"`)
  * fix: hues in `turn`, `rad` or `grad` were taken as degrees by `hsl()`, `hsla()`, `hue()`, `spin()` and color arithmetic: `hsl(0.5turn, 50%, 50%)` was red instead of cyan, and `red + 0.5turn` added 0.5 to each channel
  * feat: `image-size()` supports WebP images (lossy, lossless and extended) and JPEG with any start of frame (e.g. arithmetic coding), and uses the `viewBox` of SVG images without `width` / `height` or with dimensions in percent (`width="100%"` was 100px)
  * feat: `embedurl()` knows the mime types of `.avif` and `.otf` files, which were output as `url()` to the file

0.5.5 / 2026-12-02
===================
  * perf: the preprocessing of the source was quadratic in its size: compiling a 40,000-line file took 2.3s, 1.6s of it before parsing, now 0.7s in all
  * perf: faster compilation of any file (~10–15%): visit method and node names are cached, fewer strings are built while lexing and clamping colors
  * fix: rules whose selector is the name of an `Object` property, e.g. `toString` or `constructor`, were dropped from the output
  * fix: `stylus -p` exits quietly when its output is closed early (e.g. piped to `head`), instead of failing with an unhandled `EPIPE` error
  * fix: the CLI reports Stylus errors (`ParseError`...) and missing files without the JavaScript stack, which is kept for internal errors
  * fix: `stylus --quiet` no longer logs the compiled files and source maps, only errors
  * fix: `stylus --interactive` highlighted the digits of colors and strings as numbers (`#ff1a1a`)
  * fix: `--line-numbers` and `--firebug` no longer add debug info for the built-in functions, imports and function definitions, only for the rules
  * fix: `stylus.middleware()` didn't compile files in directories whose name contains `.css` (`/my.css-dir/a.css` looked for `my.styl-dir/a.css`)

0.5.4 / 2026-12-01
===================
  * fix: subscripts in custom property values (`--x: list[0]`, `--y: c[1][0]`, `--z: fn()[0]`) are evaluated again, as in upstream Stylus; they were kept as is since 0.2.0. Other brackets (`--grid: [a] 1fr [b]`, `--list: [1, 2]`) are still kept as is, but a `[` right after an identifier is now a subscript: write `--sel: unquote('a[href]')` to keep such a value

0.5.3 / 2026-12-01
===================
  * fix: in the indented syntax, a value on the lines following `property:` (e.g. `grid-template-areas:` with one line per row, or `--shadow:` with values not separated by commas) was silently dropped with its declaration. Comment lines within such values are ignored, and `foo:` lines within `/* */` comments are no longer joined
  * fix: in the indented syntax, a value continued on more indented lines, e.g. `margin: 1px` followed by `2px`, failed with `unexpected "indent"`. Lines followed by more indented ones (a selector indented by mistake) still fail. Properties without a colon (`margin 1px`) can't be told apart from selectors and are unchanged
  * fix: strings containing escaped quotes, e.g. `content: "\""` or `[title='it\'s']`, failed to parse
  * fix: unquoted data URIs, e.g. `url(data:image/png;base64,...)` or `url(data:image/svg+xml;...)`, failed to parse

0.5.2 / 2026-11-29
===================
  * fix: `deps()` failed with `Cannot read properties of undefined (reading 'nodeName')` on at-rules without a block, e.g. `@layer a, b;` or `@custom-media`. Bundlers resolving dependencies with it (Parcel) hung on such files
  * fix: one-line blocks starting with an at-rule, e.g. `@layer base { @import 'a'; }` or `@container (width > 40em) { @layer wide; }`, were parsed as selector interpolation and failed
  * fix: `@media`, `@supports`... containing only at-rule statements, e.g. `@media print { @layer a, b; }`, were dropped from the output

0.5.1 / 2026-11-27
===================
  * fix: CSS math functions with arguments the browser has to resolve (e.g. `min(92vw, 50vh)`) were computed by Stylus when the built-in functions had been parsed before with another file name, as bundlers do while collecting dependencies (Parcel). Built-in functions are now recognized regardless of the parse cache

0.5.0 / 2026-11-27
===================
  * fix: source maps: the lines of multi-line values (e.g. `--rules: { ... }`) were counted twice, shifting all the following mappings, `@media` with queries on several lines mapped to the last line, and a spurious mapping was added at the end of each property
  * fix: `stylus --watch` reports a file missing while it's being saved (editors writing and renaming files) instead of exiting, and no longer watches the built-in functions file
  * feat: TypeScript definitions (`index.d.ts`) for the API: `stylus()`, the renderer methods and options, `render()`, `middleware()`, `url()`, `resolver()`, `convertCSS()`
  * fix: `@import '<package>'` finds the stylesheet of CSS packages: their `main` is used only when it's a `.styl` or `.css` file, else their `style` field or `style` export. `@import 'bootstrap'`, `'tailwindcss'` and `'open-props'` imported JavaScript or failed, and `'bulma'` imported its Sass entry
  * fix: with `hoist atrules`, `@layer` statements before the first rule are kept before the imports following them: moving `@import url(a.css) layer(b)` above `@layer a, b;` changed the layer priority
  * fix: no `url.parse()` deprecation warning (DEP0169) on Node.js 26 when using `url()` (`stylus.url()`), `stylus.resolver()` or `stylus.middleware()`. The middleware uses the WHATWG `URL`, which also resolves `..` in request paths

0.4.0 / 2026-11-27
===================
  * **security**: `stylus.middleware()` compiled `.styl` files outside of `src` and wrote CSS outside of `dest` for request paths containing `..` (e.g. `/../outside.css`). Such paths are now ignored
  * fix: broken input fails with a `ParseError` instead of an internal error: unclosed strings, binary operators missing an operand (`a <` at the end of a line, `&& b`, `= 1`), found by fuzzing
  * fix: the parser hung on an unclosed attribute selector at the end of the input (`input[typ`), e.g. while editing in watch mode
  * perf: `@import` paths without glob syntax are looked up directly instead of with `glob` (compiling the nib, kouto-swiss and rupture test cases is ~25% faster than upstream Stylus 0.64.0)
  * feat: `stylus --css` / `convertCSS()` supports modern CSS: CSS nesting, `@layer`, `@container`, `@scope`, `@starting-style`, `@property`, `@custom-media` and other at-rules, and multi-line values (all 532 files of 9 CSS frameworks now convert and compile back without losing declarations, 390 before)
  * chore: update @adobe/css-tools from 4.3 to 5.0, which parses modern CSS (4.5 takes minutes on large files)
  * fix: multi-line custom property values were broken in 0.3.0 (`--shadow:` followed by the value on the next lines)
  * fix: values continued on several lines until `;`, lines starting with `;`, newlines within parens and lines ending with `and` / `or`
  * fix: minified CSS: rules following `}` on the same line (`a{b:c}p{c:d}`), `@keyframes` followed by rules
  * fix: `<=` / `>=` in at-rule preludes (`@container (width >= 400px)`, `@custom-media`)
  * fix: custom property names starting with a digit (`--00-l`)
  * fix: `in <color space>` is a CSS keyword (`linear-gradient(to right in oklab, ...)` was evaluated as the `in` operator)
  * fix: `@keyframes` are output where they are written instead of at the end of the block
  * fix: indentation of `@keyframes` and `@media` nested in other at-rules
  * fix: `em` and `rem` are added as the same unit in media queries (`@media (min-width: 40em + 1rem)` is `41em`, not `calc()`), as both are relative to the initial font size there

0.3.0 / 2026-11-27
===================
  * **breaking**: arithmetic the browser has to resolve outside CSS math functions now generates `calc()`: `100% - 10px` was compiled to `90%`, `1vw + 1rem` to `2vw`; they are now `calc(100% - 10px)` and `calc(1vw + 1rem)`. `var()` can be used in arithmetic too (`var(--gap) * 2`). Multiplying or dividing two dimensions keeps the previous behavior
  * feat: Stylus values are evaluated in CSS `if()` branches, and `{expr}` is interpolated in its conditions
  * fix: empty custom properties in the indented syntax (`--foo:` followed by a newline)
  * fix: arithmetic the browser has to resolve is kept within CSS math functions: `clamp(1rem, 1vw + 1rem, 2rem)` was compiled to `clamp(1rem, 2vw, 2rem)`, `abs(1px - 5%)` to `0.95px`, `calc-size(auto, size + 10px)` to `calc-size(auto, size10px)`
  * feat: CSS `@import` conditions: `layer()`, `supports()` and media queries (`supports(display: grid)` was output as `supports()`). Conditional CSS imports are not inlined with `include css`
  * feat: CSS `type()` in `attr()` (`attr(data-w type(<length>), 0px)`)
  * fix: whitespace before attribute selector flags (`[a="b" i]`) was dropped

0.2.0 / 2026-11-27
===================
  * **breaking**: legacy vendor prefixes are no longer generated: the default `vendors` is now `official`, so `@keyframes` aren't duplicated as `@-moz-` / `@-webkit-` / `@-o-keyframes`. Set `vendors = moz webkit o ms official` to restore the previous output
  * feat: CSS `if()` function (`if(style(...): a; media(...): b; else: c)`)
  * feat: custom properties with arbitrary values (`--x: { a: b }`, `--list: [1, 2]`) are kept as is
  * feat: Media Queries Level 4 conditions: `(a) or (b)`, `(not (a))`, `((a) or (b)) and (c)`
  * fix: `and` / `or` / `not` in `@container` and other at-rule preludes (`and` was output as `&&`)
  * fix: CSS grid line names (`[full-start] 1fr [full-end]`) were parsed as subscripts
  * fix: a `/` before `[` in property values (`grid-template: ... / [col] auto`) was dropped
  * fix: interpolated selectors containing commas dropped the following selectors
  * fix: empty custom properties (`--foo: ;`)
  * fix: built-in functions (`round()`, `s()`, `p()`...) no longer hijack properties of the same name
  * fix: `calc(a + b)` nested in another function call was output with double parentheses
  * chore: update glob to 14 to fix moderate vulnerabilities (GHSA-3g3m-2fjr-6pw4, GHSA-g3hv-75wg-m249)

0.1.0 / 2026-11-27 (@katabame/stylus)
===================
  * project forked from Stylus 0.64.0 and published as `@katabame/stylus`
  * require Node.js 22 or later; CI runs on Node.js 22 / 24 / 26 and Deno 2
  * feat: `@layer` statement lists (`@layer reset, base;`)
  * feat: `@container`, `@layer`, `@scope` and `@starting-style` bubble up when nested in selectors
  * feat: CSS `@scope (<start>) to (<end>)` at-rule
  * feat: media query range syntax and `not (<feature>)`
  * feat: `@supports selector(...)`, `font-tech()` and `font-format()`
  * feat: CSS Color 4 `/ <alpha>` syntax for `rgb()`, `hsl()`, `lab()`, `oklch()`... and `color-mix(in <space>, ...)`
  * fix: commas inside `:is()`, `:where()`, `:not()`... no longer split selectors
  * fix: `min()`, `max()`, `round()`, `abs()`... are passed through to CSS when they can't be computed (mixed units, `var()`, keywords)
  * fix: `min()` / `max()` accept more than two arguments

Stylus history
==============

0.64.0 / 2024-10-20
===================
  * drop node v14 support [#2899](https://github.com/stylus/stylus/pull/2899)
  * upgrading glob eliminates outdated dependency issues [#2899](https://github.com/stylus/stylus/pull/2899)

0.63.0 / 2024-03-05
===================
  * update vulnerable dependency [#2861](https://github.com/stylus/stylus/pull/2861)

0.62.0 / 2023-11-18
===================
  * fix: super call regression [#2843](https://github.com/stylus/stylus/pull/2843)

0.61.0 / 2023-11-04
===================
  * chore: drop support for NodeJS 10 and 12 [#2834](https://github.com/stylus/stylus/pull/2834)
  * fix: fix [CVE-2023-26364](https://github.com/advisories/GHSA-hpx4-r86g-5jrg)

0.60.0 / 2023-08-30
===================
  * feat: support [deno](https://deno.com) [#2813](https://github.com/stylus/stylus/pull/2813)

0.59.0 / 2022-08-13
===================
  * deps: switching from css to @adobe/css-tools [#2709](https://github.com/stylus/stylus/pull/2709)

0.58.1 / 2022-05-31
===================
  * fix: bin/stylus in npm packages contains windows style line endings [#2691](https://github.com/stylus/stylus/issues/2691)
  * ci: add yarn bin/stylus execute regression test [#2692](https://github.com/stylus/stylus/pull/2692)

0.58.0 / 2022-05-28
===================
  * feat: support full css level 4 logical combination selectors (`:is`, `:where`, `:not`, `:has`). [#2684](https://github.com/stylus/stylus/pull/2684)
  * deps: drop [`safer-buffer`](https://www.npmjs.com/package/safer-buffer). [#2682](https://github.com/stylus/stylus/pull/2682)
  * chore: ci add code coverage benchmark. [#2683](https://github.com/stylus/stylus/pull/2683)
  * chore: delete unused .gitmodules file. [#2687](https://github.com/stylus/stylus/pull/2687)
  * chore: remove unused require. [#2686](https://github.com/stylus/stylus/pull/2686)

0.57.0 / 2022-02-19
===================
  * Fix: remove lib-cov and outdated deps. [#2659](https://github.com/stylus/stylus/pull/2659)

0.56.0 / 2021-12-18
===================
  * Deps: upgrade debug version from v3 to v4. [#2643](https://github.com/stylus/stylus/pull/2643)
  * Deps: remove dependencies semver and mkdirp. [2641](https://github.com/stylus/stylus/pull/2641)
  * Fix: variable names beginning with a keyword and dash. [#2634](https://github.com/stylus/stylus/pull/2634)
  * Fix: @import url() error in dependency resolver. [#2632](https://github.com/stylus/stylus/pull/2632)

0.55.0 / 2021-09-04
===================

  * Fearure: Add deg and fr as exceptions for 0 value unit omission. [#2578](https://github.com/stylus/stylus/pull/2578)
  * Feature: Add inverse trigonometric functions as bifs. [#2186](https://github.com/stylus/stylus/pull/2186) closes [#1567](https://github.com/stylus/stylus/issues/1567)
  * Fix: Bug fixes of encoding png image in url lib function. [#2549](https://github.com/stylus/stylus/pull/2549)
  * Refactoring: Replace dependency css-parse with css. [#2554](https://github.com/stylus/stylus/pull/2554)

0.54.8 / 2020-07-16
===================

  * Feature: Patched Renderer.deps() to recognize identifiers as import paths. [#2519](https://github.com/stylus/stylus/pull/2519)
  * Fix: fix for Node v14 'Accessing non-existent property' errors [#2538](https://github.com/stylus/stylus/pull/2538) 
  * Fix: tests on windows [#2523](https://github.com/stylus/stylus/pull/2523) 
  * Fix: fixed an issue when running Stylus inside of an .asar archive [#2520](https://github.com/stylus/stylus/pull/2520)
  * Fix: fix property lookup negation [#2506](https://github.com/stylus/stylus/pull/2506) closes [#2485](https://github.com/stylus/stylus/issues/2485)

0.54.7 / 2019-08-21
===================

  * Fix: bug in hash access [#2484](https://github.com/stylus/stylus/pull/2484)

0.54.6 / 2019-08-19
===================

  * Feature: Extend length method to work with strings [#2110](https://github.com/stylus/stylus/pull/2110)
  * Feature: add quiet flag to have a more "quiet" output. [#2088](https://github.com/stylus/stylus/pull/2088)
  * Feature: Support for cssnext nested at-rule syntax (apply, nested) [#2335](https://github.com/stylus/stylus/pull/2335)
  * Feature: Make prefix-classes work with partial and range refs in selectors [#2278](https://github.com/stylus/stylus/pull/2278) 
  * Feature: Extend in block level import [#2270](https://github.com/stylus/stylus/pull/2270)
  * chore: Use mkdir() recursive option instead of mkdirp() [#2426](https://github.com/stylus/stylus/pull/2426)
  * chore: Define function arguments explicitly [#2417](https://github.com/stylus/stylus/pull/2417)
  * Fix issue with cos & sin not stripping rad unit. [#2284](https://github.com/stylus/stylus/pull/2284)
  * Fix: handle empty at-rules [#2416](https://github.com/stylus/stylus/pull/2416)
  * Fix: Do not use the deprecated Buffer() constructor [#2424](https://github.com/stylus/stylus/pull/2424)
  * Fix: 'imports' couldn't be set as a option [#2425](https://github.com/stylus/stylus/pull/2411) closes [#2411](https://github.com/stylus/stylus/pull/2411)
  * Fix: no such directory error in Stylus Executable [#2421](https://github.com/stylus/stylus/pull/2421)
  * Fix: define column for mixin [#2456](https://github.com/stylus/stylus/pull/2456)
  * Fix: work with hash [#2453](https://github.com/stylus/stylus/pull/2453)
  * Fix: check whether captureStackTrace exists [#2394](https://github.com/stylus/stylus/pull/2394)



0.54.5 / 2016-04-28
===================

  * Fix: [CLI] Correct console output for Node 6.0

0.54.4 / 2016-04-27
===================

  * Fix: Correct extname checks for Node 6.0

0.54.3 / 2016-04-26
===================

  * Fix: Proper embedurl encoding for svg files with a hash.
  * Fix: Validate this.dest before using path.extname.
  * Fix: Update node-glob version.

0.54.2 / 2016-03-11
===================

  * Fix: False-positive import loop with empty imported file.

0.54.0 / 2016-03-05
===================

  * Feature: Added initial reference selector.
  * Feature: New `embedurl()` bif with optional utf8 uncoding support for SVG.
  * Feature: New `index()` bif.
  * Feature: New `percentage()` bif.
  * Feature: New `slice()` bif, #2115.
  * Feature: Support for UTF-8 encoding of urls, #2084.
  * Feature: Added `global` flag to `define()` function.
  * Feature: `match()` bif now returns the matched values instead of a boolean, #2109.
  * Feature: Added an optional `flags` argument to `match()` bif, #2109.
  * Docs: Added basic “getting started” to Readme, #2073.
  * Docs: Updated information about error reporting.
  * Fix: `selectors()` now returns proper subselectors.
  * Fix: No more unneeded spaces with partial reference selector using ranges.
  * Fix: Proper evaluating of the default arguments.
  * Fix: Evaluate variables in current-media function.
  * Fix: Validate regexp flags for `match` function.
  * Fix: Proper conditional assignment and "define" method.
  * Fix: Proper relative paths in sourcemaps if --out flag is set to a filename.
  * Fix: Proper errors with `--include-css` and `--resolve-url` used concurrently.
  * Fix: [Evaluator] Support for function as a default argument for functions.
  * Fix: [Lexer] Proper multiline comments inside multiline expressions.
  * Fix: [JS API] Proper variables from options object inside expressions.
  * Fix: [Renderer] No more caching of parsed AST for deps-resolver.

0.53.0 / 2015-12-14
===================

  * Feature: Numeric partial references.
  * Feature: Relative references.
  * Feature: New `selectors()` bif.
  * Feature: Support for comma-separated lists as `selector()`'s arguments.
  * Docs: Reworked contribution guidelines.
  * Docs: Added Contributor Code of Conduct.
  * Fix: Support for multiple consecutive parent references.
  * Fix: Proper removal of parent references at the root when combinators are present.
  * Fix: Don't add space before unknown units.
  * Fix: Allow comma-separated lists in `@supports` value.
  * Fix: No more error message for "assertType" without parameter name.
  * Fix: Proper middleware overlap function on windows. Thanks to #2029 by @bcomnes.
  * Fix: Better absolute path detection for Windows. Thanks to #2033 by @mlohbihler.
  * Refactoring: Moved bifs to separate files.


0.52.4 / 2015-09-04
===================

  * Fix: Revert changes in "looksLikeSelector" method.

0.52.3 / 2015-09-04
===================

  * Fix: Another parsing regression.

0.52.2 / 2015-09-03
===================

  * Fix: A parsing regression.

0.52.1 / 2015-09-03
===================

  * Fix: Correct line numbers in error messages for files with CSS comments.
  * Fix: Better absolute urls detection.
  * Fix: Added type assertions to "substr", "split" and "replace" bifs.
  * Fix: Atrules parsing with a block at a new line.
  * Fix: Bug with commented indented lines at the end of a file.
  * Fix: Stylus error messages for Node 0.12+.
  * Fix: A bug with arguments cloning.

0.52.0 / 2015-07-19
===================

  * Feature: new url resolver without url checks (`--resolve-url-nocheck`).
  * Feature: New option to json bif ("leave-strings").
  * Feature: New option to json bif ("optional").
  * Feature: Adding utf-8 charset to inline sourcemap.
  * Feature: allow inline CSS comments inside value.
  * Fix: shouldn't fail to compile in strict mode, #1923.
  * Fix: Paths should be normalized for windows support, #1954.
  * Fix: Proper parsing of selector groups with placeholder and color-like ID.
  * Fix: Proper import loop detection.
  * Fix: Correct output of namespaces and charsets inside imports.
  * Fix: Indented comments shouldn't cause errors.
  * Fix: Proper way of parsing lists in "convert" bif.
  * Fix: Proper comma escaping in an object interpolation.
  * Fix: Allow no whitespace between keyframes name and the following curly brace.

0.51.1 / 2015-04-28
===================

  * Fixed `;` at the end of blockless unknown at-rules.
  * Fixed float units convertion by `convert` bif.

0.51.0 / 2015-04-23
===================

  * Added support for cascading extend.
  * Added "transparent" as a named color.
  * Added support for blockless unknown at-rules.
  * Made math more strict.
  * Fixed bug with extending nested placeholder selectors inside MQ.
  * Fixed imports inside `@media` blocks.
  * Fixed url resolver to consider `--out` options.
  * Fixed parsing of multiple "else if" statements.
  * Fixed an edge case with recursive extend.
  * Fixed regression with nested media queries.
  * Fixed parsing of nested comments.
  * Fixed checking paths overlap if 'dest' is a function in middleware.

0.50.0 / 2015-02-05
===================

  * Added `!optional` directive for extending, #1757.
  * Added `selector-exists` bif, #1758.
  * Added `remove` bif for removing items from hashes.
  * Added optional recursive hash merging, #1771.
  * Added optional (`--hoist-atrules` flag) `@import` and `@charset` hoisting.
  * Added a way to output to specific file path with CLI, #1800.
  * Fixed regression with using `@media` inside `+cache`.
  * Fixed `resolve-url` for hash urls, #1778.
  * Fixed `mix` bif for differently transparent colors, #1792.
  * Fixed bug with postfix `&` without comma.
  * Fixed incorrectly imported functions defined in other files with nested @require.
  * Fixed duplicated selectors when extending into placeholders with MQ.
  * Fixed `filter: contrast()` error.
  * Fixed the cloning of cached nodes.
  * Fixed incorrect filenames included in source maps, #1812.
  * Fixed stripping of unsuppressed comments from nested blocks.
  * Fixed build error for multiple files, #1813.
  * Fixed error handling slightly.
  * Fixed (throwing error) edge case of watching and printing at the same time, #1798.
  * Fixed watch to log to std.err, #1796.
  * Fixed indent in complex rules at CSS to Stylus conversion, #1808.

0.49.3 / 2014-11-06
===================

  * Fixed regression with `block` keyword inside block mixin.

0.49.2 / 2014-10-14
===================

  * Fixed regression #1727 + small fixes for #1717.
  * Fixed nested selectors when using nested and bubbled media queries.
  * Fixed issue when mixin's block is used as part of a property value.
  * Fixed hardcoded `.styl` extension from CLI (added `extname` arg).

0.49.1 / 2014-09-24
===================

  * Fixed an output order of nested media queries.
  * Fixed regression with cached nodes.
  * Fixed support for `Woff2` and `WebP` mime-tipes, #1699.

0.49.0 / 2014-09-22
===================

  * Added a way to use plugins in stylus.render options, #1697.
  * Added LRU for memory caching.
  * Now returning literal CSS on parser error when `--resolve-url` is set.
  * Now not showing JS stack trace for stylus' `error()` calls.
  * Fixed inconsistent source maps' field orders.
  * Fixed bug with calling functions inside an inline loop.
  * Fixed bug with nested media queries inside a mixin.
  * Fixed bug with extending nested selector inside placeholder selector.
  * Fixed bug with alpha variable for hsla/rgba.
  * Fixed extending of rules inside unknown at-rules.
  * Fixed incorrect merging of media queries using variables.
  * Fixed bubbling for `@keyframes`.
  * Fixed incorrect `@supports` parsing.
  * Fixed `url()` support for `@namespace`.
  * Fixed incorrect filename and column information for cached nodes.
  * Fixed `--sourcemap-base` to be ignored when `--out` is present.
  * Fixed outputting sourcemap log message when `--print` was present.

0.48.1 / 2014-08-21
===================

  * Fixed sourcemap paths when `--out` flag is present, #1668.
  * Fixed the naming convention for maps: `.styl.map` => `.css.map`, #1668.

0.48.0 / 2014-08-20
===================

  * Added basic sourcemaps support, #1655.
  * Added info on columns for sourcemaps and better error reporting.
  * Added `globals` and `functions` keys to options object in JS API, #1653.
  * Added `rebeccapurple` named color.
  * Added `unicode-range` support (#1648).
  * Changed the behaviour of adding percents together to the more sane one, #1664.
  * Fixed bug with property lookup inside mixin block (#1645).
  * Fixed a bug with nested media queries inside mixins (#1643).
  * Fixed an `@extend` inside `@media` queries with multi-level selectors (#1658).
  * Fixed bug with cloning of an interpolated selector with comma (#1660).
  * Fixed bug with nested media queries in conditionals.
  * Fixed a bug with cached imports (#1641).
  * Fixed `@css` literal that generated `u+0085` characters instead of newlines (#1663).
  * Fixed escaped comma (`\,`) inside hashes (#1666).
  * Fixed a string representation of HSLA node to preserve `%` (#1439).
  * Fixed incorrect position of inline comments (#1597).
  * Fixed a bug with an apostrophe and a colon in a single-line comment (#1647).

0.47.3 / 2014-07-22
===================

  * Fixed support for schema-less urls inside `url()`.

0.47.2 / 2014-07-19
===================

  * Fixed comma-first multiline syntax, #1634.
  * Fixed hsla arguments for different color functions, #1619.
  * Fixed Bug with @media and placeholder selectors, #1625.
  * Fixed bug with nested media queries, 1620.
  * Fixed broken URL parsing for source and destination paths, #1613.

0.47.1 / 2014-07-02
===================

  * Fixed treatment of unknown pseudo-elements, #1608.
  * Fixed unit expression precedence error, #1611.

0.47.0 / 2014-07-01
===================

  * Added support for anonymous functions, #1580.
  * A lot of better color functions, #1526:
      * Added support for two arguments for `hsla`.
      * Added component setters (`red`, `hue`, `alpha` etc.).
      * Added `luminosity` bif.
      * Added `blend` bif.
      * Added `contrast` bif.
      * Added `transparentify` bif.
  * Added `list-separator` bif, #1576.
  * Added symlinks support to CLI, #1577.
  * Added idents and units coercion, #1605.
  * Fixed `@keyframes` parsing issue.
  * Fixed parse error when `{` is on a new line in at-rules.
  * Fixed an issue with multiline parsing.
  * Fixed another issue with cached imports, #1587.
  * Fixed illegal unary "%", missing left-hand operand, #1586.
  * Reverted #1527.

0.46.3 / 2014-06-09
===================

  * Fixed parse error, #1582.

0.46.2 / 2014-06-04
===================

  * Fixed regression with double writing of transparent mixin value, #1574.

0.46.1 / 2014-06-04
===================

  * Fixed regression with a root reference in interpolated selectors, #1573.

0.46.0 / 2014-06-03
===================

  * Added support for nested media queries, #1540.
  * Added `convert` built-in function, #1545.
  * Added negative index values support for subscripts, #1564.
  * Add short-circuit evaluation for logical operators, #1532.
  * Fixed the dropped commas in splat arguments, #1525.
  * Fixed double-writing the `@media` and other at-rules in mixins, #1535.
  * Fixed unit expression precedence error, #1537.
  * Fixed comments inside the property expressions, #1538.
  * Fixed handling of the `@css` and `unquote` inside groups, #1527.
  * Fixed incorrect line numbers on errors, #1543.
  * Fixed import cloning with cache, #1548.
  * Fixed cloning to preserve `property.literal`, #1558.
  * Fixed bifs arguments cloning bug, #1560.
  * Fixed bug with nested interpolated selectors with a comma, 1568.
  * Fixed `current-property` ignored in property lookup, #1565.
  * Fixed `current-property`'s value to be evaluated in the right context, #1562.
  * Fixed spaces and comments inside a hash declaration, #1554.
  * Fixed aliases for transparent mixins, #1557.
  * Fixed compilation fail when 'dest' path doesn't end with '/', #1541.
  * Fixed bug with CSS to Stylus `@keyframes` converting, #1549.

0.45.1 / 2014-05-16
===================

  * Fixed regression with `@require` and globbed paths inside functions, #1529.

0.45.0 / 2014-05-11
===================

  * Added support for more CSS-like syntax variants: indented code blocks, closing curly brace on the same line with props etc (as now ignoring meaningless tokens while parsing), #1506.
  * Added support for block-level `@import` and `@require`, #1495.
  * Added hash values support in `@media`, #1504.
  * Added coercion for pt units, #1483.
  * Added a way to escape `\` in a tag name, #1487.
  * Fixed trailing spaces and comments in the selector groups, #1499.
  * Fixed comments in the selector parts (now ignoring them), #1517.
  * Fixed bug with url string having a protocol, #1510.
  * Fixed bug with `@scope` and complex selectors, #1505.
  * Fixed the recursion with the `display: block` inside block mixins, #1515.
  * Fixed bug with current-property and block mixins, #1512.
  * Fixed bug with complex selectors in conditionals, #1500.
  * Fixed bug with `@media` bubbling and conditionals, #1518.
  * Fixed bug with newlines and comments in conditionals, #1520.
  * Fixed bug with the variable in the first line of mixin, #1502.
  * Fixed but with the variable right after iterating over an empty list, #1503.
  * Fixed bug with built-in function calls inside a hash assignment, #1488.
  * Fixed bug with `*` selector first in the group, #1498.
  * Fixed unnecessary bubbling for `@keyframes`, #1490.
  * Fixed bug with undefined `filename` on keyframes, #1485.

0.44.0 / 2014-04-23
===================

  * Major performance tuning and basic caching support, almost ⨉2 build time boost, #1428.
  * Added basic support for most at-rules, #1464.
  * Added `+cache` built-in mixin for caching the result of functions and mixins into placeholders, #1466.
  * Added `current-media()` bif that returns the string for the current media query, #1466.
  * Added `called-from` property in functions that contains the names of the functions from the call stack till the current one, #1466.
  * Added a way to escape commas and parent references inside selectors, #1413.
  * Removed the never needed `-ms-` prefix for keyframes.
  * Fixed rendering of multiple selectors inside interpolation, #1413.

0.43.1 / 2014-04-07
===================

  * Fixed regression with `only` keyword, #1460.

0.43.0 / 2014-04-05
===================

  * Added better support for media queries — interpolations, expressions in values and more, #1453.
  * Added `define` bif, #1382.
  * Add `--prefix` option for CLI and `+prefix-classes` mixin, #1420.
  * Added `--deps` flag to list the dependencies of the compiled file and stylus.deps function, #1429.
  * Added support for multiple selectors in `@extend`, #1419.
  * Added the support of the hash objects to `define`, #1444.
  * Fixed some floating point problems in maths, #1339.
  * Fixed the lost decimal part of units can when coercing from a string, #1387.
  * Fixed bug with hash lookup when a property name is the same as a name of local variable, #1433.
  * Fixed bug with the `+=` operator with strings, #1423.
  * Fixed a bug in recompiling of the files with `--watch`, #1435.
  * Fixed `default` value for `cursor` property (Temporally remove `default` from the pseudo-classes list), #1438.
  * Fixed the rendering of empty `@keyframes`, #1442.
  * Fixed parseColor for single digit integers in rgb(a) strings, #1447.
  * Fixed wrong named colors, #1450.


0.42.3 / 2014-03-03
==================

  * Fixed bug with pseudo-elements as part of the nested selector with a class, #1415.
  * Ignoring comments in REPL, #1390.
  * Fixed bug with print of the line numbers when node has empty `nodes` array, #1412.
  * Fixed bug with first argument for defaulted arguments, #1407.
  * Fixed compression of blocks with nested rules, #1396.
  * Fixed bug with importing of files with `.css` in the dirname, #1385.
  * Fixed eaten whitespace after selector with a keyword, #1383.

0.42.2 / 2014-01-30
==================

  * Added support for reverse ranges.
  * Fixed bug with an expression as arguments of function call.
  * Fixed bug with property lookup inside `@block`.
  * Fixed bug with parsing an attribute selector.
  * Fixed bug with `add-property` inside function call.
  * Fixed compiling to a directory with `.styl` in the name.
  * Fixed bug with missed `mtime` in middleware imports.
  * Fixed an incorrect line number in multi-line group selectors.
  * Fixed incorrect file path in win32 debug info, #1353.

0.42.1 / 2014-01-19
==================

  * Fixed color functions to fallback into literal CSS functions, #1340.
  * Fixed `@import` globbing with `--watch`.
  * Fixed Bug with units as part of the selector.
  * Fixed compiling with UTF-8 BOM.
  * Added Icons, and reorganization of graphics folder, #1346.

0.42.0 / 2014-01-06
==================

  * Added `@require`, #1287.
  * Added more lookup patterns for the `@import` and `@require`. Support Node.js modules, #1316.
  * Added file globbing, #1306 and #1013.
  * Added root reference, part of #1240.
  * Added basic support for `@block` entity, #1290.
  * Added string support for `selector()` bif, #1279.
  * Added options as an optional argument for `use()` bif, #1297.
  * Added some new colors shortcuts: grayscale, complement, tint & shade, #1308.
  * Fixed broken @media queries in logic blocks, #1289.
  * Fixed function call inside block mixin is on the `block` variable pass, #1285.
  * Fixed bug with `if` and color in array check, #1301.
  * Fixed bug with list of color keywords as default argument, #1294.
  * Fixed bug with property lookup in @media queries, #1315.
  * Now using `css-parse` instead of `CSSOM` for converting CSS -> Stylus, #1307.

0.41.3 / 2013-12-12
==================
  
  * Fixed regression for `selector`, #1278.

0.41.2 / 2013-12-10
==================
  
  * Fixed property lookup in blocks, #1273.
  * Fixed @extend in blocks, #1274.
  * Fixed if-else-if-else, #1276.

0.41.1 / 2013-12-08
==================

  * Fixed inaccessible local variable inside conditional which is inside a selector, #1267.
  * Fixed some minor issues with `selector()` interpolation, #1259.
  * Fixed missing hashes in base64 converted urls, #1263.
  * Fixed conditionals inside `@font-face`, #1268.

0.41.0 / 2013-11-30
==================

  * Added basic [block mixins](http://stylus-lang.com/docs/mixins.html#block-mixins) (`+foo`) with block interpolation (`block`), #1223.
  * Added [`selector()` bif](http://stylus-lang.com/docs/selectors.html#selector-bif), #1249.
  * Added [hash interpolation to blocks](http://stylus-lang.com/docs/hashes.html#interpolation), #1202.
  * Fixed parent reference in root context from returning `&`.
  * Fixed bug with double writing media blocks, 1ed44a81
  * Fixed a lot of regressions after hashes, #1230, #1236, #1237, #1248.

0.40.3 / 2013-11-16
==================

  * Fixed current-property to be available in function evaluation context, #1211.
  * Fixed another regression, #1215.

0.40.2 / 2013-11-12
==================

  * Fixed regression after the #1185, #1207.

0.40.1 / 2013-11-12
==================

  * Fixed assign to hashes using dot, #1201.
  * Fixed regression from the #1185.
  * Fixed precedence of the subscript operator, #1189.
  * Fixed imports in functions, #1192.
  * Fixed compressing of time units, #1204.

0.40.0 / 2013-11-05
==================

  * Allow multiple `end` event handlers + optional result css modification, #1180.
  * Added Support for proper hashes in json config, #1186.
  * Allow functions accept object literal as an argument, #1184.
  * Fixed another infinite loop (`a[` etc.), #1187.
  * Fixed bug in hashes subassigns with functions, #1181.
  * Fixed "is" attribute selectors fail, #1185.

0.39.4 / 2013-11-03
==================

  * Fixed another regression after #1150, #1183.

0.39.3 / 2013-11-01
==================

  * Fixed parse error in conditional statement without `()`, #1178.

0.39.2 / 2013-10-31
==================

  * Fixed other regressions after #1150, #1175.

0.39.1 / 2013-10-30
==================

  * Fixed regression after #1150, #1172.

0.39.0 / 2013-10-30
==================

  * Added basic hashes support, #1150.
  * Allow to inject Evaluator via Renderer's options, #1149.
  * Fixed infinite loop case, #1147.
  * Fixed Bug with `else if match`, #1154.
  * Fixed schemaless absolute urls for `url`, #1148.
  * Fixed urls in windows 7 for `--relative-url`, #1156.
  * Fixed calculation inside `calc` CSS function, #1133.
  * Fixed parsing shorthand colors from json config, #1158.

0.38.0 / 2013-09-24
==================

  * Fixed `push` not to modify the first element of another array, #1118.
  * Fixed property lookup from mixins, #1127.
  * Fixed support for `src` and `dest` in middleware, started tests for middleware #1143.
  * Fixed `--resolve-url` that removed tails from urls, #1126.
  * Fixed mime type for `.woff`, #1128.
  * Fixed `.toString` for undefined functions, #1119.
  * Fixed path overlap for non-string dest, #1115.
  * Fixed `path.resolve` for nonœ-true resolveURL, #1116.
  * Fixed sync return in `stylus.render()`, #1138.
  * Fixed duplicate calls from `this.calling`, #1122.

0.37.0 / 2013-08-19
==================

  * Added optional params to the json bif, #1102.
  * Added `--print` option to print CSS to stdout, #1108.
  * Fixed json bif to return literals for colours, #875.
  * Fixed include of the css files when `--resolve-url` is on, #1099.
  * Fixed error in negating variables, #1101.
  * Fixed bug in `p` function, #1111.
  * Fixed tests under windows, #1105.
  * Fixed regression after #1094, #1113.
  * Fixed regression after #983, #1098.

0.36.1 / 2013-08-06
==================

  * Fixed regression after #1090, #1094.

0.36.0 / 2013-08-01
==================

  * Added `substr`, `replace` and `split` bifs, #1088.
  * Added possibility to provide functions to src and dest, #930.
  * Added explicit expose for events, #898.
  * Added blocking and css manipulation possibility within 'end' event, #923.
  * Fixed unneeded code for imports, #1090.
  * Fixed mtime for literal imports, #983.
  * Fixed empty string as possible quote value for string node, #956.
  * Fixed non-symmetrical src and dest paths in middleware, #1037.

0.35.1 / 2013-07-29
==================

  * Fixed the support for progressive JPEGs in `image-size`, #1087.

0.35.0 / 2013-07-29
==================

  * Added jpeg and svg support to image-size, #1083.
  * Added `tan` trigonometric function, also `sin` and `cos` now  understand `deg` units.
  * Added fonts to data URI `url()` mimes, also the list of mimes is now configurable, #841, #1046.
  * Added base conversion for numbers, #714.
  * Fixes extends from nested mixins, #1084.
  * Fixes coercion error, #1082.

0.34.1 / 2013-07-12
==================

  * Fixed the regression after #865.

0.34.0 / 2013-07-12
==================

  * Added built-in `use()` function to extend Stylus from inside  of `.styl` files, #788.
  * Added optional resolver of relative urls, #1070.
  * Fixes incorrect imports lookup inside function call, #1069.
  * Fixes a lot of issues with trailing symbols in comments, #865.
  * Fixes brace on a newline CSS code style.
  * Some minor fixes to tmbundle: #975, #1033, #1034.
 
0.33.1 / 2013-06-30 
==================

  * Fixed the `exports.version` to always show an actual one.

0.33.0 / 2013-06-30 
==================

  * Added extendable placeholder selectors, #1014.
  * Added optional argument to `image-size` function, #812.
  * Fixed inline comments after selectors, #862.
  * Fixed a bug with empty block in CSS syntax, #712.
 
0.32.1 / 2013-02-27 
==================

  * fix issue on Windows where absolute path starts with two backslashes
  * fix extends within a loop.
  * fix: don't try to read absolute urls

0.32.0 / 2013-01-04 
==================

  * add sync api for #230 #691 #151
  * fix unsuppressed comments in nested imports
  * fix #911 Percentage calculation value not copied

0.31.0 / 2012-11-24 
==================

  * add support for rounding precision
  * fix extends with parent reference. Closes #879
  * fix importing of files with ".css" in the dirname
  * fix #619 Support slash in media  
  * fix #819 Extends generate duplicate selectors
  * fix #807 directory with `.styl` in the name and local install of stylus
  * fix #814 Add property function with media query
  * fix #828 Add 'x' unit for image-set (synonym to dppx).
  * fix #834 Percentage calculation not used when value is expression

0.30.1 / 2012-10-17 
==================

  * fix mozdocument nodes not getting visited during imports. Fixes #853

0.30.0 / 2012-10-15 
==================

  * add @-moz-document to the lexer and parser. Fixes #436
  * add --import for issue #485
  * fix @property lookup when a sibling is null
  * fix 'limit' file size option that was broken in 61a2cf
  * fix pseudo-selector properties. Closes #808

0.29.0 / 2012-08-15 
==================

  * add more features to the textmate bundle [paulmillr]
  * add `json()` BIF for loading variables from JSON files [geddesign]
  * fix for #790 allow trailing colon, comma etc in // comments [geddesign]

0.28.2 / 2012-07-15 
==================

  * fix extend in mixin. Closes #747, #748 and #751

0.28.1 / 2012-07-07 
==================

  * fix __@media__ cloning

0.28.0 / 2012-07-06 
==================

  * add suffix to `basename()` BIF
  * add `pathjoin()` BIF
  * add `basename()` BIF
  * add `dirname()` BIF
  * add `extname()` BIF
  * fix `@extend` in mixin. Closes #638

0.27.2 / 2012-06-19 
==================

  * Adding list of all css3 units
  * Fixed CSS to stylus conversion `!important` support
  * Fix last rule being ignored if empty indents at the end of the file
  * Fixes #425: Compiler hangs when the last property isn't followed by semicolon at the end of the document
  * Fixes #435: Can't concat array inside url()

0.27.1 / 2012-05-28 
==================

  * Fixes #698: incorrect function call within for with named argument [Tõnis Tiigi]
  * Fixes #676. Stylus incorrectly imports the .css files that are not in the same folder as the processed .styl file

0.27.0 / 2012-05-10 
==================

  * Added `add-property()` mixin support [jasonkuhrt]
  * Added % support for `fade-in()` and `fade-out()` [jasonkuhrt]
  * Added % support to `rgba()` [jasonkuhrt]
  * Fixed `.import()` - previously failed to mixin

0.26.1 / 2012-05-07 
==================

  * any node. Closes #657

0.26.0 / 2012-04-27 
==================

  * Added BIF shift [gravof]
  * Added BIF pop [gravof]
  * Added support for __@media__ bubbling properties [Ian MacLeod]
  * Changed: strip trailing zeros [gravof]

0.25.0 / 2012-04-03 
==================

  * Added `make test-cov`
  * Added temporary multiline support.
  * Added: allow for '%' unit type in the 'alpha' of rgba and hsla [jasonkuhrt]
  * Updated cssom dep
  * Removed growl dep. Closes #583
  * Fixed BIF retval coercion
  * Fixed issue #390, nested @media

0.24.0 / 2012-02-16 
==================

  * Added `mix()` BIF (docs needed)
  * Added: cast return values from js functions
  * Fixed binops in mixin selectors. Closes #566
  * Fixed `opposite-position()` pass through "center"`

0.23.0 / 2012-02-02 
==================

  * Added `Renderer` "end" event
  * Added: cast return value from js-functions
  * Cleaned up documentation grammar etc [Zearin]

0.22.6 / 2012-01-20 
==================

  * Fixed postfix conditional cloning. Closes #535
  * Fixed idents prefixed with several hyphens. Closes #536
  * Fixed up the TextMate bundle syntax [ianstormtaylor]

0.22.5 / 2012-01-16 
==================

  * Fixed underscore in function identifier. Closes #524

0.22.4 / 2012-01-11 
==================

  * Fixed __@extends__ inheritance bug. Closes #499
  * Fixed 'lineno' global leak due to missing `new` [teppeis]

0.22.3 / 2012-01-11 
==================

  * Fixed `--watch` working on windows with a temporary hack [dciccale]
  * Fixed __@extend__ with no properties. Closes #498

0.22.2 / 2012-01-08 
==================

  * Added: allow newlines in place of commas for keyframes
  * Fixed: skip comment newlines between keyframe positions. Closes #504

0.22.1 / 2012-01-08 
==================

  * Fixed __@keyframes__ support for multiple values. Closes #503

0.22.0 / 2012-01-04 
==================

  * Added `@extend`. Closes #149
  * Added more syntax highlighting to TextMate bundle [paulmillr]
  * Added `keys(pairs)` and `values(pairs)` BIFs
  * Added JavaScript object coercion support
  * Added JavaScript -> Stylus node coercion utilities
  * Fixed `.define()`ing of functions
  * Fixed `stylus(1)` repl for 0.6.x

0.21.2 / 2011-12-22 
==================

  * Fixed literal / within function call. Closes #432

0.21.1 / 2011-12-20 
==================

  * Fixed space after `)` in selectors. Closes #449

0.21.0 / 2011-12-17 
==================

  * Added unit casting, ex: `(n * 5)%`. Closes #285

0.20.1 / 2011-12-16 
==================

  * Added global leak detection to the test suite
  * Fixed two globals
  * Fixed operator ident regression. Closes #292

0.20.0 / 2011-12-11 
==================

  * Added `--include-css` to literally include imported CSS. Closes #448
  * Fixed coercion bug with expression. Closes #480

0.19.8 / 2011-12-01 
==================

  * Fixed middleware `mkdir -p` support

0.19.7 / 2011-11-30 
==================

  * Fixed `or` binop regression. Closes #475

0.19.6 / 2011-11-30 
==================

  * Fixed current-property with commas. Closes #472

0.19.5 / 2011-11-28 
==================

  * revert noop visitor methods, this breaks extensions

0.19.4 / 2011-11-28 
==================

  * Fixed css-style __@page__ support
  * Fixed __@page__ block evaluation
  * Fixed __@font-face__ block evaluation [Suor]

0.19.3 / 2011-11-17 
==================

  * Added "include css" setting (need docs) to literally include imported css. Closes #448
  * Added EOL escape. Related to #195
  * Fixed tab support in lexical analysis (trailing colors etc). Closes #460

0.19.2 / 2011-11-09 
==================

  * Fixed "in" within selectors. Closes #458

0.19.1 / 2011-11-08 
==================

  * Added `spin()` BIF (same as `color + 50deg` etc)
  * Removed "sys" require()s for 0.6.x
  * Fixed sibling property lookup bug. Closes #452
  * Fixed: retain original quote for strings

0.19.0 / 2011-10-26 
==================

  * Added property lookup bubbling support. Closes #446

0.18.1 / 2011-10-26 
==================

  * Added "indent spaces" compiler setting. Closes #445
  * Allow node > 0.4.x < 0.7.0
  * Fixed: allow function execution within @imports

0.18.0 / 2011-10-21 
==================

  * Added #n support (#e -> #eeeeee). Closes #430
  * Added #nn support (#ef -> #efefef)
  * Added support for rgb percentages.
  * Fixed property rendering in blocks. Closes #440

0.17.0 / 2011-09-30 
==================

  * Added `@scope <selector>` feature to scope all subsequent selectors
  * Added list equality to the `!=` operator
  * Added list equality to the `==` operator
  * Added mkdir -p support to the middleware
  * Changed: `!` coerces expression not the first value
  * Fixed Ternary boolean coercion. Closes #420
  * Fixed __@font-face__ __@import__ regression. Closes #418

0.16.0 / 2011-09-26 
==================

  * Added `mkdir -p` support to the middleware
  * Added `@import url(string)` support. Closes #352
  * Added `fade-in()` and `fade-out()` BIFs
  * Adding prefixes for Opera and IE
  * Fixed comments trailing __@media__. Closes #415 [guillermo]
  * Fixed: Output from --help in stylus executable cut-off half way through
  * Changed: treat -/+ operations with percentages as lighten()/darken(). 
Closes #401

0.15.4 / 2011-09-14 
==================

  * Fixed `String#coerce()` for Expressions

0.15.3 / 2011-09-14 
==================

  * Added `-U, --inline` to stylus(1)
  * Added `rem` support. Closes #395
  * Fixed __@charset__ semi-colon. Closes #400
  * Fixed infinite loop in `Parser#function()`. Closes #393

0.15.2 / 2011-09-06 
==================

  * Added alias `:=` of `?=`. Closes #389
  * Removed auto-prefixing of pseudo element selectors. Closes #385
  * Changed: when left-hand operand has no unit assign the right
  * Fixed __@keyframes__ with __@import__ regression. Closes #372
  * Fixed css __@import__ within blocks regression. Closes #388
  * Fixed unwrapping of property args expression. Closes #379
  * Fixed __@prop__ access scope issue, use closet block, not current
  * Fixed __@font-face__. Closes #375

0.15.1 / 2011-08-18 
==================

  * Added pseudo-element vendor expansion support
  * Added `@keyframe` expansion support. Closes #293
  * Added support for arbitrary `@-VENDOR-keyframes` support
  * Added support for `@property` mixin property access Closes #363
  * Added `/*!` support to comments to disable suppression
  * Changed: allow uses to append `.styl` when importing. Closes #366
  * Fixed paren matching issue. Closes #368
  * Fixed windows absolute path checking Added `utils.absolute(path)`
  * Fixed `Ident#clone()` with `.property` flag
  * Fixed evaluation of expression when using @name. Closes #361
  * Fixed `path.join()` usage in `utils.lookup()`. Closes #356
  * Fixed space after comment regression. Closes #360

0.15.0 / 2011-08-15 
==================

  * Adding `Renderer#get(option)`
  * Added the ability to reference property values with `@<name>`. Closes #344
  * Changed comment output. css-style multi-line comments are preserved
  * Fixed issue with bools in selectors. Closes #280

0.14.0 / 2011-08-10 
==================

  * Added firebug original file / line number mapping [parallel]
  * Added support for `#rgba` and `#rrggbbaa` color formats
  * Changed: fix alpha to a scale of 2
  * Fixing function param check to allow for empty function arguments

0.13.9 / 2011-08-04 
==================

  * Fixed `lighten()` BIF 'lighten by %' function push color closer to white [cwolves]
  * Fixed cli plugin usage absolute paths, don't prepend the CWD [cpojer]
  * Renaming 'import' to '_import' because import is a reserved word in node v0.5

0.13.8 / 2011-08-01 
==================

  * Added `PI` and `-math-prop(name)`
  * Added `cos()` and `sin()`
  * Added support for __SVG__ data URIs [mhemesath]
  * Rename variable "import" to "imported" [eegg]

0.13.7 / 2011-07-15 
==================

  * Added `js(str)` BIF
  * Fixed reserved keyword `import` with `imported`

0.13.6 / 2011-07-12 
==================

  * Added `@-webkit-keyframes` support. Closes #307
  * Added gedit language-spec
  * Changed: optional `growl` dep for stylus(1)
  * Changed: `require("stylus")` instead of `../` for the mac app integration

0.13.5 / 2011-06-27 
==================

  * Fixed middleware handling of new and removed `@import` s [brandonbloom]

0.13.4 / 2011-06-22 
==================

  * Added __Compile and Display CSS__ TextMate command (⌘B) [Daniel Gasienica]
  * Fixed caching behavior for recompilation of files with changed imports [Brandon Bloom]

0.13.3 / 2011-06-01 
==================

  * Added padding for error linenos so they line up
  * Improved unary op error messages
  * Improved invalid `@keyframes` ident error msg
  * Fixed HSLA regression for operations resulting in a bool. Closes #274
  * Fixed `arguments` issue with excluding defaults. Closes #272

0.13.2 / 2011-05-31 
==================

  * Fixed colors after `url()` call regression. Closes #270

0.13.1 / 2011-05-30 
==================

  * Fixed colors in `url()`. Closes #267
  * Fixed selector without trailing comma containing selector token. Closes #260

0.13.0 / 2011-05-17 
==================

  * Added `-u, --use PATH` flag for utilizing plugins
  * Fixed `hsla.clampDegrees()` with negative values [Bruno Héridet]

0.12.4 / 2011-05-12 
==================

  * Added support for underscore in identifiers. Closes #247
  * Fixed `@keyframe` block evaluation. Closes #252

0.12.3 / 2011-05-08 
==================

  * Fixed `0%` in `@keyframes` from becoming `0` when compressed. Closes #248

0.12.2 / 2011-05-03 
==================

  * Fixed issue with `^=` attr selector causing infinite loop. Closes #244
  * Fixed multiple occurrences of `&` in selectors. Closes #243

0.12.1 / 2011-04-29 
==================

  * Fixed spaces around line-height shorthand. Closes #228
  * Fixed `-{foo}` interpolation support. Closes #235

0.12.0 / 2011-04-29 
==================

  * Added `*prop: val` hack support (blueprint / html boilerplate etc parse fine now)
  * Added selector interpolation support
  * Fixed "-" within interpolation. Closes #220

0.11.12 / 2011-04-27 
==================

  * Added `SyntaxError` and `ParseError`
  * Removed `stylus.parse()`
  * Fixed error reporting. Closes #44

0.11.11 / 2011-04-24 
==================

  * Fixed mutation of units when using unary ops. Closes #233

0.11.10 / 2011-04-17 
==================

  * Fixed regression. Closes #229

0.11.9 / 2011-04-15 
==================

  * Fixed issue with large selectors spanning several lines

0.11.8 / 2011-04-15 
==================

  * Added support for `Renderer#define(name, node)` to define a global

0.11.7 / 2011-04-12 
==================

  * Added `Renderer#use(fn)`. Closes #224
  * Improved `utils.assertType()` error message; include param name

0.11.6 / 2011-04-12 
==================

  * Fixed: node.source and node.filename are writable

0.11.5 / 2011-04-12 
==================

  * Added / employed `Null#isNull`
  * Added / employed `Boolean#is{True,False}`
  * Removed all uses of `instanceof`
  * Removed all equality checks between singleton nodes

0.11.4 / 2011-04-10 
==================

  * Added `Arguments#clone()`
  * Added `push()` / `append()`
  * Added `unshift()` / `prepend()` BIFs

0.11.3 / 2011-04-08 
==================

  * Fixed: keyword args previously not evaluated
  * Fixed: subpixel support
  * Fixed bug preventing combinators (and other ops) in `@media` blocks. Closes #216 [reported by jsteenkamp]

0.11.2 / 2011-04-06 
==================

  * Added `Renderer#include(path)`. Closes #214
  * Fixed `@import` path resolution bug. Closes #215
  * Fixed optional keyword arg bug. Closes #212

0.11.1 / 2011-04-01 
==================

  * Fixed regression preventing commas from outputting

0.11.0 / 2011-04-01 
==================

  * Added `HSLA#add(h,s,l,a)`
  * Added `HSLA#sub(h,s,l,a)`
  * Added `RGBA#add(r,g,b,a)`
  * Added `RGBA#sub(r,g,b,a)`
  * Added `RGBA#multiply(n)`
  * Added `RGBA#divide(n)`
  * Added `HSLA#adjustHue(deg)`
  * Added `HSLA#adjustLightness(percent)`
  * Added `HSLA#adjustSaturation(percent)`
  * Added `linear-gradient()` example
  * Added `s(fmt, ...)` built-in; sprintf-like
  * Added `%` sprintf-like string operator, ex: `'%s %s' % (1 2)`
  * Added `current-property` local variable
  * Added `add-property(name, val)` 
  * Added the ability for functions to duplicate the property they are invoked within
  * Added `[]=` operator support. Ex: `fonts[1] = arial`, `nums[1..3] = 2`
  * Added `-I, --include <path>` to stylus(1). Closes #206
  * Added support for `50 + 25% == 75`
  * Added support for `rgba + 25%` to lighten
  * Added support for `rgba - 25%` to darken
  * Added support for `rgba - 25` to adjust rgb values
  * Changed: null now outputs "null" instead of "[Null]"
  * Fixed hsl operation support, all operations are equivalent on rgba/hsla nodes
  * Fixed degree rotation

0.10.0 / 2011-03-29 
==================

  * Added keyword argument support
  * Added `Arguments` node, acts like `Expression`
  * Added `utils.params()`
  * Added `debug` option to stylus middleware
  * Added support for `hsl + 15deg` etc to adjust hue
  * Added special-case for percentage based `RGBA` operations (`#eee - 20%`)
  * Changed: right-hand colors in operations are not clamped (`#eee * 0.2`)
  * Added support for `unit * color` (swaps operands)
  * Fixed color component requests on the opposite node type (ex red on hsla node)
  * Fixed `Expression#clone()` to support `Arguments`
  * Fixed issue with middleware where imports are improperly mapped
  * Fixed mutation of color when adjusting values
  * Fixed: coerce string to literal
  * Removed {`darken`,`lighten`}`-by()` BIFs

0.9.2 / 2011-03-21 
==================

  * Removed a `console.log()` call

0.9.1 / 2011-03-18 
==================

  * Fixed connect middleware `@import` support. Closes #168
    The middleware is now smart enough to know when imports
    change, and will re-compile the target file.

  * Changed middleware `compile` function to return the `Renderer` (API change)

0.9.0 / 2011-03-18 
==================

  * Added `-i, --interactive` for the Stylus REPL (eval stylus expressions, tab-completion etc)
  * Added link to vim syntax
  * Changed `p()` built-in to display parens
  * Changed `--compress -C` to `-c`, and `-css -c` is now `-C`
  * Fixed: preserve rest-arg expressions. Closes #194
  * Fixed `*=` in selector, ex `[class*="foo"]`
  * Fixed `--watch` issue with growl, updated to 1.1.0. Closes #188
  * Fixed negative floats when compressed. Closes #193 [reported by ludicco]

0.8.0 / 2011-03-14 
==================

  * Added postfix `for`-loop support.
    Ex: `return n if n % 2 == 0 for n in nums` 
  * Added support for several postfix operators
    Ex: `border-radius: 5px if true unless false;`
  * Added `last(expr)` built-in function
  * Added `sum(nums)` built-in function
  * Added `avg(nums)` built-in function
  * Added `join(delim, vals)` built-in function
  * Added `Evaluator#{currentScope,currentBlock}`
  * Added multi-line function parameter definition support
  * Changed: `0` is falsey, `0%`, `0em`, `0px` etc truthy. Closes #160
  * Fixed `for` implicit __return__ value
  * Fixed `for` explicit __return__ value
  * Fixed mixin property ordering

0.7.4 / 2011-03-10 
==================

  * Added `RGBA` node
  * Added `is a "color"` special-case, true for `HSLA` and `RGBA` nodes.
Closes #180
  * Performance; 2.5× faster compiles due to removing use of getters in `Parser` and `Lexer` (yes, they are really slow).
  * Removed `Color` node
  * Fixed stylus(1) `--watch` support due to dynamic `@import` support. Closes #176

0.7.3 / 2011-03-09 
==================

  * Fixed: allow semi-colons for non-css syntax for one-liners

0.7.2 / 2011-03-08 
==================

  * Added `isnt` operator (same as `is not` and `!=`)
  * Added support for dynamic `@import` expressions
  * Added `@import` index resolution support
  * Added `light()` / `dark()` BIFs
  * Added `compress` option for Connect middleware [disfated]
  * Changed: most built-in functions defined in stylus (`./lib/functions/index.styl`)
  * Fixed dynamic expressions in `url()`. Closes #105

0.7.1 / 2011-03-07 
==================

  * Fixed connect middleware for 0.4.x

0.7.0 / 2011-03-02 
==================

  * Added `is` and `is not` aliases for `==` and `!=`
  * Added `@keyframes` dynamic name support
  * Fixed units in interpolation
  * Fixed clamping of HSLA degrees / percentages

0.6.7 / 2011-03-01 
==================

  * Fixed __RGBA__ -> __HSLA__ conversion due to typo

0.6.6 / 2011-03-01 
==================

  * Added string -> unit type coercion support aka `5px + "10"` will give `15px`
  * Added `warn` option Closes #152
    Currently this only reports on re-definition of functions
  * Added `$` as a valid identifier character
  * Added `mixin` local variable for function introspection capabilities. Closes #162
  * Fixed typo: `Unit#toBoolean()` is now correct
  * Fixed interpolation function calls. Closes #156
  * Fixed mixins within Media node. Closes #153
  * Fixed function call in ret val. Closes #154

0.6.5 / 2011-02-24 
==================

  * Fixed parent ref `&` mid-selector bug. Closes #148 [reported by visnu]

0.6.4 / 2011-02-24 
==================

  * Fixed `for` within brackets. Closes #146

0.6.3 / 2011-02-22 
==================

  * Fixed single-ident selectors. Closes #142
  * Fixed cyclic `@import` with file of the same name. Closes #143

0.6.2 / 2011-02-21 
==================

  * Added stylus(1) growl support when using `--watch`
  * Added `@import` watching support to stylus(1). Closes #134
  * Changed: stylus(1) only throws when `--watch` is not used
  * Fixed `darken-by()` BIF
  * Fixed `@import` literal semi-colon. Closes #140

0.6.1 / 2011-02-18 
==================

  * Fixed evaluation of nodes after a return. Closes #139

0.6.0 / 2011-02-18 
==================

  * Added `stylus(1)` direct css to stylus file conversion [Mario]
    For example instead of `$ stylus --css < foo.css > foo.styl`
    you may now either `$ stylus --css foo.css` or provide
    a destination path `$ stylus --css foo.css /tmp/out.styl`.

  * Added postfix conditionals. Closes #74
    Expressive ruby-ish syntax, ex: `padding 5px if allow-padding`.

0.5.3 / 2011-02-17 
==================

  * Added `in` operator. `3 in nums`, `padding in props` etc
  * Added `Expression#hash`, hashing all of the nodes in order
  * Added tests for conditionals with braces. Closes #136
  * Fixed ids that are also valid colors. Closes #137

0.5.2 / 2011-02-15 
==================

  * Fixed spaces after `}` with css-style. Closes #131
  * Fixed single-line css-style support. Closes #130

0.5.1 / 2011-02-11 
==================

  * Fixed mixin property ordering. Closes #125

0.5.0 / 2011-02-09 
==================

  * Added `lighten-by()` BIF
  * Added `darken-by()` BIF

0.4.1 / 2011-02-09 
==================

  * Added support for function definition braces
  * Fixed issue with invalid color output. Closes #127

0.4.0 / 2011-02-07 
==================

  * Added css-style syntax support
  * Fixed support for `*` selector within `@media` blocks

0.3.1 / 2011-02-04 
==================

  * Fixed property disambiguation logic. Closes #117
    You no longer need to add a trailing comma when
    chaining selectors such as `td:nth-child(2)\ntd:nth-child(3)`

0.3.0 / 2011-02-04 
==================

  * Added more assignment operators. Closes #77
    `+=`, `-=`, `*=`, `/=`, and `%=`

0.2.1 / 2011-02-02 
==================

  * Fixed `--compress` when passing files for stylus(1). Closes #115
  * Fixed bug preventing absolute paths from being passed to `@import`
  * Fixed `opposite-position()` with nested expressions, unwrapping
  * Fixed a couple global var leaks [aheckmann]

0.2.0 / 2011-02-01 
==================

  * Added: `url()` utilizing general lookup paths.
    This means that `{ paths: [] }` is optional now, as lookups
    will be relative to the file being rendered by default.

  * Added `-w, --watch` support to stylus(1). Closes #113

0.1.0 / 2011-02-01 
==================

  * Added `opposite-position(positions)` built-in function
  * Added `image-lookup(path)` built-in function
  * Added `-o, --out <dir>` support to stylus(1)
  * Added `stylus [file|dir ...]` support
  * Added: defaulting paths to `[CWD]` for stylus(1)
  * Changed: `unquote()` using `Literal` node
  * Changed: utilizing `Literal` in place of some `Ident`s

0.0.2 / 2011-01-31 
==================

  * Added optional property colon support. Closes #110
  * Added `--version` to stylus(1) 

0.0.1 / 2011-01-31 
==================

  * Initial release
