# CLAUDE.md

Guidance for Claude Code in this repository.

## What it is

A static page that converts text pasted from Word or Google Docs into Markdown, live at https://nothans.github.io/word-to-md/ (GitHub Pages from `main`).
No build step and no dependencies to install.

## Layout

- `index.html`: the page (layout, styles, paste handling, tabs, copy, download).
- `convert.js`: the conversion as plain functions on `window.WordToMd` (`htmlToMarkdown`, `textToMarkdown`, `looksLikeHtml`), so the tests can run it without the page.
- `vendor/`: pinned copies of Turndown, turndown-plugin-gfm, Marked, and DOMPurify; versions and licenses in `vendor/README.md`. Never load these from a CDN.
- `test/index.html`: converts `test/fixtures/*.html` and inline cases and compares them with the expected Markdown. Serve the folder over http and open `/test/`.

## How a formatted paste converts (`convert.js`)

1. Parse the clipboard HTML with `DOMParser` (nothing loads or runs), drop comments, `style`, `meta`, and Office namespace tags.
2. Word's Title style becomes `h1`.
3. Paragraphs with `mso-list: lN levelM` become real nested `ul`/`ol` (the marker in the `mso-list:Ignore` span decides bullet or number).
4. Paragraphs set entirely in a monospace font become one fenced code block per run.
5. Styles become tags: bold, italic, strikethrough, monospace (Google Docs and Word Online); the Google Docs `docs-internal-guid` wrapper is unwrapped.
6. Tables get a header row and one line per cell; local `file:` images are renamed `image-N.png`.
7. Turndown with the GFM plugin writes the Markdown; list items use one space after the marker, and `|` is escaped.

Plain text is kept as it is, with bullet characters at the start of a line turned into `- `.

## Style

The look matches https://nothans.github.io/: charcoal `#252525`, panel `#2d2d2d`, NotHans Blue `#1585B5` for accents, `#106b92` for the primary button, links `#6cc0e6`, Oxygen.
No gradients, glows, or pure black; every text color meets 4.5:1.

## Before a change ships

Run the tests (all must pass), paste the fixtures into the page at 1440 and 390 px wide, and check the console stays clean.
