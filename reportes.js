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
  function enc(s) { var a = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; }
  PDF.prototype.build = function () {
    var chunks = [], offs = [], len = 0, self = this;
    function put(x) { var b = typeof x === 'string' ? enc(x) : x; chunks.push(b); len += b.length; }
    function obj(n, body) { offs[n] = len; put(n + ' 0 obj\n'); put(body); put('\nendobj\n'); }
    function stream(n, dict, data) { offs[n] = len; put(n + ' 0 obj\n<< ' + dict + ' /Length ' + (typeof data === 'string' ? data.length : data.length) + ' >>\nstream\n'); put(data); put('\nendstream\nendobj\n'); }
    var np = this.pages.length, base = 5, imgBase = base + np * 2, gsKeys = Object.keys(this.gs), gsBase = imgBase + this.imgs.length, total = gsBase + gsKeys.length;
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    var kids = [], i; for (i = 0; i < np; i++) kids.push((base + i * 2 + 1) + ' 0 R');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + np + ' >>');
    obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    var gsRes = gsKeys.map(function (k, j) { return '/' + k + ' ' + (gsBase + j) + ' 0 R'; }).join(' ');
    this.pages.forEach(function (p, pi) {
      var cn = base + pi * 2, pn = cn + 1, xo = Object.keys(p.imgs).map(function (k) { return '/' + k + ' ' + (imgBase + p.imgs[k] - 1) + ' 0 R'; }).join(' ');
      stream(cn, '', p.ops.join('\n'));
      obj(pn, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f2(self.W) + ' ' + f2(self.H) + '] /Contents ' + cn + ' 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>' + (xo ? ' /XObject << ' + xo + ' >>' : '') + (gsRes ? ' /ExtGState << ' + gsRes + ' >>' : '') + ' >> >>');
    });
    this.imgs.forEach(function (im, j) { stream(imgBase + j, '/Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', im.data); });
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
    var rp = { period: 6 };
    var WD = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    var SC = { negocio: { t: 'Reporte del negocio', k: 'negocio' }, personal: { t: 'Reporte personal', k: 'personal' }, global: { t: 'Reporte global', k: 'global' } };

    function F() { return S.fin || { acc: [], ptx: [], xf: [], cats: [] }; }
    function catOf(id) { return F().cats.filter(function (c) { return c.id === id; })[0] || null; }
    function accOf(id) { return F().acc.filter(function (c) { return c.id === id; })[0] || null; }
    function pad(n) { return ('0' + n).slice(-2); }
    function mkOf(d) { return String(d).slice(0, 7); }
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
    function sumGroup(list, f) { var m = {}; list.forEach(function (x) { var k = f(x); if (!k) return; m[k] = (m[k] || 0) + x.a; }); return Object.keys(m).map(function (k) { return { k: k, v: m[k] }; }).sort(function (a, b) { return b.v - a.v; }); }
    function top(list, n) { if (list.length <= n) return list; var h = list.slice(0, n - 1), r = 0; list.slice(n - 1).forEach(function (x) { r += x.v; }); h.push({ k: 'Otros', v: r }); return h; }

    function build(scope, n) {
      var keys = keysBack(n), pkeys = keysBack(n, n), ev = events(scope), cum = 0;
      var inK = {}; keys.forEach(function (k) { inK[k] = 1; }); var inP = {}; pkeys.forEach(function (k) { inP[k] = 1; });
      var cur = ev.filter(function (x) { return inK[mkOf(x.d)]; }), prev = ev.filter(function (x) { return inP[mkOf(x.d)]; });
      function tot(l) { var i = 0, e = 0; l.forEach(function (x) { if (x.t === 'ingreso') i += x.a; else e += x.a; }); return { inc: i, exp: e, ut: i - e, roi: e ? (i - e) / e * 100 : null, yld: i ? (i - e) / i * 100 : null }; }
      var months = keys.map(function (k) { var t = tot(cur.filter(function (x) { return mkOf(x.d) === k; })); t.key = k; cum += t.ut; t.cum = cum; return t; });
      var T = tot(cur), P = tot(prev);
      var exps = cur.filter(function (x) { return x.t === 'egreso'; }), incs = cur.filter(function (x) { return x.t === 'ingreso'; });
      var wd = [0, 1, 2, 3, 4, 5, 6].map(function (i) { var l = cur.filter(function (x) { return wdOf(x.d) === i; }); var t = tot(l); return { k: WD[i], inc: t.inc, exp: t.exp }; });
      var R = { scope: scope, n: n, keys: keys, months: months, T: T, P: P, cats: top(sumGroup(exps, function (x) { return x.cat; }), 6), icats: top(sumGroup(incs, function (x) { return x.cat; }), 6), wd: wd, count: cur.length };
      if (scope !== 'personal') {
        var biz = cur.filter(function (x) { return x.s === 'n'; }), em = {};
        biz.forEach(function (x) { if (!x.ent) return; var o = em[x.ent] || (em[x.ent] = { k: x.ent, inc: 0, exp: 0 }); if (x.t === 'ingreso') o.inc += x.a; else o.exp += x.a; });
        R.ents = Object.keys(em).map(function (k) { var o = em[k]; o.ut = o.inc - o.exp; o.roi = o.exp ? o.ut / o.exp * 100 : null; return o; }).sort(function (a, b) { return (b.inc + b.exp) - (a.inc + a.exp); }).slice(0, 8);
        var cl = sumGroup(biz.filter(function (x) { return x.t === 'ingreso' && x.cli; }), function (x) { return x.cli; });
        R.clients = cl.slice(0, 5).map(function (c) { return { k: I.cname(c.k) || 'Cliente eliminado', v: c.v, id: c.k }; });
        R.cartera = S.transactions.filter(function (x) { return x.type === 'ingreso' && x.status === 'Pendiente'; }).reduce(function (s, x) { return s + x.amount; }, 0);
      }
      if (scope === 'global') {
        R.split = keys.map(function (k) { var b = 0, p = 0; cur.forEach(function (x) { if (mkOf(x.d) !== k) return; var v = (x.t === 'ingreso' ? 1 : -1) * x.a; if (x.s === 'n') b += v; else p += v; }); return { key: k, neg: b, per: p }; });
      }
      return R;
    }

    /* ---- gráficas en pantalla (SVG con el mismo sistema de tooltips que el resto del panel) ---- */
    var uid = 0;
    function niceMax(v) { if (v <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
    function tip(t, hint) { return ' data-tip="' + esc(t) + '"' + (hint ? ' data-hint="' + esc(hint) + '" data-arm="1"' : ''); }
    function drill(scope, key) {
      if (scope === 'negocio') return I.drillA('movimientos', { txMonth: key, txType: 'todos' });
      return ' data-act="fxDrill" data-v="' + (scope === 'global' ? 'g-mov' : 'p-mov') + '" data-m="' + key + '"';
    }
    function yAxis(W, H, pl, pr, pt, pb, mx, neg, fmt) {
      var s = '', i; fmt = fmt || kfmt;
      for (i = 0; i <= 4; i++) { var v = neg + (mx - neg) / 4 * i, yy = pt + (H - pt - pb) * (1 - (v - neg) / (mx - neg)); s += '<line class="gridl" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '"/><text class="mv" x="' + (pl - 8) + '" y="' + (yy + 3) + '" text-anchor="end">' + fmt(v) + '</text>'; }
      return s;
    }
    function barsChart(R, series, label) {
      var W = 720, H = 250, pl = 46, pr = 10, pt = 12, pb = 26, id = 'rb' + (++uid), ms = R.months, n = ms.length;
      var all = []; ms.forEach(function (m) { series.forEach(function (s) { all.push(m[s.k]); }); });
      var mx = niceMax(Math.max(1, Math.max.apply(null, all))), gw = (W - pl - pr) / n, bw = Math.min(22, gw * (series.length > 1 ? .3 : .5));
      var Y = function (v) { return pt + (H - pt - pb) * (1 - v / mx); };
      var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + '"><defs>' + series.map(function (q, j) { return '<linearGradient id="' + id + j + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + q.c + '"/><stop offset="1" stop-color="' + q.c + '" stop-opacity=".55"/></linearGradient>'; }).join('') + '</defs>' + yAxis(W, H, pl, pr, pt, pb, mx, 0);
      ms.forEach(function (m, i) {
        var cx = pl + gw * i + gw / 2, tx = (m.lbl || I.mlong(m.key)) + '\n' + series.map(function (q) { return q.l + ' ' + copRaw(m[q.k]); }).join('\n');
        s += '<g class="bar-g" tabindex="0" role="button" aria-label="' + esc(m.lbl || I.mlong(m.key)) + '"' + (m.lbl ? '' : drill(R.scope, m.key)) + tip(tx, m.lbl ? '' : 'Toca otra vez para ver los movimientos') + '><rect class="hit" x="' + (cx - gw / 2) + '" y="' + pt + '" width="' + gw + '" height="' + (H - pt - pb) + '" fill="transparent"/>';
        series.forEach(function (q, j) { var h = Math.max((H - pt - pb) * m[q.k] / mx, 1), x = cx - (series.length * bw + (series.length - 1) * 3) / 2 + j * (bw + 3); s += '<rect class="b" x="' + x + '" y="' + (H - pb - h) + '" width="' + bw + '" height="' + h + '" rx="5" fill="url(#' + id + j + ')"/>'; });
        s += '<text x="' + cx + '" y="' + (H - 7) + '" text-anchor="middle">' + (m.lbl || I.mlabel(m.key)) + '</text></g>';
      });
      return s + '</svg>';
    }
    function smooth(p) { var d = 'M' + p[0][0] + ' ' + p[0][1], i; for (i = 0; i < p.length - 1; i++) { var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; d += ' C' + (b[0] + (c[0] - a[0]) / 6) + ' ' + (b[1] + (c[1] - a[1]) / 6) + ',' + (c[0] - (e[0] - b[0]) / 6) + ' ' + (c[1] - (e[1] - b[1]) / 6) + ',' + c[0] + ' ' + c[1]; } return d; }
    function linesChart(R, series, label, o) {
      o = o || {}; var W = 720, H = 250, pl = 50, pr = 14, pt = 14, pb = 26, id = 'rl' + (++uid), ms = R.months, n = ms.length, fmt = o.fmt || kfmt;
      var vals = []; ms.forEach(function (m) { series.forEach(function (s) { vals.push(pctN(m[s.k])); }); });
      var lo = Math.min(0, Math.min.apply(null, vals)), hi = Math.max.apply(null, vals), mx = hi <= 0 ? 1 : niceMax(hi), mn = lo < 0 ? -niceMax(-lo) : 0;
      var step = n > 1 ? (W - pl - pr) / (n - 1) : 0, X = function (i) { return n > 1 ? pl + step * i : (W + pl - pr) / 2; }, Y = function (v) { return pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn)); };
      var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + '"><defs>' + series.map(function (q, j) { return '<linearGradient id="' + id + j + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + q.c + '" stop-opacity=".3"/><stop offset="1" stop-color="' + q.c + '" stop-opacity="0"/></linearGradient>'; }).join('') + '</defs>' + yAxis(W, H, pl, pr, pt, pb, mx, mn, fmt);
      if (mn < 0) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--fg3)" stroke-width="1" stroke-dasharray="4 4" opacity=".6"/>';
      series.forEach(function (q, j) {
        var pts = ms.map(function (m, i) { return [X(i), Y(pctN(m[q.k]))]; });
        if (n > 1) { if (q.area) s += '<path d="' + smooth(pts) + ' L' + X(n - 1) + ' ' + Y(Math.max(0, mn)) + ' L' + X(0) + ' ' + Y(Math.max(0, mn)) + 'Z" fill="url(#' + id + j + ')"/>'; s += '<path d="' + smooth(pts) + '" fill="none" stroke="' + q.c + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'; }
      });
      var every = n > 8 ? 2 : 1, hw = Math.max(step, 30);
      ms.forEach(function (m, i) {
        var tx = I.mlong(m.key) + '\n' + series.map(function (q) { return q.l + ' ' + (o.pct ? pct(m[q.k]) : copRaw(m[q.k])); }).join('\n');
        if (i % every === 0 || i === n - 1) s += '<text x="' + X(i) + '" y="' + (H - 7) + '" text-anchor="middle">' + I.mlabel(m.key) + '</text>';
        s += '<g class="bar-g" tabindex="0" role="button" aria-label="' + esc(I.mlong(m.key)) + '"' + drill(R.scope, m.key) + tip(tx, 'Toca otra vez para ver los movimientos') + '><rect class="hit" x="' + (X(i) - hw / 2) + '" y="' + pt + '" width="' + hw + '" height="' + (H - pt - pb) + '" fill="transparent"/><line class="gl" x1="' + X(i) + '" x2="' + X(i) + '" y1="' + pt + '" y2="' + (H - pb) + '"/>'
          + series.map(function (q) { return '<circle class="gd" cx="' + X(i) + '" cy="' + Y(pctN(m[q.k])) + '" r="5" fill="' + q.c + '" stroke="var(--bg)" stroke-width="2"/>'; }).join('') + '</g>';
      });
      return s + '</svg>';
    }
    function donutX(items, total, scope, label) {
      var R0 = 52, C = 2 * Math.PI * R0, off = 0, s = '<div class="dwrap"><svg viewBox="0 0 140 140" width="160" height="160" role="img" aria-label="' + esc(label) + '"><circle cx="70" cy="70" r="' + R0 + '" fill="none" stroke="var(--field)" stroke-width="15"/>';
      items.forEach(function (it, i) {
        var len = Math.max(total ? it.v / total * C - 3 : 0, 0), p = total ? Math.round(it.v / total * 100) : 0;
        s += '<circle class="seg seg-c" style="--i:' + i + '" cx="70" cy="70" r="' + R0 + '" fill="none" stroke="' + CSSC[i % 6] + '" stroke-width="15" stroke-linecap="butt" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 70 70)" tabindex="0" role="button" aria-label="' + esc(it.k) + '"' + tip(it.k + '\n' + copRaw(it.v) + ' · ' + p + '%') + '/>';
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
      var good = inv ? d < 0 : d > 0; return '<span class="delta ' + (good ? 'up' : 'down') + '">' + ico(d > 0 ? 'up' : 'down') + Math.abs(d) + '%</span>';
    }
    function kpiBox(l, v, sub, ic, cls) { return '<div class="rp-k card sg"><div class="l"><span>' + l + '</span><span style="color:var(--fg3)">' + ico(ic) + '</span></div><div class="v num ' + (cls || '') + '">' + v + '</div><div class="s">' + (sub || '&nbsp;') + '</div></div>'; }

    function labels(scope) {
      return scope === 'personal'
        ? { inc: 'Ingresos', exp: 'Gastos', ut: 'Ahorro', roi: 'ROI', yld: 'Tasa de ahorro', roiN: 'Ahorro ÷ gastos: cuánto ahorras por cada peso que gastas.', yldN: 'Ahorro ÷ ingresos: qué parte de lo que entra te queda.' }
        : { inc: 'Ingresos', exp: 'Egresos', ut: 'Utilidad', roi: 'ROI', yld: 'Yield', roiN: 'Utilidad ÷ egresos: lo que ganas por cada peso invertido o gastado.', yldN: 'Utilidad ÷ ingresos: margen que te deja el volumen total que mueves.' };
    }
    function periodChips() { return '<div class="chips">' + [3, 6, 12].map(function (p) { return '<button class="chip' + (rp.period === p ? ' on' : '') + '" data-act="rpPeriod" data-v="' + p + '">' + p + ' meses</button>'; }).join('') + '</div>'; }

    function reportView(scope) {
      var R = build(scope, rp.period), L = labels(scope), T = R.T, P = R.P, st = SC[scope];
      var acts = periodChips() + '<button class="btn pri" data-act="rpPdf" data-s="' + scope + '">' + ico('download') + 'Exportar PDF</button>' + (scope === 'negocio' ? '<button class="btn ghost" data-act="export" data-k="report">' + ico('download') + 'CSV</button>' : '');
      var sub = scope === 'negocio' ? 'Estado de resultados, ROI y yield de los últimos ' + rp.period + ' meses' : scope === 'personal' ? 'Tus ingresos, gastos y ahorro de los últimos ' + rp.period + ' meses' : 'Negocio y finanzas personales juntos (el sueldo no se cuenta dos veces)';
      var h = I.head(st.t, sub, acts);
      if (!R.count) return h + '<article class="card sg rev" style="--d:1"><div class="empty"><b>Aún no hay datos para el reporte</b>Registra movimientos completados y aquí verás gráficas, ROI y yield.</div></article>';
      var utCls = T.ut >= 0 ? 'good' : 'bad';
      var k = '<div class="rp-kpis">'
        + kpiBox(L.inc, copRaw(T.inc), delta(T.inc, P.inc) + ' vs periodo anterior', 'in')
        + kpiBox(L.exp, copRaw(T.exp), delta(T.exp, P.exp, true) + ' vs periodo anterior', 'out')
        + kpiBox(L.ut, copRaw(T.ut), delta(T.ut, P.ut) + ' vs periodo anterior', 'trend', utCls)
        + kpiBox(L.roi + ' · ' + L.yld, pct(T.roi) + ' · ' + pct(T.yld), 'Retorno y margen del periodo', 'target', utCls) + '</div>';
      var c = '<div class="rp-grid">';
      c += '<article class="rp-c card sg w rev" style="--d:2"><h2>' + L.inc + ' vs ' + L.exp.toLowerCase() + '</h2><p class="sub">Toca o pasa el cursor por un mes · toca otra vez para ver sus movimientos</p>' + barsChart(R, [{ k: 'inc', c: PAL[0], l: L.inc }, { k: 'exp', c: PAL[4], l: L.exp }], L.inc + ' y ' + L.exp.toLowerCase() + ' por mes') + legend([{ c: PAL[0], l: L.inc }, { c: PAL[4], l: L.exp }]) + '</article>';
      c += '<article class="rp-c card sg t rev" style="--d:3"><h2>' + L.exp + ' por categoría</h2><div class="donutwrap">' + (R.cats.length ? donutX(R.cats, R.cats.reduce(function (s, x) { return s + x.v; }, 0), scope, 'Distribución de ' + L.exp.toLowerCase()) + '<div class="lg">' + R.cats.map(function (x, i) { var tt = R.cats.reduce(function (s, y) { return s + y.v; }, 0); return '<div class="fx-lg"><i style="background:' + CSSC[i % 6] + '"></i><span>' + esc(x.k) + '</span><b class="num">' + Math.round(x.v / tt * 100) + '%</b></div>'; }).join('') + '</div>' : '<div class="empty"><b>Sin ' + L.exp.toLowerCase() + '</b></div>') + '</div></article>';
      c += '<article class="rp-c card sg h rev" style="--d:4"><h2>' + L.ut + ' acumulada</h2><p class="sub">Cómo va creciendo (o bajando) tu resultado mes a mes</p>' + linesChart(R, [{ k: 'cum', c: PAL[1], l: 'Acumulada', area: true }, { k: 'ut', c: PAL[0], l: L.ut + ' del mes' }], L.ut + ' acumulada') + legend([{ c: PAL[1], l: 'Acumulada' }, { c: PAL[0], l: L.ut + ' del mes' }]) + '</article>';
      c += '<article class="rp-c card sg h rev" style="--d:5"><h2>' + L.roi + ' y ' + L.yld + ' por mes</h2><p class="sub">' + (scope === 'personal' ? 'Tu eficiencia al ahorrar' : 'Rentabilidad mensual') + ' en %</p>' + linesChart(R, [{ k: 'roi', c: PAL[2], l: L.roi }, { k: 'yld', c: PAL[3], l: L.yld }], L.roi + ' y ' + L.yld, { pct: true, fmt: function (v) { return Math.round(v) + '%'; } }) + legend([{ c: PAL[2], l: L.roi }, { c: PAL[3], l: L.yld }]) + '<p class="rp-note"><b>' + L.roi + ':</b> ' + L.roiN + '<br><b>' + L.yld + ':</b> ' + L.yldN + '</p></article>';
      if (scope === 'global') c += '<article class="rp-c card sg h rev" style="--d:6"><h2>Negocio vs personal</h2><p class="sub">Resultado mensual de cada lado</p>' + barsChart({ scope: scope, months: R.split.map(function (m) { return { key: m.key, neg: Math.max(m.neg, 0), per: Math.max(m.per, 0), nr: m.neg, pr: m.per }; }) }, [{ k: 'neg', c: PAL[1], l: 'Negocio' }, { k: 'per', c: PAL[3], l: 'Personal' }], 'Resultado de negocio y personal') + legend([{ c: PAL[1], l: 'Negocio' }, { c: PAL[3], l: 'Personal' }]) + '<p class="rp-note">Solo se dibujan los meses con resultado positivo; los negativos aparecen en la tabla.</p></article>';
      if (scope !== 'personal' && R.ents && R.ents.length) c += '<article class="rp-c card sg h rev" style="--d:6"><h2>ROI por cuenta o casa</h2><p class="sub">Utilidad ÷ egresos de cada entidad con la que operas</p>' + hbars(R.ents.filter(function (e) { return e.roi != null; }).map(function (e) { return { k: e.k, v: e.roi, tip: 'Ingresos ' + copRaw(e.inc) + '\nEgresos ' + copRaw(e.exp) + '\nUtilidad ' + copRaw(e.ut) }; }), pct) + '<p class="rp-note">Solo entidades con egresos registrados.</p></article>';
      if (R.icats.length) c += '<article class="rp-c card sg h rev" style="--d:7"><h2>' + L.inc + ' por categoría</h2><p class="sub">De dónde viene el dinero</p>' + hbars(R.icats, null, 1) + '</article>';
      if (scope === 'negocio' && R.clients && R.clients.length) c += '<article class="rp-c card sg h rev" style="--d:8"><h2>Clientes que más aportan</h2><p class="sub">Toca un cliente para abrir su ficha</p><div class="rp-bars">' + R.clients.map(function (x, i) { var mx = R.clients[0].v || 1; return '<button class="rp-bar" data-act="openClient" data-id="' + esc(x.id) + '"><span>' + esc(x.k) + '</span><div class="t"><i style="--w:' + Math.max(2, Math.round(x.v / mx * 100)) + '%;--c:' + CSSC[(i + 1) % 6] + '"></i></div><b class="num">' + copRaw(x.v) + '</b></button>'; }).join('') + '</div></article>';
      c += '<article class="rp-c card sg h rev" style="--d:8"><h2>Por día de la semana</h2><p class="sub">En qué días se mueve más dinero</p>' + barsChart({ scope: scope, months: R.wd.map(function (w, i) { return { key: R.keys[0], inc: w.inc, exp: w.exp, lbl: w.k }; }) }, [{ k: 'inc', c: PAL[0], l: L.inc }, { k: 'exp', c: PAL[4], l: L.exp }], 'Movimiento por día de la semana')+ '</article>';
      c += '<article class="rp-c card sg rev" style="--d:9"><h2>Resultado mensual</h2><p class="sub">Toca un mes para ver sus movimientos</p><div class="rp-tab"><table><thead><tr><th>Mes</th><th>' + L.inc + '</th><th>' + L.exp + '</th><th>' + L.ut + '</th><th>' + L.roi + '</th><th>' + L.yld + '</th></tr></thead><tbody>'
        + R.months.slice().reverse().map(function (m) { return '<tr' + drill(scope, m.key) + ' style="cursor:pointer"><td>' + I.mlong(m.key) + '</td><td>' + copRaw(m.inc) + '</td><td>' + copRaw(m.exp) + '</td><td class="' + (m.ut >= 0 ? 'good' : 'bad') + '">' + copRaw(m.ut) + '</td><td>' + pct(m.roi) + '</td><td>' + pct(m.yld) + '</td></tr>'; }).join('')
        + '<tr><td><b>Total</b></td><td><b>' + copRaw(T.inc) + '</b></td><td><b>' + copRaw(T.exp) + '</b></td><td class="' + utCls + '"><b>' + copRaw(T.ut) + '</b></td><td><b>' + pct(T.roi) + '</b></td><td><b>' + pct(T.yld) + '</b></td></tr></tbody></table></div>'
        + (scope !== 'personal' && R.cartera ? '<p class="rp-note">Por cobrar pendiente (no incluido arriba): <b>' + copRaw(R.cartera) + '</b></p>' : '') + '</article>';
      return h + k + c + '</div>';
    }
    I.V.reportes = function () { return reportView('negocio'); };
    I.V['p-reporte'] = function () { return reportView('personal'); };
    I.V['g-reporte'] = function () { return reportView('global'); };

    ACT.rpPeriod = function (el) { rp.period = +el.dataset.v || 6; I.render(false); };

    /* ---- PDF del reporte ---- */
    function pdfHeader(d, title, sub) {
      d.rect(0, 0, d.W, 86, { fill: '#0f1115' });
      d.rect(36, 26, 38, 34, { fill: '#19c39a', r: 9 }); d.text(55, 49, 'E', 20, { b: 1, c: '#0f1115', align: 'center' });
      d.text(86, 42, 'EUKO', 17, { b: 1, c: '#ffffff' }); d.text(86, 58, 'Panel financiero', 9.5, { c: '#9aa4b2' });
      d.text(d.W - 36, 42, title, 15, { b: 1, c: '#ffffff', align: 'right' }); d.text(d.W - 36, 58, sub, 9.5, { c: '#9aa4b2', align: 'right' });
    }
    function pdfFooter(d, n) { d.line(36, d.H - 36, d.W - 36, d.H - 36, { c: '#e3e7ec' }); d.text(36, d.H - 22, 'Generado por EUKO · ' + new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }), 8.5, { c: '#8a94a3' }); d.text(d.W - 36, d.H - 22, 'Página ' + n, 8.5, { c: '#8a94a3', align: 'right' }); }
    function pdfBox(d, x, y, w, h, title, sub) { d.rect(x, y, w, h, { fill: '#ffffff', stroke: '#e3e7ec', r: 10 }); d.text(x + 14, y + 22, title, 11.5, { b: 1, c: '#111827' }); if (sub) d.text(x + 14, y + 35, sub, 8.5, { c: '#6b7585' }); }
    function pdfBars(d, x, y, w, h, ms, series) {
      var pl = 40, pb = 18, mx = 1, i, j; ms.forEach(function (m) { series.forEach(function (s) { mx = Math.max(mx, m[s.k]); }); }); mx = niceMax(mx);
      var ch = h - pb - 4, gw = (w - pl) / ms.length, bw = Math.min(14, gw * (series.length > 1 ? .3 : .5));
      for (i = 0; i <= 4; i++) { var yy = y + 4 + ch * (1 - i / 4); d.line(x + pl, yy, x + w, yy, { c: '#eceff3', w: .5 }); d.text(x + pl - 5, yy + 3, kfmt(mx / 4 * i), 7, { c: '#8a94a3', align: 'right' }); }
      ms.forEach(function (m, i) { var cx = x + pl + gw * i + gw / 2; series.forEach(function (s, j) { var bh = Math.max(ch * m[s.k] / mx, 0.5), bx = cx - (series.length * bw + (series.length - 1) * 2) / 2 + j * (bw + 2); d.rect(bx, y + 4 + ch - bh, bw, bh, { fill: s.c, r: 2 }); }); d.text(cx, y + h - 5, m.lbl || I.mlabel(m.key), 7.5, { c: '#6b7585', align: 'center' }); });
      var lx = x + pl; series.forEach(function (s) { d.rect(lx, y + h + 6, 7, 7, { fill: s.c, r: 2 }); d.text(lx + 11, y + h + 12.5, s.l, 8, { c: '#374151' }); lx += 18 + d.width(s.l, 8); });
    }
    function pdfLines(d, x, y, w, h, ms, series, isPct) {
      var pl = 40, pb = 18, ch = h - pb - 4, vals = []; ms.forEach(function (m) { series.forEach(function (s) { vals.push(pctN(m[s.k])); }); });
      var lo = Math.min(0, Math.min.apply(null, vals)), hi = Math.max.apply(null, vals), mx = hi <= 0 ? 1 : niceMax(hi), mn = lo < 0 ? -niceMax(-lo) : 0, n = ms.length, i;
      var X = function (i) { return n > 1 ? x + pl + (w - pl - 8) * i / (n - 1) : x + pl + (w - pl) / 2; }, Y = function (v) { return y + 4 + ch * (1 - (v - mn) / (mx - mn)); };
      for (i = 0; i <= 4; i++) { var v = mn + (mx - mn) / 4 * i, yy = Y(v); d.line(x + pl, yy, x + w, yy, { c: '#eceff3', w: .5 }); d.text(x + pl - 5, yy + 3, isPct ? Math.round(v) + '%' : kfmt(v), 7, { c: '#8a94a3', align: 'right' }); }
      if (mn < 0) d.line(x + pl, Y(0), x + w, Y(0), { c: '#9aa4b2', w: .6, dash: '3 3' });
      series.forEach(function (s) { var pts = ms.map(function (m, k) { return [X(k), Y(pctN(m[s.k]))]; }); if (s.area && n > 1) d.poly(pts.concat([[X(n - 1), Y(Math.max(0, mn))], [X(0), Y(Math.max(0, mn))]]), { fill: s.c, a: .12, close: true }); d.poly(pts, { stroke: s.c, w: 1.8 }); pts.forEach(function (p) { d.circle(p[0], p[1], 2.2, { fill: s.c }); }); });
      ms.forEach(function (m, k) { if (n <= 8 || k % 2 === 0 || k === n - 1) d.text(X(k), y + h - 5, I.mlabel(m.key), 7.5, { c: '#6b7585', align: 'center' }); });
      var lx = x + pl; series.forEach(function (s) { d.rect(lx, y + h + 6, 7, 7, { fill: s.c, r: 2 }); d.text(lx + 11, y + h + 12.5, s.l, 8, { c: '#374151' }); lx += 18 + d.width(s.l, 8); });
    }
    function pdfDonut(d, x, y, w, items) {
      var total = items.reduce(function (s, v) { return s + v.v; }, 0), cx = x + 62, cy = y + 66, a = 0;
      if (!total) { d.text(x + 14, y + 20, 'Sin datos', 9, { c: '#6b7585' }); return; }
      items.forEach(function (it, i) { var a1 = a + it.v / total * Math.PI * 2; d.arc(cx, cy, 30, 56, a, Math.max(a1 - 0.025, a + 0.01), PAL[i % 6]); a = a1; });
      d.text(cx, cy + 3, kfmt(total), 10, { b: 1, c: '#111827', align: 'center' });
      items.forEach(function (it, i) { var ly = y + 16 + i * 19; d.rect(x + 140, ly - 7, 8, 8, { fill: PAL[i % 6], r: 2 }); d.text(x + 154, ly, d.fit(it.k, 8.5, w - 190), 8.5, { c: '#374151' }); d.text(x + w - 12, ly, Math.round(it.v / total * 100) + '%', 8.5, { b: 1, c: '#111827', align: 'right' }); });
    }
    function pdfHBars(d, x, y, w, items, fmtv) {
      var mx = Math.max.apply(null, [1].concat(items.map(function (i) { return Math.abs(i.v); })));
      items.forEach(function (it, i) { var ly = y + i * 22, bw = w - 190; d.text(x, ly + 8, d.fit(it.k, 8.5, 90), 8.5, { c: '#374151' }); d.rect(x + 96, ly, bw, 9, { fill: '#eef1f5', r: 4.5 }); d.rect(x + 96, ly, Math.max(3, bw * Math.abs(it.v) / mx), 9, { fill: it.v < 0 ? '#ef4444' : PAL[i % 6], r: 4.5 }); d.text(x + w, ly + 8, fmtv ? fmtv(it.v) : copRaw(it.v), 8.5, { b: 1, c: '#111827', align: 'right' }); });
    }
    function exportReport(scope) {
      var R = build(scope, rp.period), L = labels(scope), T = R.T, P = R.P, d = new PDF(), st = SC[scope], M = 36, W = d.W - M * 2;
      if (!R.count) { I.toast('No hay datos para exportar'); return; }
      var range = I.mlong(R.keys[0]) + ' - ' + I.mlong(R.keys[R.keys.length - 1]);
      pdfHeader(d, st.t, range);
      var y = 108, kw = (W - 30) / 4, kp = [[L.inc, copRaw(T.inc), PAL[0]], [L.exp, copRaw(T.exp), PAL[4]], [L.ut, copRaw(T.ut), T.ut >= 0 ? '#16a34a' : '#dc2626'], [L.roi + ' / ' + L.yld, pct(T.roi) + ' / ' + pct(T.yld), PAL[2]]];
      kp.forEach(function (k, i) { var x = M + i * (kw + 10); d.rect(x, y, kw, 58, { fill: '#f6f8fa', r: 10 }); d.rect(x, y + 12, 3, 34, { fill: k[2], r: 1.5 }); d.text(x + 14, y + 22, k[0], 8.5, { c: '#6b7585' }); d.text(x + 14, y + 44, d.fit(k[1], 13, kw - 22, true), 13, { b: 1, c: '#111827' }); });
      y += 74;
      d.text(M, y + 4, L.roi + ' = ' + L.ut.toLowerCase() + ' / ' + L.exp.toLowerCase() + '.   ' + L.yld + ' = ' + L.ut.toLowerCase() + ' / ' + L.inc.toLowerCase() + '.   Periodo: ' + R.n + ' meses (' + range + ').', 8, { c: '#6b7585' }); y += 18;
      pdfBox(d, M, y, W, 196, L.inc + ' vs ' + L.exp.toLowerCase(), 'Por mes'); pdfBars(d, M + 14, y + 44, W - 28, 124, R.months, [{ k: 'inc', c: PAL[0], l: L.inc }, { k: 'exp', c: PAL[4], l: L.exp }]); y += 212;
      var hw = (W - 12) / 2;
      pdfBox(d, M, y, hw, 190, L.ut + ' acumulada', 'Resultado mes a mes'); pdfLines(d, M + 12, y + 44, hw - 24, 118, R.months, [{ k: 'cum', c: PAL[1], l: 'Acumulada', area: true }, { k: 'ut', c: PAL[0], l: 'Del mes' }]);
      pdfBox(d, M + hw + 12, y, hw, 190, L.roi + ' y ' + L.yld, 'Rentabilidad mensual (%)'); pdfLines(d, M + hw + 24, y + 44, hw - 24, 118, R.months, [{ k: 'roi', c: PAL[2], l: L.roi }, { k: 'yld', c: PAL[3], l: L.yld }], true); y += 204;
      pdfBox(d, M, y, hw, 140, L.exp + ' por categoría', 'Distribución del periodo'); pdfDonut(d, M + 8, y + 40, hw - 8, R.cats);
      pdfBox(d, M + hw + 12, y, hw, 140, L.inc + ' por categoría', 'De dónde viene el dinero'); pdfHBars(d, M + hw + 26, y + 50, hw - 28, R.icats.slice(0, 5));
      pdfFooter(d, 1);
      /* página 2 */
      d.add(); pdfHeader(d, st.t, range); y = 108;
      if (R.ents && R.ents.length) {
        var es = R.ents.filter(function (e) { return e.roi != null; }); pdfBox(d, M, y, W, 44 + es.length * 22, 'ROI por cuenta o casa', 'Utilidad / egresos de cada entidad'); pdfHBars(d, M + 14, y + 50, W - 28, es.map(function (e) { return { k: e.k, v: e.roi }; }), pct); y += 60 + es.length * 22;
      }
      if (scope === 'global') { pdfBox(d, M, y, W, 190, 'Negocio vs personal', 'Resultado mensual (positivo)'); pdfBars(d, M + 14, y + 44, W - 28, 118, R.split.map(function (m) { return { key: m.key, neg: Math.max(m.neg, 0), per: Math.max(m.per, 0) }; }), [{ k: 'neg', c: PAL[1], l: 'Negocio' }, { k: 'per', c: PAL[3], l: 'Personal' }]); y += 204; }
      pdfBox(d, M, y, W, 160, 'Por día de la semana', 'Dónde se mueve más dinero'); pdfBars(d, M + 14, y + 44, W - 28, 92, R.wd.map(function (w) { return { key: R.keys[0], inc: w.inc, exp: w.exp, lbl: w.k }; }), [{ k: 'inc', c: PAL[0], l: L.inc }, { k: 'exp', c: PAL[4], l: L.exp }]); y += 176;
      var rows = R.months.slice().reverse(), rh = 20, th = 44 + (rows.length + 2) * rh;
      pdfBox(d, M, y, W, th, 'Resultado mensual', 'Tabla del periodo');
      var rx = [M + 14, M + 200, M + 295, M + 390, M + 455, M + W - 14], hd = ['Mes', L.inc, L.exp, L.ut, L.roi, L.yld], ty = y + 52;
      hd.forEach(function (h, i) { d.text(rx[i], ty, h, 8, { b: 1, c: '#6b7585', align: i ? 'right' : 'left' }); });
      function row(vals, yy, bold) { vals.forEach(function (v, i) { d.text(rx[i], yy, i ? v : d.fit(v, 8.5, 150), 8.5, { b: bold, c: '#111827', align: i ? 'right' : 'left' }); }); }
      rows.forEach(function (m, i) { var yy = ty + 16 + i * rh; d.line(M + 12, yy - 12, M + W - 12, yy - 12, { c: '#eef1f5', w: .5 }); row([I.mlong(m.key), copRaw(m.inc), copRaw(m.exp), copRaw(m.ut), pct(m.roi), pct(m.yld)], yy, 0); });
      var yy = ty + 16 + rows.length * rh; d.line(M + 12, yy - 12, M + W - 12, yy - 12, { c: '#cfd5dd', w: .8 }); row(['Total', copRaw(T.inc), copRaw(T.exp), copRaw(T.ut), pct(T.roi), pct(T.yld)], yy, 1);
      pdfFooter(d, 2);
      download(d.build(), 'EUKO-' + scope + '-reporte-' + R.keys[R.keys.length - 1] + '.pdf'); I.toast('PDF del reporte generado');
    }
    ACT.rpPdf = function (el) { try { exportReport(el.dataset.s || 'negocio'); } catch (e) { console.error(e); I.toast('No se pudo generar el PDF'); } };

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
      var d = new PDF(), M = 40, W = d.W - M * 2, isIn = r.type === 'Ingreso', col = isIn ? '#16a34a' : r.type === 'Egreso' || r.type === 'Gasto' ? '#dc2626' : '#2563eb';
      pdfHeader(d, 'Comprobante de transacción', r.scope);
      var y = 118; d.text(M, y, r.code ? 'CÓDIGO ' + r.code : 'SIN CÓDIGO', 9, { b: 1, c: '#6b7585' }); y += 14;
      d.text(M, y + 22, copRaw(r.amount), 30, { b: 1, c: col }); d.text(M, y + 40, r.type + ' · ' + I.fdate(r.date), 11, { c: '#374151' });
      var stc = r.status === 'Pendiente' ? '#b45309' : '#15803d', sw = d.width(r.status, 9, 1) + 20; d.rect(d.W - M - sw, y + 4, sw, 20, { fill: r.status === 'Pendiente' ? '#fef3c7' : '#dcfce7', r: 10 }); d.text(d.W - M - sw / 2, y + 18, r.status, 9, { b: 1, c: stc, align: 'center' });
      y += 62; d.line(M, y, d.W - M, y, { c: '#e3e7ec' }); y += 8;
      r.rows.forEach(function (row, i) { var yy = y + i * 28; if (i % 2 === 0) d.rect(M, yy, W, 28, { fill: '#f6f8fa', r: 6 }); d.text(M + 12, yy + 18, row[0], 9.5, { c: '#6b7585' }); d.text(d.W - M - 12, yy + 18, d.fit(row[1], 10.5, W - 170, true), 10.5, { b: 1, c: '#111827', align: 'right' }); });
      y += r.rows.length * 28 + 24;
      var files = r.owner ? S.files.filter(function (f) { return f.owner === r.owner; }) : [];
      if (files.length) {
        d.text(M, y, 'Soportes adjuntos (' + files.length + ')', 12, { b: 1, c: '#111827' }); y += 14;
        for (var i = 0; i < files.length; i++) {
          var f = files[i], isImg = /^image\//.test(f.mime), blob = null;
          d.text(M, y + 8, f.kind + ' · ' + f.name, 9, { c: '#374151' }); y += 16;
          if (isImg) { try { blob = await I.fileBlob(f.id); } catch (e) {} var j = blob ? await toJpeg(blob) : null;
            if (j) { var mh = 380, sc = Math.min(W / j.w, mh / j.h, 1) , iw = j.w * sc * (j.w * sc < 150 ? 1 : 1), ih = j.h * sc; if (y + ih > d.H - 60) { pdfFooter(d, d.pages.length); d.add(); pdfHeader(d, 'Comprobante de transacción', r.code || r.scope); y = 108; } d.rect(M - 1, y - 1, iw + 2, ih + 2, { stroke: '#e3e7ec', r: 4 }); d.image(j.data, j.w, j.h, M, y, iw, ih); y += ih + 18; }
            else { d.text(M, y + 8, '(imagen no disponible en este dispositivo)', 8.5, { c: '#b45309' }); y += 20; } }
          else { d.text(M, y + 8, 'Archivo PDF adjunto en el panel (' + Math.round((f.size || 0) / 1024) + ' KB)', 8.5, { c: '#6b7585' }); y += 20; }
          if (y > d.H - 80 && i < files.length - 1) { pdfFooter(d, d.pages.length); d.add(); pdfHeader(d, 'Comprobante de transacción', r.code || r.scope); y = 108; }
        }
      }
      pdfFooter(d, d.pages.length);
      download(d.build(), 'EUKO-comprobante-' + (r.code || id) + '.pdf'); I.toast('Comprobante PDF generado');
    }
    ACT.expRow = function (el) { exportTx(el.dataset.k, el.dataset.id).catch(function (e) { console.error(e); I.toast('No se pudo generar el comprobante'); }); };
  });
})();
