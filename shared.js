/* Shared by every page: typographic logos, line icons and the mobile nav toggle. */
(function () {
  'use strict';

  var ICONS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M7 7l1 12h8l1-12"/>',
    download: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
    para: '<path d="M4 6h16M4 10h16M4 14h16M4 18h9"/>',
    text: '<path d="M5 6h14M12 6v13M9 19h6"/>',
    image: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M5 17l5-4 4 3 3-2 3 2"/>',
    table: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M10 10v9"/>',
    pen: '<path d="M4 20l1-4L16.5 4.5a2 2 0 013 3L8 19z"/><path d="M14 7l3 3"/>',
    pagebreak: '<path d="M3 12h3M10 12h4M18 12h3"/><path d="M8 7V4h8v3M8 17v3h8v-3"/>',
    spacer: '<path d="M8 5h8M12 5v14M8 19h8"/>',
    home: '<path d="M4 11l8-6 8 6v8a1 1 0 01-1 1H5a1 1 0 01-1-1z"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
    hash: '<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
    tag: '<path d="M4 12V5h7l9 9-7 7z"/><circle cx="8.5" cy="9" r="1.2"/>',
    hello: '<path d="M4 6h16v10H9l-5 4z"/>',
    paperclip: '<path d="M20 11l-8 8a5 5 0 01-7-7l8-8a3.5 3.5 0 015 5l-8 8a2 2 0 01-3-3l7-7"/>',
    note: '<path d="M5 4h14v12l-5 5H5z"/><path d="M14 21v-5h5"/>',
    shield: '<path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6z"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    zap: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    layers: '<path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/>',
    font: '<path d="M5 19L12 5l7 14M8 14h8"/>',
    letter: '<rect x="4" y="6" width="16" height="12" rx="2.5"/><path d="M5 8l7 5 7-5"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="5" cy="7" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="17" r="1"/>',
    file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 14h6M10 17h4"/>',
    columns: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M12 5v14"/>',
    drag: '<path d="M12 4v16M4 12h16M12 4l-2 2M12 4l2 2M12 20l-2-2M12 20l2-2M4 12l2-2M4 12l2 2M20 12l-2-2M20 12l-2 2"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'
  };

  function icon(name, size, cls) {
    var s = size || 20;
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" width="' + s + '" height="' + s +
      '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || '') + '</svg>';
  }

  // Each tool has a small mark and a wordmark set in two weights.
  var LOGOS = {
    desk: {
      glyph: '<path d="M8 13h16"/><path d="M10 13v9M22 13v9"/><path d="M12 9h8"/>',
      word: '<span class="lt">desk</span><b>builder</b>'
    },
    letter: {
      glyph: '<rect x="7" y="9" width="18" height="14" rx="3"/><path d="M8.5 11.5L16 17l7.5-5.5"/>',
      word: '<span class="lt">letter</span><b>wright</b>'
    },
    minutes: {
      glyph: '<circle cx="10" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="16" r="1" fill="currentColor"/><circle cx="10" cy="21" r="1" fill="currentColor"/><path d="M14 11h9M14 16h9M14 21h5"/>',
      word: '<b>minutes</b><i class="dot">.</i>'
    },
    pdf: {
      glyph: '<path d="M10 7h9l5 5v13H10z"/><path d="M19 7v5h5"/><path d="M13 19h7"/>',
      word: '<b>pdf</b><span class="lt">editor</span>'
    }
  };

  function logo(kind) {
    var l = LOGOS[kind] || LOGOS.desk;
    return '<svg class="logo-mark" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">' +
      '<defs><linearGradient id="lg-' + kind + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b8de6"/><stop offset="1" stop-color="#2c58ad"/></linearGradient></defs>' +
      '<rect width="32" height="32" rx="9" fill="url(#lg-' + kind + ')"/>' +
      '<g fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + l.glyph + '</g></svg>' +
      '<span class="logo-text">' + l.word + '</span>';
  }

  function paint(root) {
    (root || document).querySelectorAll('[data-logo]').forEach(function (el) {
      if (!el.dataset.painted) { el.innerHTML = logo(el.dataset.logo); el.dataset.painted = '1'; }
    });
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) {
      if (!el.dataset.painted) {
        el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon, Number(el.dataset.size) || 18));
        el.dataset.painted = '1';
      }
    });
  }

  window.DeskIcon = icon;
  window.DeskLogo = logo;
  window.DeskPaint = paint;

  document.addEventListener('DOMContentLoaded', function () {
    paint();
    var t = document.querySelector('.nav-toggle');
    var nav = document.querySelector('.nav');
    if (t && nav) {
      t.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        t.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.addEventListener('click', function (e) {
        if (e.target.closest('.nav-links a')) { nav.classList.remove('open'); t.setAttribute('aria-expanded', 'false'); }
      });
    }
  });
})();

