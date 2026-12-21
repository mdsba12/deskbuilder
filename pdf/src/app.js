// PDF Editor: edit the text that is already in a PDF.
// Reading: pdf.js gives every run of text with its position, size and font.
// Writing: pdf-lib draws a cover box over each edited run, then the new text.
// Everything happens in the browser. Nothing is uploaded.

import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs';
import workerSource from '../build/worker-source.js';
import { openSignatureDialog } from './sign.js';
// pdf-lib and fontkit are loaded as classic scripts in index.html (globals PDFLib and fontkit).
const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
const fontkit = window.fontkit;

// Start the worker from embedded text, so the page also works when opened from disk.
pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));

// ---------- constants ----------
const $ = (id) => document.getElementById(id);

// Standard fonts, indexed by [regular, bold, italic, bold italic]
const STD = {
  Helvetica: [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.HelveticaOblique, StandardFonts.HelveticaBoldOblique],
  Times: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBoldItalic],
  Courier: [StandardFonts.Courier, StandardFonts.CourierBold, StandardFonts.CourierOblique, StandardFonts.CourierBoldOblique],
};
const FAMILY_LABEL = { Helvetica: 'Sans', Times: 'Serif', Courier: 'Mono' };
const CSS_FAMILY = {
  Helvetica: 'Arial, Helvetica, sans-serif',
  Times: '"Times New Roman", Times, serif',
  Courier: '"Courier New", Courier, monospace',
};

// Cover box and text placement, in units of font size, measured from the baseline.
const COVER_TOP = 0.85;   // above the baseline (covers ascenders)
const COVER_BOTTOM = -0.25; // below the baseline (covers descenders)
const TEXT_BASE = 0.85;   // where the baseline sits inside a CSS text box with line-height 1
const MIN_FIT = 0.6;      // shrink-to-fit never goes below 60% of the size

// ---------- state ----------
const state = {
  fileName: '',
  bytes: null,      // the original file, never changed
  pdf: null,        // pdf.js document
  pages: [],        // { num, page, runs, canvas, layer, el, vp, dpr }
  items: new Map(), // run id -> run
  scale: 1.25,
  edits: [],        // saved changes
  stamps: [],       // floating signature / picture blocks: { id, pageNum, x, y, w, h, png } (PDF points, x,y = bottom-left)
  placing: null,    // a signature waiting to be dropped on a page
  selStamp: null,   // id of the selected stamp
  draft: null,      // unsaved changes for the selected run, saved on first change
  sel: null,        // { type: 'item', itemId } | { type: 'edit', id } | null
  adding: false,
  nextId: 1,
  customFonts: [],  // { key, label, bytes, cssName }
  measure: null,    // pdf-lib document used only for measuring text
  measureCache: {},
};

let overlayToken = 0;
let renderChain = Promise.resolve();

