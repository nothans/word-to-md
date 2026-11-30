# Word to Markdown

A web page that turns text copied from Microsoft Word or Google Docs into clean Markdown.
It keeps headings, bold and italic, links, nested lists, tables, and code, and it runs entirely in your browser.

Use it at https://nothans.github.io/word-to-md/.

## Quick start

1. Copy from your Word or Google Docs document.
2. Paste into the left box on https://nothans.github.io/word-to-md/.
3. Copy the Markdown on the right, or download it as a `.md` file.

To run it from a copy of this repo, open `index.html` in a browser, or serve the folder with any static file server:

```bash
uv run --no-project python -m http.server 8000
```

## Example

Part of the output for a Word paste with a heading, a bulleted list with a nested item, a line in Courier New, and a table (excerpt):

````markdown
## Shopping list

- Apples
  - Green ones
- Bread

```
npm install --save my_package
```

| Board | Price |
| --- | --- |
| UNO R4 WiFi | $27.50 |
````

The full input and output are in `test/fixtures/word-desktop.html` and `test/fixtures/word-desktop.md`.

## Features

- Rebuilds Word's lists, which Word copies as indented paragraphs, as real nested Markdown lists, bulleted or numbered
- Reads the bold, italic, strikethrough, and monospace styles Google Docs and Word Online use instead of tags
- Turns paragraphs set in a monospace font into code blocks, and monospace words into inline code
- Writes Word tables as GFM tables, with the first row as the header
- Names images Word kept on your computer `image-1.png`, `image-2.png`, and says so, since a web page cannot read them
- Converts plain text as it is, turning bullet characters at the start of a line into list items
- Previews the result, sanitized with DOMPurify, and copies or downloads it

## Limits

- Images pasted from Word desktop are not copied; save them with the names the page gives.
- Merged table cells, footnotes, comments, and tracked changes are not converted.
- Word's Title style and Heading 1 both become level 1 headings.

## Tests

`test/index.html` converts the fixtures in `test/fixtures/` and the cases listed in the page, and compares each with the expected Markdown.
Serve the folder over http (the test page loads its fixtures with `fetch`) and open `/test/`.

## Development

Everything is plain HTML, CSS, and JavaScript with no build step.
`convert.js` holds the conversion, `index.html` the page, and `vendor/` pinned copies of Turndown, its GFM plugin, Marked, and DOMPurify (versions and licenses in `vendor/README.md`).

## License

MIT, see [LICENSE](LICENSE).
The libraries in `vendor/` keep their own licenses, listed in `vendor/README.md`.
