# PDF Editor

Change the text that is already in a PDF, in the browser. Nothing is uploaded.

## Use it

Double-click `index.html` (the homepage), then open `editor/` (the editor). No server is needed.
You can also host the folder as-is on GitHub Pages, Netlify or Vercel.

## Files

- `index.html`, `css/home.css`: the homepage.
- `editor/index.html`, `css/style.css`: the editor page.
- `dist/editor.js`: the editor, bundled into one classic script so it works from disk.
- `vendor/`: pdf-lib and fontkit (classic scripts).
- `src/app.js`: the editor source. `build.mjs` bundles it with the PDF.js worker.

To change the editor: `npm install`, edit `src/app.js`, then run `node build.mjs`.

## How it works

- **Reading:** PDF.js lists each run of text with its position, size and font. Pieces on the same line that use the same font are joined.
- **Editing:** click a line, then change the text, font (Sans, Serif, Mono or your own .ttf/.otf), size, colour, bold/italic, and whether it shrinks to the original width.
- **Saving:** pdf-lib draws a cover over each edited line, in the colour sampled from the page, then draws the new text at the same position.

## Limits

- Scanned (flat) PDFs are pictures and have no text to edit.
- The original text stays in the file under the cover, so copy, search and text extraction still find it.
- The font match is approximate. Bold and italic are set by hand.
- Covers show as a patch on textured backgrounds.
- Rotated text and password-protected PDFs are not supported.
- A line is edited as the PDF stores it. If a label and its value share one line (common in table cells), the label is part of the text you edit.

## Tests

With Chrome at `/usr/bin/google-chrome` and Playwright for Python:

    node test/make-sample.cjs     # writes test/sample.pdf
    python3 test/home_test.py     # homepage -> editor -> brand link
    python3 test/dnd_test.py      # drag-and-drop, Escape, no-edit download, non-PDF rejection
    python3 test/e2e.py           # edits the sample and checks the downloaded text
    python3 test/letter_test.py   # edits a LibreOffice letter with a custom font

The tests open the pages from disk (`file://`), the way a user would.
