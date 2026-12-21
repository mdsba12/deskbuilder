# Letterwright

A simple, static letter writer. No login, no server.

## Pages
- `index.html`: homepage explaining the parts of a letter and the greeting and closing for each letter type.
- `builder/`: the letter editor, with formatting, page setup, header and footer, and export.

## Files
- `css/style.css`: all styles, including the print layout.
- `js/letters.js`: letter types (greeting, closing, tone). Add a type here and it appears on both pages.
- `js/builder.js`: editor logic (formatting, page setup, header/footer images, autosave, export).

## Features
- Letter types: formal, job application, resignation, request, complaint, thank-you, apology, recommendation, invitation, personal.
- Fill-in blocks: sender, date, recipient, subject, greeting, body, closing, signature.
- Formatting: font, font size, colour, bold, italic, underline, alignment, bullet and numbered lists.
- Custom font upload (.ttf, .otf, .woff).
- Page size (A4, US Letter, A5, US Legal), portrait or landscape, narrow/normal/wide margins, one or two columns.
- Header and footer: image (letterhead) and text, with adjustable height. They repeat on every printed page (built as a table with repeating header and footer rows). If both an image and text are set, the image is used.
- Export: PDF (any number of pages, via the browser's print dialog) and Word (.doc).
- Autosave in the browser (localStorage). Nothing is uploaded anywhere.

## New in v2
- Body is a list of paragraphs (3 to start, up to 10): drag the grip or use the arrows to reorder, delete, or add. Optional numbering (1., 2., ...).
- Layout style: block, modified block (sender, date, closing and signature on the right half) or semi-block (indented paragraphs).
- Top-level parts stay in a fixed order. Sender, subject and enclosures/cc can be shown or hidden.
- Greeting from the recipient's name: "Dear Dr. Tan," or "Dear Sir or Madam," when empty.
- Undo and redo (Ctrl+Z, Ctrl+Y) for text, paragraph and greeting changes. Formatting-only changes made with toolbar buttons are also recorded; page settings are not.

## New in v4
- Name: Letterwright (change the name in the title and topbar of index.html and builder/index.html).
- Sample letter for every letter type: open one from the homepage, or use "Load a sample letter of this type" in the builder. Text in [brackets] is for the writer to replace.
- Margins set separately for top, bottom, left and right (5 to 60 mm).
- Watermark: a text (such as DRAFT or COPY) or an image, in light, medium or strong. It prints on every page.

## New in v5
- Legal status at the top of the letter: Confidential, Urgent, Without prejudice or Subject to contract.
- Your and our reference line, typist's initials under the signature, and a P.S. note. Each is off until you tick it in the Write tab.
- Two more letter formats: hanging indent (first line flush left) and AMS simplified (no greeting; the subject line stands in for it).
- Interface font changed to Roboto.

## Hosting
Upload the whole folder to GitHub Pages or Vercel as a static site.

## Known limits
- PDF: click "Download PDF", choose "Save as PDF" in the print window, and untick "Headers and footers" so the browser does not add its own. Tested in Chrome; other browsers may format page breaks slightly differently.
- Word export is an HTML-based `.doc` file. Word opens it, but it does not keep the page header and footer as true Word headers, and it does not embed custom fonts.
- On screen, the footer sits after the letter's text, not at the bottom of the paper. Printed pages put it at the bottom of every page.
- Text formatting uses `document.execCommand`, which all current major browsers still support.
