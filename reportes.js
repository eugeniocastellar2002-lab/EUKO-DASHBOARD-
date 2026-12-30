/* EUKO · Reportes (negocio, personal y global) con ROI / Yield, gráficas interactivas y exportación a PDF,
   más el comprobante PDF de cada transacción. El PDF se genera aquí mismo (sin librerías externas, funciona sin internet).
   Se carga después de finanzas.js y antes de index1.js. */
(function () {
  'use strict';

  /* ============================== Generador de PDF mínimo ============================== */
  var HW = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  function baseCh(c) { var s = c.normalize ? c.normalize('NFD').replace(/[̀-ͯ]/g, '') : c; return s.charAt(0) || c; }
  function fix(str) {
    str = String(str == null ? '' : str);
    var out = '', i, c, code;
    for (i = 0; i < str.length; i++) {
      c = str.charAt(i); code = str.charCodeAt(i);
      if (code >= 0xD800 && code <= 0xDFFF) continue;      /* emoji */
      if (code === 0x2014 || code === 0x2013) c = '-';
      else if (code === 0x2192) c = '>';
      else if (code === 0x2018 || code === 0x2019) c = "'";
      else if (code === 0x201C || code === 0x201D) c = '"';
      else if (code === 0x2026) c = '...';
      else if (code === 0x2022) c = '*';
      else if (code === 0x200B || code === 0xFE0F || code === 0x200D) continue;
      else if (code > 255) { c = baseCh(c); if (c.charCodeAt(0) > 255) continue; }
      out += c;
    }
    return out;
  }
  function esc(s) { var o = '', i, c, k; for (i = 0; i < s.length; i++) { c = s.charAt(i); k = s.charCodeAt(i); if (c === '(' || c === ')' || c === '\\') o += '\\' + c; else if (k < 32 || k > 126) o += '\\' + ('000' + k.toString(8)).slice(-3); else o += c; } return o; }
  function hex(c) { c = String(c || '#000').replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&'); var n = parseInt(c, 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
  function f2(n) { return (Math.round(n * 100) / 100).toString(); }

  function PDF() { this.pages = []; this.imgs = []; this.gs = {}; this.W = 595.28; this.H = 841.89; this.add(); }
  PDF.prototype.add = function () { this.cur = { ops: [], imgs: {}, gs: {} }; this.pages.push(this.cur); return this; };
  PDF.prototype.op = function (s) { this.cur.ops.push(s); };
  PDF.prototype.y = function (y) { return this.H - y; };
  PDF.prototype.col = function (c, stroke) { var r = hex(c); return f2(r[0]) + ' ' + f2(r[1]) + ' ' + f2(r[2]) + (stroke ? ' RG' : ' rg'); };
  PDF.prototype.alpha = function (a) {
    if (a == null || a >= 1) return ''; var k = 'a' + Math.round(a * 100); this.gs[k] = a; this.cur.gs[k] = 1; return '/' + k + ' gs ';
  };
  PDF.prototype.width = function (s, size, bold) { s = fix(s); var w = 0, i, k; for (i = 0; i < s.length; i++) { k = s.charCodeAt(i) - 32; w += (k >= 0 && k < HW.length ? HW[k] : (s.charCodeAt(i) > 126 ? 556 : 556)); } return w / 1000 * size * (bold ? 1.06 : 1); };
  PDF.prototype.fit = function (s, size, maxW, bold) { s = fix(s); if (this.width(s, size, bold) <= maxW) return s; while (s.length > 1 && this.width(s + '...', size, bold) > maxW) s = s.slice(0, -1); return s + '...'; };
  PDF.prototype.text = function (x, y, s, size, o) {
    o = o || {}; s = fix(s); size = size || 10;
    var w = this.width(s, size, o.b);
    if (o.align === 'right') x -= w; else if (o.align === 'center') x -= w / 2;
    this.op('q ' + this.alpha(o.a) + this.col(o.c || '#111111') + ' BT /' + (o.b ? 'F2' : 'F1') + ' ' + f2(size) + ' Tf ' + f2(x) + ' ' + f2(this.y(y)) + ' Td (' + esc(s) + ') Tj ET Q');
    return w;
  };
  PDF.prototype.rrPath = function (x, y, w, h, r) {
    var Y = this.y(y + h); r = Math.max(0, Math.min(r || 0, w / 2, h / 2)); var k = r * 0.5523;
    if (!r) return f2(x) + ' ' + f2(Y) + ' ' + f2(w) + ' ' + f2(h) + ' re';
    return f2(x + r) + ' ' + f2(Y) + ' m ' + f2(x + w - r) + ' ' + f2(Y) + ' l ' + f2(x + w - r + k) + ' ' + f2(Y) + ' ' + f2(x + w) + ' ' + f2(Y + r - k) + ' ' + f2(x + w) + ' ' + f2(Y + r) + ' c '
      + f2(x + w) + ' ' + f2(Y + h - r) + ' l ' + f2(x + w) + ' ' + f2(Y + h - r + k) + ' ' + f2(x + w - r + k) + ' ' + f2(Y + h) + ' ' + f2(x + w - r) + ' ' + f2(Y + h) + ' c '
      + f2(x + r) + ' ' + f2(Y + h) + ' l ' + f2(x + r - k) + ' ' + f2(Y + h) + ' ' + f2(x) + ' ' + f2(Y + h - r + k) + ' ' + f2(x) + ' ' + f2(Y + h - r) + ' c '
      + f2(x) + ' ' + f2(Y + r) + ' l ' + f2(x) + ' ' + f2(Y + r - k) + ' ' + f2(x + r - k) + ' ' + f2(Y) + ' ' + f2(x + r) + ' ' + f2(Y) + ' c h';
  };
  PDF.prototype.rect = function (x, y, w, h, o) {
    o = o || {}; var s = 'q ' + this.alpha(o.a) + this.rrPath(x, y, w, h, o.r) + ' ';
    if (o.fill) s = s.replace(/^q /, 'q ' + this.col(o.fill) + ' ');
    if (o.stroke) s = s.replace(/^q /, 'q ' + this.col(o.stroke, true) + ' ' + f2(o.lw || 0.8) + ' w ');
    this.op(s + (o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S') + ' Q');
  };
  PDF.prototype.line = function (x1, y1, x2, y2, o) {
    o = o || {}; this.op('q ' + this.alpha(o.a) + this.col(o.c || '#cccccc', true) + ' ' + f2(o.w || 0.6) + ' w ' + (o.dash ? '[' + o.dash + '] 0 d ' : '') + f2(x1) + ' ' + f2(this.y(y1)) + ' m ' + f2(x2) + ' ' + f2(this.y(y2)) + ' l S Q');
  };
  PDF.prototype.poly = function (pts, o) {
    o = o || {}; if (pts.length < 2) return; var s = 'q ' + this.alpha(o.a) + (o.fill ? this.col(o.fill) + ' ' : '') + (o.stroke ? this.col(o.stroke, true) + ' ' + f2(o.w || 1.5) + ' w 1 J 1 j ' : '');
    pts.forEach(function (p, i) { s += f2(p[0]) + ' ' + f2(this.y(p[1])) + (i ? ' l ' : ' m '); }, this);
    s += (o.close ? 'h ' : '') + (o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S') + ' Q'; this.op(s);
  };
  PDF.prototype.circle = function (cx, cy, r, o) {
    o = o || {}; var k = r * 0.5523, Y = this.y(cy), s = 'q ' + this.alpha(o.a) + (o.fill ? this.col(o.fill) + ' ' : '') + (o.stroke ? this.col(o.stroke, true) + ' ' + f2(o.w || 1) + ' w ' : '');
    s += f2(cx + r) + ' ' + f2(Y) + ' m ' + f2(cx + r) + ' ' + f2(Y + k) + ' ' + f2(cx + k) + ' ' + f2(Y + r) + ' ' + f2(cx) + ' ' + f2(Y + r) + ' c ' + f2(cx - k) + ' ' + f2(Y + r) + ' ' + f2(cx - r) + ' ' + f2(Y + k) + ' ' + f2(cx - r) + ' ' + f2(Y) + ' c '
      + f2(cx - r) + ' ' + f2(Y - k) + ' ' + f2(cx - k) + ' ' + f2(Y - r) + ' ' + f2(cx) + ' ' + f2(Y - r) + ' c ' + f2(cx + k) + ' ' + f2(Y - r) + ' ' + f2(cx + r) + ' ' + f2(Y - k) + ' ' + f2(cx + r) + ' ' + f2(Y) + ' c h ';
    this.op(s + (o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S') + ' Q');
  };
  PDF.prototype.arc = function (cx, cy, r0, r1, a0, a1, fill) {  /* sector de anillo (ángulos en radianes, 0 = arriba, sentido horario) */
    var n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 0.08)), pts = [], i, a;
    for (i = 0; i <= n; i++) { a = a0 + (a1 - a0) * i / n; pts.push([cx + r1 * Math.sin(a), cy - r1 * Math.cos(a)]); }
    for (i = n; i >= 0; i--) { a = a0 + (a1 - a0) * i / n; pts.push([cx + r0 * Math.sin(a), cy - r0 * Math.cos(a)]); }
    this.poly(pts, { fill: fill, close: true });
  };
  PDF.prototype.image = function (jpg, pw, ph, x, y, w, h) {
    var id = this.imgs.length + 1; this.imgs.push({ data: jpg, w: pw, h: ph }); this.cur.imgs['Im' + id] = id;
    this.op('q ' + f2(w) + ' 0 0 ' + f2(h) + ' ' + f2(x) + ' ' + f2(this.y(y + h)) + ' cm /Im' + id + ' Do Q');
  };
  /* imagen RGBA (el logo con transparencia real); la misma imagen se reutiliza en todas las páginas */
  PDF.prototype.imageRGBA = function (img, x, y, w, h, a) {
    var id = img._pid; if (!id || img._pdf !== this) { id = this.imgs.length + 1; this.imgs.push({ raw: img, w: img.w, h: img.h }); img._pid = id; img._pdf = this; }
    this.cur.imgs['Im' + id] = id;
    this.op('q ' + this.alpha(a) + f2(w) + ' 0 0 ' + f2(h) + ' ' + f2(x) + ' ' + f2(this.y(y + h)) + ' cm /Im' + id + ' Do Q');
  };
  PDF.prototype.clip = function (x, y, w, h, r) { this.op('q ' + this.rrPath(x, y, w, h, r) + ' W n'); };
  PDF.prototype.unclip = function () { this.op('Q'); };
  PDF.prototype.vgrad = function (x, y, w, h, c1, c2, o) {
    o = o || {}; var n = o.steps || 48, a = hex(c1), b = hex(c2), i, sh = h / n;
    for (i = 0; i < n; i++) { var t = o.horiz ? i / (n - 1) : i / (n - 1), c = [0, 1, 2].map(function (k) { return Math.round((a[k] + (b[k] - a[k]) * t) * 255); });
      var col = '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
      if (o.horiz) this.rect(x + w / n * i, y, w / n + 0.6, h, { fill: col }); else this.rect(x, y + sh * i, w, sh + 0.6, { fill: col }); }
  };
  PDF.prototype.shadowBox = function (x, y, w, h, r, o) {
    o = o || {}; var i; for (i = 4; i >= 1; i--) this.rect(x - i * 0.6, y + i * 1.1, w + i * 1.2, h + i * 0.8, { fill: '#1b2a41', a: 0.018 * (5 - i), r: (r || 0) + i });
    this.rect(x, y, w, h, { fill: o.fill || '#ffffff', stroke: o.stroke || '#e7ebf0', lw: 0.6, r: r });
  };
  function enc(s) { var a = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; }
  PDF.prototype.build = function () {
    var chunks = [], offs = [], len = 0, self = this;
    function put(x) { var b = typeof x === 'string' ? enc(x) : x; chunks.push(b); len += b.length; }
    function obj(n, body) { offs[n] = len; put(n + ' 0 obj\n'); put(body); put('\nendobj\n'); }
    function stream(n, dict, data) { offs[n] = len; put(n + ' 0 obj\n<< ' + dict + ' /Length ' + (typeof data === 'string' ? data.length : data.length) + ' >>\nstream\n'); put(data); put('\nendstream\nendobj\n'); }
    var np = this.pages.length, base = 5, imgBase = base + np * 2, gsKeys = Object.keys(this.gs), imgIds = [], nIm = 0;
    this.imgs.forEach(function (im) { imgIds.push(imgBase + nIm); nIm += im.raw ? 2 : 1; });
    var gsBase = imgBase + nIm, total = gsBase + gsKeys.length;
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    var kids = [], i; for (i = 0; i < np; i++) kids.push((base + i * 2 + 1) + ' 0 R');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + np + ' >>');
    obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    var gsRes = gsKeys.map(function (k, j) { return '/' + k + ' ' + (gsBase + j) + ' 0 R'; }).join(' ');
    this.pages.forEach(function (p, pi) {
      var cn = base + pi * 2, pn = cn + 1, xo = Object.keys(p.imgs).map(function (k) { return '/' + k + ' ' + imgIds[p.imgs[k] - 1] + ' 0 R'; }).join(' ');
      stream(cn, '', p.ops.join('\n'));
      obj(pn, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f2(self.W) + ' ' + f2(self.H) + '] /Contents ' + cn + ' 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>' + (xo ? ' /XObject << ' + xo + ' >>' : '') + (gsRes ? ' /ExtGState << ' + gsRes + ' >>' : '') + ' >> >>');
    });
    this.imgs.forEach(function (im, j) {
      var n = imgIds[j];
      if (im.raw) { stream(n, '/Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ' + (n + 1) + ' 0 R', im.raw.rgb); stream(n + 1, '/Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceGray /BitsPerComponent 8', im.raw.alpha); }
      else stream(n, '/Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', im.data);
    });
    gsKeys.forEach(function (k, j) { obj(gsBase + j, '<< /Type /ExtGState /ca ' + self.gs[k] + ' /CA ' + self.gs[k] + ' >>'); });
    var xr = len; put('xref\n0 ' + (total + 1) + '\n0000000000 65535 f \n');
    for (i = 1; i <= total; i++) put(('0000000000' + offs[i]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
    var out = new Uint8Array(len), p = 0; chunks.forEach(function (c) { out.set(c, p); p += c.length; });
    return out;
  };
  function download(bytes, name) {
    var blob = new Blob([bytes], { type: 'application/pdf' }), u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000);
  }
  window.EUKO_PDF = { PDF: PDF, download: download, fix: fix };

  /* ============================== Reportes ============================== */
  window.EUKOX_MODS = window.EUKOX_MODS || [];
  window.EUKOX_MODS.push(function (I) {
    var S = I.S, ACT = I.ACT, esc = I.esc, ico = I.ico, copRaw = I.copRaw, kfmt = I.kfmt;
    var PAL = ['#19c39a', '#4f8cff', '#f5a524', '#a06bff', '#ef5da8', '#2ec4d6'];
    var CSSC = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
    var rp = { period: 6, cr: {} }, CATR = [];
    var WD = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    var SC = { negocio: { t: 'Reporte del negocio', k: 'negocio' }, personal: { t: 'Reporte personal', k: 'personal' }, global: { t: 'Reporte global', k: 'global' } };

    function F() { return S.fin || { acc: [], ptx: [], xf: [], cats: [] }; }
    function catOf(id) { return F().cats.filter(function (c) { return c.id === id; })[0] || null; }
    function accOf(id) { return F().acc.filter(function (c) { return c.id === id; })[0] || null; }
    function pad(n) { return ('0' + n).slice(-2); }
    function mkOf(d) { return String(d).slice(0, 7); }
    var DAYN = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
    function isDay(k) { return String(k).length > 7; }
    function dayKeys(n, off) { var t = new Date(), a = [], i; for (i = n - 1; i >= 0; i--) { var d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - i - (off || 0)); a.push(d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())); } return a; }
    function ml(k) { if (!isDay(k)) return I.mlong(k); var p = String(k).split('-'); return DAYN[wdOf(k)] + ' ' + (+p[2]) + ' ' + I.MES[+p[1] - 1].toLowerCase() + ' ' + p[0]; }
    function mb(k) { if (!isDay(k)) return I.mlabel(k); var p = String(k).split('-'); return String(+p[2]); }
    function isDm(n) { return typeof n === 'string'; }
    function perTxt(n) { return n === 'w' ? 'los últimos 7 días' : n === 'mo' ? 'este mes' : n === 'd30' ? 'los últimos 30 días' : n === 'd90' ? 'los últimos 90 días' : 'los últimos ' + n + ' meses'; }
    function perTag(n) { return n === 'w' ? 'SEMANA' : n === 'mo' ? 'MES' : n === 'd30' ? '30 DÍAS' : n === 'd90' ? '90 DÍAS' : n + ' MESES'; }
    function keysBack(n, off) { var t = new Date(), a = [], i; for (i = n - 1; i >= 0; i--) { var d = new Date(t.getFullYear(), t.getMonth() - i - (off || 0), 1); a.push(d.getFullYear() + '-' + pad(d.getMonth() + 1)); } return a; }
    function wdOf(d) { var p = String(d).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getDay(); }
    function pct(v) { return v == null ? '—' : (Math.round(v * 10) / 10).toString().replace('.', ',') + '%'; }
    function pctN(v) { return v == null ? 0 : v; }

    /* ---- eventos normalizados por alcance ---- */
    function events(scope) {
      var ev = [];
      if (scope !== 'personal') S.transactions.forEach(function (x) { if (x.status === 'Pendiente') return; ev.push({ d: x.date, t: x.type, a: x.amount, cat: x.category || 'Otros', ent: x.entity ? I.entName(x.entity) : '', cli: x.clientId || '', s: 'n', id: x.id }); });
      if (scope !== 'negocio') {
        F().ptx.forEach(function (x) { if (x.status === 'Pendiente') return; var c = catOf(x.cat), a = accOf(x.acc); ev.push({ d: x.date, t: x.type, a: x.amount, cat: c ? c.name : 'Sin categoría', ent: a ? a.name : '', cli: '', s: 'p', id: x.id }); });
        if (scope === 'personal') F().xf.forEach(function (x) { if (x.kind === 'sueldo') ev.push({ d: x.date, t: 'ingreso', a: x.amount, cat: 'Sueldo del negocio', ent: '', cli: '', s: 'x', id: x.id }); });
      }
      return ev;
    }
    I.evScope = events;
    function sumGroup(list, f) { var m = {}; list.forEach(function (x) { var k = f(x); if (!k) return; m[k] = (m[k] || 0) + x.a; }); return Object.keys(m).map(function (k) { return { k: k, v: m[k] }; }).sort(function (a, b) { return b.v - a.v; }); }
    function top(list, n) { if (list.length <= n) return list; var h = list.slice(0, n - 1), r = 0; list.slice(n - 1).forEach(function (x) { r += x.v; }); h.push({ k: 'Otros', v: r }); return h; }

    function build(scope, n) {
      var dm = isDm(n), kf = dm ? function (d) { return String(d).slice(0, 10); } : mkOf, keys, pkeys, ev = events(scope), cum = 0;
      if (n === 'w' || n === 'd30' || n === 'd90') { var cnt = n === 'w' ? 7 : n === 'd30' ? 30 : 90; keys = dayKeys(cnt); pkeys = dayKeys(cnt, cnt); }
      else if (n === 'mo') { var nowD = new Date(), dn = nowD.getDate(); keys = dayKeys(dn); var pm = new Date(nowD.getFullYear(), nowD.getMonth() - 1, 1), pl = new Date(nowD.getFullYear(), nowD.getMonth(), 0).getDate(); pkeys = []; for (var q = 1; q <= Math.min(dn, pl); q++) pkeys.push(pm.getFullYear() + '-' + pad(pm.getMonth() + 1) + '-' + pad(q)); }
      else { keys = keysBack(n); pkeys = keysBack(n, n); }
      var inK = {}; keys.forEach(function (k) { inK[k] = 1; }); var inP = {}; pkeys.forEach(function (k) { inP[k] = 1; });
      var cur = ev.filter(function (x) { return inK[kf(x.d)]; }), prev = ev.filter(function (x) { return inP[kf(x.d)]; });
      function tot(l) { var i = 0, e = 0; l.forEach(function (x) { if (x.t === 'ingreso') i += x.a; else e += x.a; }); return { inc: i, exp: e, ut: i - e, roi: e ? (i - e) / e * 100 : null, yld: i ? (i - e) / i * 100 : null }; }
      var months = keys.map(function (k) { var t = tot(cur.filter(function (x) { return kf(x.d) === k; })); t.key = k; if (dm) t.lbl = n === 'w' ? DAYN[wdOf(k)] + ' ' + (+k.slice(8)) : String(+k.slice(8)); cum += t.ut; t.cum = cum; return t; });
      var T = tot(cur), P = tot(prev);
      var exps = cur.filter(function (x) { return x.t === 'egreso'; }), incs = cur.filter(function (x) { return x.t === 'ingreso'; });
      var wd = [0, 1, 2, 3, 4, 5, 6].map(function (i) { var l = cur.filter(function (x) { return wdOf(x.d) === i; }); var t = tot(l); return { k: WD[i], inc: t.inc, exp: t.exp }; });
      var pex = prev.filter(function (x) { return x.t === 'egreso'; }), pmap = {}; pex.forEach(function (x) { pmap[x.cat] = (pmap[x.cat] || 0) + x.a; });
      var hc = top(sumGroup(exps, function (x) { return x.cat; }), 6), hn = {}; hc.forEach(function (c) { hn[c.k] = 1; });
      var catD = hc.map(function (c) {
        var mem = c.k === 'Otros' && !hn.Otros_real ? exps.filter(function (x) { return !hn[x.cat]; }) : exps.filter(function (x) { return x.cat === c.k; });
        var pv = c.k === 'Otros' ? pex.filter(function (x) { return !hn[x.cat]; }).reduce(function (t, x) { return t + x.a; }, 0) : (pmap[c.k] || 0);
        return { k: c.k, v: c.v, p: pv, n: mem.length, big: mem.slice().sort(function (a, b) { return b.a - a.a; }).slice(0, 3).map(function (x) { return { d: x.d, a: x.a, ent: x.ent }; }) };
      });
      var R = { scope: scope, n: n, keys: keys, catD: catD, months: months, T: T, P: P, cats: top(sumGroup(exps, function (x) { return x.cat; }), 6), icats: top(sumGroup(incs, function (x) { return x.cat; }), 6), wd: wd, count: cur.length };
      if (scope !== 'personal') {
        var biz = cur.filter(function (x) { return x.s === 'n'; }), em = {};
        biz.forEach(function (x) { if (!x.ent) return; var o = em[x.ent] || (em[x.ent] = { k: x.ent, inc: 0, exp: 0 }); if (x.t === 'ingreso') o.inc += x.a; else o.exp += x.a; });
        R.ents = Object.keys(em).map(function (k) { var o = em[k]; o.ut = o.inc - o.exp; o.roi = o.exp ? o.ut / o.exp * 100 : null; return o; }).sort(function (a, b) { return (b.inc + b.exp) - (a.inc + a.exp); }).slice(0, 8);
        var cl = sumGroup(biz.filter(function (x) { return x.t === 'ingreso' && x.cli; }), function (x) { return x.cli; });
        R.clients = cl.slice(0, 5).map(function (c) { return { k: I.cname(c.k) || 'Cliente eliminado', v: c.v, id: c.k }; });
        R.cartera = S.transactions.filter(function (x) { return x.type === 'ingreso' && x.status === 'Pendiente'; }).reduce(function (s, x) { return s + x.amount; }, 0);
      }
      if (scope === 'global') {
        R.split = keys.map(function (k) { var b = 0, p = 0; cur.forEach(function (x) { if (kf(x.d) !== k) return; var v = (x.t === 'ingreso' ? 1 : -1) * x.a; if (x.s === 'n') b += v; else p += v; }); return { key: k, neg: b, per: p }; });
      }
      return R;
    }

    /* ---- gráficas en pantalla (SVG con el mismo sistema de tooltips que el resto del panel) ---- */
    var uid = 0;
    function niceMax(v) { if (v <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
    function tip(t, hint) { return ' data-tip="' + esc(t) + '"' + (hint ? ' data-hint="' + esc(hint) + '" data-arm="1"' : ''); }
    function drill(scope, key) {
      if (isDay(key)) return ' data-act="rpDay" data-s="' + scope + '" data-v="' + key + '"';
      if (scope === 'negocio') return I.drillA('movimientos', { txMonth: key, txType: 'todos' });
      return ' data-act="fxDrill" data-v="' + (scope === 'global' ? 'g-mov' : 'p-mov') + '" data-m="' + key + '"';
    }
    function yAxis(W, H, pl, pr, pt, pb, mx, neg, fmt) {
      var s = '', i; fmt = fmt || kfmt;
      for (i = 0; i <= 4; i++) { var v = neg + (mx - neg) / 4 * i, yy = pt + (H - pt - pb) * (1 - (v - neg) / (mx - neg)); s += '<line class="gridl" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '"/><text class="mv" x="' + (W - pr + 7) + '" y="' + (yy + 3) + '" text-anchor="start">' + fmt(v) + '</text>'; }
      return s;
    }
    function barsChart(R, series, label) {
      var isIE = series.length === 2 && series[0].k === 'inc' && series[1].k === 'exp';
      if (isIE && isDm(R.n) && I.trade && R.scope) return I.trade(R.scope, { label: label, tf: R.n === 'w' ? '7D' : R.n === 'd30' ? '30D' : R.n === 'd90' ? '90D' : 'MES', fecha: R.n === 'mo' });
      if (isIE && R.months.length && !R.months[0].lbl && I.trade && R.scope) return I.trade(R.scope, { label: label, tf: R.months.length <= 1 ? '30D' : R.months.length <= 3 ? '90D' : R.months.length <= 6 ? '6M' : 'MES' });
      if (series.length === 2 && series[0].k === 'inc' && series[1].k === 'exp') {
        return I.candles(R.months, function (m) {
          var tx = (m.lbl || ml(m.key)) + '\n' + series.map(function (q) { return q.l + ' ' + copRaw(m[q.k]); }).join('\n');
          return drill(R.scope, m.key) + tip(tx, 'Toca otra vez para ver los movimientos');
        }, label, window.matchMedia('(max-width:700px)').matches ? 430 : 720, 260);
      }
      return barsChartG(R, series, label);
    }
    function barsChartG(R, series, label) {
      var W = 720, H = 250, pl = 46, pr = 10, pt = 12, pb = 26, id = 'rb' + (++uid), ms = R.months, n = ms.length;
      var all = []; ms.forEach(function (m) { series.forEach(function (s) { all.push(m[s.k]); }); });
      var mx = niceMax(Math.max(1, Math.max.apply(null, all))), gw = (W - pl - pr) / n, bw = Math.min(22, gw * (series.length > 1 ? .3 : .5));
      var Y = function (v) { return pt + (H - pt - pb) * (1 - v / mx); };
      var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + '"><defs>' + series.map(function (q, j) { return '<linearGradient id="' + id + j + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + q.c + '"/><stop offset="1" stop-color="' + q.c + '" stop-opacity=".55"/></linearGradient>'; }).join('') + '</defs>' + yAxis(W, H, pl, pr, pt, pb, mx, 0);
      ms.forEach(function (m, i) {
        var cx = pl + gw * i + gw / 2, tx = (m.lbl || ml(m.key)) + '\n' + series.map(function (q) { return q.l + ' ' + copRaw(m[q.k]); }).join('\n');
        s += '<g class="bar-g" tabindex="0" role="button" aria-label="' + esc(m.lbl || ml(m.key)) + '"' + drill(R.scope, m.key) + tip(tx, 'Toca otra vez para ver los movimientos') + '><rect class="hit" x="' + (cx - gw / 2) + '" y="' + pt + '" width="' + gw + '" height="' + (H - pt - pb) + '" fill="transparent"/>';
        series.forEach(function (q, j) { var h = Math.max((H - pt - pb) * m[q.k] / mx, 1), x = cx - (series.length * bw + (series.length - 1) * 3) / 2 + j * (bw + 3); s += '<rect class="b" x="' + x + '" y="' + (H - pb - h) + '" width="' + bw + '" height="' + h + '" rx="5" fill="url(#' + id + j + ')"/>'; });
        s += '<text x="' + cx + '" y="' + (H - 7) + '" text-anchor="middle">' + (m.lbl || mb(m.key)) + '</text></g>';
      });
      return s + '</svg>';
    }
    function smooth(p) { var d = 'M' + p[0][0] + ' ' + p[0][1], i; for (i = 0; i < p.length - 1; i++) { var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; d += ' C' + (b[0] + (c[0] - a[0]) / 6) + ' ' + (b[1] + (c[1] - a[1]) / 6) + ',' + (c[0] - (e[0] - b[0]) / 6) + ' ' + (c[1] - (e[1] - b[1]) / 6) + ',' + c[0] + ' ' + c[1]; } return d; }
    function linesChart(R, series, label, o) {
      o = o || {}; var W = window.matchMedia('(max-width:700px)').matches ? 430 : 720, H = 250, pl = 10, pr = 54, pt = 14, pb = 26, id = 'rl' + (++uid), ms = R.months, n = ms.length, fmt = o.fmt || kfmt;
      var vals = []; ms.forEach(function (m) { series.forEach(function (s) { vals.push(pctN(m[s.k])); }); });
      var lo = Math.min(0, Math.min.apply(null, vals)), hi = Math.max.apply(null, vals), mx = hi <= 0 ? 1 : niceMax(hi), mn = lo < 0 ? -niceMax(-lo) : 0;
      var step = n > 1 ? (W - pl - pr) / (n - 1) : 0, X = function (i) { return n > 1 ? pl + step * i : (W + pl - pr) / 2; }, Y = function (v) { return pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn)); };
      var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + '"><defs>' + series.map(function (q, j) { return '<linearGradient id="' + id + j + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + q.c + '" stop-opacity=".3"/><stop offset="1" stop-color="' + q.c + '" stop-opacity="0"/></linearGradient>'; }).join('') + '</defs>' + yAxis(W, H, pl, pr, pt, pb, mx, mn, fmt);
      if (mn < 0) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--fg3)" stroke-width="1" stroke-dasharray="4 4" opacity=".6"/>';
      series.forEach(function (q, j) {
        var pts = ms.map(function (m, i) { return [X(i), Y(pctN(m[q.k]))]; });
        if (n > 1) { if (q.area) s += '<path d="' + smooth(pts) + ' L' + X(n - 1) + ' ' + Y(Math.max(0, mn)) + ' L' + X(0) + ' ' + Y(Math.max(0, mn)) + 'Z" fill="url(#' + id + j + ')"/>'; s += '<path d="' + smooth(pts) + '" fill="none" stroke="' + q.c + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 5px ' + q.c + ')"/>'; }
        var ly = pts[n - 1][1], lv = o.pct ? Math.round(pctN(ms[n - 1][q.k])) + '%' : kfmt(pctN(ms[n - 1][q.k]));
        s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + ly + '" y2="' + ly + '" stroke="' + q.c + '" stroke-opacity=".55" stroke-dasharray="3 4"/><rect x="' + (W - pr + 2) + '" y="' + (ly - 8.5) + '" width="' + (pr - 4) + '" height="17" rx="5.5" fill="' + q.c + '"/><text x="' + (W - pr + 2 + (pr - 4) / 2) + '" y="' + (ly + 3.6) + '" text-anchor="middle" class="tagt">' + lv + '</text>';
      });
      var every = Math.max(1, Math.ceil(n / 8)), hw = Math.max(step, 30);
      ms.forEach(function (m, i) {
        var tx = ml(m.key) + '\n' + series.map(function (q) { return q.l + ' ' + (o.pct ? pct(m[q.k]) : copRaw(m[q.k])); }).join('\n');
        if (i % every === 0 || i === n - 1) s += '<text x="' + X(i) + '" y="' + (H - 7) + '" text-anchor="middle">' + mb(m.key) + '</text>';
        s += '<g class="bar-g" tabindex="0" role="button" aria-label="' + esc(ml(m.key)) + '"' + drill(R.scope, m.key) + tip(tx, 'Toca otra vez para ver los movimientos') + '><rect class="hit" x="' + (X(i) - hw / 2) + '" y="' + pt + '" width="' + hw + '" height="' + (H - pt - pb) + '" fill="transparent"/><line class="gl" x1="' + X(i) + '" x2="' + X(i) + '" y1="' + pt + '" y2="' + (H - pb) + '"/>'
          + series.map(function (q) { return '<circle class="gd" cx="' + X(i) + '" cy="' + Y(pctN(m[q.k])) + '" r="5" fill="' + q.c + '" stroke="var(--bg)" stroke-width="2"/>'; }).join('') + '</g>';
      });
      return s + '</svg>';
    }
    function donutX(items, total, scope, label, seg) {
      var R0 = 52, C = 2 * Math.PI * R0, off = 0, s = '<div class="dwrap"><svg viewBox="0 0 140 140" width="160" height="160" role="img" aria-label="' + esc(label) + '"><circle cx="70" cy="70" r="' + R0 + '" fill="none" stroke="var(--field)" stroke-width="15"/>';
      items.forEach(function (it, i) {
        var len = Math.max(total ? it.v / total * C - 3 : 0, 0), p = total ? Math.round(it.v / total * 100) : 0;
        s += '<circle class="seg seg-c" style="--i:' + i + '" cx="70" cy="70" r="' + R0 + '" fill="none" stroke="' + CSSC[i % 6] + '" stroke-width="15" stroke-linecap="butt" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 70 70)" tabindex="0" role="button" aria-label="' + esc(it.k) + ' · ' + p + '%" data-k="' + esc(it.k) + '" data-v="' + it.v + '" data-p="' + p + '"' + (seg ? ' data-act="rpSeg" data-i="' + i + '"' : tip(it.k + '\n' + copRaw(it.v) + ' · ' + p + '%')) + '/>';
        off += total ? it.v / total * C : 0;
      });
      return s + '</svg><div class="dtxt"><div><b class="num mv">' + kfmt(total) + '</b><small>total</small></div></div></div>';
    }
    function hbars(items, fmtv, colorOff) {
      var mx = Math.max.apply(null, [1].concat(items.map(function (x) { return Math.abs(x.v); })));
      return '<div class="rp-bars">' + items.map(function (x, i) { return '<div class="rp-bar"' + tip(x.k + '\n' + (x.tip || copRaw(x.v))) + '><span>' + esc(x.k) + '</span><div class="t"><i style="--w:' + Math.max(2, Math.round(Math.abs(x.v) / mx * 100)) + '%;--c:' + (x.v < 0 ? 'var(--bad)' : CSSC[(i + (colorOff || 0)) % 6]) + '"></i></div><b class="num">' + (fmtv ? fmtv(x.v) : copRaw(x.v)) + '</b></div>'; }).join('') + '</div>';
    }
    function legend(items) { return '<div class="xleg">' + items.map(function (x) { return '<span><i style="background:' + x.c + '"></i>' + x.l + '</span>'; }).join('') + '</div>'; }
    function delta(c, p, inv) {
      if (!p) return ''; var d = Math.round((c - p) / Math.abs(p) * 100); if (!d) return '<span class="delta flat">0%</span>';
      var good = inv ? d < 0 : d > 0; return '<span class="delta ' + (good ? 'up' : 'down') + '">' + ico(d > 0 ? 'up' : 'down') + mvs(Math.abs(d) + '%') + '</span>';
    }
    function mvs(t) { return '<span class="mv">' + t + '</span>'; }
    function kpiBox(l, v, sub, ic, cls) { return '<div class="rp-k card sg"><div class="l"><span>' + l + '</span><span style="color:var(--fg3)">' + ico(ic) + '</span></div><div class="v num ' + (cls || '') + '">' + mvs(v) + '</div><div class="s">' + (sub || '&nbsp;') + '</div></div>'; }

    function labels(scope) {
      return scope === 'personal'
        ? { inc: 'Ingresos', exp: 'Gastos', ut: 'Ahorro', roi: 'ROI', yld: 'Tasa de ahorro', roiN: 'Ahorro ÷ gastos: cuánto ahorras por cada peso que gastas.', yldN: 'Ahorro ÷ ingresos: qué parte de lo que entra te queda.' }
        : { inc: 'Ingresos', exp: 'Egresos', ut: 'Utilidad', roi: 'ROI', yld: 'Yield', roiN: 'Utilidad ÷ egresos: lo que ganas por cada peso invertido o gastado.', yldN: 'Utilidad ÷ ingresos: margen que te deja el volumen total que mueves.' };
    }
    function periodChips() { return '<div class="chips rpch">' + ['w', 'mo', 3, 6, 12].map(function (p) { return '<button class="chip' + (rp.period === p ? ' on' : '') + '" data-act="rpPeriod" data-v="' + p + '">' + (p === 'w' ? 'Semana' : p === 'mo' ? 'Mes' : p + ' meses') + '</button>'; }).join('') + '</div>'; }

    var RCK = {};
    function Rc(scope, key, R, dflt) { var v = rp.cr[key]; if (v == null) v = dflt != null ? dflt : rp.period; if (v === rp.period) return R; var k = scope + '|' + v; return RCK[k] || (RCK[k] = build(scope, v)); }
    function crCur(key, dflt) { var v = rp.cr[key]; return v != null ? v : (dflt != null ? dflt : rp.period); }
    function rangeChips(key, dflt, list) {
      var cur = crCur(key, dflt); list = list || [['7D', 'w'], ['30D', 'd30'], ['90D', 'd90'], ['MES', 'mo'], ['6M', 6], ['12M', 12]];
      return '<div class="chips rpr" role="group" aria-label="Rango de esta gráfica">' + list.map(function (p) { return '<button class="chip' + (String(cur) === String(p[1]) ? ' on' : '') + '" data-act="rpCr" data-k="' + key + '" data-v="' + p[1] + '">' + p[0] + '</button>'; }).join('') + '</div>';
    }
    function reportView(scope) {
      RCK = {}; var R = build(scope, rp.period), L = labels(scope), T = R.T, P = R.P, st = SC[scope];
      var acts = periodChips() + '<button class="btn pri" data-act="rpPdf" data-s="' + scope + '">' + ico('download') + 'Exportar PDF</button>' + (scope === 'negocio' ? '<button class="btn ghost" data-act="export" data-k="report">' + ico('download') + 'CSV</button>' : '');
      var sub = scope === 'negocio' ? 'Estado de resultados, ROI y yield de ' + perTxt(rp.period) : scope === 'personal' ? 'Tus ingresos, gastos y ahorro de ' + perTxt(rp.period) : 'Negocio y finanzas personales juntos (el sueldo no se cuenta dos veces)';
      var h = I.head(st.t, sub, acts);
      if (!R.count) return h + '<article class="card sg rev" style="--d:1"><div class="empty"><b>Aún no hay datos para el reporte</b>Registra movimientos completados y aquí verás gráficas, ROI y yield.</div></article>';
      var utCls = T.ut >= 0 ? 'good' : 'bad';
      var k = '<div class="rp-kpis">'
        + kpiBox(L.inc, copRaw(T.inc), delta(T.inc, P.inc) + ' vs periodo anterior', 'in')
        + kpiBox(L.exp, copRaw(T.exp), delta(T.exp, P.exp, true) + ' vs periodo anterior', 'out')
        + kpiBox(L.ut, copRaw(T.ut), delta(T.ut, P.ut) + ' vs periodo anterior', 'trend', utCls)
        + kpiBox(L.roi + ' · ' + L.yld, pct(T.roi) + ' · ' + pct(T.yld), 'Retorno y margen del periodo', 'target', utCls) + '</div>';
      var c = '<div class="rp-grid">';
      c += '<article class="rp-c card sg w rev" style="--d:2"><h2>' + L.inc + ' vs ' + L.exp.toLowerCase() + '</h2><p class="sub">Velas de balance · toca o desliza para ver qué pasó cada día</p>' + barsChart(R, [{ k: 'inc', c: PAL[0], l: L.inc }, { k: 'exp', c: PAL[4], l: L.exp }], L.inc + ' y ' + L.exp.toLowerCase() + ' por mes') + legend([{ c: PAL[0], l: L.inc }, { c: PAL[4], l: L.exp }]) + '</article>';
      var Rk = Rc(scope, 'cats', R); CATR = Rk.catD; var ctot = Rk.cats.reduce(function (t, x) { return t + x.v; }, 0), cmx = Math.max.apply(null, [1].concat(Rk.catD.map(function (x) { return Math.max(x.v, x.p); })));
      c += '<article id="rp-cats" class="rp-c card sg t rev" style="--d:3"><div class="rpc-h"><h2>' + L.exp + ' por categoría</h2>' + (Rk.cats.length ? '<button class="chip" data-act="rpCatCmp" aria-pressed="false">Comparar</button>' : '') + '</div>' + rangeChips('cats') + (Rk.cats.length
        ? '<div class="donutwrap">' + donutX(Rk.cats, ctot, scope, 'Distribución de ' + L.exp.toLowerCase(), 1) + '<div class="lg rpc-lg">' + Rk.catD.map(function (x, i) { return '<button class="fx-lg rpc-r" data-act="rpCat" data-i="' + i + '"><i style="background:' + CSSC[i % 6] + '"></i><span>' + esc(x.k) + '</span><b class="num">' + Math.round(x.v / ctot * 100) + '%</b></button>'; }).join('') + '</div></div>'
          + '<div class="rpc-cmp">' + Rk.catD.map(function (x, i) { var d = x.p ? Math.round((x.v - x.p) / x.p * 100) : null; return '<div class="rpc-c" data-i="' + i + '"><div class="rpc-t"><span>' + esc(x.k) + '</span><b class="num">' + (d === null ? 'nuevo' : (d > 0 ? '+' : '') + d + '%') + '</b></div><div class="rpc-bb"><i style="--w:' + Math.max(2, Math.round(x.v / cmx * 100)) + '%;--c:' + CSSC[i % 6] + '"></i><em class="num">' + copRaw(x.v) + '</em></div><div class="rpc-bb p"><i style="--w:' + Math.max(x.p ? 2 : 0, Math.round(x.p / cmx * 100)) + '%"></i><em class="num">' + copRaw(x.p) + '</em></div></div>'; }).join('') + '<p class="sub">Barra de color: este periodo · gris: periodo anterior</p></div>'
          + '<div class="rpc-d" id="rp-catd"><p class="sub">Toca una categoría para ver su detalle.</p></div>'
        : '<div class="empty"><b>Sin ' + L.exp.toLowerCase() + '</b></div>') + '</article>';
      var Ra = Rc(scope, 'cum', R); c += '<article class="rp-c card sg h rev" style="--d:4"><h2>' + L.ut + ' acumulada</h2><p class="sub">Cómo va creciendo (o bajando) tu resultado ' + (isDm(Ra.n) ? 'día a día' : 'mes a mes') + '</p>' + rangeChips('cum') + linesChart(Ra, [{ k: 'cum', c: PAL[1], l: 'Acumulada', area: true }, { k: 'ut', c: PAL[0], l: L.ut + ' del mes' }], L.ut + ' acumulada') + legend([{ c: PAL[1], l: 'Acumulada' }, { c: PAL[0], l: L.ut + ' del mes' }]) + '</article>';
      var Rr = Rc(scope, 'roi', R, isDm(rp.period) ? 6 : null); c += '<article class="rp-c card sg h rev" style="--d:5"><h2>' + L.roi + ' y ' + L.yld + ' por mes</h2><p class="sub">' + (scope === 'personal' ? 'Tu eficiencia al ahorrar' : 'Rentabilidad mensual') + ' en %</p>' + rangeChips('roi', isDm(rp.period) ? 6 : null, [['3M', 3], ['6M', 6], ['12M', 12]]) + linesChart(Rr, [{ k: 'roi', c: PAL[2], l: L.roi }, { k: 'yld', c: PAL[3], l: L.yld }], L.roi + ' y ' + L.yld, { pct: true, fmt: function (v) { return Math.round(v) + '%'; } }) + legend([{ c: PAL[2], l: L.roi }, { c: PAL[3], l: L.yld }]) + '<p class="rp-note"><b>' + L.roi + ':</b> ' + L.roiN + '<br><b>' + L.yld + ':</b> ' + L.yldN + '</p></article>';
      if (scope === 'global') var Rn = Rc(scope, 'neg', R); if (scope === 'global') c += '<article class="rp-c card sg h rev" style="--d:6"><h2>Negocio vs personal</h2><p class="sub">Resultado de cada lado</p>' + rangeChips('neg') + barsChart({ scope: scope, months: Rn.split.map(function (m) { return { key: m.key, neg: Math.max(m.neg, 0), per: Math.max(m.per, 0), nr: m.neg, pr: m.per }; }) }, [{ k: 'neg', c: PAL[1], l: 'Negocio' }, { k: 'per', c: PAL[3], l: 'Personal' }], 'Resultado de negocio y personal') + legend([{ c: PAL[1], l: 'Negocio' }, { c: PAL[3], l: 'Personal' }]) + '<p class="rp-note">Solo se dibujan los meses con resultado positivo; los negativos aparecen en la tabla.</p></article>';
      if (scope !== 'personal' && R.ents && R.ents.length) c += '<article class="rp-c card sg h rev" style="--d:6"><h2>ROI por cuenta o casa</h2><p class="sub">Utilidad ÷ egresos de cada entidad con la que operas</p>' + hbars(R.ents.filter(function (e) { return e.roi != null; }).map(function (e) { return { k: e.k, v: e.roi, tip: 'Ingresos ' + copRaw(e.inc) + '\nEgresos ' + copRaw(e.exp) + '\nUtilidad ' + copRaw(e.ut) }; }), function (v) { return mvs(pct(v)); }) + '<p class="rp-note">Solo entidades con egresos registrados.</p></article>';
      if (R.icats.length) c += '<article class="rp-c card sg h rev" style="--d:7"><h2>' + L.inc + ' por categoría</h2><p class="sub">De dónde viene el dinero</p>' + hbars(R.icats, null, 1) + '</article>';
      if (scope === 'negocio' && R.clients && R.clients.length) c += '<article class="rp-c card sg h rev" style="--d:8"><h2>Clientes que más aportan</h2><p class="sub">Toca un cliente para abrir su ficha</p><div class="rp-bars">' + R.clients.map(function (x, i) { var mx = R.clients[0].v || 1; return '<button class="rp-bar" data-act="openClient" data-id="' + esc(x.id) + '"><span>' + esc(x.k) + '</span><div class="t"><i style="--w:' + Math.max(2, Math.round(x.v / mx * 100)) + '%;--c:' + CSSC[(i + 1) % 6] + '"></i></div><b class="num">' + copRaw(x.v) + '</b></button>'; }).join('') + '</div></article>';
      var Rw = Rc(scope, 'wd', R); c += '<article class="rp-c card sg h rev" style="--d:8"><h2>Por día de la semana</h2><p class="sub">En qué días se mueve más dinero</p>' + rangeChips('wd') + (I.trade ? I.trade(scope, { wd: true, keys: Rw.months.map(function (m) { return m.key; }), label: 'Por día de la semana' }) : '')+ '</article>';
      c += '<article class="rp-c card sg rev" style="--d:9"><h2>' + (isDm(rp.period) ? 'Resultado por día' : 'Resultado mensual') + '</h2><p class="sub">Toca ' + (isDm(rp.period) ? 'un día' : 'un mes') + ' para ver sus movimientos</p><div class="rp-tab"><table><thead><tr><th>' + (isDm(rp.period) ? 'Día' : 'Mes') + '</th><th>' + L.inc + '</th><th>' + L.exp + '</th><th>' + L.ut + '</th><th>' + L.roi + '</th><th>' + L.yld + '</th></tr></thead><tbody>'
        + R.months.slice().reverse().map(function (m) { return '<tr' + drill(scope, m.key) + ' style="cursor:pointer"><td>' + ml(m.key) + '</td><td>' + copRaw(m.inc) + '</td><td>' + copRaw(m.exp) + '</td><td class="' + (m.ut >= 0 ? 'good' : 'bad') + '">' + copRaw(m.ut) + '</td><td>' + mvs(pct(m.roi)) + '</td><td>' + mvs(pct(m.yld)) + '</td></tr>'; }).join('')
        + '<tr><td><b>Total</b></td><td><b>' + copRaw(T.inc) + '</b></td><td><b>' + copRaw(T.exp) + '</b></td><td class="' + utCls + '"><b>' + copRaw(T.ut) + '</b></td><td><b>' + mvs(pct(T.roi)) + '</b></td><td><b>' + mvs(pct(T.yld)) + '</b></td></tr></tbody></table></div>'
        + (scope !== 'personal' && R.cartera ? '<p class="rp-note">Por cobrar pendiente (no incluido arriba): <b>' + copRaw(R.cartera) + '</b></p>' : '') + '</article>';
      return h + k + c + '</div>';
    }
    I.V.reportes = function () { return reportView('negocio'); };
    I.V['p-reporte'] = function () { return reportView('personal'); };
    I.V['g-reporte'] = function () { return reportView('global'); };

    /* ---- ocultar valores: envuelve en .mv todo importe que aparezca en pantalla (cuentas, subtítulos, tablas, bandeja…) ---- */
    var RXM = /-?\$\s?\d[\d.,]*/g, SKIP = 'script,style,textarea,option,select,input,.mv,[data-nomask],svg';
    function maskIn(root) {
      if (!root || root.nodeType !== 1 && root.nodeType !== 3) return;
      var list = [];
      if (root.nodeType === 3) list.push(root);
      else { var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n; while ((n = tw.nextNode())) list.push(n); }
      list.forEach(function (t) {
        var v = t.nodeValue; if (!v || v.indexOf('$') < 0) return; var par = t.parentElement; if (!par || par.closest(SKIP)) return;
        RXM.lastIndex = 0; if (!RXM.test(v)) return; RXM.lastIndex = 0;
        var fr = document.createDocumentFragment(), last = 0, m;
        while ((m = RXM.exec(v))) { if (m.index > last) fr.appendChild(document.createTextNode(v.slice(last, m.index))); var sp = document.createElement('span'); sp.className = 'mv'; sp.textContent = m[0]; fr.appendChild(sp); last = m.index + m[0].length; }
        if (last < v.length) fr.appendChild(document.createTextNode(v.slice(last))); t.parentNode.replaceChild(fr, t);
      });
    }
    var mq = [], mraf = 0;
    function flushMask() { mraf = 0; var q = mq; mq = []; q.forEach(function (n) { if (n.isConnected) maskIn(n); }); }
    try {
      new MutationObserver(function (recs) {
        recs.forEach(function (r) { r.addedNodes.forEach(function (n) { if (n.nodeType === 1 || n.nodeType === 3) mq.push(n); }); if (r.type === 'characterData') mq.push(r.target); });
        if (mq.length && !mraf) mraf = requestAnimationFrame(flushMask);
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
      maskIn(document.body);
    } catch (e) { }

    ACT.rpDay = function (el) { var k = el.dataset.v, sc = el.dataset.s; if (sc === 'negocio') { I.ui.txFrom = k; I.ui.txTo = k; I.ui.txDow = ''; I.ui.txMonth = 'todos'; I.ui.txType = 'todos'; I.get.navigate('movimientos'); } else I.fxRange(sc, k, k, ''); };
    ACT.rpCat = function (el) {
      var art = el.closest('#rp-cats'), x = CATR[+el.dataset.i], d = document.getElementById('rp-catd'); if (!x || !d) return;
      var on = el.classList.contains('on'); art.querySelectorAll('.rpc-r').forEach(function (b) { b.classList.remove('on'); });
      if (on) { d.innerHTML = '<p class="sub">Toca una categoría para ver su detalle.</p>'; return; }
      el.classList.add('on'); var tot = CATR.reduce(function (t, y) { return t + y.v; }, 0), dl = x.p ? Math.round((x.v - x.p) / x.p * 100) : null;
      d.innerHTML = '<div class="rpc-dh"><b>' + esc(x.k) + '</b><span class="num">' + copRaw(x.v) + '</span></div><div class="rpc-st"><span><small>Del total</small><b class="num">' + Math.round(x.v / tot * 100) + '%</b></span><span><small>Movimientos</small><b class="num">' + x.n + '</b></span><span><small>Promedio</small><b class="num">' + copRaw(x.n ? Math.round(x.v / x.n) : 0) + '</b></span><span><small>Vs anterior</small><b class="num ' + (dl === null ? '' : dl > 0 ? 'neg' : 'pos') + '">' + (dl === null ? 'nuevo' : (dl > 0 ? '+' : '') + dl + '%') + '</b></span></div>'
        + (x.big.length ? '<div class="rpc-bg"><small>Más grandes</small>' + x.big.map(function (m) { return '<div><span>' + esc(I.fdate ? I.fdate(m.d) : m.d) + (m.ent ? ' · ' + esc(m.ent) : '') + '</span><b class="num">' + copRaw(m.a) + '</b></div>'; }).join('') + '</div>' : '');
    };
    ACT.rpSeg = function (el) {
      var art = el.closest('#rp-cats'); if (!art) return; var i = el.dataset.i;
      var b = art.querySelector('[data-act="rpCatCmp"]'); if (!art.classList.contains('cmp') && b) ACT.rpCatCmp(b);
      art.querySelectorAll('.rpc-c').forEach(function (r) { r.classList.toggle('hl', r.dataset.i === i); });
      var r = art.querySelector('.rpc-c[data-i="' + i + '"]'); if (r && r.scrollIntoView) setTimeout(function () { r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
    };
    ACT.rpCatCmp = function (el) { var art = el.closest('#rp-cats'), on = art.classList.toggle('cmp'); el.setAttribute('aria-pressed', on ? 'true' : 'false'); el.classList.toggle('on', on); el.textContent = on ? 'Ver detalle' : 'Comparar'; };
    ACT.rpCr = function (el) { var v = el.dataset.v; rp.cr[el.dataset.k] = isNaN(+v) ? v : +v; I.render(false); };
    ACT.rpPeriod = function (el) { var v = el.dataset.v; rp.period = isNaN(+v) ? v : (+v || 6); rp.cr = {}; I.render(false); };

    /* ---- identidad EUKO para todos los PDF ---- */
    var PP = ['#12a566', '#2f7be0', '#d99a14', '#7c5ce0', '#e5483b', '#d24f93'];   /* paleta de marca, versión impresión */
    var logoCache = {};
    function loadLogo(tint) {
      if (logoCache[tint]) return logoCache[tint];
      logoCache[tint] = new Promise(function (res) {
        var css = ''; try { css = getComputedStyle(document.documentElement).getPropertyValue('--logo-m'); } catch (e) { }
        var m = /url\(["']?([^"')]+)["']?\)/.exec(css); if (!m) return res(null);
        var im = new Image(); im.onload = function () {
          try {
            var w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h; var cx = cv.getContext('2d');
            cx.drawImage(im, 0, 0); cx.globalCompositeOperation = 'source-in'; cx.fillStyle = tint; cx.fillRect(0, 0, w, h);
            var px = cx.getImageData(0, 0, w, h).data, rgb = new Uint8Array(w * h * 3), al = new Uint8Array(w * h), i;
            for (i = 0; i < w * h; i++) { rgb[i * 3] = px[i * 4]; rgb[i * 3 + 1] = px[i * 4 + 1]; rgb[i * 3 + 2] = px[i * 4 + 2]; al[i] = px[i * 4 + 3]; }
            res({ w: w, h: h, rgb: rgb, alpha: al, ratio: w / h });
          } catch (e) { res(null); }
        }; im.onerror = function () { res(null); }; im.src = m[1];
      });
      return logoCache[tint];
    }
    function logos() { return Promise.all([loadLogo('#ffffff'), loadLogo('#0a0a0b')]).then(function (a) { return { w: a[0], k: a[1] }; }); }
    function pdfHeader(d, LG, title, sub, meta) {
      var W = d.W, H0 = 118;
      d.rect(0, 0, W, d.H, { fill: '#f2f4f8' });
      if (LG && LG.k) d.imageRGBA(LG.k, W - 330, d.H - 330, 300, 300 / LG.k.ratio, 0.04);
      d.vgrad(0, 0, W, H0, '#0a0a0b', '#1a1c22');
      d.clip(0, 0, W, H0);
      d.circle(W - 70, 10, 130, { fill: '#43d98c', a: 0.10 }); d.circle(W - 150, 120, 90, { fill: '#7db4ff', a: 0.08 }); d.circle(40, 150, 110, { fill: '#b79cff', a: 0.06 });
      d.circle(W - 70, 10, 92, { stroke: '#ffffff', a: 0.07, w: 0.8 }); d.circle(W - 70, 10, 54, { stroke: '#ffffff', a: 0.06, w: 0.8 });
      d.unclip();
      d.vgrad(0, H0, W * 0.34, 3.5, '#43d98c', '#7db4ff', { horiz: 1, steps: 28 }); d.vgrad(W * 0.34, H0, W * 0.33, 3.5, '#7db4ff', '#b79cff', { horiz: 1, steps: 28 }); d.vgrad(W * 0.67, H0, W * 0.33, 3.5, '#b79cff', '#f5c04a', { horiz: 1, steps: 28 });
      var lh = 54, lw = LG && LG.w ? lh * LG.w.ratio : 60;
      d.rect(34, 26, lw + 22, lh + 14, { fill: '#ffffff', a: 0.06, r: 14 }); d.rect(34, 26, lw + 22, lh + 14, { stroke: '#ffffff', a: 0.16, lw: 0.6, r: 14 });
      if (LG && LG.w) d.imageRGBA(LG.w, 45, 33, lw, lh, 1); else d.text(45, 66, 'EUKO', 26, { b: 1, c: '#ffffff' });
      var tx = 34 + lw + 22 + 16;
      d.text(tx, 56, 'EUKO', 22, { b: 1, c: '#ffffff' }); d.text(tx, 72, 'TRADING DEPORTIVO  ·  PANEL FINANCIERO', 7.2, { c: '#43d98c', b: 1 });
      d.text(tx, 86, 'Análisis de operaciones y control de finanzas', 8, { c: '#8f98a6' });
      d.text(W - 34, 52, title, 17, { b: 1, c: '#ffffff', align: 'right' }); d.text(W - 34, 69, sub || '', 9.5, { c: '#aab3c0', align: 'right' });
      var mt = meta || new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }), mw = d.width(mt, 8, 1) + 20;
      d.rect(W - 34 - mw, 80, mw, 17, { fill: '#43d98c', a: 0.16, r: 8.5 }); d.text(W - 34 - mw / 2, 91.5, mt, 8, { b: 1, c: '#7ff0b4', align: 'center' });
    }
    function pdfFinish(d, LG) {
      var n = d.pages.length;
      d.pages.forEach(function (pg, i) {
        d.cur = pg;
        d.vgrad(36, d.H - 40, d.W - 72, 1.2, '#43d98c', '#7db4ff', { horiz: 1, steps: 24 });
        if (LG && LG.k) d.imageRGBA(LG.k, 36, d.H - 33, 20 * LG.k.ratio, 20, 1);
        d.text(36 + 20 * (LG && LG.k ? LG.k.ratio : 1) + 8, d.H - 20, 'EUKO · Documento generado desde tu panel el ' + new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }), 8, { c: '#7b8594' });
        d.text(d.W - 36, d.H - 20, 'Página ' + (i + 1) + ' de ' + n, 8, { c: '#7b8594', align: 'right' });
      });
    }
    function pdfBox(d, x, y, w, h, title, sub, acc) {
      d.shadowBox(x, y, w, h, 14); d.rect(x + 14, y + 15, 3.5, sub ? 22 : 12, { fill: acc || '#12a566', r: 1.7 });
      d.text(x + 24, y + 24, title, 11.5, { b: 1, c: '#0f172a' }); if (sub) d.text(x + 24, y + 36, sub, 8.5, { c: '#6b7585' });
    }
    function kpiCard(d, x, y, w, k) {
      d.shadowBox(x, y, w, 66, 14); d.clip(x, y, w, 66, 14); d.rect(x, y, w, 4, { fill: k[2] }); d.circle(x + w - 8, y + 6, 34, { fill: k[2], a: 0.07 }); d.unclip();
      d.text(x + 14, y + 25, k[0].toUpperCase(), 7.4, { b: 1, c: '#6b7585' });
      d.text(x + 14, y + 49, d.fit(k[1], 14.5, w - 24, true), 14.5, { b: 1, c: '#0f172a' });
      if (k[3]) d.text(x + 14, y + 61, d.fit(k[3], 7.4, w - 24), 7.4, { c: k[4] || '#6b7585' });
    }
    function pdfBars(d, x, y, w, h, ms, series) {
      var pl = 40, pb = 18, mx = 1, i, j; ms.forEach(function (m) { series.forEach(function (s) { mx = Math.max(mx, m[s.k]); }); }); mx = niceMax(mx);
      var ch = h - pb - 4, gw = (w - pl) / ms.length, bw = Math.min(14, gw * (series.length > 1 ? .3 : .5));
      for (i = 0; i <= 4; i++) { var yy = y + 4 + ch * (1 - i / 4); d.line(x + pl, yy, x + w, yy, { c: '#eceff3', w: .5 }); d.text(x + pl - 5, yy + 3, kfmt(mx / 4 * i), 7, { c: '#8a94a3', align: 'right' }); }
      ms.forEach(function (m, i) { var cx = x + pl + gw * i + gw / 2; series.forEach(function (s, j) { var bh = Math.max(ch * m[s.k] / mx, 0.5), bx = cx - (series.length * bw + (series.length - 1) * 2) / 2 + j * (bw + 2); d.rect(bx, y + 4 + ch - bh, bw, bh, { fill: s.c, r: 2 }); }); d.text(cx, y + h - 5, m.lbl || mb(m.key), 7.5, { c: '#6b7585', align: 'center' }); });
      var lx = x + pl; series.forEach(function (s) { d.rect(lx, y + h + 6, 7, 7, { fill: s.c, r: 2 }); d.text(lx + 11, y + h + 12.5, s.l, 8, { c: '#374151' }); lx += 18 + d.width(s.l, 8); });
    }
    function pdfLines(d, x, y, w, h, ms, series, isPct) {
      var pl = 40, pb = 18, ch = h - pb - 4, vals = []; ms.forEach(function (m) { series.forEach(function (s) { vals.push(pctN(m[s.k])); }); });
      var lo = Math.min(0, Math.min.apply(null, vals)), hi = Math.max.apply(null, vals), mx = hi <= 0 ? 1 : niceMax(hi), mn = lo < 0 ? -niceMax(-lo) : 0, n = ms.length, i;
      var X = function (i) { return n > 1 ? x + pl + (w - pl - 8) * i / (n - 1) : x + pl + (w - pl) / 2; }, Y = function (v) { return y + 4 + ch * (1 - (v - mn) / (mx - mn)); };
      for (i = 0; i <= 4; i++) { var v = mn + (mx - mn) / 4 * i, yy = Y(v); d.line(x + pl, yy, x + w, yy, { c: '#eceff3', w: .5 }); d.text(x + pl - 5, yy + 3, isPct ? Math.round(v) + '%' : kfmt(v), 7, { c: '#8a94a3', align: 'right' }); }
      if (mn < 0) d.line(x + pl, Y(0), x + w, Y(0), { c: '#9aa4b2', w: .6, dash: '3 3' });
      series.forEach(function (s) { var pts = ms.map(function (m, k) { return [X(k), Y(pctN(m[s.k]))]; }); if (s.area && n > 1) d.poly(pts.concat([[X(n - 1), Y(Math.max(0, mn))], [X(0), Y(Math.max(0, mn))]]), { fill: s.c, a: .12, close: true }); d.poly(pts, { stroke: s.c, w: 1.8 }); pts.forEach(function (p) { d.circle(p[0], p[1], 2.2, { fill: s.c }); }); });
      ms.forEach(function (m, k) { if (n <= 8 || k % 2 === 0 || k === n - 1) d.text(X(k), y + h - 5, mb(m.key), 7.5, { c: '#6b7585', align: 'center' }); });
      var lx = x + pl; series.forEach(function (s) { d.rect(lx, y + h + 6, 7, 7, { fill: s.c, r: 2 }); d.text(lx + 11, y + h + 12.5, s.l, 8, { c: '#374151' }); lx += 18 + d.width(s.l, 8); });
    }
    function pdfDonut(d, x, y, w, items) {
      var total = items.reduce(function (s, v) { return s + v.v; }, 0), cx = x + 62, cy = y + 66, a = 0;
      if (!total) { d.text(x + 14, y + 20, 'Sin datos', 9, { c: '#6b7585' }); return; }
      items.forEach(function (it, i) { var a1 = a + it.v / total * Math.PI * 2; d.arc(cx, cy, 30, 56, a, Math.max(a1 - 0.025, a + 0.01), PP[i % 6]); a = a1; });
      d.text(cx, cy + 3, kfmt(total), 10, { b: 1, c: '#111827', align: 'center' });
      items.forEach(function (it, i) { var ly = y + 16 + i * 19; d.rect(x + 140, ly - 7, 8, 8, { fill: PP[i % 6], r: 2 }); d.text(x + 154, ly, d.fit(it.k, 8.5, w - 190), 8.5, { c: '#374151' }); d.text(x + w - 12, ly, Math.round(it.v / total * 100) + '%', 8.5, { b: 1, c: '#111827', align: 'right' }); });
    }
    function pdfHBars(d, x, y, w, items, fmtv) {
      var mx = Math.max.apply(null, [1].concat(items.map(function (i) { return Math.abs(i.v); })));
      items.forEach(function (it, i) { var ly = y + i * 22, bw = w - 190; d.text(x, ly + 8, d.fit(it.k, 8.5, 90), 8.5, { c: '#374151' }); d.rect(x + 96, ly, bw, 9, { fill: '#eef1f5', r: 4.5 }); d.rect(x + 96, ly, Math.max(3, bw * Math.abs(it.v) / mx), 9, { fill: it.v < 0 ? '#ef4444' : PP[i % 6], r: 4.5 }); d.text(x + w, ly + 8, fmtv ? fmtv(it.v) : copRaw(it.v), 8.5, { b: 1, c: '#111827', align: 'right' }); });
    }
    async function exportReport(scope) {
      var R = build(scope, rp.period), L = labels(scope), T = R.T, P = R.P, d = new PDF(), st = SC[scope], M = 36, W = d.W - M * 2;
      if (!R.count) { I.toast('No hay datos para exportar'); return; }
      var LG = await logos(), range = ml(R.keys[0]) + ' - ' + ml(R.keys[R.keys.length - 1]);
      pdfHeader(d, LG, st.t, range, perTag(R.n));
      var y = 140, kw = (W - 30) / 4;
      function dl(c, p, inv) { if (!p) return ['', '']; var q = Math.round((c - p) / Math.abs(p) * 100), good = inv ? q < 0 : q > 0; return [(q > 0 ? '+' : '') + q + '% vs periodo anterior', good ? '#12a566' : q === 0 ? '#6b7585' : '#e5483b']; }
      var kp = [[L.inc, copRaw(T.inc), PP[0]].concat(dl(T.inc, P.inc)), [L.exp, copRaw(T.exp), PP[4]].concat(dl(T.exp, P.exp, true)), [L.ut, copRaw(T.ut), T.ut >= 0 ? PP[0] : PP[4]].concat(dl(T.ut, P.ut)), [L.roi + '  /  ' + L.yld, pct(T.roi) + '  /  ' + pct(T.yld), PP[2], 'Retorno y margen del periodo', '#6b7585']];
      kp.forEach(function (k, i) { kpiCard(d, M + i * (kw + 10), y, kw, k); });
      y += 80;
      d.text(M, y + 4, L.roi + ' = ' + L.ut.toLowerCase() + ' / ' + L.exp.toLowerCase() + '     ' + L.yld + ' = ' + L.ut.toLowerCase() + ' / ' + L.inc.toLowerCase() + '     Periodo: ' + range, 7.8, { c: '#6b7585' }); y += 16;
      pdfBox(d, M, y, W, 196, L.inc + ' vs ' + L.exp.toLowerCase(), 'Por mes', PP[0]); pdfBars(d, M + 14, y + 44, W - 28, 124, R.months, [{ k: 'inc', c: PP[0], l: L.inc }, { k: 'exp', c: PP[4], l: L.exp }]); y += 210;
      var hw = (W - 12) / 2;
      pdfBox(d, M, y, hw, 190, L.ut + ' acumulada', 'Resultado mes a mes', PP[1]); pdfLines(d, M + 12, y + 44, hw - 24, 118, R.months, [{ k: 'cum', c: PP[1], l: 'Acumulada', area: true }, { k: 'ut', c: PP[0], l: 'Del mes' }]);
      pdfBox(d, M + hw + 12, y, hw, 190, L.roi + ' y ' + L.yld, 'Rentabilidad mensual (%)', PP[2]); pdfLines(d, M + hw + 24, y + 44, hw - 24, 118, R.months, [{ k: 'roi', c: PP[2], l: L.roi }, { k: 'yld', c: PP[3], l: L.yld }], true); y += 204;
      pdfBox(d, M, y, hw, 140, L.exp + ' por categoría', 'Distribución del periodo', PP[4]); pdfDonut(d, M + 8, y + 40, hw - 8, R.cats);
      pdfBox(d, M + hw + 12, y, hw, 140, L.inc + ' por categoría', 'De dónde viene el dinero', PP[0]); pdfHBars(d, M + hw + 26, y + 54, hw - 28, R.icats.slice(0, 5));
      d.add(); pdfHeader(d, LG, st.t, range, perTag(R.n)); y = 140;
      if (R.ents && R.ents.length) {
        var es = R.ents.filter(function (e) { return e.roi != null; }); pdfBox(d, M, y, W, 50 + es.length * 22, 'ROI por cuenta o casa', 'Utilidad / egresos de cada entidad', PP[2]); pdfHBars(d, M + 14, y + 56, W - 28, es.map(function (e) { return { k: e.k, v: e.roi }; }), pct); y += 66 + es.length * 22;
      }
      if (scope === 'global') { pdfBox(d, M, y, W, 190, 'Negocio vs personal', 'Resultado mensual (positivo)', PP[3]); pdfBars(d, M + 14, y + 44, W - 28, 118, R.split.map(function (m) { return { key: m.key, neg: Math.max(m.neg, 0), per: Math.max(m.per, 0) }; }), [{ k: 'neg', c: PP[1], l: 'Negocio' }, { k: 'per', c: PP[3], l: 'Personal' }]); y += 204; }
      pdfBox(d, M, y, W, 160, 'Por día de la semana', 'Dónde se mueve más dinero', PP[1]); pdfBars(d, M + 14, y + 44, W - 28, 92, R.wd.map(function (w) { return { key: R.keys[0], inc: w.inc, exp: w.exp, lbl: w.k }; }), [{ k: 'inc', c: PP[0], l: L.inc }, { k: 'exp', c: PP[4], l: L.exp }]); y += 174;
      var rows = R.months.slice().reverse(), rh = 20, th = 50 + (rows.length + 2) * rh;
      pdfBox(d, M, y, W, th, 'Resultado mensual', 'Tabla del periodo', PP[0]);
      var rx = [M + 14, M + 200, M + 295, M + 390, M + 455, M + W - 14], hd = ['Mes', L.inc, L.exp, L.ut, L.roi, L.yld], ty = y + 58;
      d.rect(M + 8, ty - 13, W - 16, 19, { fill: '#0a0a0b', r: 6 });
      hd.forEach(function (h, i) { d.text(rx[i] + (i ? 0 : 6), ty, h.toUpperCase(), 7.4, { b: 1, c: '#ffffff', align: i ? 'right' : 'left' }); });
      function row(vals, yy, bold) { vals.forEach(function (v, i) { d.text(rx[i] + (i ? 0 : 6), yy, i ? v : d.fit(v, 8.5, 150), 8.5, { b: bold, c: '#0f172a', align: i ? 'right' : 'left' }); }); }
      rows.forEach(function (m, i) { var yy = ty + 22 + i * rh; if (i % 2 === 0) d.rect(M + 8, yy - 12, W - 16, rh, { fill: '#f5f7fa', r: 4 }); row([ml(m.key), copRaw(m.inc), copRaw(m.exp), copRaw(m.ut), pct(m.roi), pct(m.yld)], yy, 0); });
      var yy = ty + 22 + rows.length * rh; d.rect(M + 8, yy - 12, W - 16, rh, { fill: '#e9f8f0', r: 4 }); row(['Total', copRaw(T.inc), copRaw(T.exp), copRaw(T.ut), pct(T.roi), pct(T.yld)], yy, 1);
      pdfFinish(d, LG);
      download(d.build(), 'EUKO-' + scope + '-reporte-' + R.keys[R.keys.length - 1] + '.pdf'); I.toast('PDF del reporte generado');
    }
    ACT.rpPdf = function (el) { exportReport(el.dataset.s || 'negocio').catch(function (e) { console.error(e); I.toast('No se pudo generar el PDF'); }); };

    /* ============================== Comprobante de transacción ============================== */
    function lookup(k, id) {
      if (k === 'n') { var x = S.transactions.filter(function (t) { return t.id === id; })[0]; if (!x) return null; var a = x.account ? accOf(x.account) : null, cl = x.clientId ? I.cname(x.clientId) : ''; return { owner: 'tx:' + id, scope: 'Negocio', type: x.type === 'ingreso' ? 'Ingreso' : 'Egreso', amount: x.amount, code: x.code || '', date: x.date, status: x.status, rows: [['Concepto', x.concept || x.category], ['Categoría', x.category], ['Cliente', cl || '—'], ['Método de pago', x.method || '—'], ['Entidad', x.entity ? I.entName(x.entity) : '—'], ['Cuenta / bolsillo', a ? a.name : '—'], ['Cuotas', x.installments ? String(x.installments) : '—']] }; }
      if (k === 'p') { var p = F().ptx.filter(function (t) { return t.id === id; })[0]; if (!p) return null; var c = catOf(p.cat), b = accOf(p.acc); return { owner: 'ptx:' + id, scope: 'Personal', type: p.type === 'ingreso' ? 'Ingreso' : 'Gasto', amount: p.amount, code: p.code || '', date: p.date, status: p.status, rows: [['Concepto', p.concept || (c ? c.name : 'Movimiento')], ['Categoría', c ? c.name : 'Sin categoría'], ['Cuenta / bolsillo', b ? b.name : '—'], ['Fecha de pago', p.paidAt ? I.fdate(p.paidAt) : '—']] }; }
      if (k === 'x') { var t = F().xf.filter(function (q) { return q.id === id; })[0]; if (!t) return null; var f = accOf(t.from), to = accOf(t.to); return { owner: '', scope: 'Interno', type: t.kind === 'sueldo' ? 'Sueldo / retiro del negocio' : 'Transferencia interna', amount: t.amount, code: t.code || '', date: t.date, status: 'Completado', rows: [['Desde', f ? f.name : '—'], ['Hacia', to ? to.name : '—'], ['Nota', t.note || '—']] }; }
      return null;
    }
    function toJpeg(blob) {
      return new Promise(function (res) {
        var u = URL.createObjectURL(blob), im = new Image();
        im.onload = function () {
          try { var mw = 1400, s = Math.min(1, mw / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * s)), h = Math.max(1, Math.round(im.naturalHeight * s)), cv = document.createElement('canvas'); cv.width = w; cv.height = h; var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h);
            cv.toBlob(function (b) { URL.revokeObjectURL(u); if (!b) return res(null); var fr = new FileReader(); fr.onload = function () { res({ data: new Uint8Array(fr.result), w: w, h: h }); }; fr.onerror = function () { res(null); }; fr.readAsArrayBuffer(b); }, 'image/jpeg', .86); } catch (e) { URL.revokeObjectURL(u); res(null); }
        };
        im.onerror = function () { URL.revokeObjectURL(u); res(null); }; im.src = u;
      });
    }
    async function exportTx(k, id) {
      var r = lookup(k, id); if (!r) { I.toast('No se encontró la transacción'); return; }
      if (k === 'n' && window.EUKOX && EUKOX.cobro) {
        var tx0 = S.transactions.filter(function (t) { return t.id === id; })[0], ca = tx0 && (EUKOX.cobro.acc(tx0.account) || (tx0.clientId && EUKOX.cobro.acc(EUKOX.cobro.clientAcct(tx0.clientId))));
        if (ca) { r.rows.push(['Cuenta de depósito', ca.name]); ca.rows.forEach(function (rw) { if (rw[0] !== 'Banco') r.rows.push(rw); }); }
      }
      var LG = await logos(), d = new PDF(), M = 40, W = d.W - M * 2, isIn = r.type === 'Ingreso', neutral = !isIn && r.type !== 'Egreso' && r.type !== 'Gasto';
      var col = isIn ? '#12a566' : neutral ? '#2f7be0' : '#e5483b', soft = isIn ? '#e6f6ee' : neutral ? '#e8f0fc' : '#fdeceb';
      pdfHeader(d, LG, 'Comprobante de transacción', r.scope, (r.code || 'SIN CÓDIGO'));
      var y = 146;
      /* tarjeta principal tipo ticket */
      d.shadowBox(M, y, W, 128, 18); d.clip(M, y, W, 128, 18); d.rect(M, y, 8, 128, { fill: col }); d.circle(M + W - 20, y + 10, 90, { fill: col, a: 0.07 }); d.circle(M + W - 60, y + 120, 60, { fill: col, a: 0.05 }); d.unclip();
      d.text(M + 30, y + 30, r.type.toUpperCase(), 8.5, { b: 1, c: '#6b7585' });
      d.text(M + 30, y + 76, copRaw(r.amount), 36, { b: 1, c: col });
      d.text(M + 30, y + 100, I.fdate(r.date), 11, { c: '#374151' });
      var stc = r.status === 'Pendiente' ? '#b45309' : '#15803d', sw = d.width(r.status, 9, 1) + 26; d.rect(M + W - 24 - sw, y + 22, sw, 22, { fill: r.status === 'Pendiente' ? '#fef3c7' : '#dcfce7', r: 11 }); d.text(M + W - 24 - sw / 2, y + 37, r.status, 9, { b: 1, c: stc, align: 'center' });
      var cw = d.width(r.code || 'SIN CÓDIGO', 12, 1) + 28; d.rect(M + W - 24 - cw, y + 70, cw, 36, { fill: soft, stroke: col, lw: 0.8, r: 9 }); d.text(M + W - 24 - cw / 2, y + 86, 'CÓDIGO INTERNO', 6.5, { b: 1, c: col, align: 'center' }); d.text(M + W - 24 - cw / 2, y + 99, r.code || 'SIN CÓDIGO', 12, { b: 1, c: '#0f172a', align: 'center' });
      y += 128 + 14;
      /* detalle */
      var rh = 30, bh = 46 + r.rows.length * rh;
      d.shadowBox(M, y, W, bh, 16); d.rect(M + 16, y + 16, 3.5, 12, { fill: col, r: 1.7 }); d.text(M + 26, y + 26, 'Detalle de la operación', 11.5, { b: 1, c: '#0f172a' });
      r.rows.forEach(function (row, i) { var yy = y + 40 + i * rh; if (i % 2 === 0) d.rect(M + 8, yy, W - 16, rh, { fill: '#f5f7fa', r: 8 }); d.text(M + 22, yy + 19, row[0], 9.5, { c: '#6b7585' }); d.text(M + W - 22, yy + 19, d.fit(row[1], 10.5, W - 190, true), 10.5, { b: 1, c: '#0f172a', align: 'right' }); });
      y += bh + 18;
      var files = r.owner ? S.files.filter(function (f) { return f.owner === r.owner; }) : [];
      if (files.length) {
        d.text(M, y + 4, 'SOPORTES ADJUNTOS (' + files.length + ')', 8.5, { b: 1, c: '#6b7585' }); y += 16;
        for (var i = 0; i < files.length; i++) {
          var f = files[i], isImg = /^image\//.test(f.mime), blob = null, j = null;
          if (isImg) { try { blob = await I.fileBlob(f.id); } catch (e) { } j = blob ? await toJpeg(blob) : null; }
          var mh = 360, sc = j ? Math.min((W - 24) / j.w, mh / j.h, 1) : 0, iw = j ? j.w * sc : 0, ih = j ? j.h * sc : 0, need = j ? ih + 56 : 52;
          if (y + need > d.H - 56) { d.add(); pdfHeader(d, LG, 'Comprobante de transacción', r.scope, (r.code || 'SIN CÓDIGO')); y = 146; }
          d.shadowBox(M, y, W, need, 14);
          d.text(M + 16, y + 22, d.fit(f.kind + '  ·  ' + f.name, 9.5, W - 40, true), 9.5, { b: 1, c: '#0f172a' });
          if (j) { var ix = M + (W - iw) / 2; d.rect(ix - 2, y + 32, iw + 4, ih + 4, { fill: '#ffffff', stroke: '#dfe4ea', r: 6 }); d.image(j.data, j.w, j.h, ix, y + 34, iw, ih); }
          else d.text(M + 16, y + 40, isImg ? 'Imagen no disponible en este dispositivo.' : 'Archivo PDF adjunto en el panel (' + Math.round((f.size || 0) / 1024) + ' KB).', 8.5, { c: '#b45309' });
          y += need + 12;
        }
      }
      d.rect(M, Math.min(y + 6, d.H - 90), W, 30, { fill: '#0a0a0b', r: 10 });
      d.text(M + 16, Math.min(y + 6, d.H - 90) + 19, 'Comprobante de uso interno generado por EUKO. Conserva este documento como respaldo de la operación.', 7.8, { c: '#aab3c0' });
      pdfFinish(d, LG);
      download(d.build(), 'EUKO-comprobante-' + (r.code || id) + '.pdf'); I.toast('Comprobante PDF generado');
    }
  /* ============================== Generador de código QR (modo byte, UTF-8) ============================== */
  var QR = (function () {
    var ECCW = { L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28] };
    var NBLK = { L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25], M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49] };
    var FMT = { L: 1, M: 0 };
    function rawModules(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }
    function dataCw(v, e) { return Math.floor(rawModules(v) / 8) - ECCW[e][v] * NBLK[e][v]; }
    function rsDiv(deg) { var r = [], i, j; for (i = 0; i < deg - 1; i++) r.push(0); r.push(1); var root = 1; for (i = 0; i < deg; i++) { for (j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
    function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; }
    function rsRem(data, div) { var r = div.map(function () { return 0; }); data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= mul(c, f); }); }); return r; }
    function utf8(s) { return Array.prototype.slice.call(new TextEncoder().encode(s)); }
    function bits(arr, val, len) { for (var i = len - 1; i >= 0; i--) arr.push((val >>> i) & 1); }
    function encode(text, ecl) {
      ecl = ecl || 'M'; var bytes = utf8(text), v, cap;
      for (v = 1; v <= 40; v++) { cap = dataCw(v, ecl) * 8; var need = 4 + (v < 10 ? 8 : 16) + bytes.length * 8; if (need <= cap) break; }
      if (v > 40) { if (ecl === 'M') return encode(text, 'L'); return null; }
      var b = []; bits(b, 4, 4); bits(b, bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (x) { bits(b, x, 8); });
      cap = dataCw(v, ecl) * 8; bits(b, 0, Math.min(4, cap - b.length)); while (b.length % 8) b.push(0);
      for (var pad = 0xEC; b.length < cap; pad ^= 0xEC ^ 0x11) bits(b, pad, 8);
      var data = []; for (var i = 0; i < b.length; i += 8) { var x = 0; for (var k = 0; k < 8; k++) x = (x << 1) | b[i + k]; data.push(x); }
      var nb = NBLK[ecl][v], ec = ECCW[ecl][v], raw = Math.floor(rawModules(v) / 8), ns = nb - raw % nb, sl = Math.floor(raw / nb), div = rsDiv(ec), blocks = [], off = 0;
      for (i = 0; i < nb; i++) { var dl = sl - ec + (i < ns ? 0 : 1), d = data.slice(off, off + dl); off += dl; var e = rsRem(d, div); if (i < ns) d.push(0); blocks.push({ d: d, e: e, dl: dl }); }
      var out = []; for (i = 0; i < sl - ec + 1; i++) blocks.forEach(function (bl, j) { if (i !== sl - ec || j >= ns) out.push(bl.d[i]); });
      for (i = 0; i < ec; i++) blocks.forEach(function (bl) { out.push(bl.e[i]); });
      return build(v, ecl, out);
    }
    function build(v, ecl, cw) {
      var n = v * 4 + 17, m = [], f = [], r, c;
      for (r = 0; r < n; r++) { m.push(new Array(n).fill(false)); f.push(new Array(n).fill(false)); }
      function set(x, y, d) { m[y][x] = d; f[y][x] = true; }
      for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
      var i; function finder(x, y) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < n && yy >= 0 && yy < n) set(xx, yy, d !== 2 && d !== 4); } }
      finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
      var al = []; if (v > 1) { var na = Math.floor(v / 7) + 2, st = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2; al = [6]; for (var p = n - 7; al.length < na; p -= st) al.splice(1, 0, p); }
      al.forEach(function (ay, a) { al.forEach(function (ax, b) { if ((a === 0 && b === 0) || (a === 0 && b === al.length - 1) || (a === al.length - 1 && b === 0)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
      function fmt(mask) { var d = (FMT[ecl] << 3) | mask, rem = d; for (var k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537); var bitsv = ((d << 10) | rem) ^ 0x5412; function g(k) { return ((bitsv >>> k) & 1) !== 0; }
        for (k = 0; k <= 5; k++) set(8, k, g(k)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (k = 9; k < 15; k++) set(14 - k, 8, g(k));
        for (k = 0; k < 8; k++) set(n - 1 - k, 8, g(k)); for (k = 8; k < 15; k++) set(8, n - 15 + k, g(k)); set(8, n - 8, true); }
      fmt(0);
      if (v >= 7) { var rem = v; for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25); var vb = (v << 12) | rem; for (i = 0; i < 18; i++) { var bt = ((vb >>> i) & 1) !== 0, a = n - 11 + i % 3, bb = Math.floor(i / 3); set(a, bb, bt); set(bb, a, bt); } }
      var bi = 0; for (var right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (var vert = 0; vert < n; vert++) for (var j = 0; j < 2; j++) { var x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - vert : vert; if (!f[y][x] && bi < cw.length * 8) { m[y][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; } } }
      var best = -1, bestP = 1e9, bm = null;
      for (var mask = 0; mask < 8; mask++) { var t = m.map(function (row) { return row.slice(); }); apply(t, f, mask, n); var ms = m; m = t; fmt(mask); var pen = penalty(m, n); if (pen < bestP) { bestP = pen; best = mask; bm = m.map(function (row) { return row.slice(); }); } m = ms; }
      return bm;
    }
    function apply(m, f, mask, n) { for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var inv; switch (mask) { case 0: inv = (x + y) % 2 === 0; break; case 1: inv = y % 2 === 0; break; case 2: inv = x % 3 === 0; break; case 3: inv = (x + y) % 3 === 0; break; case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break; case 5: inv = x * y % 2 + x * y % 3 === 0; break; case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break; default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0; } if (!f[y][x] && inv) m[y][x] = !m[y][x]; } }
    function penalty(m, n) {
      var res = 0, x, y, k;
      function runs(get) { var p = 0; for (var a = 0; a < n; a++) { var rl = 1, prev = get(a, 0); for (var b = 1; b < n; b++) { var cur = get(a, b); if (cur === prev) { rl++; if (rl === 5) p += 3; else if (rl > 5) p++; } else { rl = 1; prev = cur; } } } return p; }
      res += runs(function (a, b) { return m[a][b]; }) + runs(function (a, b) { return m[b][a]; });
      for (y = 0; y < n - 1; y++) for (x = 0; x < n - 1; x++) { var c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) res += 3; }
      var pat = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], pat2 = pat.slice().reverse();
      function fnd(get) { var p = 0; for (var a = 0; a < n; a++) for (var b = 0; b + 11 <= n; b++) { var o1 = true, o2 = true; for (k = 0; k < 11; k++) { var val = get(a, b + k) ? 1 : 0; if (val !== pat[k]) o1 = false; if (val !== pat2[k]) o2 = false; if (!o1 && !o2) break; } if (o1) p += 40; if (o2) p += 40; } return p; }
      res += fnd(function (a, b) { return m[a][b]; }) + fnd(function (a, b) { return m[b][a]; });
      var dark = 0; m.forEach(function (row) { row.forEach(function (d) { if (d) dark++; }); }); var tot = n * n; res += (Math.ceil(Math.abs(dark * 20 - tot * 10) / tot) - 1) * 10;
      return res;
    }
    return { encode: encode };
  })();

    async function payPdf(aid, cid, share) {
      var ca = window.EUKOX && EUKOX.cobro ? EUKOX.cobro.acc(aid) : null; if (!ca) { I.toast('Esa cuenta no está disponible'); return; }
      var c = cid ? S.clients.filter(function (x) { return x.id === cid; })[0] : null, LG = await logos(), d = new PDF(), M = 40, W = d.W - M * 2;
      pdfHeader(d, LG, 'Datos de pago', 'Negocio', (c && c.code) || ca.a.code || 'EUKO');
      var y = 146, col = '#12a566', hh = 112;
      d.shadowBox(M, y, W, hh, 18); d.clip(M, y, W, hh, 18); d.rect(M, y, 8, hh, { fill: col }); d.circle(M + W - 20, y + 10, 90, { fill: col, a: 0.07 }); d.unclip();
      if (c && c.fee) { d.text(M + 30, y + 30, 'CUOTA MENSUAL', 8.5, { b: 1, c: '#6b7585' }); d.text(M + 30, y + 74, copRaw(c.fee), 34, { b: 1, c: col }); d.text(M + 30, y + 96, d.fit(c.name + (c.plan ? '  ·  Plan ' + c.plan : ''), 11, W - 60), 11, { c: '#4b5563' }); }
      else { d.text(M + 30, y + 30, 'CUENTA PARA TRANSFERIR', 8.5, { b: 1, c: '#6b7585' }); d.text(M + 30, y + 70, d.fit(ca.name, 26, W - 60, true), 26, { b: 1, c: '#0f172a' }); d.text(M + 30, y + 94, ca.a.tipo || 'Cuenta de cobro', 11, { c: '#4b5563' }); }
      y += hh + 16;
      var n = Math.max(1, ca.rows.length), rh = Math.max(24, Math.min(34, (262 - 46) / n)), bh = 46 + n * rh;
      d.shadowBox(M, y, W, bh, 16); d.rect(M + 16, y + 16, 3.5, 12, { fill: col, r: 1.7 }); d.text(M + 26, y + 26, 'Transfiere a esta cuenta', 11.5, { b: 1, c: '#0f172a' });
      ca.rows.forEach(function (row, i) { var yy = y + 40 + i * rh; if (i % 2 === 0) d.rect(M + 8, yy, W - 16, rh, { fill: '#f5f7fa', r: 8 }); d.text(M + 22, yy + rh / 2 + 3.5, row[0], 9.5, { c: '#6b7585' }); d.text(M + W - 22, yy + rh / 2 + 3.5, d.fit(String(row[1]), 11, W - 190, true), 11, { b: 1, c: '#0f172a', align: 'right' }); });
      y += bh + 14;
      /* código QR con los datos (se escanea y queda el texto listo para copiar) */
      var qm = QR.encode(ca.text, 'M'), qh = 138;
      d.shadowBox(M, y, W, qh, 16);
      if (qm) {
        var qn = qm.length, qs = 112 / (qn + 6), qx = M + 18, qy = y + (qh - 112) / 2;
        d.rect(qx - 4, qy - 4, 120, 120, { fill: '#ffffff', r: 10 }); d.rect(qx - 4, qy - 4, 120, 120, { stroke: '#e3e8ef', lw: 0.8, r: 10 });
        qm.forEach(function (row, ry) { var rx = 0; while (rx < qn) { if (!row[rx]) { rx++; continue; } var st = rx; while (rx < qn && row[rx]) rx++; d.rect(qx + (3 + st) * qs - 0.15, qy + (3 + ry) * qs - 0.15, (rx - st) * qs + 0.3, qs + 0.3, { fill: '#0a0a0b' }); } });
      }
      var tx2 = M + 18 + 128;
      d.rect(tx2, y + 30, 3.5, 12, { fill: col, r: 1.7 });
      d.text(tx2 + 10, y + 40, 'Escanea para copiar los datos', 12, { b: 1, c: '#0f172a' });
      d.text(tx2, y + 62, 'Apunta la cámara de tu celular al código y verás los datos', 9, { c: '#6b7585' });
      d.text(tx2, y + 75, 'de la cuenta listos para copiar o compartir.', 9, { c: '#6b7585' });
      d.rect(tx2, y + 90, 156, 24, { fill: '#eaf8f1', r: 12 }); d.text(tx2 + 78, y + 105.5, 'Pago seguro · verifica el titular', 8.2, { b: 1, c: '#0b7a4b', align: 'center' });
      y += qh + 14;
      d.rect(M, y, W, 44, { fill: '#0a0a0b', r: 10 });
      d.text(M + 16, y + 19, 'Cuando hagas el pago, envíanos el comprobante para registrarlo.', 8.8, { c: '#e5e9ef' });
      d.text(M + 16, y + 33, 'Verifica el titular y el número antes de confirmar la transferencia.', 8, { c: '#aab3c0' });
      pdfFinish(d, LG);
      var fname = 'EUKO-datos-de-pago-' + String((c ? c.name : ca.name) || 'cuenta').replace(/[^\w\-]+/g, '_').slice(0, 30) + '.pdf', bytes = d.build();
      if (share && window.File && navigator.canShare && navigator.share) {
        try {
          var file = new File([bytes], fname, { type: 'application/pdf' });
          if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Datos de pago · EUKO', text: 'Datos para realizar tu pago' }); I.toast('PDF compartido'); return; }
        } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      download(bytes, fname); I.toast(share ? 'PDF listo para compartir' : 'PDF de pago generado');
    }
    ACT.cobPdf = function (el) { payPdf(el.dataset.a, el.dataset.c, true).catch(function (e) { console.error(e); I.toast('No se pudo generar el PDF'); }); };
    ACT.expRow = function (el) { exportTx(el.dataset.k, el.dataset.id).catch(function (e) { console.error(e); I.toast('No se pudo generar el comprobante'); }); };
  });
})();
