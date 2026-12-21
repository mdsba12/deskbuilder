// Signature maker: draw, type or upload. Resolves with a trimmed transparent PNG, or null if cancelled.

const SCRIPT_FONTS = [
  ['Caveat', 'Caveat'],
  ['Dancing Script', 'Dancing Script'],
  ['Homemade Apple', 'Homemade Apple'],
  ['Mr Dafoe', 'Mr Dafoe'],
];
const INKS = { black: '#111111', blue: '#1b3fa0' };
const STORE = 'deskPdfSignature';

const $ = (id) => document.getElementById(id);

// Crops transparent margins so the placed block is as big as the ink.
function trim(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  const data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  const pad = 4;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d').drawImage(canvas, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

function result(canvas) {
  const t = trim(canvas);
  if (!t) return null;
  return { png: t.toDataURL('image/png'), w: t.width, h: t.height };
}

export function savedSignature() {
  try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch { return null; }
}

export function openSignatureDialog() {
  const dlg = $('signDlg');
  return new Promise((resolve) => {
    const tabs = [...dlg.querySelectorAll('[data-sigtab]')];
    const panes = [...dlg.querySelectorAll('[data-sigpane]')];
    let mode = 'draw';
    let ink = INKS.black;
    let uploaded = null; // canvas of the uploaded picture
    let strokes = [];    // each stroke is a list of points
    let cur = null;

    const pad = $('sigPad');
    const ctx = pad.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function sizePad() {
      const r = pad.getBoundingClientRect();
      pad.width = Math.max(300, Math.round(r.width * dpr));
      pad.height = Math.round(pad.width * 0.36);
      pad.style.height = `${pad.height / dpr}px`;
      redraw();
    }

    function redraw() {
      ctx.clearRect(0, 0, pad.width, pad.height);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = 3.2 * dpr;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const s of strokes) {
        if (s.length === 1) {
          ctx.beginPath(); ctx.arc(s[0].x, s[0].y, 1.6 * dpr, 0, Math.PI * 2); ctx.fill();
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(s[0].x, s[0].y);
        for (let i = 1; i < s.length - 1; i++) {
          const mx = (s[i].x + s[i + 1].x) / 2;
          const my = (s[i].y + s[i + 1].y) / 2;
          ctx.quadraticCurveTo(s[i].x, s[i].y, mx, my);
        }
        const l = s[s.length - 1];
        ctx.lineTo(l.x, l.y);
        ctx.stroke();
      }
    }

    function pt(ev) {
      const r = pad.getBoundingClientRect();
      return { x: (ev.clientX - r.left) * (pad.width / r.width), y: (ev.clientY - r.top) * (pad.height / r.height) };
    }

    function down(ev) {
      ev.preventDefault();
      pad.setPointerCapture(ev.pointerId);
      cur = [pt(ev)];
      strokes.push(cur);
      redraw();
      update();
    }
    function move(ev) {
      if (!cur) return;
      cur.push(pt(ev));
      redraw();
    }
    function up() { cur = null; update(); }

    function typedCanvas() {
      const text = $('sigText').value.trim();
      if (!text) return null;
      const font = $('sigFont').value;
      const c = document.createElement('canvas');
      c.width = 1400; c.height = 360;
      const g = c.getContext('2d');
      g.fillStyle = ink;
      g.textBaseline = 'middle';
      let size = 200;
      g.font = `${size}px "${font}", cursive`;
      while (g.measureText(text).width > c.width - 80 && size > 40) { size -= 6; g.font = `${size}px "${font}", cursive`; }
      g.fillText(text, 40, c.height / 2);
      return c;
    }

    function uploadCanvas() {
      if (!uploaded) return null;
      const c = document.createElement('canvas');
      c.width = uploaded.width; c.height = uploaded.height;
      const g = c.getContext('2d');
      g.drawImage(uploaded, 0, 0);
      if ($('sigClean').checked) {
        const d = g.getImageData(0, 0, c.width, c.height);
        const a = d.data;
        for (let i = 0; i < a.length; i += 4) {
          const lum = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
          if (lum > 215) a[i + 3] = 0;                 // paper white becomes transparent
          else if (lum > 150) a[i + 3] = Math.round(a[i + 3] * (215 - lum) / 65); // soften the edge
        }
        g.putImageData(d, 0, 0);
      }
      return c;
    }

    function current() {
      if (mode === 'draw') return strokes.length ? pad : null;
      if (mode === 'type') return typedCanvas();
      return uploadCanvas();
    }

    function update() {
      const c = current();
      const ok = c && result(c);
      $('sigUse').disabled = !ok;
      $('sigPreviewType').hidden = mode !== 'type';
      if (mode === 'type') {
        const p = $('sigPreviewType');
        p.textContent = $('sigText').value || 'Your name';
        p.style.fontFamily = `"${$('sigFont').value}", cursive`;
        p.style.color = ink;
      }
    }

    function setMode(m) {
      mode = m;
      tabs.forEach((t) => { const on = t.dataset.sigtab === m; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
      panes.forEach((p) => { p.hidden = p.dataset.sigpane !== m; });
      if (m === 'draw') sizePad();
      update();
    }

    function finish(val) {
      cleanup();
      dlg.close();
      resolve(val);
    }

    const on = [];
    function listen(el, ev, fn) { el.addEventListener(ev, fn); on.push(() => el.removeEventListener(ev, fn)); }
    function cleanup() { on.forEach((f) => f()); }

    tabs.forEach((t) => listen(t, 'click', () => setMode(t.dataset.sigtab)));
    listen(pad, 'pointerdown', down);
    listen(pad, 'pointermove', move);
    listen(pad, 'pointerup', up);
    listen(pad, 'pointercancel', up);
    listen($('sigClear'), 'click', () => { strokes = []; redraw(); update(); });
    listen($('sigUndo'), 'click', () => { strokes.pop(); redraw(); update(); });
    listen($('sigText'), 'input', update);
    listen($('sigFont'), 'change', () => {
      const f = $('sigFont').value;
      if (document.fonts && document.fonts.load) document.fonts.load(`80px "${f}"`, $('sigText').value || 'Ab').then(update).catch(() => {});
      update();
    });
    dlg.querySelectorAll('[data-ink]').forEach((b) => listen(b, 'click', () => {
      ink = INKS[b.dataset.ink];
      dlg.querySelectorAll('[data-ink]').forEach((x) => x.classList.toggle('on', x === b));
      redraw(); update();
    }));
    listen($('sigFile'), 'change', (ev) => {
      const f = ev.target.files[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.onload = () => {
        // Keep the picture to a sensible size.
        const k = Math.min(1, 1400 / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        uploaded = c;
        URL.revokeObjectURL(url);
        $('sigUpName').textContent = f.name;
        update();
      };
      img.onerror = () => { $('sigUpName').textContent = 'That file could not be read as a picture.'; };
      img.src = url;
    });
    listen($('sigClean'), 'change', update);
    listen($('sigCancel'), 'click', () => finish(null));
    listen(dlg, 'cancel', (ev) => { ev.preventDefault(); finish(null); });
    listen($('sigUse'), 'click', () => {
      const c = current();
      const r = c && result(c);
      if (!r) return;
      if ($('sigRemember').checked) {
        try { localStorage.setItem(STORE, JSON.stringify(r)); } catch { /* storage full: skip */ }
      } else {
        try { localStorage.removeItem(STORE); } catch { /* ignore */ }
      }
      finish(r);
    });
    const saved = savedSignature();
    $('sigSaved').hidden = !saved;
    if (saved) {
      $('sigSavedImg').src = saved.png;
      listen($('sigSavedUse'), 'click', () => finish(saved));
    }
    $('sigRemember').checked = !!saved;

    strokes = []; uploaded = null;
    $('sigText').value = '';
    $('sigUpName').textContent = '';
    $('sigFile').value = '';
    dlg.showModal();
    setMode('draw');
  });
}