// ---------- small helpers ----------
const px = (v) => `${v.toFixed(2)}px`;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round1 = (v) => Math.round(v * 10) / 10;
const clean = (s) => s.replace(/[\r\n]+/g, ' ');

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
function toHex(r, g, b) {
  return '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}

function setStatus(msg, isErr = false) {
  const s = $('status');
  s.textContent = msg;
  s.classList.toggle('err', isErr);
}

function guessFamily(name) {
  const n = (name || '').toLowerCase();
  if (/mono|courier/.test(n)) return 'Courier';
  if (/times|georgia|garamond|serif/.test(n) && !/sans/.test(n)) return 'Times';
  return 'Helvetica';
}

// Google Fonts use the key "g:Font Name". The list and loader are shared with the other tools (../shared.js).
const DF = window.DeskFonts;
const isGoogle = (family) => family.startsWith('g:');
const isCustom = (family) => family.startsWith('custom:');
const googleName = (family) => family.slice(2);

function familyLabel(family) {
  if (isGoogle(family)) return googleName(family);
  if (family.startsWith('custom:')) {
    return state.customFonts.find((f) => f.key === family)?.label || 'Custom';
  }
  return FAMILY_LABEL[family];
}

function cssFamily(family) {
  if (isGoogle(family)) {
    DF.load(googleName(family)); // makes the font show on screen; it is already cached after the first call
    return DF.stack(googleName(family));
  }
  if (family.startsWith('custom:')) {
    const cf = state.customFonts.find((f) => f.key === family);
    return cf ? `"${cf.cssName}", Arial, sans-serif` : 'Arial, sans-serif';
  }
  return CSS_FAMILY[family];
}

// Box of a run on screen, in CSS pixels, using the page's current viewport.
function boxFor(p, it) {
  const a = p.vp.convertToViewportPoint(it.x, it.y + it.size * COVER_TOP);
  const b = p.vp.convertToViewportPoint(it.x + it.width, it.y + it.size * COVER_BOTTOM);
  return {
    left: Math.min(a[0], b[0]),
    top: Math.min(a[1], b[1]),
    width: Math.max(2, Math.abs(b[0] - a[0])),
    height: Math.max(2, Math.abs(b[1] - a[1])),
  };
}

// ---------- fonts ----------
async function ensureMeasure() {
  if (!state.measure) {
    state.measure = await PDFDocument.create();
    state.measure.registerFontkit(fontkit);
  }
  return state.measure;
}

// Embeds a font into a document, reusing it from the cache when possible.
// Downloads the font file for one style of a Google font. If that style does not exist, the nearest one is used.
const gfCache = new Map();
async function googleFontBytes(name, bold, italic) {
  const attempts = [[bold, italic], [bold, false], [false, false]].filter((a, i, arr) => arr.findIndex((b) => b[0] === a[0] && b[1] === a[1]) === i);
  let lastErr = null;
  for (const [b, it] of attempts) {
    const key = `${name}|${b ? 700 : 400}|${it ? 'i' : 'n'}`;
    if (gfCache.has(key)) return gfCache.get(key);
    try {
      const fam = name.trim().replace(/\s+/g, '+');
      const cssRes = await fetch(`https://fonts.googleapis.com/css2?family=${fam}:ital,wght@${it ? 1 : 0},${b ? 700 : 400}&display=swap`);
      if (!cssRes.ok) throw new Error(`style not available (${cssRes.status})`);
      const css = await cssRes.text();
      // The stylesheet has one block per character range. The "latin" block covers English and Malay.
      const blocks = [...css.matchAll(/(?:\/\*\s*([^*]+?)\s*\*\/\s*)?@font-face\s*\{([^}]*)\}/g)];
      const pick = blocks.find((m) => (m[1] || '').trim() === 'latin') || blocks[0];
      const url = pick && /url\(([^)]+)\)/.exec(pick[2]);
      if (!url) throw new Error('no font file in the stylesheet');
      const fileRes = await fetch(url[1].replace(/["']/g, ''));
      if (!fileRes.ok) throw new Error(`font file not available (${fileRes.status})`);
      const bytes = new Uint8Array(await fileRes.arrayBuffer());
      gfCache.set(key, bytes);
      return bytes;
    } catch (err) {
      lastErr = err;
    }
  }
  const e = new Error(`Could not download ${name} from Google Fonts (${lastErr ? lastErr.message : 'unknown error'}). Check your connection, or choose another font.`);
  e.fontLoad = true;
  throw e;
}

async function getFont(doc, cache, family, bold, italic) {
  if (isGoogle(family)) {
    const key = `${family}|${bold ? 1 : 0}${italic ? 1 : 0}`;
    if (!cache[key]) cache[key] = await doc.embedFont(await googleFontBytes(googleName(family), bold, italic), { subset: true });
    return cache[key];
  }
  if (family.startsWith('custom:')) {
    const cf = state.customFonts.find((f) => f.key === family);
    if (!cf) throw new Error('The custom font is no longer loaded. Upload it again.');
    if (!cache[family]) cache[family] = await doc.embedFont(cf.bytes, { subset: true });
    return cache[family];
  }
  const idx = (bold ? 1 : 0) + (italic ? 2 : 0);
  const key = family + idx;
  if (!cache[key]) cache[key] = await doc.embedFont(STD[family][idx]);
  return cache[key];
}

// Font size that fits the new text into the original width (replacements only).
function fittedSize(e, font, text) {
  let size = e.size;
  if (e.kind === 'replace' && e.fit && text) {
    const natural = font.widthOfTextAtSize(text, size);
    const max = e.item.width;
    if (natural > max && max > 0) size = Math.max(size * MIN_FIT, (size * max) / natural);
  }
  return size;
}

async function checkText(e) {
  if (!e.text) return '';
  try {
    const font = await getFont(await ensureMeasure(), state.measureCache, e.family, e.bold, e.italic);
    font.widthOfTextAtSize(clean(e.text), 10);
    return '';
  } catch (err) {
    if (err && err.fontLoad) return err.message;
    return `The ${familyLabel(e.family)} font can't show one of these characters. Choose another font, or upload a font that includes them.`;
  }
}

// ---------- reading the PDF ----------
async function extractPage(pdfPage, num) {
  const tc = await pdfPage.getTextContent();
  const raw = [];
  for (const it of tc.items) {
    if (!it.str) continue;
    const [, , c, d, x, y] = it.transform;
    raw.push({
      str: it.str,
      x,
      y,
      size: Math.hypot(c, d) || 10,
      width: it.width,
      endX: x + it.width,
      font: it.fontName,
      family: (tc.styles[it.fontName] || {}).fontFamily || '',
    });
  }

  // Join neighbouring pieces on the same line that use the same font,
  // so a sentence can be edited as one piece.
  const runs = [];
  for (const r of raw) {
    const last = runs[runs.length - 1];
    if (last && last.font === r.font && Math.abs(last.y - r.y) < 0.5 && Math.abs(last.size - r.size) < 0.5) {
      const gap = r.x - last.endX;
      // A normal word gap is about a quarter of the font size. Wider gaps are usually table cells or columns.
      if (gap > -0.5 * r.size && gap < 0.35 * r.size) {
        const sep = gap > 0.15 * r.size && !/\s$/.test(last.str) && !/^\s/.test(r.str) ? ' ' : '';
        last.str += sep + r.str;
        last.endX = r.x + r.width;
        last.width = last.endX - last.x;
        continue;
      }
    }
    runs.push({ ...r });
  }

  return runs.map((r, i) => {
    const run = {
      id: `${num}-${i}`,
      page: num,
      str: r.str,
      x: r.x,
      y: r.y,
      size: r.size,
      width: Math.max(r.width, 1),
      family: guessFamily(r.family),
    };
    state.items.set(run.id, run);
    return run;
  });
}

async function openFile(file) {
  if (!file) return;
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
    setStatus('That file is not a PDF.', true);
    return;
  }
  setStatus('Opening…');
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;

    resetDocument();
    state.bytes = bytes;
    state.fileName = file.name;
    state.pdf = pdf;

    let total = 0;
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const runs = await extractPage(page, i);
      state.pages.push({ num: i, page, runs, canvas: null, layer: null, el: null, vp: null, dpr: 1 });
      total += runs.length;
    }

    buildDom();
    state.scale = fitScale();
    await requestRender();
    enableControls(true);
    updateHint();

    if (total === 0) {
      setStatus('No text found. This PDF is probably scanned, so every page is a picture. Those can\u2019t be edited as text.', true);
    } else {
      setStatus(`${pdf.numPages} page${pdf.numPages === 1 ? '' : 's'}, ${total} text lines. Click a line to edit it.`);
    }
  } catch (err) {
    console.error(err);
    const msg = err?.name === 'PasswordException'
      ? 'This PDF is password protected. Remove the password first.'
      : `Could not open this PDF: ${err?.message || err}`;
    setStatus(msg, true);
  }
}

