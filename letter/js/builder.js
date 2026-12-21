(function () {
  'use strict';

  const KEY = 'letterBuilder.v2';
  const OLD_KEY = 'letterBuilder.v1';
  const PAGE = {
    a4: { w: 210, h: 297 },
    letter: { w: 216, h: 279 },
    a5: { w: 148, h: 210 },
    legal: { w: 216, h: 356 }
  };
  // The font list, the Google Fonts loader and the default font are shared by every Desk Builder tool (see ../../shared.js).
  const DF = window.DeskFonts;
  const BUILT_IN_FONTS = DF.STD;
  const GOOGLE_FONTS = DF.GROUPS;
  const GF_GENERIC = DF.GENERIC;
  const GF_VALUE = {}; // CSS font-family value -> Google Font name
  const gfValue = (name, generic) => DF.stack(name, generic);
  Object.keys(GOOGLE_FONTS).forEach((g) => GOOGLE_FONTS[g].forEach((n) => { GF_VALUE[gfValue(n, GF_GENERIC[g])] = n; }));

  // Every kind of block. kind: text (editable text), picture, table, spacer, pagebreak.
  const TYPES = {
    para: { name: 'Paragraph', icon: 'para' },
    text: { name: 'Free text', icon: 'text', ph: 'Type anything here' },
    picture: { name: 'Picture or signature', icon: 'image', kind: 'picture' },
    table: { name: 'Table', icon: 'table', kind: 'table' },
    sender: { name: "Sender's address", icon: 'home', ph: 'Your name and address' },
    date: { name: 'Date', icon: 'calendar', ph: 'Date, e.g. 19 December 2026' },
    refs: { name: 'References', icon: 'hash', ph: 'Your ref: [your reference]   Our ref: [our reference]', cls: 'refs' },
    recipient: { name: 'Recipient', icon: 'user', ph: 'Recipient name, title, organisation and address' },
    subject: { name: 'Subject line', icon: 'tag', ph: 'Subject line' },
    greeting: { name: 'Greeting', icon: 'hello', ph: 'Greeting, e.g. Dear Mr. Lee,' },
    closing: { name: 'Closing', icon: 'check', ph: 'Closing, e.g. Yours sincerely,' },
    signature: { name: 'Signature and name', icon: 'pen', ph: 'Signature space, then your typed name and title' },
    enclosure: { name: 'Enclosures or cc', icon: 'paperclip', ph: 'Enclosures or cc' },
    ps: { name: 'P.S. note', icon: 'note', ph: 'P.S.' },
    initials: { name: "Typist's initials", icon: 'font', ph: "Typist's initials, e.g. [AB:cd]", cls: 'initials' },
    classification: { name: 'Legal status', icon: 'shield', ph: 'Legal status, e.g. CONFIDENTIAL', cls: 'badge' },
    spacer: { name: 'Space', icon: 'spacer', kind: 'spacer' },
    pagebreak: { name: 'Page break', icon: 'pagebreak', kind: 'pagebreak' }
  };
  const MENU_GROUPS = [
    ['Write', ['para', 'text', 'picture', 'table']],
    ['Letter parts', ['sender', 'date', 'recipient', 'subject', 'greeting', 'closing', 'signature', 'refs', 'enclosure', 'ps', 'initials', 'classification']],
    ['Layout', ['spacer', 'pagebreak']]
  ];
  const DEFAULT_ITEMS = [
    { t: 'sender' }, { t: 'date' }, { t: 'recipient' }, { t: 'subject' }, { t: 'greeting' },
    { t: 'para' }, { t: 'para' }, { t: 'para' }, { t: 'closing' }, { t: 'signature' }
  ];
  const MAX_PARAS = 12;

  const $ = (id) => document.getElementById(id);
  const content = $('content');
  const sheet = $('sheet');
  const wrap = $('columnsWrap');
  const pageStyle = $('pageStyle');
  const ic = (n, s) => (window.DeskIcon ? window.DeskIcon(n, s || 16) : '');

  const state = {
    size: 'a4',
    orientation: 'portrait',
    margins: { t: 20, r: 20, b: 20, l: 20 },
    wmText: '',
    wmImg: '',
    wmOpacity: 'light',
    columns: 1,
    headerLeft: '',
    headerRight: '',
    headerImg: '',
    headerText: '',
    headerH: 25,
    footerLeft: '',
    footerRight: '',
    footerImg: '',
    footerText: '',
    footerH: 15,
    bgImg: '',
    bgOpacity: 100,
    fontFamily: DF.stack(DF.DEFAULT),
    fontSize: 11,
    fontColor: '#111111',
    letterType: 'formal',
    customFonts: [],
    gfonts: [], // Google Fonts added by name
    layout: 'block',
    numbered: false,
    recipientName: ''
  };

  let savedRange = null;

  // ---------- helpers ----------
  const currentType = () => LETTER_TYPES.find((t) => t.id === state.letterType) || LETTER_TYPES[0];
  const blks = () => Array.prototype.slice.call(wrap.querySelectorAll(':scope > .blk'));
  const firstBlk = (type) => blks().find((b) => b.dataset.type === type) || null;
  const bodyOf = (blk) => blk.querySelector('.blk-body');
  const firstText = (type) => { const b = firstBlk(type); return b ? bodyOf(b).textContent.trim() : ''; };

  function setStatus(msg) { $('status').textContent = msg; }
  function debounce(fn, ms) { let t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }
  function readFile(file, cb) { const r = new FileReader(); r.onload = () => cb(r.result); r.readAsDataURL(file); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---------- Google Fonts ----------
  const loadGoogleFont = DF.load;

  function googleNameOf(value) {
    if (GF_VALUE[value]) return GF_VALUE[value];
    const m = /^'([^']+)'/.exec(value || '');
    return m && (state.gfonts.indexOf(m[1]) !== -1 || DF.added().indexOf(m[1]) !== -1) ? m[1] : null;
  }

  // Fonts used inside the text are loaded again when a saved letter opens.
  function loadFontsInUse() {
    const names = {};
    const add = (n) => { if (n) names[n] = 1; };
    add(googleNameOf(state.fontFamily));
    state.gfonts.forEach(add);
    const html = wrap.innerHTML;
    Object.keys(GF_VALUE).forEach((v) => { const n = GF_VALUE[v]; if (html.indexOf(n) !== -1) add(n); });
    Object.keys(names).forEach(loadGoogleFont);
  }

  // ---------- selection handling (toolbar clicks must not lose the selection) ----------
  document.addEventListener('selectionchange', () => {
    const sel = window.getSelection();
    if (sel.rangeCount && content.contains(sel.anchorNode)) savedRange = sel.getRangeAt(0).cloneRange();
  });

  function restoreSelection() {
    if (!savedRange) return false;
    const node = savedRange.commonAncestorContainer;
    const el = node.nodeType === 1 ? node : node.parentElement;
    const block = el && el.closest('[contenteditable="true"]');
    if (!block) return false;
    block.focus();
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange);
    return true;
  }
  function hasSelection() { return !!(savedRange && !savedRange.collapsed); }

  // ---------- formatting ----------
  function applyBase() {
    content.style.fontFamily = state.fontFamily;
    content.style.fontSize = state.fontSize + 'pt';
    content.style.color = state.fontColor;
  }

  function applyFont(prop, value) {
    if (hasSelection() && restoreSelection()) {
      if (prop === 'fontSize') {
        document.execCommand('styleWithCSS', false, false);
        document.execCommand('fontSize', false, '7');
        content.querySelectorAll('font[size="7"]').forEach((f) => {
          const span = document.createElement('span');
          span.style.fontSize = value + 'pt';
          while (f.firstChild) span.appendChild(f.firstChild);
          f.replaceWith(span);
        });
      } else {
        document.execCommand('styleWithCSS', false, true);
        document.execCommand(prop === 'fontFamily' ? 'fontName' : 'foreColor', false, value);
      }
    } else {
      if (prop === 'fontFamily') state.fontFamily = value;
      if (prop === 'fontSize') state.fontSize = Number(value);
      if (prop === 'fontColor') state.fontColor = value;
      applyBase();
    }
    save();
  }

  function runCommand(cmd) {
    restoreSelection();
    document.execCommand(cmd, false, null);
    save();
  }

  // ---------- blocks ----------
  const kindOf = (type) => (TYPES[type] && TYPES[type].kind) || 'text';

  function alignSvg(al) {
    const d = al === 'left' ? 'M4 7h16M4 12h9M4 17h13' : al === 'center' ? 'M4 7h16M8 12h8M6 17h12' : 'M4 7h16M11 12h9M7 17h13';
    return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }

  function barHTML(type) {
    const T = TYPES[type];
    const k = kindOf(type);
    let extra = '';
    if (k === 'picture') {
      extra = '<select data-act="picw" aria-label="Picture width">' +
        [15, 25, 35, 50, 75, 100].map((n) => '<option value="' + n + '">' + n + '%</option>').join('') + '</select>' +
        ['left', 'center', 'right'].map((a) => '<button type="button" data-act="pical" data-al="' + a + '" title="Align ' + a + '" aria-label="Align ' + a + '">' + alignSvg(a) + '</button>').join('') +
        '<button type="button" data-act="pic-choose" title="Replace picture" aria-label="Replace picture">' + ic('image', 14) + '</button>';
    } else if (k === 'table') {
      extra = '<button type="button" data-act="row-add" title="Add a row">+ Row</button><button type="button" data-act="row-del" title="Remove the last row">&minus; Row</button>' +
        '<button type="button" data-act="col-add" title="Add a column">+ Col</button><button type="button" data-act="col-del" title="Remove the last column">&minus; Col</button>';
    } else if (k === 'spacer') {
      extra = '<select data-act="spch" aria-label="Space height">' + [5, 10, 15, 20, 30, 40].map((n) => '<option value="' + n + '">' + n + ' mm</option>').join('') + '</select>';
    }
    return '<div class="blk-bar no-print" contenteditable="false">' +
      '<span class="blk-grip" title="Drag to move" aria-label="Drag to move this block">' + ic('grip', 14) + '</span>' +
      '<span class="blk-label">' + ic(T.icon, 14) + '<span>' + esc(T.name) + '</span></span>' + extra +
      '<button type="button" data-act="up" title="Move up" aria-label="Move block up">' + ic('up', 14) + '</button>' +
      '<button type="button" data-act="down" title="Move down" aria-label="Move block down">' + ic('down', 14) + '</button>' +
      '<button type="button" data-act="del" class="del" title="Delete block" aria-label="Delete block">' + ic('x', 14) + '</button>' +
      '</div>';
  }
  const ADD_CHIPS = [['para', 'Paragraph'], ['picture', 'Picture'], ['table', 'Table'], ['spacer', 'Space'], ['pagebreak', 'Page break']];
  const insRow = (label) => '<div class="ins-row"><span class="ins-l">Add</span>' +
    ADD_CHIPS.map((c) => '<button type="button" data-act="add-type" data-type="' + c[0] + '" title="Add ' + c[1].toLowerCase() + ' ' + label + '">' + c[1] + '</button>').join('') +
    '<button type="button" data-act="add" class="more" aria-label="More block types" title="More block types">' + ic('plus', 13) + '<span>More</span></button></div>';
  const INS_HTML = '<div class="ins no-print" contenteditable="false">' + insRow('here') + '</div>';

  const TABLE_HTML = '<table class="tbl-t"><tbody>' + ['', ''].map(() => '<tr><td contenteditable="true"></td><td contenteditable="true"></td><td contenteditable="true"></td></tr>').join('') + '</tbody></table>';

  function fitPic(body) {
    const img = body.querySelector('img');
    const w = body.dataset.w || '35';
    const al = body.dataset.al || 'left';
    body.style.textAlign = al;
    if (img) { img.style.width = w + '%'; img.style.height = 'auto'; img.alt = 'Picture'; }
    let btn = body.querySelector('.pic-empty');
    if (!img && !btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pic-empty no-print';
      btn.dataset.act = 'pic-choose';
      btn.innerHTML = ic('image', 18) + '<span>Choose a picture or signature</span>';
      body.prepend(btn);
    } else if (img && btn) btn.remove();
    if (!body.querySelector('.pic-file')) {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*'; inp.className = 'pic-file no-print'; inp.hidden = true;
      body.append(inp);
    }
    const blk = body.closest('.blk');
    if (blk) {
      const sel = blk.querySelector('[data-act="picw"]');
      if (sel) sel.value = w;
      blk.querySelectorAll('[data-act="pical"]').forEach((b) => b.classList.toggle('on', b.dataset.al === al));
    }
  }

  function makeBlk(type, html, attrs) {
    attrs = attrs || {};
    const T = TYPES[type];
    const k = kindOf(type);
    const w = document.createElement('div');
    w.className = 'blk';
    w.dataset.type = type;
    w.innerHTML = '<span class="blk-handle no-print" contenteditable="false" tabindex="0" role="button" title="Drag to move. Or focus and press the up or down arrow." aria-label="Move block: drag, or press the up or down arrow">' + ic('grip', 16) + '</span>' +
      barHTML(type) + '<div class="blk-body"></div>' + INS_HTML;
    const body = w.querySelector('.blk-body');
    if (k === 'text') {
      body.className = 'blk-body block' + (T.cls ? ' ' + T.cls : '') + (type === 'para' ? ' ptext' : '');
      body.dataset.block = type;
      body.contentEditable = 'true';
      if (T.ph) body.dataset.placeholder = T.ph;
      body.innerHTML = html || '';
    } else {
      w.tabIndex = 0; // lets a tap select non-text blocks on touch screens
      if (k === 'picture') {
        body.className = 'blk-body pic';
        body.dataset.block = 'picture';
        body.dataset.w = attrs.w || '35';
        body.dataset.al = attrs.a || 'left';
        body.innerHTML = html || '';
        fitPic(body);
      } else if (k === 'table') {
        body.className = 'blk-body tbl';
        body.dataset.block = 'table';
        body.innerHTML = html || TABLE_HTML;
      } else if (k === 'spacer') {
        body.className = 'blk-body spc';
        body.dataset.block = 'spacer';
        body.dataset.h = attrs.hh || '10';
        body.style.height = body.dataset.h + 'mm';
        w.querySelector('[data-act="spch"]').value = body.dataset.h;
      } else {
        body.className = 'blk-body pgb';
        body.dataset.block = 'pagebreak';
        body.innerHTML = '<span class="no-print">Page break</span>';
      }
    }
    return w;
  }

  function serialize() {
    return blks().map((b) => {
      const type = b.dataset.type;
      const body = bodyOf(b);
      const k = kindOf(type);
      const o = { t: type };
      if (k === 'picture') {
        const img = body.querySelector('img');
        o.h = img ? img.outerHTML : '';
        o.w = body.dataset.w;
        o.a = body.dataset.al;
      } else if (k === 'spacer') o.hh = body.dataset.h;
      else if (k === 'pagebreak') { /* nothing to keep */ } else o.h = body.innerHTML;
      return o;
    });
  }

  function renderItems(items) {
    wrap.innerHTML = '<div class="ins first no-print" contenteditable="false">' + insRow('at the start') + '</div>';
    (items && items.length ? items : DEFAULT_ITEMS).forEach((it) => {
      if (!TYPES[it.t]) return;
      wrap.appendChild(makeBlk(it.t, it.h, it));
    });
    updateParaPlaceholders();
    applyStyleOptions();
  }

  function updateParaPlaceholders() {
    const list = blks().filter((b) => b.dataset.type === 'para').map(bodyOf);
    const n = list.length;
    list.forEach((el, i) => {
      el.dataset.placeholder =
        i === 0 ? currentType().body :
        i === n - 1 && n > 1 ? 'Closing paragraph: what happens next, or your thanks.' :
        'Details and reasons. One idea per paragraph.';
    });
    document.querySelectorAll('#addGrid [data-type="para"]').forEach((b) => { b.disabled = n >= MAX_PARAS; });
  }

  function insertBlock(type, after, quiet) {
    if (type === 'para' && blks().filter((b) => b.dataset.type === 'para').length >= MAX_PARAS) { setStatus('A letter can have up to ' + MAX_PARAS + ' paragraphs.'); return null; }
    const html = type === 'classification' ? 'CONFIDENTIAL' : '';
    const blk = makeBlk(type, html);
    if (after) after.after(blk); else wrap.querySelector(':scope > .ins.first').after(blk);
    updateParaPlaceholders();
    applyStyleOptions();
    if (!quiet) commit();
    if (!quiet) {
      const k = kindOf(type);
      if (k === 'text') bodyOf(blk).focus();
      else blk.focus({ preventScroll: true });
      blk.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      if (k === 'picture') bodyOf(blk).querySelector('.pic-file').click();
    }
    return blk;
  }

  function moveBlk(blk, dir) {
    const other = dir < 0 ? blk.previousElementSibling : blk.nextElementSibling;
    if (!other || !other.classList.contains('blk')) return;
    if (dir < 0) wrap.insertBefore(blk, other); else wrap.insertBefore(other, blk);
    updateParaPlaceholders();
    commit();
    blk.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function removeBlk(blk) {
    blk.remove();
    if (!blks().length) insertBlock('para', null, true);
    updateParaPlaceholders();
    commit();
  }

  // Delegated clicks for every block control.
  wrap.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const blk = b.closest('.blk');
    const body = blk ? bodyOf(blk) : null;
    const act = b.dataset.act;
    if (act === 'add') { openMenu(b, blk); return; }
    if (act === 'add-type') { insertBlock(b.dataset.type, blk); return; }
    if (act === 'up') moveBlk(blk, -1);
    else if (act === 'down') moveBlk(blk, 1);
    else if (act === 'del') removeBlk(blk);
    else if (act === 'pic-choose') body.querySelector('.pic-file').click();
    else if (act === 'pical') { body.dataset.al = b.dataset.al; fitPic(body); commit(); }
    else if (act === 'row-add' || act === 'row-del' || act === 'col-add' || act === 'col-del') tableAction(body, act);
  });

  wrap.addEventListener('change', (e) => {
    const t = e.target;
    const blk = t.closest('.blk');
    if (!blk) return;
    const body = bodyOf(blk);
    if (t.classList.contains('pic-file')) {
      const f = t.files[0];
      t.value = '';
      if (!f) return;
      readFile(f, (url) => {
        body.querySelectorAll('img').forEach((i) => i.remove());
        const img = document.createElement('img');
        img.src = url;
        body.prepend(img);
        fitPic(body);
        commit();
      });
    } else if (t.dataset.act === 'picw') { body.dataset.w = t.value; fitPic(body); commit(); }
    else if (t.dataset.act === 'spch') { body.dataset.h = t.value; body.style.height = t.value + 'mm'; commit(); }
  });

  function tableAction(body, act) {
    const tb = body.querySelector('tbody');
    const rows = tb.rows;
    const cell = () => { const td = document.createElement('td'); td.contentEditable = 'true'; return td; };
    if (act === 'row-add') {
      const tr = document.createElement('tr');
      for (let i = 0; i < rows[0].cells.length; i++) tr.appendChild(cell());
      tb.appendChild(tr);
    } else if (act === 'row-del') {
      if (rows.length > 1) tb.deleteRow(rows.length - 1);
    } else if (act === 'col-add') {
      for (let i = 0; i < rows.length; i++) rows[i].appendChild(cell());
    } else if (act === 'col-del') {
      if (rows[0].cells.length > 1) for (let i = 0; i < rows.length; i++) rows[i].deleteCell(rows[i].cells.length - 1);
    }
    commit();
  }

  // Paste as plain text, so letters do not pick up styles from other pages.
  wrap.addEventListener('paste', (e) => {
    const t = e.target.closest ? e.target.closest('[contenteditable="true"]') : null;
    if (!t) return;
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, text);
  });

  // ---------- drag to move blocks (mouse, pen and touch) ----------
  // Grab a block by its handle (left of the block, or the grip in its bar) and drag it.
  // The block follows the pointer and the other blocks slide aside as it passes them.
  let drag = null;
  const zoomOf = (el) => { const h = el.offsetHeight; return h ? el.getBoundingClientRect().height / h : 1; };
  function flip(els, before) {
    els.forEach((el) => {
      const b = before.get(el);
      if (b == null) return;
      const d = (b - el.getBoundingClientRect().top) / (drag ? drag.z : 1);
      if (Math.abs(d) < 1) return;
      el.style.transition = 'none';
      el.style.transform = 'translateY(' + d + 'px)';
      requestAnimationFrame(() => { el.style.transition = 'transform .16s ease'; el.style.transform = ''; });
    });
  }
  function dragMove(e) {
    if (!drag) return;
    const dy = e.clientY - drag.sy;
    if (!drag.on) {
      if (Math.abs(dy) < 5 && Math.abs(e.clientX - drag.sx) < 5) return;
      drag.on = true;
      drag.blk.classList.add('lifted');
      document.body.classList.add('blk-dragging');
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }
    e.preventDefault();
    const others = blks().filter((b) => b !== drag.blk);
    // Where should the block go? Before the first block whose middle is below the pointer.
    const y = e.clientY;
    let target = null;
    for (const b of others) {
      const r = b.getBoundingClientRect();
      const m = getComputedStyle(b).transform;
      const shift = m && m !== 'none' ? (new DOMMatrixReadOnly(m).m42 * drag.z) : 0; // ignore the slide animation
      const mid = r.top - shift + r.height / 2;
      if (y < mid) { target = b; break; }
    }
    const cur = drag.blk.nextElementSibling && drag.blk.nextElementSibling.classList.contains('blk') ? drag.blk.nextElementSibling : null;
    if (target !== cur && target !== drag.blk) {
      const before = new Map(others.map((b) => [b, b.getBoundingClientRect().top]));
      if (target) wrap.insertBefore(drag.blk, target);
      else { const last = others[others.length - 1]; if (last) last.after(drag.blk); }
      flip(others, before);
      drag.moved = true;
    }
    // Keep the block under the pointer, whatever its new place in the list.
    const nat = drag.blk.getBoundingClientRect().top - drag.ty * drag.z;
    drag.ty = (drag.top0 + dy - nat) / drag.z;
    drag.blk.style.transform = 'translateY(' + drag.ty + 'px)';
    // scroll the page when dragging near the top or bottom of the screen
    const edge = 60, vh = window.innerHeight;
    const sc = $('stage') && $('stage').scrollHeight > $('stage').clientHeight ? $('stage') : null;
    const step = y < edge ? -12 : y > vh - edge ? 12 : 0;
    if (step) { if (sc) sc.scrollTop += step; else window.scrollBy(0, step); }
  }
  function dragEnd() {
    if (!drag) return;
    const d = drag;
    drag = null;
    window.removeEventListener('pointermove', dragMove);
    window.removeEventListener('pointerup', dragEnd);
    window.removeEventListener('pointercancel', dragEnd);
    document.body.classList.remove('blk-dragging');
    if (!d.on) return;
    d.blk.style.transition = 'transform .16s ease';
    d.blk.style.transform = '';
    setTimeout(() => { d.blk.classList.remove('lifted'); d.blk.style.transition = ''; }, 170);
    blks().forEach((b) => { b.style.transition = ''; });
    if (d.moved && d.blk.parentNode) {
      updateParaPlaceholders();
      commit();
      setStatus('Block moved. Undo with Ctrl+Z.');
    }
  }
  wrap.addEventListener('pointerdown', (e) => {
    const g = e.target.closest ? e.target.closest('.blk-grip, .blk-handle') : null;
    if (!g || e.button > 0) return;
    const blk = g.closest('.blk');
    if (!blk) return;
    e.preventDefault();
    const z = zoomOf(blk);
    drag = { blk, sy: e.clientY, sx: e.clientX, ty: 0, z, on: false, moved: false, top0: blk.getBoundingClientRect().top };
    window.addEventListener('pointermove', dragMove, { passive: false });
    window.addEventListener('pointerup', dragEnd);
    window.addEventListener('pointercancel', dragEnd);
  });
  // Keyboard: focus the handle and use Alt + arrow keys to move the block.
  wrap.addEventListener('keydown', (e) => {
    const g = e.target.closest ? e.target.closest('.blk-grip, .blk-handle') : null;
    if (!g) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const blk = g.closest('.blk');
      moveBlk(blk, e.key === 'ArrowUp' ? -1 : 1);
      const again = blk.querySelector('.blk-handle');
      if (again) again.focus();
    }
  });
  // Old browser drag-and-drop is off: the pointer drag above replaces it.
  wrap.addEventListener('dragstart', (e) => {
    if (e.target.closest && e.target.closest('.blk') && !e.target.closest('[contenteditable="true"]')) e.preventDefault();
  });

  // ---------- the add-block menu ----------
  const menu = $('addMenu');
  let menuAfter = null;
  let menuAnchor = null;

  function buildMenu() {
    menu.innerHTML = MENU_GROUPS.map((g) =>
      '<p class="menu-h">' + g[0] + '</p><div class="menu-grid">' +
      g[1].map((t) => '<button type="button" role="menuitem" data-type="' + t + '">' + ic(TYPES[t].icon, 18) + '<span>' + esc(TYPES[t].name) + '</span></button>').join('') +
      '</div>').join('');
  }
  function openMenu(anchor, after) {
    menuAfter = after || null;
    menuAnchor = anchor;
    menu.hidden = false;
    menu.classList.toggle('sheet-mode', window.innerWidth <= 700);
    if (window.innerWidth > 700) {
      const r = anchor.getBoundingClientRect();
      const mw = menu.offsetWidth;
      const mh = menu.offsetHeight;
      let left = Math.min(Math.max(8, r.left + r.width / 2 - mw / 2), window.innerWidth - mw - 8);
      let top = r.bottom + 8;
      if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 8);
      menu.style.left = left + 'px';
      menu.style.top = top + 'px';
    } else { menu.style.left = ''; menu.style.top = ''; }
    const first = menu.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }
  function closeMenu() { menu.hidden = true; menuAnchor = null; }
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-type]');
    if (!b) return;
    const after = menuAfter;
    closeMenu();
    insertBlock(b.dataset.type, after);
  });
  document.addEventListener('mousedown', (e) => { if (!menu.hidden && !menu.contains(e.target) && !(menuAnchor && menuAnchor.contains(e.target))) closeMenu(); });
  document.addEventListener('touchstart', (e) => { if (!menu.hidden && !menu.contains(e.target) && !(menuAnchor && menuAnchor.contains(e.target))) closeMenu(); }, { passive: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenu(); closePanel(); } });

  function buildAddGrid() {
    const g = $('addGrid');
    const types = ['para', 'text', 'picture', 'table', 'spacer', 'pagebreak', 'sender', 'date', 'recipient', 'subject', 'greeting', 'closing', 'signature', 'refs', 'enclosure', 'ps', 'initials', 'classification'];
    g.innerHTML = types.map((t) => '<button type="button" data-type="' + t + '" title="Add ' + esc(TYPES[t].name.toLowerCase()) + ' at the end">' + ic(TYPES[t].icon, 16) + '<span>' + esc(TYPES[t].name) + '</span></button>').join('');
    g.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-type]');
      if (!b) return;
      const all = blks();
      insertBlock(b.dataset.type, all.length ? all[all.length - 1] : null);
      if (window.innerWidth <= 900) closePanel();
    });
  }

  // ---------- undo / redo (snapshots of the blocks) ----------
  const history = [];
  let hIdx = -1;
  let hTimer = null;

  function snapshot() { return JSON.stringify(serialize()); }
  function restoreSnapshot(str) {
    renderItems(JSON.parse(str));
    save(true);
  }
  function pushHistory() {
    clearTimeout(hTimer);
    hTimer = null;
    const snap = snapshot();
    if (hIdx >= 0 && history[hIdx] === snap) return;
    history.splice(hIdx + 1);
    history.push(snap);
    if (history.length > 60) history.shift();
    hIdx = history.length - 1;
  }
  function pushHistorySoon() { clearTimeout(hTimer); hTimer = setTimeout(pushHistory, 500); }
  function undo() { if (hTimer) pushHistory(); if (hIdx > 0) { hIdx--; restoreSnapshot(history[hIdx]); } }
  function redo() { if (hTimer) pushHistory(); if (hIdx < history.length - 1) { hIdx++; restoreSnapshot(history[hIdx]); } }
  // A structural change (add, move, delete, type): save and record at once.
  function commit() { pushHistory(); save(true); try { repage(); } catch (e) { /* not ready yet */ } }

  $('btnUndo').addEventListener('click', undo);
  $('btnRedo').addEventListener('click', redo);
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
  });

  // ---------- layout style, numbering ----------
  const FORMAT_TIPS = {
    block: 'Everything starts at the left margin. The safest choice.',
    modified: "The sender's address, date, closing and signature start at the centre.",
    semi: 'As modified block, with the first line of each paragraph indented.',
    hanging: 'The first line stays flush left and the rest are indented. Good for summaries and offers.',
    ams: 'No greeting or closing. The subject line appears in capitals and takes their place.'
  };

  function applyStyleOptions() {
    sheet.classList.toggle('modified', state.layout === 'modified');
    sheet.classList.toggle('semi', state.layout === 'semi');
    sheet.classList.toggle('hanging', state.layout === 'hanging');
    sheet.classList.toggle('ams', state.layout === 'ams');
    sheet.classList.toggle('numbered', !!state.numbered);
    // AMS simplified leaves out the greeting; the subject line does its job.
    blks().forEach((b) => { if (b.dataset.type === 'greeting') b.classList.toggle('is-hidden', state.layout === 'ams'); });
    $('formatTip').textContent = FORMAT_TIPS[state.layout] || '';
  }

  // ---------- before you send: a short checklist ----------
  function visibleText() {
    return blks().filter((b) => !b.classList.contains('is-hidden') && kindOf(b.dataset.type) === 'text').map((b) => bodyOf(b).textContent).join('\n');
  }

  function updateChecklist() {
    const list = $('checklist');
    if (!list) return;
    const paras = blks().filter((b) => b.dataset.type === 'para' && bodyOf(b).textContent.trim()).length;
    const hasSigImage = blks().some((b) => b.dataset.type === 'picture' && bodyOf(b).querySelector('img'));
    const items = [
      ['Recipient', !!firstText('recipient')],
      ['Greeting', state.layout === 'ams' || !!firstText('greeting')],
      ['At least one body paragraph', paras > 0],
      ['Closing', !!firstText('closing')],
      ['Your name under the signature', !!firstText('signature') || hasSigImage],
      ['No [brackets] left to replace', !/[[\]]/.test(visibleText())]
    ];
    list.innerHTML = '';
    items.forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item[0];
      li.classList.toggle('done', item[1]);
      list.appendChild(li);
    });
    const left = items.filter((i) => !i[1]).length;
    $('checkStatus').textContent = left ? left + ' to go.' : 'Ready to download.';
  }

  function greetingFor(name) {
    name = (name || '').trim();
    return name ? 'Dear ' + name + ',' : 'Dear Sir or Madam,';
  }

  // ---------- letter type ----------
  function populateTypes() {
    const sel = $('letterType');
    sel.innerHTML = '';
    LETTER_TYPES.forEach((t) => {
      const o = document.createElement('option');
      o.value = t.id;
      o.textContent = t.name;
      sel.appendChild(o);
    });
  }
  function showTip() {
    $('typeTip').textContent = currentType().tone;
    const g = LETTER_GUIDES[currentType().id];
    const list = (a) => '<ul>' + a.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
    $('typeGuide').hidden = !g;
    if (g) $('guideBody').innerHTML = '<p><b>When to use:</b> ' + esc(g.when) + '</p><p><b>Length:</b> ' + esc(g.length) + '<br><b>Format:</b> ' + esc(g.format) + '</p>' +
      '<h4>Build it</h4>' + list(g.steps) + '<h4>Do</h4>' + list(g.dos) + '<h4>Avoid</h4>' + list(g.donts) + (g.phrases ? '<h4>Useful phrases</h4>' + list(g.phrases) : '');
    updateParaPlaceholders();
  }

  // Makes sure a greeting or closing block exists, then returns it.
  function ensureBlk(type) {
    let b = firstBlk(type);
    if (b) return b;
    const paras = blks().filter((x) => x.dataset.type === 'para');
    if (type === 'greeting') {
      const before = paras[0] ? paras[0].previousElementSibling : null;
      b = insertBlock('greeting', before && before.classList.contains('blk') ? before : null, true);
    } else {
      const last = paras.length ? paras[paras.length - 1] : blks().pop();
      b = insertBlock(type, last || null, true);
    }
    return b;
  }

  // force = true overwrites existing greeting and closing; false only fills empty ones.
  function applyType(force) {
    const t = currentType();
    const g = firstBlk('greeting');
    const c = firstBlk('closing');
    if (g && (force || !bodyOf(g).textContent.trim())) bodyOf(g).textContent = t.greeting;
    if (c && (force || !bodyOf(c).textContent.trim())) bodyOf(c).textContent = t.closing;
    if (force) {
      if (!g && state.layout !== 'ams') bodyOf(ensureBlk('greeting')).textContent = t.greeting;
      if (!c) bodyOf(ensureBlk('closing')).textContent = t.closing;
    }
    showTip();
  }

  // ---------- header and footer ----------
  function renderPart(part) {
    const full = state[part + 'Img'];
    const left = state[part + 'Left'];
    const right = state[part + 'Right'];
    const text = state[part + 'Text'];
    const h = state[part + 'H'] + 'mm';
    const img = $(part + 'ImgEl');
    img.src = full || '';
    img.hidden = !full;
    img.style.height = full ? h : '';
    $(part + 'Row').hidden = !!full || !(left || right || text);
    const L = $(part + 'LeftEl');
    L.src = left || ''; L.hidden = !left || !!full; L.style.height = h;
    const R = $(part + 'RightEl');
    R.src = right || ''; R.hidden = !right || !!full; R.style.height = h;
    const T = $(part + 'TextEl');
    T.textContent = text || ''; T.hidden = !text || !!full;
    $(part + 'Area').hidden = !(full || left || right || text);
  }
  function renderHF() { renderPart('header'); renderPart('footer'); }

  function renderBG() {
    const bg = $('pageBg');
    bg.hidden = !state.bgImg;
    bg.style.backgroundImage = state.bgImg ? 'url("' + state.bgImg + '")' : 'none';
    sheet.style.setProperty('--bgop', String(state.bgOpacity / 100));
    $('bgOpVal').textContent = state.bgOpacity;
  }

  // ---------- page layout ----------
  function pageSizeMm() {
    const p = PAGE[state.size];
    const landscape = state.orientation === 'landscape';
    return { w: landscape ? p.h : p.w, h: landscape ? p.w : p.h };
  }

  // ---------- page marks ----------
  // Shows where each printed page ends, with the header and footer repeated, like a word processor.
  const pager = window.DeskPages.create({
    sheet, watch: wrap,
    items: () => blks().filter((b) => !b.classList.contains('is-hidden') && b.offsetParent !== null),
    enabled: () => !sheet.classList.contains('reflow') && state.columns !== 2,
    geom: () => { const z = pageSizeMm(); const m = state.margins; return { pw: z.w, ph: z.h, mt: m.t, mb: m.b, ml: m.l, mr: m.r }; },
    head: () => document.querySelector('#headerArea > tr:not(.bleed-sp) > td'),
    foot: () => document.querySelector('#footerArea > tr:not(.bleed-sp) > td'),
    cloneHead: () => () => { const d = document.createElement('div'); d.append(...[...document.querySelector('#headerArea > tr:not(.bleed-sp) > td').children].map((n) => n.cloneNode(true))); return d; },
    cloneFoot: () => () => { const d = document.createElement('div'); d.append(...[...document.querySelector('#footerArea > tr:not(.bleed-sp) > td').children].map((n) => n.cloneNode(true))); return d; },
    forced: (b) => b.dataset.type === 'pagebreak',
    marks: () => localStorage.getItem('deskPages.marks') !== '0',
    perPage: (layer, k, top, ph, w) => {
      if (k === 0) return;
      const bg = $('pageBg');
      if (!bg.hidden) {
        const t = bg.cloneNode(false); t.removeAttribute('id'); t.hidden = false; t.className = 'page-bg';
        t.style.top = top + 'px'; t.style.height = ph + 'px'; t.style.bottom = 'auto'; layer.appendChild(t);
      }
      const wm = $('wm');
      if (!wm.hidden) {
        const t = wm.cloneNode(true); t.removeAttribute('id'); t.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
        t.style.top = (top + ph / 2) + 'px'; layer.appendChild(t);
      }
    },
    onPages: (n, on) => {
      const el = $('pageCount');
      if (el) { el.textContent = on ? (n === 1 ? '1 page' : n + ' pages') : ''; el.hidden = !on; }
      updateGutter();
    }
  });
  const repage = () => pager.schedule();
  const mk = $('showMarks');
  if (mk) { mk.checked = localStorage.getItem('deskPages.marks') !== '0'; mk.addEventListener('change', () => { localStorage.setItem('deskPages.marks', mk.checked ? '1' : '0'); pager.run(); }); }

  // Block controls sit in the margin beside the page when there is room, so they never cover the text.
  function updateGutter() {
    const stage = $('stage');
    const r = sheet.getBoundingClientRect();
    const z = parseFloat(sheet.style.zoom) || 1;
    const room = (stage.getBoundingClientRect().right - r.right) + state.margins.r * 96 / 25.4 * z;
    sheet.classList.toggle('gutter', !sheet.classList.contains('reflow') && room >= 150);
  }

  function updateLayout() {
    const sz = pageSizeMm();
    const w = sz.w;
    const h = sz.h;
    const mg = state.margins;
    const st = sheet.style;
    st.setProperty('--pw', w + 'mm');
    st.setProperty('--ph', h + 'mm');
    st.setProperty('--mt', mg.t + 'mm');
    st.setProperty('--mr', mg.r + 'mm');
    st.setProperty('--mb', mg.b + 'mm');
    st.setProperty('--ml', mg.l + 'mm');
    // With a full-page background, the printer margin is zero so the picture reaches the paper edge.
    // The page margins are then kept by spacer rows and cell padding inside the table (see the print CSS).
    const bleed = !!state.bgImg;
    sheet.classList.toggle('bleed', bleed);
    pageStyle.textContent = '@page { size: ' + w + 'mm ' + h + 'mm; margin: ' +
      (bleed ? '0' : mg.t + 'mm ' + mg.r + 'mm ' + mg.b + 'mm ' + mg.l + 'mm') + '; }';
    wrap.classList.toggle('two', state.columns === 2);
    applyZoom();
    repage();
  }

  // Zoom: a number, or "fit" to scale the page to the width of the screen (default on phones).
  function applyZoom() {
    const v = $('zoom').value;
    const reflow = v === 'fit' && window.innerWidth <= 700;
    sheet.classList.toggle('reflow', reflow);
    if (reflow) { sheet.style.zoom = '1'; return; }
    if (v === 'fit') {
      const stage = $('stage');
      const cs = getComputedStyle(stage);
      const avail = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const pagePx = pageSizeMm().w * 96 / 25.4;
      sheet.style.zoom = String(Math.max(0.3, Math.min(1.5, avail / pagePx)));
    } else sheet.style.zoom = v;
    repage();
  }

  // ---------- watermark ----------
  function renderWM() {
    const wm = $('wm');
    $('wmLabel').textContent = state.wmText || '';
    $('wmLabel').hidden = !state.wmText || !!state.wmImg;
    const im = $('wmImg');
    im.src = state.wmImg || '';
    im.hidden = !state.wmImg;
    wm.hidden = !(state.wmText || state.wmImg);
    wm.className = 'watermark ' + (state.wmOpacity || 'light');
  }

  // ---------- samples ----------
  function toHtml(t) { return esc(t).replace(/\n/g, '<br>'); }

  function loadSample(id) {
    const t = LETTER_TYPES.find((x) => x.id === id);
    if (!t || !SAMPLES[id]) return;
    const sm = Object.assign({}, SAMPLE_BASE, SAMPLES[id]);
    state.letterType = id;
    const items = [];
    const add = (type, text) => items.push({ t: type, h: toHtml(text || '') });
    add('sender', sm.sender);
    add('date', sm.date);
    if (sm.refs) add('refs', sm.refs);
    add('recipient', sm.recipient);
    if (sm.subject) add('subject', sm.subject);
    add('greeting', sm.greeting);
    (sm.paras || []).forEach((p) => items.push({ t: 'para', h: esc(p) }));
    add('closing', sm.closing);
    add('signature', sm.signature);
    if (sm.enclosure) add('enclosure', sm.enclosure);
    if (sm.ps) add('ps', sm.ps);
    renderItems(items);
    syncControls();
    showTip();
    commit();
    setStatus('Sample loaded. Replace the text in brackets with your own.');
  }

  // ---------- autosave ----------
  function save(structural) {
    updateChecklist();
    if (!structural) pushHistorySoon();
    try {
      localStorage.setItem(KEY, JSON.stringify({ state: state, items: serialize() }));
      setStatus('Saved');
    } catch (e) {
      setStatus('Autosave failed (images may be too large). Download your letter before closing.');
    }
  }
  const saveSoon = debounce(save, 400);

  // Letters saved by the first version kept fixed fields. They become blocks here.
  function fromV1(d) {
    const b = d.blocks || {};
    const hid = (d.state && d.state.hidden) || {};
    const items = [];
    ['classification', 'sender', 'date', 'refs', 'recipient', 'subject', 'greeting', 'PARAS', 'closing', 'signature', 'initials', 'enclosure', 'ps'].forEach((n) => {
      if (n === 'PARAS') { (d.paras || []).forEach((h) => items.push({ t: 'para', h: h })); return; }
      if (n === 'classification' && !(d.state && d.state.classification)) return;
      if (hid[n]) return;
      items.push({ t: n, h: b[n] || (n === 'classification' ? d.state.classification : '') });
    });
    return items;
  }

  function load() {
    try {
      let raw = localStorage.getItem(KEY);
      let items;
      if (raw) {
        const data = JSON.parse(raw);
        Object.assign(state, data.state || {});
        items = data.items;
      } else {
        raw = localStorage.getItem(OLD_KEY);
        if (!raw) return false;
        const data = JSON.parse(raw);
        Object.assign(state, data.state || {});
        items = fromV1(data);
      }
      state.gfonts = state.gfonts || [];
      renderItems(items);
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---------- fonts list ----------
  function rebuildFontOptions() {
    const sel = $('fontFamily');
    sel.innerHTML = '';
    const group = (label, list) => {
      if (!list.length) return;
      const g = document.createElement('optgroup');
      g.label = label;
      list.forEach((f) => { const o = document.createElement('option'); o.value = f[0]; o.textContent = f[1]; g.appendChild(o); });
      sel.appendChild(g);
    };
    group('Standard fonts', BUILT_IN_FONTS);
    Object.keys(GOOGLE_FONTS).forEach((g) => group(g, GOOGLE_FONTS[g].map((n) => [gfValue(n, GF_GENERIC[g]), n])));
    group('Google Fonts you added', state.gfonts.map((n) => [gfValue(n), n]));
    group('Your uploads', state.customFonts.map((f) => [f.name, f.label || 'Uploaded font']));
    sel.value = state.fontFamily;
    if (sel.value !== state.fontFamily) {
      // The saved font may be one that is no longer in the list.
      const o = document.createElement('option');
      o.value = state.fontFamily; o.textContent = state.fontFamily.split(',')[0].replace(/'/g, '');
      sel.insertBefore(o, sel.firstChild);
      sel.value = state.fontFamily;
    }
    const dl = $('gfList');
    dl.innerHTML = Object.keys(GF_VALUE).map((v) => '<option value="' + esc(GF_VALUE[v]) + '">').join('');
  }

  function loadCustomFont(name, url) {
    const face = new FontFace(name, 'url(' + url + ')');
    return face.load().then((loaded) => { document.fonts.add(loaded); });
  }

  // Picks a font: loads it first when it comes from Google Fonts, then applies it.
  function chooseFont(value) {
    const g = googleNameOf(value);
    applyFont('fontFamily', value);
    if (g) {
      setStatus('Loading ' + g + '…');
      loadGoogleFont(g).then((ok) => setStatus(ok ? g + ' loaded' : 'Could not load ' + g + '. Check your connection.'));
    }
  }

  // ---------- sync panel controls with state ----------
  function syncControls() {
    $('letterType').value = state.letterType;
    $('pageSize').value = state.size;
    $('orientation').value = state.orientation;
    $('mT').value = state.margins.t;
    $('mB').value = state.margins.b;
    $('mL').value = state.margins.l;
    $('mR').value = state.margins.r;
    $('wmText').value = state.wmText || '';
    $('wmOpacity').value = state.wmOpacity || 'light';
    $('columns').value = String(state.columns);
    $('headerH').value = state.headerH;
    $('headerHVal').textContent = state.headerH;
    $('footerH').value = state.footerH;
    $('footerHVal').textContent = state.footerH;
    $('headerText').value = state.headerText;
    $('footerText').value = state.footerText;
    $('bgOp').value = state.bgOpacity;
    $('fontColor').value = state.fontColor;
    $('fontSize').value = String(state.fontSize);
    $('layoutStyle').value = state.layout;
    $('numbered').checked = !!state.numbered;
    $('recipientName').value = state.recipientName || '';
  }

  function refresh() {
    renderHF();
    updateLayout();
    renderBG();
    renderWM();
    save();
  }

  // ---------- side panel: tabs and the mobile drawer ----------
  document.querySelectorAll('.tab').forEach((t) => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((x) => {
        const on = x === t;
        x.classList.toggle('on', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      document.querySelectorAll('.pane').forEach((p) => { p.hidden = p.dataset.pane !== t.dataset.tab; });
    });
  });

  function openPanel() { document.body.classList.add('panel-open'); $('scrim').hidden = false; $('btnPanel').setAttribute('aria-expanded', 'true'); }
  function closePanel() { document.body.classList.remove('panel-open'); $('scrim').hidden = true; $('btnPanel').setAttribute('aria-expanded', 'false'); }
  $('btnPanel').addEventListener('click', () => (document.body.classList.contains('panel-open') ? closePanel() : openPanel()));
  $('btnPanelClose').addEventListener('click', closePanel);
  $('scrim').addEventListener('click', closePanel);

  $('zoom').addEventListener('change', applyZoom);
  window.addEventListener('resize', debounce(() => { if ($('zoom').value === 'fit') applyZoom(); else { updateGutter(); } }, 100));

  // Highlight bold / italic / underline for the text at the caret.
  document.addEventListener('selectionchange', () => {
    ['bold', 'italic', 'underline'].forEach((c) => {
      const b = document.querySelector('[data-cmd="' + c + '"]');
      let on = false;
      try { on = savedRange && content.contains(savedRange.commonAncestorContainer) && document.queryCommandState(c); } catch (e) { on = false; }
      b.classList.toggle('on', !!on);
    });
  });

  // ---------- change case ----------
  // Works on the selected text, or on the whole block when nothing is selected.
  // Only the text inside each node changes, so bold, italic and colour are kept.
  const LETTER = /[A-Za-z\u00C0-\u024F]/;
  const SMALL_WORDS = ['a', 'an', 'the', 'and', 'but', 'or', 'nor', 'for', 'so', 'yet', 'of', 'in', 'on', 'at', 'to', 'by', 'with', 'from', 'as', 'up', 'via'];
  const ABBR = ['mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'no', 'vs', 'inc', 'ltd', 'co', 'dept', 'etc'];

  function transformText(s, mode, st) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      const isLetter = LETTER.test(ch);
      let t = ch;
      if (mode === 'lower') t = ch.toLowerCase();
      else if (mode === 'upper') t = ch.toUpperCase();
      else if (mode === 'title') {
        const startsWord = isLetter && !LETTER.test(st.last) && !/[0-9'\u2019]/.test(st.last);
        if (startsWord) {
          const word = (s.slice(i).match(/^[A-Za-z\u00C0-\u024F'\u2019]+/) || [''])[0].toLowerCase();
          const small = !st.first && SMALL_WORDS.indexOf(word) !== -1;
          t = small ? ch.toLowerCase() : ch.toUpperCase();
        } else t = ch.toLowerCase();
        if (isLetter) st.first = false;
      } else if (mode === 'sentence') {
        if (isLetter) {
          t = st.cap ? ch.toUpperCase() : ch.toLowerCase();
          st.cap = false;
          st.word += ch.toLowerCase();
        } else {
          if (ch === '!' || ch === '?') st.cap = true;
          if (ch === '.') {
            const w = st.word;
            if (!(w.length === 1 || ABBR.indexOf(w) !== -1)) st.cap = true;
          }
          if (ch === '\n') st.cap = true;
          st.word = '';
        }
      }
      out += t;
      st.last = ch;
    }
    return out;
  }

  function targetRange() {
    if (!savedRange) return null;
    const node = savedRange.commonAncestorContainer;
    const el = node.nodeType === 1 ? node : node.parentElement;
    const block = el && el.closest('[contenteditable="true"]');
    if (!block) return null;
    if (!savedRange.collapsed) return { block: block, range: savedRange.cloneRange() };
    const r = document.createRange();
    r.selectNodeContents(block);
    return { block: block, range: r };
  }

  function applyCase(mode) {
    const t = targetRange();
    if (!t) { setStatus('Click in the text first, then choose a case.'); return; }
    const block = t.block;
    const range = t.range;
    block.focus();
    pushHistory();

    if (mode === 'small' || mode === 'normal') {
      const frag = range.extractContents();
      const span = document.createElement('span');
      span.style.fontVariant = mode === 'small' ? 'small-caps' : 'normal';
      span.appendChild(frag);
      range.insertNode(span);
      commit();
      return;
    }

    const pre = document.createRange();
    pre.setStart(block, 0);
    pre.setEnd(range.startContainer, range.startOffset);
    const before = pre.toString();
    const st = {
      last: before.slice(-1),
      cap: before.trim() === '' || /[.!?]\s*$/.test(before),
      word: (before.match(/[A-Za-z]+$/) || [''])[0].toLowerCase(),
      first: before.trim() === ''
    };

    const root = range.commonAncestorContainer;
    const nodes = [];
    if (root.nodeType === 3) nodes.push(root);
    else {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) nodes.push(n);
    }
    const plan = [];
    nodes.forEach((n) => {
      if (!range.intersectsNode(n)) return;
      const s = n === range.startContainer ? range.startOffset : 0;
      const e = n === range.endContainer ? range.endOffset : n.data.length;
      if (e > s) plan.push({ node: n, s: s, e: e });
    });
    plan.forEach((p) => {
      const mid = transformText(p.node.data.slice(p.s, p.e), mode, st);
      p.node.data = p.node.data.slice(0, p.s) + mid + p.node.data.slice(p.e);
    });
    commit();
  }

  $('caseSelect').addEventListener('change', (e) => {
    const v = e.target.value;
    e.target.value = '';
    if (v) applyCase(v);
  });

  // ---------- toolbar wiring ----------
  document.querySelectorAll('.toolbar button').forEach((b) => {
    b.addEventListener('mousedown', (e) => e.preventDefault()); // keep the text selection
  });
  document.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => runCommand(b.dataset.cmd)));
  document.querySelectorAll('[data-align]').forEach((b) => b.addEventListener('click', () => runCommand(b.dataset.align)));

  $('fontFamily').addEventListener('change', (e) => chooseFont(e.target.value));
  $('fontSize').addEventListener('change', (e) => applyFont('fontSize', e.target.value));
  $('fontColor').addEventListener('input', (e) => applyFont('fontColor', e.target.value));

  $('fontFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    readFile(f, (url) => {
      const name = 'CustomFont' + Date.now();
      loadCustomFont(name, url).then(() => {
        state.customFonts.push({ name: name, url: url, label: f.name.replace(/\.[^.]+$/, '') });
        rebuildFontOptions();
        applyFont('fontFamily', name);
        $('fontFamily').value = name;
        setStatus('Font added');
      }).catch(() => setStatus('Could not load that font file.'));
    });
  });

  // Add any Google Font by its name.
  function addGoogleFont() {
    const name = $('gfName').value.trim().replace(/\s+/g, ' ');
    if (!/^[A-Za-z0-9][A-Za-z0-9 ]{1,40}$/.test(name)) { setStatus('Type the font name as it appears on fonts.google.com.'); return; }
    setStatus('Loading ' + name + '…');
    loadGoogleFont(name).then((ok) => {
      if (!ok) { setStatus('Could not load "' + name + '". Check the spelling and your connection.'); return; }
      const known = Object.keys(GF_VALUE).some((v) => GF_VALUE[v] === name);
      if (!known && state.gfonts.indexOf(name) === -1) state.gfonts.push(name);
      DF.remember(name);
      rebuildFontOptions();
      const value = known ? Object.keys(GF_VALUE).filter((v) => GF_VALUE[v] === name)[0] : gfValue(name);
      $('fontFamily').value = value;
      applyFont('fontFamily', value);
      $('gfName').value = '';
      setStatus(name + ' added');
    });
  }
  $('gfAdd').addEventListener('click', addGoogleFont);
  $('gfName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addGoogleFont(); } });

  // ---------- panel wiring ----------
  $('letterType').addEventListener('change', (e) => { state.letterType = e.target.value; applyType(false); save(); });
  $('applyType').addEventListener('click', () => {
    const g = firstText('greeting');
    const c = firstText('closing');
    if ((g || c) && !confirm('Replace the greeting and closing with the defaults for this letter type?')) return;
    applyType(true);
    commit();
  });

  $('pageSize').addEventListener('change', (e) => { state.size = e.target.value; refresh(); });
  $('orientation').addEventListener('change', (e) => { state.orientation = e.target.value; refresh(); });
  [['mT', 't'], ['mR', 'r'], ['mB', 'b'], ['mL', 'l']].forEach((p) => {
    $(p[0]).addEventListener('input', (e) => {
      state.margins[p[1]] = Math.min(60, Math.max(5, Number(e.target.value) || 20));
      updateLayout();
      saveSoon();
    });
  });
  $('wmText').addEventListener('input', (e) => { state.wmText = e.target.value; renderWM(); saveSoon(); });
  $('wmOpacity').addEventListener('change', (e) => { state.wmOpacity = e.target.value; renderWM(); save(true); });
  $('wmFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (f) readFile(f, (url) => { state.wmImg = url; renderWM(); save(true); });
  });
  $('wmClear').addEventListener('click', () => {
    state.wmText = ''; state.wmImg = '';
    $('wmText').value = ''; $('wmFile').value = '';
    renderWM(); save(true);
  });
  $('loadSample').addEventListener('click', () => {
    const hasText = blks().some((b) => b.dataset.type === 'para' && bodyOf(b).textContent.trim()) || firstText('recipient');
    if (hasText && !confirm('Replace the letter with the sample? Your current text will be lost.')) return;
    loadSample(state.letterType);
  });
  $('columns').addEventListener('change', (e) => { state.columns = Number(e.target.value); refresh(); });

  $('headerH').addEventListener('input', (e) => { state.headerH = Number(e.target.value); $('headerHVal').textContent = state.headerH; renderHF(); saveSoon(); });
  $('footerH').addEventListener('input', (e) => { state.footerH = Number(e.target.value); $('footerHVal').textContent = state.footerH; renderHF(); saveSoon(); });
  $('headerText').addEventListener('input', (e) => { state.headerText = e.target.value; refresh(); });
  $('footerText').addEventListener('input', (e) => { state.footerText = e.target.value; refresh(); });

  // Each image input stores a data URL in state under the matching key.
  const IMG_KEYS = ['headerLeft', 'headerRight', 'headerImg', 'footerLeft', 'footerRight', 'footerImg', 'bgImg'];
  IMG_KEYS.forEach((k) => {
    $(k).addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (f) readFile(f, (url) => { state[k] = url; refresh(); save(true); });
    });
  });
  $('bgOp').addEventListener('input', (e) => { state.bgOpacity = Number(e.target.value); renderBG(); saveSoon(); });
  $('clearImages').addEventListener('click', () => {
    IMG_KEYS.forEach((k) => { state[k] = ''; $(k).value = ''; });
    refresh();
    save(true);
  });

  content.addEventListener('input', saveSoon);

  $('layoutStyle').addEventListener('change', (e) => { state.layout = e.target.value; applyStyleOptions(); save(true); });
  $('numbered').addEventListener('change', (e) => { state.numbered = e.target.checked; applyStyleOptions(); save(true); });
  $('recipientName').addEventListener('input', (e) => { state.recipientName = e.target.value; saveSoon(); });
  $('greetFromName').addEventListener('click', () => {
    bodyOf(ensureBlk('greeting')).textContent = greetingFor(state.recipientName);
    commit();
  });

  // ---------- export ----------
  $('btnDownloadPdf').addEventListener('click', () => {
    const subject = firstText('subject');
    document.title = (subject || 'Letter').slice(0, 60);
    const go = () => window.print();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  });

  // The letter as plain HTML for Word: no editing controls, numbers written out, empty optional parts left out.
  function exportBody() {
    const sz = pageSizeMm();
    const textMm = sz.w - state.margins.l - state.margins.r;
    const OPTIONAL = { refs: 1, initials: 1, enclosure: 1, ps: 1, subject: 1, classification: 1 };
    let n = 0;
    const out = [];
    blks().forEach((b) => {
      if (b.classList.contains('is-hidden')) return;
      const type = b.dataset.type;
      const body = bodyOf(b);
      const k = kindOf(type);
      if (k === 'text') {
        const empty = !body.textContent.trim();
        if (empty && OPTIONAL[type]) return;
        const cls = 'block' + (TYPES[type].cls ? ' ' + TYPES[type].cls : '') + (type === 'para' ? ' ptext' : '');
        if (type === 'para') n++;
        out.push('<div class="' + cls + '" data-block="' + type + '">' + (type === 'para' && state.numbered ? n + '. ' : '') + body.innerHTML + '</div>');
      } else if (k === 'picture') {
        const img = body.querySelector('img');
        if (!img) return;
        const mm = textMm * (Number(body.dataset.w) || 35) / 100;
        out.push('<p style="text-align:' + (body.dataset.al || 'left') + '"><img src="' + img.src + '" width="' + Math.round(mm * 3.78) + '" style="width:' + mm.toFixed(1) + 'mm;height:auto"></p>');
      } else if (k === 'table') {
        const t = body.querySelector('table').cloneNode(true);
        t.removeAttribute('class');
        t.setAttribute('style', 'border-collapse:collapse;width:100%');
        t.querySelectorAll('td').forEach((td) => { td.removeAttribute('contenteditable'); td.setAttribute('style', 'border:1px solid #666;padding:4px 6px'); });
        out.push(t.outerHTML + '<p style="margin:0">&nbsp;</p>');
      } else if (k === 'spacer') {
        out.push('<p style="margin:0;line-height:' + body.dataset.h + 'mm">&nbsp;</p>');
      } else out.push('<p style="margin:0;page-break-before:always"></p>');
    });
    return out.join('');
  }

  $('btnDownloadDoc').addEventListener('click', () => {
    const sz = pageSizeMm();
    const w = sz.w;
    const h = sz.h;
    const mg = state.margins;
    const subject = firstText('subject') || 'Letter';

    // Header and footer as a three-cell row (left logo, centre text, right logo), or one full-width image.
    function hfRow(part) {
      if (state[part + 'Img']) return '<p><img src="' + state[part + 'Img'] + '" style="width:100%;max-height:' + state[part + 'H'] + 'mm"></p>';
      const l = state[part + 'Left'];
      const r = state[part + 'Right'];
      const t = state[part + 'Text'];
      if (!l && !r && !t) return '';
      const hh = state[part + 'H'] + 'mm';
      const cell = (x, al) => '<td style="width:30%;text-align:' + al + ';vertical-align:middle">' + x + '</td>';
      return '<table style="width:100%;border-collapse:collapse"><tr>' +
        cell(l ? '<img src="' + l + '" style="max-height:' + hh + '">' : '', 'left') +
        '<td style="vertical-align:middle;text-align:center;font-size:9pt">' + (t ? esc(t) : '') + '</td>' +
        cell(r ? '<img src="' + r + '" style="max-height:' + hh + '">' : '', 'right') + '</tr></table>';
    }

    const halfMm = Math.round((w - mg.l - mg.r) / 2);
    const extra =
      ((state.layout === 'modified' || state.layout === 'semi')
        ? ' [data-block=sender],[data-block=date],[data-block=closing],[data-block=signature] { margin-left: ' + halfMm + 'mm; }' : '') +
      (state.layout === 'semi' ? ' .ptext { text-indent: 12mm; }' : '') +
      (state.layout === 'hanging' ? ' .ptext { padding-left: 12mm; text-indent: -12mm; }' : '') +
      (state.layout === 'ams' ? ' [data-block=subject] { text-transform: uppercase; font-weight: bold; }' : '') +
      ' .badge { font-weight: bold; border: 1pt solid #111; padding: 1mm 3mm; display: inline-block; }' +
      ' .initials { font-size: 9pt; color: #444; }';
    const html =
      '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(subject) + '</title>' +
      '<style>@page { size: ' + w + 'mm ' + h + 'mm; margin: ' + mg.t + 'mm ' + mg.r + 'mm ' + mg.b + 'mm ' + mg.l + 'mm; }' +
      ' body { font-family: ' + state.fontFamily + '; font-size: ' + state.fontSize + 'pt; color: ' + state.fontColor + '; }' +
      ' .block { margin: 0 0 10pt; }' + extra + '</style></head><body>' +
      hfRow('header') + exportBody() + hfRow('footer') +
      '</body></html>';

    const blob = new Blob([html], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = subject.replace(/[^\w\- ]+/g, '').slice(0, 60) + '.doc';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('btnClear').addEventListener('click', () => {
    if (!confirm('Clear the whole letter and all settings?')) return;
    localStorage.removeItem(KEY);
    localStorage.removeItem(OLD_KEY);
    location.reload();
  });

  // ---------- start ----------
  populateTypes();
  buildMenu();
  buildAddGrid();
  const loaded = load();
  DF.added().forEach((n) => { if (state.gfonts.indexOf(n) === -1) state.gfonts.push(n); }); // fonts added in the other tools
  if (!loaded) renderItems(null);
  applyType(false); // fills empty greeting and closing only

  // Re-add any saved uploaded fonts, then build the font list and load Google Fonts in use.
  Promise.all(state.customFonts.map((f) => loadCustomFont(f.name, f.url).catch(() => null))).then(rebuildFontOptions);
  rebuildFontOptions();
  loadFontsInUse();

  $('zoom').value = window.innerWidth <= 900 ? 'fit' : '1';
  syncControls();
  applyStyleOptions();
  renderHF();
  applyBase();
  updateLayout();
  renderBG();
  renderWM();
  showTip();
  pushHistory();
  updateChecklist();
  setStatus(loaded ? 'Restored your last letter' : '');
  const sid = new URLSearchParams(location.search).get('sample');
  if (sid && SAMPLES[sid]) loadSample(sid);
  if (window.DeskPaint) window.DeskPaint(document);
})();
