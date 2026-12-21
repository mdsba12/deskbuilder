# Desk Builder

Three tools in one folder. Open `index.html` in a browser to start. Each tool also opens on its own.

- `index.html`: the hub (three cards)
- `letter/`: Letterwright, the letter writer (`letter/` is its home page, `letter/builder/` is the app)
- `minutes/`: Minutes Builder (`minutes/index.html`)
- `pdf/`: PDF Editor (`pdf/` is its home page, `pdf/editor/` is the app)

Everything runs in the browser. Drafts are saved in the browser's local storage. The PDF editor reads and writes files on your device.

Fonts: the pages load Google Sans from Google Fonts. If it is unavailable, they fall back to Roboto, then Arial.

Hosting: copy the whole `desk/` folder to any web host, or open the files directly.

The PDF editor's bundle (`pdf/dist/editor.js`) is built from `pdf/src/app.js` with `node build.mjs` (needs `npm install` first). Styling changes need no rebuild.