function resetDocument() {
  state.pages = [];
  state.items = new Map();
  state.edits = [];
  state.stamps = [];
  state.placing = null;
  state.selStamp = null;
  state.draft = null;
  state.sel = null;
  state.adding = false;
  $('addBtn').classList.remove('active');
}

// ---------- drawing the pages ----------
function buildDom() {
  const wrap = $('pages');
  wrap.textContent = '';
  for (const p of state.pages) {
    const el = document.createElement('div');
    el.className = 'page';
    const label = document.createElement('div');
    label.className = 'label';
    label.textContent = `Page ${p.num}`;
    const canvas = document.createElement('canvas');
    const layer = document.createElement('div');
    layer.className = 'layer';
    el.append(label, canvas, layer);
    wrap.append(el);
    p.el = el;
    p.canvas = canvas;
    p.layer = layer;
    layer.addEventListener('click', (ev) => onLayerClick(p, ev));
  }
  $('empty').hidden = true;
  wrap.hidden = false;
}

function requestRender() {
  renderChain = renderChain.then(renderAll).catch((err) => console.error(err));
  return renderChain;
}

async function renderAll() {
  for (const p of state.pages) await renderPage(p);
  await refreshOverlays();
  $('zoomLabel').textContent = `${Math.round(state.scale * 100)}%`;
}

async function renderPage(p) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vp = p.page.getViewport({ scale: state.scale });
  p.vp = vp;
  p.dpr = dpr;
  const c = p.canvas;
  c.width = Math.ceil(vp.width * dpr);
  c.height = Math.ceil(vp.height * dpr);
  c.style.width = px(vp.width);
  c.style.height = px(vp.height);
  p.el.style.width = px(vp.width);
  p.el.style.height = px(vp.height);
  await p.page.render({ canvasContext: c.getContext('2d'), viewport: vp, transform: [dpr, 0, 0, dpr, 0, 0] }).promise;
}

// Draws the cover boxes, new text and clickable areas on top of every page.
async function refreshOverlays() {
  const token = ++overlayToken;
  for (const p of state.pages) {
    if (!p.vp) continue;
    p.layer.textContent = '';

    // Edits first, so the clickable areas sit on top of them.
    for (const e of state.edits.filter((x) => x.pageNum === p.num)) {
      let size = e.size;
      try {
        const font = await getFont(await ensureMeasure(), state.measureCache, e.family, e.bold, e.italic);
        size = fittedSize(e, font, clean(e.text));
      } catch { /* keep the chosen size; the warning explains the problem */ }
      if (token !== overlayToken) return;
      drawPreview(p, e, size);
    }

    const selItem = selectedItemId();
    for (const it of p.runs) {
      const b = boxFor(p, it);
      const hit = document.createElement('button');
      hit.type = 'button';
      hit.className = 'hit';
      if (it.id === selItem) hit.classList.add('sel');
      if (state.edits.some((e) => e.kind === 'replace' && e.itemId === it.id)) hit.classList.add('edited');
      hit.title = it.str;
      hit.setAttribute('aria-label', `Edit text: ${it.str}`);
      hit.style.left = px(b.left);
      hit.style.top = px(b.top);
      hit.style.width = px(b.width);
      hit.style.height = px(b.height);
      hit.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (!state.adding) selectItem(it.id);
      });
      p.layer.append(hit);
    }
    for (const s of state.stamps.filter((x) => x.pageNum === p.num)) p.layer.append(stampEl(p, s));
  }
}

function drawPreview(p, e, size) {
  if (e.kind === 'replace') {
    const b = boxFor(p, e.item);
    const cover = document.createElement('div');
    cover.className = 'preview cover';
    Object.assign(cover.style, {
      left: px(b.left), top: px(b.top), width: px(b.width), height: px(b.height), background: e.cover,
    });
    p.layer.append(cover);
    if (!e.text) return;
    const [x, y] = p.vp.convertToViewportPoint(e.item.x, e.item.y);
    p.layer.append(textPreview(e, x, y, size, false));
  } else {
    const [x, y] = p.vp.convertToViewportPoint(e.x, e.y);
    const t = textPreview(e, x, y, size, true);
    makeMovable(p, e, t, x, y);
    p.layer.append(t);
  }
}