/* ---------- DeskFonts: one font list and loader for every tool ---------- */
(function () {
  'use strict';
  var DEFAULT = 'Google Sans';
  var STD = [
    ['Arial, Helvetica, sans-serif', 'Arial'],
    ["'Times New Roman', Times, serif", 'Times New Roman'],
    ['Georgia, serif', 'Georgia'],
    ['Verdana, sans-serif', 'Verdana'],
    ["'Courier New', Courier, monospace", 'Courier New'],
    ["'Trebuchet MS', sans-serif", 'Trebuchet MS']
  ];
  var GROUPS = {
    'Google Fonts: sans serif': ['Google Sans', 'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'Inter', 'Nunito', 'Source Sans 3', 'Work Sans', 'DM Sans', 'Raleway', 'Mulish', 'Noto Sans', 'Fira Sans', 'IBM Plex Sans'],
    'Google Fonts: serif': ['Merriweather', 'Playfair Display', 'Lora', 'Crimson Text', 'EB Garamond', 'Libre Baskerville', 'PT Serif', 'Source Serif 4', 'Noto Serif', 'Cormorant Garamond', 'Spectral'],
    'Google Fonts: monospace': ['Roboto Mono', 'IBM Plex Mono', 'Source Code Pro'],
    'Google Fonts: handwriting': ['Caveat', 'Dancing Script', 'Kalam']
  };
  var GENERIC = { 'Google Fonts: sans serif': 'sans-serif', 'Google Fonts: serif': 'serif', 'Google Fonts: monospace': 'monospace', 'Google Fonts: handwriting': 'cursive' };
  var STORE = 'deskFonts.added';

  function groupOf(name) {
    for (var g in GROUPS) if (GROUPS[g].indexOf(name) !== -1) return g;
    return null;
  }
  function allNames() {
    var out = [];
    for (var g in GROUPS) out = out.concat(GROUPS[g]);
    return out;
  }
  function added() {
    try { return JSON.parse(localStorage.getItem(STORE) || '[]').filter(function (n) { return allNames().indexOf(n) === -1; }); } catch (e) { return []; }
  }
  function remember(name) {
    if (allNames().indexOf(name) !== -1) return;
    var a = added();
    if (a.indexOf(name) === -1) a.push(name);
    try { localStorage.setItem(STORE, JSON.stringify(a)); } catch (e) { /* storage full or blocked */ }
  }
  // CSS font-family value for a Google font, with a fallback stack
  function stack(name, generic) {
    var g = groupOf(name);
    generic = generic || (g ? GENERIC[g] : 'sans-serif');
    if (name === 'Google Sans') return "'Google Sans', Roboto, Arial, sans-serif";
    return "'" + name + "', " + generic;
  }
  // The Google font named in a CSS font-family value, or null for a standard font
  function nameOf(value) {
    var m = /^\s*["']?([^"',]+)["']?\s*,?/.exec(value || '');
    if (!m) return null;
    var n = m[1].trim();
    return allNames().indexOf(n) !== -1 || added().indexOf(n) !== -1 ? n : null;
  }

  var loaded = {};
  // Adds the stylesheet for a font. Tries all weights first, then fewer, because not every family has italics or bold.
  function load(name) {
    if (loaded[name]) return loaded[name];
    var fam = name.trim().replace(/\s+/g, '+');
    var base = 'https://fonts.googleapis.com/css2?family=' + fam;
    var urls = [base + ':ital,wght@0,400;0,700;1,400;1,700&display=swap', base + ':wght@400;700&display=swap', base + '&display=swap'];
    loaded[name] = new Promise(function (resolve) {
      var i = 0;
      (function next() {
        if (i >= urls.length) { delete loaded[name]; resolve(false); return; }
        var l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = urls[i++];
        l.onload = function () {
          if (document.fonts && document.fonts.load) document.fonts.load('1em "' + name + '"').then(function () { resolve(true); }, function () { resolve(true); });
          else resolve(true);
        };
        l.onerror = function () { l.remove(); next(); };
        document.head.appendChild(l);
      })();
    });
    return loaded[name];
  }

  // Option groups for a font <select>: [{label, items:[[value, label], ...]}]
  function optionGroups() {
    var out = [{ label: 'Standard fonts', items: STD }];
    Object.keys(GROUPS).forEach(function (g) {
      out.push({ label: g, items: GROUPS[g].map(function (n) { return [stack(n, GENERIC[g]), n]; }) });
    });
    var a = added();
    if (a.length) out.push({ label: 'Google Fonts you added', items: a.map(function (n) { return [stack(n), n]; }) });
    return out;
  }
  function fillSelect(sel, current) {
    sel.innerHTML = '';
    optionGroups().forEach(function (grp) {
      var og = document.createElement('optgroup');
      og.label = grp.label;
      grp.items.forEach(function (it) {
        var o = document.createElement('option');
        o.value = it[0]; o.textContent = it[1];
        og.appendChild(o);
      });
      sel.appendChild(og);
    });
    if (current) setSelect(sel, current);
  }
  // Selects the option for a saved value, even if an older version wrote it a different way
  function setSelect(sel, value) {
    sel.value = value;
    if (sel.value === value) return;
    var n = nameOf(value), found = null;
    Array.prototype.forEach.call(sel.options, function (o) {
      if (!found && ((n && nameOf(o.value) === n) || o.value.replace(/["']/g, '').replace(/\s/g, '') === value.replace(/["']/g, '').replace(/\s/g, ''))) found = o;
    });
    if (found) { sel.value = found.value; return; }
    var o = document.createElement('option');
    o.value = value; o.textContent = (/^\s*["']?([^"',]+)/.exec(value) || [0, value])[1].trim();
    sel.insertBefore(o, sel.firstChild);
    sel.value = value;
  }
  function datalist(el) {
    el.innerHTML = allNames().concat(added()).map(function (n) { return '<option value="' + n + '">'; }).join('');
  }
  // Loads every Google font that appears in a piece of HTML or a list of CSS values
  function loadUsedIn(text) {
    var names = {};
    allNames().concat(added()).forEach(function (n) { if (text.indexOf(n) !== -1) names[n] = 1; });
    Object.keys(names).forEach(load);
  }

  window.DeskFonts = {
    DEFAULT: DEFAULT, STD: STD, GROUPS: GROUPS, GENERIC: GENERIC,
    stack: stack, nameOf: nameOf, load: load, added: added, remember: remember, allNames: allNames,
    optionGroups: optionGroups, fillSelect: fillSelect, setSelect: setSelect, datalist: datalist, loadUsedIn: loadUsedIn
  };
})();

/* ------------------------------------------------------------------
   DeskPages: shows real page boundaries on the screen, like a word processor.
   It works out where each printed page would end, moves blocks that would be
   cut onto the next page (screen only, with a margin that print ignores), and
   draws the gap between pages with a repeat of the header and footer.
   Used by the letter builder and the minutes builder.
   ------------------------------------------------------------------ */
(function () {
  var MM = 96 / 25.4;

  function create(o) {
    var GAP = o.gap || 18;
    var layer = null;
    var timer = 0;
    var last = 1;

    function getLayer() {
      var host = o.host || o.sheet;
      if (layer && layer.parentNode === host) return layer;
      layer = document.createElement('div');
      layer.className = 'pg-layer no-print';
      layer.setAttribute('aria-hidden', 'true');
      layer.setAttribute('contenteditable', 'false');
      host.appendChild(layer);
      return layer;
    }

    function reset(items) {
      items.forEach(function (b) {
        b.style.marginTop = '';
        b.removeAttribute('data-pg');
        b.classList.remove('pg-tall');
      });
      o.sheet.style.minHeight = '';
      if (layer) layer.innerHTML = '';
    }

    function div(cls, css) {
      var d = document.createElement('div');
      d.className = cls;
      if (css) d.style.cssText = css;
      return d;
    }

    // Corner marks show the writing area: inside them is where text goes, outside is the margin.
    function addMarks(lay, top, x1, y1, x2, y2) {
      var L = 12;
      [[x1 - L, top + y1 - L, 'tl'], [x2, top + y1 - L, 'tr'], [x1 - L, top + y2, 'bl'], [x2, top + y2, 'br']].forEach(function (m) {
        lay.appendChild(div('pg-mark ' + m[2], 'left:' + m[0] + 'px;top:' + m[1] + 'px;width:' + L + 'px;height:' + L + 'px'));
      });
    }

    function run() {
      var items = o.items();
      var lay = getLayer();
      reset(items);
      var on = (o.enabled ? o.enabled() : true) && items.length > 0;
      if (!on) { last = 1; if (o.onPages) o.onPages(1, false); return 1; }

      var g = o.geom();
      var ph = g.ph * MM, mt = g.mt * MM, mb = g.mb * MM, ml = g.ml * MM, pw = g.pw * MM;
      var cw = pw - ml - g.mr * MM;
      var sr = o.sheet.getBoundingClientRect();
      var z = sr.width / pw || 1;
      // The browser may scroll to keep your place when a block moves (scroll anchoring), so every position is taken from the sheet's current top.
      var rel = function (el) { var s0 = o.sheet.getBoundingClientRect().top; var r0 = el.getBoundingClientRect(); return { t: (r0.top - s0) / z, b: (r0.bottom - s0) / z, h: r0.height / z }; };
      var head = o.head ? o.head() : null;
      var foot = o.foot ? o.foot() : null;
      var H = head ? head.getBoundingClientRect().height / z : 0;
      var F = foot ? foot.getBoundingClientRect().height / z : 0;
      var safety = (o.safety == null ? 5 : o.safety) * MM;
      var P = ph + GAP;
      var C = ph - mt - mb - H - F - safety;
      var limitOf = function (k) { return k * P + ph - mb - F - safety; };
      var targetOf = function (k) { return k * P + mt + H; };

      var k = 0, force = false, forceTo = null, first = true, prev = null;
      var talls = [];
      items.forEach(function (b, idx) {
        var r = rel(b);
        var t = r.t, h = r.h;
        var tall = h > C;
        // a heading stays with the block after it, as in print
        var nx = o.keepNext && o.keepNext(b) ? items[idx + 1] : null;
        var need = h;
        if (nx) { need = rel(nx).b - t; }
        var move = force || (!tall && !first && t + (need <= C ? need : h) > limitOf(k) + 0.5);
        if (move) {
          k = forceTo != null ? forceTo : k + 1;
          var target = targetOf(k);
          if (prev != null && target > prev) {
            b.style.marginTop = (target - prev) + 'px';
            b.setAttribute('data-pg', '1');
            t = rel(b).t;
          }
          force = false; forceTo = null;
        }
        if (tall) {
          b.classList.add('pg-tall');
          b.setAttribute('data-pg', '1');
          talls.push([t, t + h]);
          // the next block starts on the first page start after this long block
          var j = k;
          while (targetOf(j) < t + h + 1) j++;
          force = true; forceTo = j;
        }
        first = false;
        prev = t + h;
        if (o.forced && o.forced(b)) { force = true; forceTo = null; }
      });

      // pages needed: the last block plus the footer and the bottom margin must fit
      var end = k;
      if (force && forceTo != null) end = Math.max(end, 0);
      var bottom = prev != null ? prev : 0;
      while (bottom + F + mb > end * P + ph + 0.5) end++;
      var pages = end + 1;
      o.sheet.style.minHeight = (pages * ph + (pages - 1) * GAP) + 'px';

      var hostW = (o.host || o.sheet).getBoundingClientRect().width / z;
      var headHTML = o.cloneHead ? o.cloneHead() : null;
      var footHTML = o.cloneFoot ? o.cloneFoot() : null;
      var showMarks = o.marks ? o.marks() : true;
      for (var p = 0; p < pages; p++) {
        if (showMarks) addMarks(lay, p * P, ml, mt, pw - g.mr * MM, ph - mb);
        if (o.perPage) o.perPage(lay, p, p * P, ph, hostW, pages);
        if (p === 0) continue;
        var yEnd = (p - 1) * P + ph;
        var hit = talls.some(function (tr) { return tr[1] > yEnd - 2 && tr[0] < yEnd + GAP + 2; });
        if (hit) continue;
        var gap = div('pg-gap', 'top:' + yEnd + 'px;height:' + GAP + 'px');
        gap.innerHTML = '<span>Page ' + (p + 1) + ' of ' + pages + '</span>';
        lay.appendChild(gap);
        if (footHTML) {
          var f = div('pg-hf', 'left:' + ml + 'px;width:' + cw + 'px;top:' + (yEnd - mb - F) + 'px;height:' + F + 'px');
          f.appendChild(footHTML().cloneNode(true));
          lay.appendChild(f);
        }
        if (headHTML) {
          var hd = div('pg-hf', 'left:' + ml + 'px;width:' + cw + 'px;top:' + (p * P + mt) + 'px;height:' + H + 'px');
          hd.appendChild(headHTML().cloneNode(true));
          lay.appendChild(hd);
        }
      }
      last = pages;
      if (o.onPages) o.onPages(pages, true);
      return pages;
    }

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(function () { try { run(); } catch (e) { if (window.console) console.error(e); } }, 90);
    }

    if (o.watch) {
      if (window.ResizeObserver) new ResizeObserver(schedule).observe(o.watch);
      o.sheet.addEventListener('load', schedule, true);
      o.sheet.addEventListener('input', schedule, true);
      if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', schedule);
    }
    return { run: run, schedule: schedule, pages: function () { return last; } };
  }

  // Remove the temporary screen-only spacing from a copy of the document before saving or exporting it.
  function clean(root) {
    root.querySelectorAll('[data-pg]').forEach(function (el) {
      el.style.marginTop = '';
      el.removeAttribute('data-pg');
      el.classList.remove('pg-tall');
      if (!el.getAttribute('style')) el.removeAttribute('style');
    });
    root.querySelectorAll('.pg-layer').forEach(function (el) { el.remove(); });
    return root;
  }

  window.DeskPages = { create: create, clean: clean, MM: MM };
})();

/* Clean addresses: pages live in folders (/minutes/builder/), so no ".html" is ever shown.
   When a page is opened straight from disk (file://) folders do not auto-open, so add index.html to those links. */
(function () {
  function run() {
    if (location.protocol === 'file:') {
      document.querySelectorAll('a[href]').forEach(function (a) {
        var h = a.getAttribute('href');
        if (!h || /^(https?:|mailto:|#|javascript:)/.test(h)) return;
        var m = /^([^?#]*)([?#].*)?$/.exec(h), p = m[1], rest = m[2] || '';
        if (p === '' ) return;
        if (/\/$/.test(p)) a.setAttribute('href', p + 'index.html' + rest);
      });
    } else if (/\/index\.html$/.test(location.pathname)) {
      try { history.replaceState(null, '', location.pathname.replace(/index\.html$/, '') + location.search + location.hash); } catch (e) { /* ignore */ }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