// Added text can be dragged with the mouse or a finger, and nudged with the arrow keys.
// A press without movement selects the text instead.
function makeMovable(p, e, t, x0, y0) {
  t.tabIndex = 0;
  t.title = 'Drag to move. Click to edit.';
  t.setAttribute('aria-label', `Added text: ${clean(e.text)}. Arrow keys move it.`);
  const pageW = p.vp.width / state.scale;
  const pageH = p.vp.height / state.scale;
  const setFrom = (vx, vy) => {
    const [nx, ny] = p.vp.convertToPdfPoint(vx, vy);
    e.x = clamp(nx, 0, pageW - 4);
    e.y = clamp(ny, 0, pageH - 4);
  };
  t.addEventListener('click', (ev) => ev.stopPropagation());
  t.addEventListener('pointerdown', (ev) => {
    if (state.adding || state.placing || ev.button > 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    const sx = ev.clientX, sy = ev.clientY;
    const l0 = parseFloat(t.style.left), tp0 = parseFloat(t.style.top);
    const w = t.offsetWidth, h = t.offsetHeight;
    let moved = false;
    t.setPointerCapture(ev.pointerId);
    const move = (m) => {
      const dx = m.clientX - sx, dy = m.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) { moved = true; t.classList.add('dragging'); }
      const cdx = clamp(l0 + dx, 0, Math.max(0, p.vp.width - w)) - l0;
      const cdy = clamp(tp0 + dy, 0, Math.max(0, p.vp.height - h)) - tp0;
      t.style.left = px(l0 + cdx);
      t.style.top = px(tp0 + cdy);
      t.dataset.dx = cdx;
      t.dataset.dy = cdy;
    };
    const up = () => {
      t.removeEventListener('pointermove', move);
      t.removeEventListener('pointerup', up);
      t.removeEventListener('pointercancel', up);
      t.classList.remove('dragging');
      if (moved) {
        setFrom(x0 + Number(t.dataset.dx || 0), y0 + Number(t.dataset.dy || 0));
        if (!isSelectedEdit(e)) selectEdit(e); else afterEdit();
        setStatus('Text moved. Arrow keys nudge it; hold Shift for bigger steps.');
      } else {
        selectEdit(e);
      }
    };
    t.addEventListener('pointermove', move);
    t.addEventListener('pointerup', up);
    t.addEventListener('pointercancel', up);
  });
  t.addEventListener('keydown', (ev) => {
    const step = ev.shiftKey ? 10 : 1; // PDF points
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[ev.key];
    if (d) {
      ev.preventDefault();
      e.x = clamp(e.x + d[0], 0, pageW - 4);
      e.y = clamp(e.y + d[1], 0, pageH - 4);
      refreshOverlays().then(() => {
        const again = p.layer.querySelector('.addbox.sel');
        if (again) again.focus({ preventScroll: true });
      });
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      selectEdit(e);
    } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
      ev.preventDefault();
      removeEdit(e);
    }
  });
}

function textPreview(e, x, y, size, clickable) {
  const d = document.createElement('div');
  d.className = 'preview' + (clickable ? ' addbox' : '') + (isSelectedEdit(e) ? ' sel' : '');
  d.textContent = clean(e.text);
  Object.assign(d.style, {
    left: px(x),
    top: px(y - size * state.scale * TEXT_BASE),
    fontSize: px(size * state.scale),
    fontFamily: cssFamily(e.family),
    fontWeight: e.bold ? '700' : '400',
    fontStyle: e.italic ? 'italic' : 'normal',
    color: e.color,
  });
  return d;
}

function onLayerClick(p, ev) {
  if (state.placing) {
    const r = p.layer.getBoundingClientRect();
    const [cx, cy] = p.vp.convertToPdfPoint(ev.clientX - r.left, ev.clientY - r.top);
    const [pw, ph] = [p.vp.width / state.scale, p.vp.height / state.scale];
    const w = Math.min(160, pw * 0.4);
    const h = w * (state.placing.h / state.placing.w);
    const s = { id: state.nextId++, pageNum: p.num, x: clamp(cx - w / 2, 0, pw - w), y: clamp(cy - h / 2, 0, ph - h), w, h, png: state.placing.png };
    state.stamps.push(s);
    state.selStamp = s.id;
    setPlacing(null);
    refreshOverlays();
    renderList();
    setStatus('Signature placed. Drag it, or use the corner to resize it.');
    return;
  }
  if (state.selStamp) { state.selStamp = null; refreshOverlays(); renderList(); }
  if (!state.adding) {
    if (state.sel) deselect();
    return;
  }
  const r = p.layer.getBoundingClientRect();
  const [x, y] = p.vp.convertToPdfPoint(ev.clientX - r.left, ev.clientY - r.top);
  const e = {
    id: state.nextId++,
    kind: 'add',
    pageNum: p.num,
    x,
    y,
    text: 'Type here',
    family: 'g:' + DF.DEFAULT,
    bold: false,
    italic: false,
    size: 14,
    color: '#000000',
    cover: '#ffffff',
    fit: false,
  };
  state.edits.push(e);
  setAdding(false);
  selectEdit(e);
  setStatus('Text added. Type in the panel, and drag the text on the page to move it.');
  $('fText').focus();
  $('fText').select();
}


// ---------- floating signature blocks ----------
function setPlacing(sig) {
  state.placing = sig;
  $('signBtn').classList.toggle('active', !!sig);
  $('pages').classList.toggle('adding', !!sig || state.adding);
  if (sig) {
    if (state.adding) setAdding(false);
    setStatus('Click on the page where the signature should go. Press Esc to cancel.');
  }
}

async function startSignature() {
  if (!state.pages.length) return;
  const sig = await openSignatureDialog();
  if (sig) setPlacing(sig);
}

function stampEl(p, s) {
  const [left, top] = p.vp.convertToViewportPoint(s.x, s.y + s.h);
  const box = document.createElement('div');
  box.className = 'stamp' + (state.selStamp === s.id ? ' sel' : '');
  box.tabIndex = 0;
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Signature. Arrow keys move it, Delete removes it.');
  Object.assign(box.style, { left: px(left), top: px(top), width: px(s.w * state.scale), height: px(s.h * state.scale) });
  const img = document.createElement('img');
  img.src = s.png;
  img.alt = '';
  img.draggable = false;
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'stamp-x';
  del.textContent = '\u2715';
  del.setAttribute('aria-label', 'Remove signature');
  const grip = document.createElement('span');
  grip.className = 'stamp-grip';
  grip.setAttribute('aria-hidden', 'true');
  box.append(img, del, grip);

  const pageW = p.vp.width / state.scale;
  const pageH = p.vp.height / state.scale;
  const commit = () => {
    // Convert the box back to PDF points (bottom-left origin).
    const l = parseFloat(box.style.left);
    const t = parseFloat(box.style.top);
    const w = parseFloat(box.style.width) / state.scale;
    const h = parseFloat(box.style.height) / state.scale;
    const [x, y] = p.vp.convertToPdfPoint(l, t + h * state.scale);
    s.x = clamp(x, 0, pageW - w); s.y = clamp(y, 0, pageH - h); s.w = w; s.h = h;
  };
  const select = () => {
    if (state.selStamp !== s.id) {
      state.selStamp = s.id;
      document.querySelectorAll('.stamp.sel').forEach((n) => n.classList.remove('sel'));
      box.classList.add('sel');
      renderList();
    }
  };

  box.addEventListener('click', (ev) => ev.stopPropagation());
  box.addEventListener('pointerdown', (ev) => {
    if (ev.target === del || state.placing) return;
    ev.preventDefault();
    ev.stopPropagation();
    select();
    box.focus({ preventScroll: true });
    const resizing = ev.target === grip;
    const sx = ev.clientX, sy = ev.clientY;
    const l0 = parseFloat(box.style.left), t0 = parseFloat(box.style.top);
    const w0 = parseFloat(box.style.width), h0 = parseFloat(box.style.height);
    box.setPointerCapture(ev.pointerId);
    const move = (e) => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (resizing) {
        const w = clamp(w0 + dx, 30, p.vp.width - l0);
        box.style.width = px(w);
        box.style.height = px(w * (h0 / w0));
      } else {
        box.style.left = px(clamp(l0 + dx, 0, p.vp.width - w0));
        box.style.top = px(clamp(t0 + dy, 0, p.vp.height - h0));
      }
    };
    const up = () => {
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerup', up);
      box.removeEventListener('pointercancel', up);
      commit();
    };
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
  });
  box.addEventListener('focus', select);
  box.addEventListener('keydown', (ev) => {
    const step = ev.shiftKey ? 10 : 2;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
    if (d) {
      ev.preventDefault();
      box.style.left = px(clamp(parseFloat(box.style.left) + d[0], 0, p.vp.width - parseFloat(box.style.width)));
      box.style.top = px(clamp(parseFloat(box.style.top) + d[1], 0, p.vp.height - parseFloat(box.style.height)));
      commit();
    } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
      ev.preventDefault();
      removeStamp(s);
    }
  });
  del.addEventListener('click', (ev) => { ev.stopPropagation(); removeStamp(s); });
  return box;
}

function removeStamp(s) {
  state.stamps = state.stamps.filter((x) => x !== s);
  if (state.selStamp === s.id) state.selStamp = null;
  refreshOverlays();
  renderList();
}

function setAdding(on) {
  state.adding = on;
  if (on && state.placing) setPlacing(null);
  $('addBtn').classList.toggle('active', on);
  $('pages').classList.toggle('adding', on || !!state.placing);
  if (on) setStatus('Click on the page where the new text should go. Press Esc to cancel.');
}

// ---------- selection ----------
function selectedItemId() {
  if (!state.sel) return null;
  if (state.sel.type === 'item') return state.sel.itemId;
  const e = state.edits.find((x) => x.id === state.sel.id);
  return e && e.kind === 'replace' ? e.itemId : null;
}

function isSelectedEdit(e) {
  return !!state.sel && state.sel.type === 'edit' && state.sel.id === e.id;
}

function defaultsFor(it) {
  return {
    kind: 'replace',
    itemId: it.id,
    pageNum: it.page,
    item: it,
    text: it.str,
    family: it.family,
    bold: false,
    italic: false,
    size: round1(it.size),
    color: '#000000',
    cover: sampleCover(it),
    fit: true,
  };
}

// Reads the colour around a run, so the cover blends into the page.
function sampleCover(it) {
  const p = state.pages[it.page - 1];
  if (!p || !p.vp) return '#ffffff';
  const ctx = p.canvas.getContext('2d');
  const b = boxFor(p, it);
  const d = p.dpr;
  const strips = [
    [b.left, b.top - 4, b.width, 2],
    [b.left, b.top + b.height + 2, b.width, 2],
  ];
  let r = 0, g = 0, bl = 0, n = 0;
  for (const [x, y, w, h] of strips) {
    const sx = clamp(Math.floor(x * d), 0, p.canvas.width - 1);
    const sy = clamp(Math.floor(y * d), 0, p.canvas.height - 1);
    const sw = Math.min(Math.ceil(w * d), p.canvas.width - sx);
    const sh = Math.min(Math.ceil(h * d), p.canvas.height - sy);
    if (sw < 1 || sh < 1) continue;
    const img = ctx.getImageData(sx, sy, sw, sh).data;
    for (let i = 0; i < img.length; i += 16) {
      r += img[i];
      g += img[i + 1];
      bl += img[i + 2];
      n++;
    }
  }
  return n ? toHex(r / n, g / n, bl / n) : '#ffffff';
}

function currentEdit() {
  if (!state.sel) return null;
  if (state.sel.type === 'edit') return state.edits.find((e) => e.id === state.sel.id) || null;
  return state.edits.find((e) => e.kind === 'replace' && e.itemId === state.sel.itemId) || state.draft;
}

// Returns the edit being changed, creating it on the first change.
function ensureEdit() {
  const e = currentEdit();
  if (!e) return null;
  if (!state.edits.includes(e)) {
    e.id = state.nextId++;
    state.edits.push(e);
    state.draft = null;
  }
  return e;
}

function selectItem(itemId) {
  const it = state.items.get(itemId);
  if (!it) return;
  const existing = state.edits.find((e) => e.kind === 'replace' && e.itemId === itemId);
  state.sel = { type: 'item', itemId };
  state.draft = existing ? null : defaultsFor(it);
  afterSelectionChange(true);
}

function selectEdit(e) {
  state.sel = { type: 'edit', id: e.id };
  state.draft = null;
  afterSelectionChange(true);
}

function deselect() {
  state.sel = null;
  state.draft = null;
  afterSelectionChange(false);
}

async function afterSelectionChange(focusText) {
  showEditor();
  await refreshOverlays();
  renderList();
  updateHint();
  if (focusText && currentEdit()) {
    $('fText').focus();
    $('fText').select();
  }
}

// After a change made in the panel. Doesn't rewrite the inputs, so typing isn't interrupted.
async function afterEdit() {
  await refreshOverlays();
  renderList();
  await updateWarning();
}

function removeEdit(e) {
  state.edits = state.edits.filter((x) => x !== e);
  if (isSelectedEdit(e)) {
    state.sel = null;
    state.draft = null;
  }
  afterSelectionChange(false);
}

// ---------- the editor panel ----------
function rebuildFamilyOptions() {
  const sel = $('fFamily');
  const cur = sel.value;
  sel.innerHTML = '';
  const add = (label, items) => {
    const g = document.createElement('optgroup');
    g.label = label;
    for (const [v, t] of items) {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t;
      g.append(o);
    }
    sel.append(g);
  };
  add('Standard (matches most PDFs)', [['Helvetica', 'Sans (Helvetica)'], ['Times', 'Serif (Times)'], ['Courier', 'Mono (Courier)']]);
  for (const [label, names] of Object.entries(DF.GROUPS)) add(label, names.map((n) => [`g:${n}`, n]));
  const extra = DF.added();
  if (extra.length) add('Google Fonts you added', extra.map((n) => [`g:${n}`, n]));
  if (state.customFonts.length) add('Your fonts', state.customFonts.map((cf) => [cf.key, `Your font: ${cf.label}`]));
  sel.value = cur;
  DF.datalist($('fGfList'));
}

function showEditor() {
  const e = currentEdit();
  const pane = $('editPane');
  if (!e) {
    pane.hidden = true;
    return;
  }
  pane.hidden = false;
  rebuildFamilyOptions();
  $('editTitle').textContent = e.kind === 'add' ? 'Text box' : 'Edit text';
  $('fText').value = e.text;
  if (![...$('fFamily').options].some((o) => o.value === e.family) && isGoogle(e.family)) {
    DF.remember(googleName(e.family));
    rebuildFamilyOptions();
  }
  $('fFamily').value = e.family;
  $('fSize').value = e.size;
  $('fColor').value = e.color;
  const custom = isCustom(e.family);
  $('fBold').checked = e.bold && !custom;
  $('fItalic').checked = e.italic && !custom;
  $('fBold').disabled = custom;
  $('fItalic').disabled = custom;
  $('fFit').checked = e.fit;
  $('fFit').disabled = e.kind === 'add';
  $('fCover').value = e.cover || '#ffffff';
  $('fCover').disabled = e.kind === 'add';
  $('sampleCover').disabled = e.kind === 'add';
  $('revertEdit').textContent = e.kind === 'add' ? 'Delete' : 'Revert';
  $('warn').hidden = true;
  updateWarning();
}

async function updateWarning() {
  const e = currentEdit();
  const w = $('warn');
  if (!e) {
    w.hidden = true;
    return;
  }
  let msg = await checkText(e);
  if (!msg && e.kind === 'replace' && e.text) {
    try {
      const font = await getFont(await ensureMeasure(), state.measureCache, e.family, e.bold, e.italic);
      const text = clean(e.text);
      const width = font.widthOfTextAtSize(text, fittedSize(e, font, text));
      if (width > e.item.width + 0.5) {
        msg = e.fit
          ? 'Still wider than the original, even when shrunk. It may overlap the text beside it. Shorten it, or turn off shrinking if you want it at full size.'
          : 'Wider than the original text, so it may overlap the text beside it. Shorten it, or turn on shrinking.';
      }
    } catch { /* checkText already reports font problems */ }
  }
  w.textContent = msg;
  w.hidden = !msg;
}

function updateHint() {
  const hint = $('hint');
  if (!state.pages.length) {
    hint.textContent = 'Open a PDF, then click a line of text on the page.';
  } else if (state.adding) {
    hint.textContent = 'Click on the page where the new text should go.';
  } else {
    hint.textContent = 'Click a line of text on the page to change it, or use Sign to add a floating signature. Changes are listed below.';
  }
}

function renderList() {
  const ul = $('editList');
  ul.textContent = '';
  const current = currentEdit();
  for (const e of state.edits) {
    const li = document.createElement('li');
    if (e === current) li.classList.add('on');

    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'pick';
    pick.addEventListener('click', () => selectEdit(e));
    const txt = document.createElement('span');
    txt.className = 'txt';
    txt.textContent = e.text || '(text removed)';
    const meta = document.createElement('span');
    meta.className = 'meta';
    const style = [e.bold && !isCustom(e.family) ? 'bold' : '', e.italic && !isCustom(e.family) ? 'italic' : ''].filter(Boolean).join(' ');
    meta.textContent = `Page ${e.pageNum} · ${e.kind === 'add' ? 'New text' : 'Replaced'} · ${familyLabel(e.family)}${style ? ' ' + style : ''} ${e.size}pt`;
    pick.append(txt, meta);

    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'x';
    x.textContent = 'Remove';
    x.setAttribute('aria-label', 'Remove this change');
    x.addEventListener('click', () => removeEdit(e));

    li.append(pick, x);
    ul.append(li);
  }
  for (const s of state.stamps) {
    const li = document.createElement('li');
    if (state.selStamp === s.id) li.classList.add('on');
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'pick';
    const thumb = document.createElement('img');
    thumb.src = s.png; thumb.alt = ''; thumb.className = 'thumb';
    const box = document.createElement('span');
    box.className = 'grow';
    const txt = document.createElement('span');
    txt.className = 'txt';
    txt.textContent = 'Signature';
    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = `Page ${s.pageNum} · Floating block`;
    box.append(txt, meta);
    pick.append(thumb, box);
    pick.addEventListener('click', () => {
      state.selStamp = s.id;
      const pg = state.pages.find((q) => q.num === s.pageNum);
      if (pg) pg.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      refreshOverlays();
      renderList();
    });
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'x';
    x.textContent = 'Remove';
    x.setAttribute('aria-label', 'Remove this signature');
    x.addEventListener('click', () => removeStamp(s));
    li.append(pick, x);
    ul.append(li);
  }
}

function patch(change) {
  const e = ensureEdit();
  if (!e) return;
  Object.assign(e, change);
  afterEdit();
  updateWarning();
}

function wirePanel() {
  $('fText').addEventListener('input', (ev) => {
    const e = ensureEdit();
    if (!e) return;
    e.text = ev.target.value;
    afterEdit();
  });
  $('fFamily').addEventListener('change', (ev) => {
    patch({ family: ev.target.value });
    showEditor();
  });

  // Add any Google Font by name
  async function addGoogleFont() {
    const input = $('fGfName');
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (!/^[A-Za-z0-9][A-Za-z0-9 ]{1,40}$/.test(name)) {
      setStatus('Type the font name as it appears on fonts.google.com.', true);
      return;
    }
    setStatus(`Loading ${name}...`);
    const ok = await DF.load(name);
    if (!ok) {
      setStatus(`Could not load "${name}". Check the spelling and your connection.`, true);
      return;
    }
    DF.remember(name);
    rebuildFamilyOptions();
    input.value = '';
    const e = currentEdit();
    if (e) patch({ family: `g:${name}` });
    setStatus(`${name} added.`);
    showEditor();
  }
  $('fGfAdd').addEventListener('click', addGoogleFont);
  $('fGfName').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      addGoogleFont();
    }
  });
  $('fSize').addEventListener('input', (ev) => {
    const v = parseFloat(ev.target.value);
    if (Number.isFinite(v)) patch({ size: clamp(v, 4, 200) });
  });
  $('fColor').addEventListener('input', (ev) => patch({ color: ev.target.value }));
  $('fBold').addEventListener('change', (ev) => patch({ bold: ev.target.checked }));
  $('fItalic').addEventListener('change', (ev) => patch({ italic: ev.target.checked }));
  $('fFit').addEventListener('change', (ev) => patch({ fit: ev.target.checked }));
  $('fCover').addEventListener('input', (ev) => patch({ cover: ev.target.value }));
  $('sampleCover').addEventListener('click', () => {
    const e = currentEdit();
    if (!e || e.kind !== 'replace') return;
    const cover = sampleCover(e.item);
    $('fCover').value = cover;
    patch({ cover });
  });
  $('revertEdit').addEventListener('click', () => {
    const e = currentEdit();
    if (!e) return;
    if (state.edits.includes(e)) removeEdit(e);
    else deselect();
  });
  $('closeEdit').addEventListener('click', deselect);

  $('fFile').addEventListener('change', async (ev) => {
    const f = ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    const n = state.customFonts.length + 1;
    const cf = {
      key: `custom:${n}`,
      label: f.name.replace(/\.(ttf|otf)$/i, ''),
      bytes: new Uint8Array(await f.arrayBuffer()),
      cssName: `pdfeditor-font-${n}`,
    };
    try {
      state.customFonts.push(cf);
      await getFont(await ensureMeasure(), state.measureCache, cf.key, false, false);
      const face = new FontFace(cf.cssName, cf.bytes);
      await face.load();
      document.fonts.add(face);
    } catch (err) {
      console.error(err);
      state.customFonts = state.customFonts.filter((x) => x !== cf);
      setStatus('That font file could not be read. Try a .ttf or .otf file.', true);
      return;
    }
    const e = currentEdit();
    if (e) patch({ family: cf.key, bold: false, italic: false });
    rebuildFamilyOptions();
    setStatus(`Font "${cf.label}" added.`);
    showEditor();
  });
}

// ---------- saving ----------
async function buildPdf() {
  const doc = await PDFDocument.load(state.bytes.slice());
  doc.registerFontkit(fontkit);
  const pages = doc.getPages();
  const cache = {};
  const edits = state.edits.slice();

  // Prepare every font and size first, so a problem stops the save before anything is drawn.
  const plan = [];
  for (const e of edits) {
    const text = clean(e.text || '');
    let font = null;
    let size = e.size;
    try {
      font = await getFont(doc, cache, e.family, e.bold, e.italic);
      if (text) size = fittedSize(e, font, text);
    } catch (err) {
      throw new Error(`The text "${text.slice(0, 40)}" can't be written in ${familyLabel(e.family)}. ${err.message}`);
    }
    if (text) {
      try {
        font.widthOfTextAtSize(text, size);
      } catch {
        throw new Error(`The text "${text.slice(0, 40)}" has characters that ${familyLabel(e.family)} can't show. Choose another font, or upload a font that has them.`);
      }
    }
    plan.push({ e, text, font, size });
  }

  // 1. Covers, so new text is never hidden by a later cover.
  for (const { e } of plan) {
    if (e.kind !== 'replace') continue;
    const it = e.item;
    pages[e.pageNum - 1].drawRectangle({
      x: it.x - 0.5,
      y: it.y + it.size * COVER_BOTTOM,
      width: it.width + 1,
      height: it.size * (COVER_TOP - COVER_BOTTOM),
      color: hexRgb(e.cover || '#ffffff'),
    });
  }

  // 2. New text.
  for (const { e, text, font, size } of plan) {
    if (!text) continue;
    const page = pages[e.pageNum - 1];
    const x = e.kind === 'replace' ? e.item.x : e.x;
    const y = e.kind === 'replace' ? e.item.y : e.y;
    page.drawText(text, { x, y, size, font, color: hexRgb(e.color || '#000000') });
  }

  // 3. Floating signature blocks, drawn last so they sit on top.
  const embedded = new Map();
  for (const s of state.stamps) {
    let img = embedded.get(s.png);
    if (!img) {
      const bin = atob(s.png.split(',')[1]);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      img = await doc.embedPng(bytes);
      embedded.set(s.png, img);
    }
    pages[s.pageNum - 1].drawImage(img, { x: s.x, y: s.y, width: s.w, height: s.h });
  }

  return doc.save();
}

async function download() {
  if (!state.bytes) return;
  setStatus('Building the PDF…');
  try {
    const out = await buildPdf();
    const url = URL.createObjectURL(new Blob([out], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = state.fileName.replace(/\.pdf$/i, '') + '-edited.pdf';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setStatus((state.edits.length + state.stamps.length) ? `Downloaded with ${state.edits.length + state.stamps.length} change${state.edits.length + state.stamps.length === 1 ? '' : 's'}.` : 'Downloaded. No changes were made.');
  } catch (err) {
    console.error(err);
    setStatus(err.message || 'The PDF could not be built.', true);
  }
}

// ---------- toolbar and page wiring ----------
function enableControls(on) {
  for (const id of ['addBtn', 'signBtn', 'zoomIn', 'zoomOut', 'downloadBtn']) $(id).disabled = !on;
}

// Zoom that fits the widest page on screen, capped at 125%. Keeps phones from opening a page wider than the screen.
function fitScale() {
  const avail = $('viewer').clientWidth - 32;
  const widest = Math.max(...state.pages.map((p) => p.page.getViewport({ scale: 1 }).width));
  if (!avail || !isFinite(widest) || widest <= 0) return 1.25;
  return clamp(Math.floor((avail / widest) * 20) / 20, 0.5, 1.25);
}

function changeZoom(delta) {
  const next = clamp(Math.round((state.scale + delta) * 100) / 100, 0.5, 3);
  if (next === state.scale || !state.pages.length) return;
  state.scale = next;
  requestRender();
}

function init() {
  const onFile = (ev) => {
    const f = ev.target.files[0];
    ev.target.value = '';
    openFile(f);
  };
  $('fileInput').addEventListener('change', onFile);
  $('fileInput2').addEventListener('change', onFile);
  $('addBtn').addEventListener('click', () => setAdding(!state.adding));
  $('signBtn').addEventListener('click', () => (state.placing ? setPlacing(null) : startSignature()));
  $('zoomIn').addEventListener('click', () => changeZoom(0.25));
  $('zoomOut').addEventListener('click', () => changeZoom(-0.25));
  $('downloadBtn').addEventListener('click', download);

  const viewer = $('viewer');
  ['dragenter', 'dragover'].forEach((t) => viewer.addEventListener(t, (e) => {
    e.preventDefault();
    viewer.classList.add('drag');
  }));
  ['dragleave', 'drop'].forEach((t) => viewer.addEventListener(t, (e) => {
    e.preventDefault();
    viewer.classList.remove('drag');
  }));
  viewer.addEventListener('drop', (e) => openFile(e.dataTransfer.files[0]));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.placing) { setPlacing(null); setStatus(''); return; }
      if (state.adding) setAdding(false);
      else if (document.activeElement && document.activeElement.tagName !== 'INPUT') deselect();
      else if (state.sel) deselect();
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && document.activeElement === document.body) {
      const cur = currentEdit();
      if (cur && cur.kind === 'add') removeEdit(cur);
    }
  });

  wirePanel();
  renderList();
  updateHint();
  ensureMeasure();
}

init();
