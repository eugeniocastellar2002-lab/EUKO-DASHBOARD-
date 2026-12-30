/* EUKO · Finanzas: modo Negocio / Personal / Global, bolsillos, categorías, presupuesto personal,
   diagnóstico, buzón de entrada y de salida, y avisos. Se carga ANTES de index1.js y se engancha a él.
   Todo vive en S.fin (se guarda y se sincroniza igual que lo demás). Nada de esto toca la sección de clientes. */
(function () {
  'use strict';
  var E = window.EUKOX = window.EUKOX || {};

  /* ---------- datos por defecto ---------- */
  var DEF_ACC = [
    { id: 'a-neg', name: 'Caja negocio', scope: 'negocio', ent: '', code: 'NEG', open: 0, ic: '🏦' },
    { id: 'a-efe', name: 'Efectivo', scope: 'personal', ent: '', code: 'EFE', open: 0, ic: '💵' },
    { id: 'a-nequi', name: 'Nequi', scope: 'personal', ent: 'nequi', code: 'NEQ', open: 0, ic: '📱' },
    { id: 'a-banco', name: 'Bancolombia', scope: 'personal', ent: 'bancolombia', code: 'BCO', open: 0, ic: '🏦' }
  ];
  var DEF_CATS = [
    { id: 'c-com', name: 'Comida', code: 'COM', ic: '🍔', scope: 'personal', kind: 'egreso' },
    { id: 'c-tra', name: 'Transporte / Gasolina', code: 'TRA', ic: '⛽', scope: 'personal', kind: 'egreso' },
    { id: 'c-sus', name: 'Suscripciones', code: 'SUS', ic: '📺', scope: 'personal', kind: 'egreso' },
    { id: 'c-oci', name: 'Ocio', code: 'OCI', ic: '🎮', scope: 'personal', kind: 'egreso' },
    { id: 'c-deu', name: 'Deudas / Créditos', code: 'DEU', ic: '💳', scope: 'personal', kind: 'egreso' },
    { id: 'c-sal', name: 'Salud', code: 'SAL', ic: '💊', scope: 'personal', kind: 'egreso' },
    { id: 'c-hog', name: 'Hogar', code: 'HOG', ic: '🏠', scope: 'personal', kind: 'egreso' },
    { id: 'c-edu', name: 'Educación', code: 'EDU', ic: '📚', scope: 'personal', kind: 'egreso' },
    { id: 'c-rop', name: 'Ropa', code: 'ROP', ic: '👕', scope: 'personal', kind: 'egreso' },
    { id: 'c-sue', name: 'Sueldo', code: 'SUE', ic: '💼', scope: 'personal', kind: 'ingreso' },
    { id: 'c-ext', name: 'Ingresos extra', code: 'EXT', ic: '💰', scope: 'personal', kind: 'ingreso' },
    { id: 'c-reg', name: 'Regalos', code: 'REG', ic: '🎁', scope: 'personal', kind: 'ingreso' },
    { id: 'c-mem', name: 'Membresías', code: 'MEM', ic: '🎟️', scope: 'negocio', kind: 'ingreso' },
    { id: 'c-ase', name: 'Asesorías', code: 'ASE', ic: '🧠', scope: 'negocio', kind: 'ingreso' },
    { id: 'c-her', name: 'Herramientas', code: 'HER', ic: '🛠️', scope: 'negocio', kind: 'egreso' },
    { id: 'c-pub', name: 'Publicidad', code: 'PUB', ic: '📣', scope: 'negocio', kind: 'egreso' },
    { id: 'c-ser', name: 'Servicios', code: 'SER', ic: '🔌', scope: 'negocio', kind: 'egreso' },
    { id: 'c-imp', name: 'Impuestos', code: 'IMP', ic: '🧾', scope: 'negocio', kind: 'egreso' },
    { id: 'c-otr', name: 'Otros', code: 'OTR', ic: '🧩', scope: 'ambos', kind: 'ambos' }
  ];
  var EMO = ['🍔', '🛒', '⛽', '🚌', '🚗', '🏠', '💡', '📱', '📺', '🎮', '🎬', '🎵', '💳', '🏦', '💊', '🩺', '📚', '🎓', '👕', '🐶', '✈️', '🎁', '☕', '🍺', '💼', '💰', '🧾', '🛠️', '📣', '🧠', '🎟️', '🔌', '🧩', '🏋️', '💈', '🧴', '🔧', '📦', '🪙', '📈', '🎯', '🧳', '🍕', '🥗', '🚕', '🛵', '📷', '💻', '🎧', '🕹️', '🏖️', '❤️', '🧸', '🪴', '🔒', '🧹', '🛍️', '💵', '🏷️', '⚽', '🎰', '🏆', '🧮'];

  /* ---------- limpieza de datos (se usa al cargar, importar y sincronizar) ---------- */
  var RE_D = /^\d{4}-\d{2}-\d{2}$/;
  function isD(s) { return typeof s === 'string' && RE_D.test(s) && !isNaN(new Date(s + 'T00:00:00').getTime()); }
  function todayS() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function str(v) { return typeof v === 'string' ? v : (v == null ? '' : String(v)); }
  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? Math.round(v) : 0; }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function normCode(c, max) { return str(c).toUpperCase().replace(/[^A-Z0-9\-]/g, '').slice(0, max || 24); }
  function pad4(n) { return ('0000' + n).slice(-4); }
  function genCode(prefix, used) { var n = 1; while (used[prefix + '-' + pad4(n)]) n++; var c = prefix + '-' + pad4(n); used[c] = 1; return c; }

  E.san = function (r, ctx) {
    var o = { acc: [], ptx: [], xf: [], cats: [], bud: {}, log: [], seed: 0, binst: {} };
    if (r && typeof r === 'object') o.seed = Math.max(0, Math.min(9, Math.round(Number(r.seed)) || 0));
    var has = r && typeof r === 'object';
    var ids = {};
    function uniq(id) { id = str(id).slice(0, 40); if (!id || ids[id]) id = 'x' + Math.random().toString(36).slice(2, 9); ids[id] = 1; return id; }
    if (!has || !Array.isArray(r.acc)) o.acc = clone(DEF_ACC);
    else arr(r.acc).forEach(function (a) {
      if (!a || typeof a !== 'object') return; var name = str(a.name).trim().slice(0, 40); if (!name) return;
      o.acc.push({ id: uniq(a.id), name: name, scope: a.scope === 'negocio' ? 'negocio' : 'personal', ent: str(a.ent).slice(0, 40), code: normCode(a.code, 8), open: Math.round(Number(a.open)) || 0, ic: str(a.ic).slice(0, 4) || '🏦' });
      var g = o.acc[o.acc.length - 1];
      if (a.fx === 1 || a.fx === 0) g.fx = a.fx; if (a.cob === 1 || a.cob === 0) g.cob = a.cob; g.titular = str(a.titular).trim().slice(0, 60); g.doc = str(a.doc).trim().slice(0, 24); g.tipo = str(a.tipo).trim().slice(0, 24); g.num = str(a.num).replace(/[^\dA-Za-z\-\s@._]/g, '').trim().slice(0, 34); g.llave = str(a.llave).trim().slice(0, 40); g.cap = Math.max(0, Math.min(999, Math.round(Number(a.cap)) || 0)); g.vis = ['card', 'cash', 'pocket'].indexOf(a.vis) >= 0 ? a.vis : ''; g.holder = str(a.holder).toUpperCase().slice(0, 26); g.last4 = /^\d{4}$/.test(str(a.last4)) ? str(a.last4) : ''; g.exp = /^(0[1-9]|1[0-2])\/\d{2}$/.test(str(a.exp)) ? str(a.exp) : ''; g.net = ['visa', 'mc', 'amex'].indexOf(a.net) >= 0 ? a.net : ''; g.color = /^#[0-9a-fA-F]{6}$/.test(str(a.color)) ? str(a.color) : '';
      if (a.kind === 'credito') {
        var q = o.acc[o.acc.length - 1], dd = function (v) { v = Math.round(Number(v)) || 0; return v >= 1 && v <= 31 ? v : 0; };
        q.kind = 'credito'; q.limit = Math.max(0, Math.round(Number(a.limit)) || 0); q.cut = dd(a.cut); q.due = dd(a.due); q.fee = Math.max(0, Math.round(Number(a.fee)) || 0); q.feeDay = dd(a.feeDay); q.feeSince = /^\d{4}-\d{2}$/.test(String(a.feeSince)) ? a.feeSince : ''; q.pay = str(a.pay).slice(0, 40);
      }
    });
    if (!has || !Array.isArray(r.cats)) o.cats = clone(DEF_CATS);
    else {
      var cc = {};
      arr(r.cats).forEach(function (c) {
        if (!c || typeof c !== 'object') return; var name = str(c.name).trim().slice(0, 30); if (!name) return;
        var code = normCode(c.code, 8); if (!code || cc[code]) code = ''; if (code) cc[code] = 1;
        o.cats.push({ id: uniq(c.id), name: name, code: code, ic: str(c.ic).slice(0, 4) || '🧩', scope: ['negocio', 'personal', 'ambos'].indexOf(c.scope) >= 0 ? c.scope : 'ambos', kind: ['ingreso', 'egreso', 'ambos'].indexOf(c.kind) >= 0 ? c.kind : 'ambos' });
      });
      o.cats.forEach(function (c) { if (!c.code) { var b = normCode(c.name.replace(/[^A-Za-z]/g, ''), 3) || 'CAT', n = 0, t = b; while (cc[t]) { n++; t = b + n; } cc[t] = 1; c.code = t; } });
    }
    arr(has && r.ptx).forEach(function (x) {
      if (!x || typeof x !== 'object') return; var amount = num(x.amount); if (!amount || (x.type !== 'ingreso' && x.type !== 'egreso')) return;
      o.ptx.push({ id: uniq(x.id), type: x.type, date: isD(x.date) ? x.date : todayS(), amount: amount, cat: str(x.cat).slice(0, 40), concept: str(x.concept).slice(0, 120), acc: str(x.acc).slice(0, 40), code: normCode(x.code), status: x.status === 'Pendiente' ? 'Pendiente' : 'Completado', paidAt: isD(x.paidAt) ? x.paidAt : '', inst: Math.max(1, Math.min(60, Math.round(Number(x.inst)) || 1)) });
      if (str(x.note).trim()) o.ptx[o.ptx.length - 1].note = str(x.note).trim().slice(0, 240);
    });
    o.binst = {}; if (has && r.binst && typeof r.binst === 'object' && !Array.isArray(r.binst)) Object.keys(r.binst).slice(0, 800).forEach(function (k) { var v = Math.round(Number(r.binst[k])) || 0; if (v > 1 && v <= 60) o.binst[str(k).slice(0, 40)] = v; });
    arr(has && r.xf).forEach(function (x) {
      if (!x || typeof x !== 'object') return; var amount = num(x.amount); if (!amount) return;
      o.xf.push({ id: uniq(x.id), date: isD(x.date) ? x.date : todayS(), amount: amount, from: str(x.from).slice(0, 40), to: str(x.to).slice(0, 40), note: str(x.note).slice(0, 240), code: normCode(x.code), kind: x.kind === 'sueldo' ? 'sueldo' : '' });
    });
    if (has && r.bud && typeof r.bud === 'object' && !Array.isArray(r.bud)) { var n = 0; Object.keys(r.bud).forEach(function (k) { var v = num(r.bud[k]); if (v && n < 60) { o.bud[str(k).slice(0, 40)] = v; n++; } }); }
    arr(has && r.log).forEach(function (l) {
      if (!l || typeof l !== 'object' || !l.t) return;
      o.log.push({ id: str(l.id).slice(0, 24) || Math.random().toString(36).slice(2, 10), t: str(l.t).slice(0, 30), k: str(l.k).slice(0, 14), a: str(l.a).slice(0, 8), x: str(l.x).slice(0, 180), ref: str(l.ref).slice(0, 40) });
    });
    if (o.log.length > 600) o.log = o.log.slice(-600);
    /* códigos únicos para cada apunte (movimientos del negocio, personales y transferencias) */
    var used = {}, fix = [];
    function take(x, prefix) { if (x.code && !used[x.code]) used[x.code] = 1; else { x.code = ''; fix.push([x, prefix]); } }
    if (ctx && ctx.transactions) ctx.transactions.forEach(function (x) { take(x, 'NEG'); });
    o.ptx.forEach(function (x) { take(x, 'PER'); });
    o.xf.forEach(function (x) { take(x, 'TRF'); });
    fix.forEach(function (f) { f[0].code = genCode(f[1], used); });
    return o;
  };

  window.EUKOX_MODS = window.EUKOX_MODS || [];
  window.EUKOX_MODS.push(function (I) {
    var S = I.S, ui = I.ui, esc = I.esc, ico = I.ico, cop = I.cop, copRaw = I.copRaw, today = I.today, fdate = I.fdate, pad = I.pad;
    var $ = function (s) { return document.querySelector(s); };
    var ACT = I.ACT, PANELS = I.PANELS;
    var MK = 'euko-mode';
    var mode = 'negocio';
    try { var m0 = localStorage.getItem(MK); if (m0 === 'personal' || m0 === 'global') mode = m0; } catch (e) {}
    document.documentElement.setAttribute('data-mode', mode);

    /* ----- iconos nuevos ----- */
    var IC = I.IC;
    IC.copy = '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>';
    IC.inbox = '<path d="M4 13.5 6.5 5h11l2.5 8.5"/><path d="M4 13.5V19h16v-5.5h-4.5a3.5 3.5 0 0 1-7 0Z"/>';
    IC.outbox = '<path d="M21 4 10.5 14.5"/><path d="M21 4l-6.5 16-3.5-6.5L4.5 9.5Z"/>';
    IC.bell = '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15Z"/><path d="M10 21a2 2 0 0 0 4 0"/>';
    IC.tag = '<path d="M3.5 12.5V4.5h8l9 9-8 8Z"/><circle cx="8" cy="9" r="1.2"/>';
    IC.pulse = '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>';
    IC.transfer = '<path d="M7 7h12"/><path d="m16 4 3 3-3 3"/><path d="M17 17H5"/><path d="m8 14-3 3 3 3"/>';
    IC.pie = '<path d="M12 3v9h9"/><path d="M20.5 15A9 9 0 1 1 9 3.5"/>';
    IC.globe = '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.6 2.3 3.8 5.2 3.8 8.5s-1.2 6.2-3.8 8.5c-2.6-2.3-3.8-5.2-3.8-8.5S9.4 5.8 12 3.5Z"/>';
    IC.briefcase = '<rect x="3.5" y="7.5" width="17" height="12" rx="3"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3.5 12.5h17"/>';
    IC.person = '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>';

    /* ----- paneles y vistas ----- */
    PANELS.inbox = { label: 'Bandeja', icon: 'inbox' };
    PANELS.outbox = { label: 'Buzón de salida', icon: 'outbox' };
    PANELS.diagnostico = { label: 'Diagnóstico financiero', icon: 'pulse' };
    PANELS.categorias = { label: 'Categorías y logos', icon: 'tag' };
    E.panelKeys = function () {
      var base = ['inbox'];
      if (mode === 'negocio') return base.concat(['cobros', 'metas', 'diagnostico', 'categorias', 'cuentas', 'calendario', 'agenda', 'respaldo']);
      return base.concat(mode === 'personal' ? ['calendario', 'agenda', 'diagnostico', 'categorias', 'respaldo'] : ['agenda', 'diagnostico', 'categorias', 'respaldo']);
    };
    var VPERS = [
      { id: 'p-resumen', label: 'Resumen personal', short: 'Inicio', icon: 'home' },
      { id: 'p-mov', label: 'Gastos e ingresos', short: 'Dinero', icon: 'swap' },
      { id: 'p-cuentas', label: 'Bolsillos', short: 'Cuentas', icon: 'wallet' },
      { id: 'p-agenda', label: 'Gestión diaria', short: 'Agenda', icon: 'check' },
      { id: 'p-presup', label: 'Presupuesto', short: 'Topes', icon: 'target' },
      { id: 'p-reporte', label: 'Reportes', short: 'Reportes', icon: 'chart' }
    ];
    var VGLOB = [
      { id: 'g-resumen', label: 'Vista global', short: 'Global', icon: 'globe' },
      { id: 'g-mov', label: 'Todos los movimientos', short: 'Dinero', icon: 'swap' },
      { id: 'p-cuentas', label: 'Bolsillos', short: 'Cuentas', icon: 'wallet' },
      { id: 'p-diag', label: 'Diagnóstico', short: 'Salud', icon: 'pulse' },
      { id: 'g-reporte', label: 'Reportes', short: 'Reportes', icon: 'chart' }
    ];
    E.views = function () { return mode === 'personal' ? VPERS : mode === 'global' ? VGLOB : I.VIEWS; };
    E.homeView = function () { return mode === 'personal' ? 'p-resumen' : mode === 'global' ? 'g-resumen' : 'resumen'; };
    function modeOfView(v) { return /^p-/.test(v) ? (mode === 'global' && (v === 'p-cuentas' || v === 'p-diag') ? 'global' : 'personal') : /^g-/.test(v) ? 'global' : 'negocio'; }
    E.viewMode = function (v) {
      if (!v || !I.V[v]) return;
      if (E.views().some(function (x) { return x.id === v; })) return;
      var m = modeOfView(v); if (m !== mode) { mode = m; saveMode(); I.buildNav(); renderModeBar(); }
    };
    function saveMode() { try { localStorage.setItem(MK, mode); } catch (e) {} document.documentElement.setAttribute('data-mode', mode); }
    window.addEventListener('hashchange', function () { E.viewMode(location.hash.slice(1)); });

    function setMode(m) {
      if (m === mode || ['negocio', 'personal', 'global'].indexOf(m) < 0) return;
      if (!window.__euWork) I.closeOverlay(true, 'A'); mode = m; inb.scope = ''; saveMode(); I.buildNav(); renderModeBar();
      ui.view = E.homeView();
      try { history.replaceState(null, '', '#' + ui.view); } catch (e) {}
      I.render(true); window.scrollTo(0, 0); badges();
    }
    var MODES = [['negocio', 'Negocio', 'briefcase', 'Clientes, cobros y operaciones'], ['personal', 'Personal', 'person', 'Tus finanzas y presupuesto'], ['global', 'Global', 'globe', 'Negocio y personal juntos']];
    function renderModeBar() {
      var b = $('#modebar'); if (!b) return;
      var cur = MODES.filter(function (x) { return x[0] === mode; })[0] || MODES[0], was = $('#mdsel') && $('#mdsel').classList.contains('open');
      b.innerHTML = '<div class="mdsel" id="mdsel">'
        + '<button type="button" class="mdbtn" data-act="mdToggle" id="mdbtn" aria-haspopup="listbox" aria-expanded="false" aria-label="Cambiar modo de trabajo: ' + cur[1] + '" title="Modo: ' + cur[1] + '"><span class="mdi">' + ico(cur[2]) + '</span><span class="mdl">Modo · ' + cur[1] + '</span></button>'
        + '<div class="mdmenu glass" role="listbox" aria-label="Modo de trabajo">'
        + MODES.map(function (x, i) { return '<button type="button" role="option" aria-selected="' + (x[0] === mode) + '" class="mdo' + (x[0] === mode ? ' on' : '') + '" style="--i:' + i + '" data-act="setMode" data-v="' + x[0] + '"><span class="mdi">' + ico(x[2]) + '</span><span class="mdt"><b>' + x[1] + '</b><small>' + x[3] + '</small></span><span class="mdk">' + (x[0] === mode ? ico('tick') : '') + '</span></button>'; }).join('')
        + '</div></div>';
    }
    function mdClose(focus) { var m = $('#mdsel'); if (!m || !m.classList.contains('open')) return; m.classList.remove('open'); var bt = $('#mdbtn'); if (bt) { bt.setAttribute('aria-expanded', 'false'); if (focus) bt.focus({ preventScroll: true }); } }
    ACT.mdToggle = function () {
      var m = $('#mdsel'); if (!m) return; var o = !m.classList.contains('open'); m.classList.toggle('open', o);
      var bt = $('#mdbtn'); if (bt) bt.setAttribute('aria-expanded', o ? 'true' : 'false');
    };
    document.addEventListener('click', function (e) { var m = $('#mdsel'); if (m && m.classList.contains('open') && !m.contains(e.target)) mdClose(false); });
    document.addEventListener('keydown', function (e) {
      var m = $('#mdsel'); if (!m || !m.classList.contains('open')) return;
      if (e.key === 'Escape') { e.stopPropagation(); mdClose(true); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); var os = [].slice.call(m.querySelectorAll('.mdo')), i = os.indexOf(document.activeElement);
        i = e.key === 'ArrowDown' ? (i + 1) % os.length : (i <= 0 ? os.length - 1 : i - 1); os[i].focus();
      }
    }, true);
    ACT.setMode = function (el) { setMode(el.dataset.v); };

    /* ----- utilidades de datos ----- */
    function F() { if (S.fin && S.fin.seed !== 2) seedEnts(); return S.fin; }
    /* todas las entidades que existen en el negocio (bancos, billeteras, casas de apuestas…) quedan disponibles como cuentas personales */
    function seedEnts() {
      var f = S.fin; if (!f || !Array.isArray(f.acc)) return; f.seed = 2;
      var have = {}, codes = {};
      f.acc.forEach(function (a) { if (a.ent) have[a.ent] = 1; have['n:' + String(a.name).toLowerCase()] = 1; codes[a.code] = 1; });
      (I.ENT || []).forEach(function (e) {
        if (have[e.id] || have['n:' + e.n.toLowerCase()]) return;
        var b = (e.id.replace(/[^a-z]/g, '').slice(0, 3) || 'ENT').toUpperCase(), t = b, n = 0; while (codes[t]) { n++; t = b + n; } codes[t] = 1;
        f.acc.push({ id: 'a-e-' + e.id, name: e.n, scope: 'personal', ent: e.id, code: t, open: 0, ic: '🏦' });
      });
    }
    function moreAcc(list, title) {
      if (!list.length) return '';
      return '<details class="fx-more"><summary>' + (title || 'Más cuentas') + ' (' + list.length + ')</summary><div class="ul">' + list.map(function (o) {
        var a = o.acc; return '<div class="li fx-acc" data-act="editAcc" data-id="' + esc(a.id) + '" tabindex="0" role="button">' + lead(a, 36) + '<div class="grow"><b>' + esc(a.name) + '</b><small>' + (a.scope === 'negocio' ? 'Negocio' : 'Personal') + ' · ' + esc(a.code) + '</small></div><div class="fx-amt ' + (o.bal < 0 ? 'out' : '') + '">' + cop(o.bal) + '</div><button type="button" class="btn sm ghost fx-fix" data-act="fixAcc" data-id="' + esc(a.id) + '" data-v="1" aria-label="Fijar ' + esc(a.name) + ' en Cuentas">' + ico('plus') + 'Fijar</button></div>';
      }).join('') + '</div></details>';
    }
    function isShown(o) { var a = o.acc; return isCard(a) || a.fx === 1 ? true : a.fx === 0 ? false : isAct(o); }
    function isCard(a) { return !!a && a.kind === 'credito'; }
    function isAct(o) { var a = o.acc; return isCard(a) || !/^a-e-/.test(a.id) || !!a.open || !!o.inn || !!o.out || !!o.bal; }
    function accOptGroups(accs, sel, label) {
      var bal = balances(), act = [], oth = [];
      accs.forEach(function (a) { (bal[a.id] && !isAct(bal[a.id]) && a.id !== sel ? oth : act).push(a); });
      function op(a) { return '<option value="' + esc(a.id) + '"' + (a.id === sel ? ' selected' : '') + '>' + esc(a.name) + (isCard(a) ? ' · crédito (disp. ' + copRaw(cardInfo(a.id).avail) + ')' : '') + '</option>'; }
      return (act.length ? '<optgroup label="' + label + '">' + act.map(op).join('') + '</optgroup>' : '') + (oth.length ? '<optgroup label="' + label + ' · otras cuentas">' + oth.map(op).join('') + '</optgroup>' : '');
    }
    var MES = I.MES;
    function mkOf(d) { return String(d).slice(0, 7); }
    function curMK() { return mkOf(today()); }
    function monthsBack(n) { var t = new Date(), a = [], i; for (i = n - 1; i >= 0; i--) { var d = new Date(t.getFullYear(), t.getMonth() - i, 1); a.push(d.getFullYear() + '-' + pad(d.getMonth() + 1)); } return a; }
    function accById(id) { return F().acc.filter(function (a) { return a.id === id; })[0] || null; }
    function catById(id) { return F().cats.filter(function (c) { return c.id === id; })[0] || null; }
    function catByName(n, scope) { n = String(n || '').toLowerCase(); return F().cats.filter(function (c) { return c.name.toLowerCase() === n && (c.scope === scope || c.scope === 'ambos'); })[0] || null; }
    function defNeg() { return F().acc.filter(function (a) { return a.scope === 'negocio'; })[0] || null; }
    function done(x) { return x.status !== 'Pendiente'; }
    function sum(a, f) { return a.reduce(function (s, x) { return s + (f ? f(x) : x); }, 0); }
    function usedCodes(except) {
      var u = {}; S.transactions.forEach(function (x) { if (x.id !== except && x.code) u[x.code] = 1; });
      F().ptx.forEach(function (x) { if (x.id !== except && x.code) u[x.code] = 1; }); F().xf.forEach(function (x) { if (x.id !== except && x.code) u[x.code] = 1; }); return u;
    }
    function nextCode(prefix) { return genCode(prefix, usedCodes()); }

    /* saldos de bolsillos */
    function balances() {
      var m = {}, dn = defNeg();
      F().acc.forEach(function (a) { m[a.id] = { acc: a, open: a.open, inn: 0, out: 0, bal: a.open }; });
      function add(id, v) { var o = m[id]; if (!o) return; if (v >= 0) o.inn += v; else o.out -= v; o.bal += v; }
      S.transactions.forEach(function (x) { if (!done(x)) return; var id = x.account && m[x.account] ? x.account : (dn ? dn.id : ''); add(id, x.type === 'ingreso' ? x.amount : -x.amount); });
      F().ptx.forEach(function (x) { if (done(x)) add(x.acc, x.type === 'ingreso' ? x.amount : -x.amount); });
      F().xf.forEach(function (x) { add(x.from, -x.amount); add(x.to, x.amount); });
      return m;
    }
    function scopeBal(scope) { var b = balances(); return sum(Object.keys(b).filter(function (k) { return b[k].acc.scope === scope && !isCard(b[k].acc); }), function (k) { return b[k].bal; }); }
    /* sumas por mes */
    function bizMonth(mk) {
      var i = 0, e = 0; S.transactions.forEach(function (x) { if (!done(x) || mkOf(x.date) !== mk) return; if (x.type === 'ingreso') i += x.amount; else e += x.amount; });
      return { inc: i, exp: e };
    }
    function draws(mk) { return sum(F().xf.filter(function (x) { return x.kind === 'sueldo' && (!mk || mkOf(x.date) === mk); }), function (x) { return x.amount; }); }
    function persMonth(mk) {
      var i = 0, e = 0; F().ptx.forEach(function (x) { if (!done(x) || mkOf(x.date) !== mk) return; if (x.type === 'ingreso') i += x.amount; else e += x.amount; });
      var s = draws(mk); return { inc: i + s, extra: i, sueldo: s, exp: e };
    }
    function spendByCat(mk) {
      var m = {}; F().ptx.forEach(function (x) { if (x.type !== 'egreso' || !done(x) || mkOf(x.date) !== mk) return; m[x.cat] = (m[x.cat] || 0) + x.amount; });
      return Object.keys(m).map(function (k) { var c = catById(k); return { id: k, k: c ? c.name : 'Sin categoría', ic: c ? c.ic : '🧩', v: m[k] }; }).sort(function (a, b) { return b.v - a.v; });
    }
    function pctCls(p) { return p >= 100 ? 'bad' : p >= 80 ? 'warn' : 'good'; }

    /* ----- componentes visuales ----- */
    function tile(ic, size) { return '<span class="fx-ic" style="--s:' + (size || 40) + 'px">' + esc(ic) + '</span>'; }
    function lead(a, size) {
      if (a && a.ent) { var h = I.logoHtml(a.ent, size || 40); if (h) return h; }
      return tile(a ? a.ic : '🏦', size);
    }
    /* ===== cuentas de cobro: a dónde te depositan los clientes (2.4.2) ===== */
    function isCobro(a) { return !!a && !isCard(a) && (a.cob === 1 || (a.cob !== 0 && a.scope === 'negocio')); }
    function usoOf(a) { return !a.id ? 'personal' : (a.scope === 'negocio' ? 'negocio' : (a.cob === 1 ? 'ambas' : 'personal')); }
    function cobList() { return F().acc.filter(isCobro); }
    function cActive(c) { return c.status !== 'Inactivo'; }
    function cobClients(id) { return S.clients.filter(function (c) { return c.acct === id; }); }
    function cobLoad(id, ex) { return cobClients(id).filter(function (c) { return cActive(c) && c.id !== ex; }).length; }
    function cobPick(ex) {
      var best = null, bs = 1e9;
      cobList().forEach(function (a) { var n = cobLoad(a.id, ex), s2 = n + (a.cap > 0 && n >= a.cap ? 1000 : 0); if (s2 < bs) { bs = s2; best = a; } });
      return best ? best.id : '';
    }
    function clientAcct(cid) { var c = S.clients.filter(function (x) { return x.id === cid; })[0]; var a = c && c.acct ? accById(c.acct) : null; return a && isCobro(a) ? a.id : ''; }
    function entLabel(a) { var n = ''; try { n = a.ent ? String(I.entName(a.ent) || '') : ''; } catch (e) {} return n || a.name; }
    function cobRows(a) {
      return [['Banco', entLabel(a)], ['Tipo', a.tipo], ['Número', a.num], ['Titular', a.titular], ['CC / NIT', a.doc], ['Llave Bre-B', a.llave]].filter(function (r) { return r[1]; });
    }
    function cobText(a, c) {
      var t = 'Datos para transferir' + (c && c.fee ? ' · cuota ' + copRaw(c.fee) : '') + '\n'; cobRows(a).forEach(function (r) { t += r[0] + ': ' + r[1] + '\n'; }); return t.trim();
    }
    function cobInfoHtml(id, cid) {
      var a = accById(id); if (!a) return '<p class="hint">Se asignará al guardar.</p>';
      var rows = cobRows(a);
      return '<div class="cob-i">' + lead(a, 34) + '<div class="grow"><b>' + esc(a.name) + '</b><small>' + (a.scope === 'negocio' ? 'Cuenta del negocio' : 'Cuenta personal y de negocio') + '</small></div></div>'
        + (rows.length > 1 ? '<dl class="cob-d">' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' : '<p class="hint">Esta cuenta aún no tiene datos para transferir. Edítala en Cuentas y agrega titular, CC y número.</p>')
        + '<div class="cob-b"><button type="button" class="btn sm ghost" data-act="cobCopy" data-a="' + esc(a.id) + '" data-c="' + esc(cid || '') + '">' + ico('copy') + 'Copiar datos</button><button type="button" class="btn sm ghost" data-act="cobPdf" data-a="' + esc(a.id) + '" data-c="' + esc(cid || '') + '">' + ico('upload') + 'Compartir PDF</button></div>';
    }
    E.cobroField = function (c, isNew) {
      var l = cobList(); if (!l.length) return '<p class="hint full">Aún no tienes cuentas de cobro. Crea una en Cuentas con uso «negocio» o «personal y negocio» y aquí se asignará sola.</p>';
      var cur = c.acct && l.some(function (a) { return a.id === c.acct; }) ? c.acct : '', auto = cobPick(c.id), shown = cur || auto;
      return '<label class="fl full">Cuenta donde deposita<select name="acct" data-cobsel>'
        + '<option value=""' + (cur ? '' : ' selected') + '>' + (isNew || !cur ? 'Automática · la menos llena' : 'Reasignar automáticamente') + '</option>'
        + l.map(function (a) { var n = cobLoad(a.id, c.id); return '<option value="' + esc(a.id) + '"' + (a.id === cur ? ' selected' : '') + '>' + esc(a.name) + ' · ' + n + (n === 1 ? ' cliente' : ' clientes') + (a.cap > 0 && n >= a.cap ? ' · llena' : '') + '</option>'; }).join('') + '</select></label>'
        + '<div class="full cob-info" data-cobinfo data-cid="' + esc(c.id || '') + '">' + cobInfoHtml(shown, c.id) + '</div>';
    };
    E.cobroSave = function (v, old) {
      var l = cobList(), id = String(v.acct || ''), ok = l.some(function (a) { return a.id === id; });
      if (!l.length) return { acct: old.acct || '', acctM: old.acctM || 0 };
      if (ok) return { acct: id, acctM: old.id ? (id === old.acct ? (old.acctM || 0) : 1) : 1 };
      return { acct: cobPick(old.id), acctM: 0 };
    };
    document.addEventListener('change', function (e) {
      var u0 = e.target; if (u0 && u0.matches && u0.matches('select[name=uso]')) { var f0 = u0.closest('form'); if (f0) f0.dataset.uso = u0.value; return; }
      var s0 = e.target; if (!s0 || !s0.matches || !s0.matches('[data-cobsel]')) return;
      var box = s0.closest('form').querySelector('[data-cobinfo]'); if (!box) return;
      box.innerHTML = cobInfoHtml(s0.value || cobPick(box.dataset.cid), box.dataset.cid);
    });
    function cobMonths(id, n) {
      var t = today(), ks = [], m = {}, i, k = mkOf(t);
      for (i = n - 1; i >= 0; i--) ks.push(mkOf(I.addMonths(t.slice(0, 7) + '-01', -i)));
      S.transactions.forEach(function (x) { if (x.type === 'ingreso' && done(x) && x.account === id) m[mkOf(x.date)] = (m[mkOf(x.date)] || 0) + x.amount; });
      return ks.map(function (q) { return { k: q, v: m[q] || 0 }; });
    }
    function cobCard(a, tot) {
      var cs = cobClients(a.id), act = cs.filter(cActive), n = act.length, mon = act.reduce(function (t, c) { return t + (+c.fee || 0); }, 0), pct = a.cap > 0 ? Math.min(100, Math.round(n / a.cap * 100)) : (tot ? Math.round(n / tot * 100) : 0);
      var full = a.cap > 0 && n >= a.cap, num = a.num ? '••' + String(a.num).replace(/\D/g, '').slice(-4) : '';
      var ms = cobMonths(a.id, 6), cur = ms[5].v, prev = ms[4].v, dp = prev ? Math.round((cur - prev) / prev * 100) : (cur ? 100 : 0), mxv = Math.max.apply(null, ms.map(function (q) { return q.v; }).concat([1])), up = dp >= 0;
      return '<article class="card sg rev wgt wgt-n wgt-cob' + (full ? ' full' : '') + ' ' + (up ? 'up' : 'dn') + '" data-act="cobView" data-id="' + esc(a.id) + '" role="button" tabindex="0" aria-label="Ver clientes de ' + esc(a.name) + '" style="--cc:' + accColor(a) + '">'
        + '<div class="wn-p wgt-p"><span class="wn-wm" aria-hidden="true">' + lead(a, 150) + '</span>'
        + '<div class="wn-h"><span class="wn-l">' + lead(a, 40) + '</span><span class="wn-t"><b>' + esc(a.name) + '</b><small>' + (a.tipo ? esc(a.tipo) : 'Cuenta de cobro') + (num ? ' · ' + num : '') + (a.scope !== 'negocio' ? ' · compartida' : '') + '</small></span></div>'
        + '<div class="wn-bd"><div class="wn-a"><small class="wn-k">Clientes asignados</small><div class="wn-amt num">' + n + (a.cap > 0 ? '<span class="wn-of"> / ' + a.cap + '</span>' : '') + '</div>'
        + '<div class="wgt-bar wn-cap ' + (full ? 'bad' : pct >= 80 ? 'warn' : 'good') + '"><i style="width:' + Math.max(n ? 6 : 0, pct) + '%"></i></div>'
        + '<div class="wn-chips"><span class="wn-ch wgt-ch in">' + I.kfmt(mon) + '/mes</span>' + (full ? '<span class="wn-ch wgt-ch out">Llena</span>' : '') + '</div></div>'
        + '<div class="wn-r"><small class="wn-k">Cobrado este mes ' + ico('target') + '</small><div class="wn-net"><b class="num mv">' + kcop(cur) + '</b><span class="wn-pc">' + ico(up ? 'trend' : 'out') + (up ? '+' : '') + dp + '%</span></div>'
        + '<div class="wn-bars" aria-hidden="true">' + ms.map(function (q, i) { return '<i style="--h:' + Math.max(q.v ? 14 : 6, Math.round(q.v / mxv * 100)) + '%;--i:' + i + '"' + (i === 5 ? ' class="now"' : '') + '></i>'; }).join('') + '</div></div></div></div>'
        + '<div class="wn-b wgt-b"><button type="button" class="wn-btn wgt-btn" data-act="cobView" data-id="' + esc(a.id) + '">' + ico('eye') + '<span>Clientes</span></button><button type="button" class="wn-btn wgt-btn" data-act="cobCopy" data-a="' + esc(a.id) + '">' + ico('copy') + '<span>Copiar</span></button></div></article>';
    }
    function cobSection(d) {
      var l = cobList(); if (!l.length) return '';
      var tot = l.reduce(function (t, a) { return t + cobLoad(a.id); }, 0), un = S.clients.filter(function (c) { return cActive(c) && !(c.acct && accById(c.acct) && isCobro(accById(c.acct))); });
      return '<article id="fx-cob" class="card sg s12 rev fx-cobs" style="--d:' + (d || 6) + '"><div class="flex sb"><div><h2 class="ct">Cuentas de cobro</h2><p class="sub">A dónde te depositan los clientes · el reparto es automático y editable</p></div><span class="cob-act">' + (un.length ? '<button type="button" class="btn sm" data-act="cobAuto">' + ico('plus') + 'Asignar ' + un.length + (un.length === 1 ? ' cliente' : ' clientes') + '</button>' : '') + (tot > 1 ? '<button type="button" class="btn sm ghost" data-act="cobBal">Repartir parejo</button>' : '') + '</span></div>'
        + '<div class="cobg">' + l.map(function (a) { return cobCard(a, tot); }).join('') + '</div></article>';
    }
    E.cobroSection = cobSection;
    E.panelPre = { cuentas: function () { return cobSection(1); } };
    E.cobroStrip = function () {
      var l = cobList(); if (!l.length) return '';
      var tot = l.reduce(function (t, a) { return t + cobLoad(a.id); }, 0);
      return '<div class="cobs" role="list" aria-label="Cuentas de cobro">' + l.map(function (a) { var n = cobLoad(a.id); return '<button type="button" role="listitem" class="cobs-c" data-act="cobView" data-id="' + esc(a.id) + '" style="--cc:' + accColor(a) + '">' + lead(a, 24) + '<span><b>' + esc(a.name) + '</b><small>' + n + (n === 1 ? ' cliente' : ' clientes') + (a.cap > 0 ? ' / ' + a.cap : '') + '</small></span></button>'; }).join('') + '</div>';
    };
    E.cobro = { acc: function (id) { var a = accById(id); return a && isCobro(a) ? { name: a.name, ent: entLabel(a), rows: cobRows(a), text: cobText(a), a: a } : null; }, clientAcct: clientAcct, list: cobList };
    ACT.cobCopy = function (el) {
      var a = accById(el.dataset.a); if (!a) return; var c = S.clients.filter(function (x) { return x.id === el.dataset.c; })[0], t = cobText(a, c);
      function ok() { I.toast('Datos copiados'); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { fb(); }); else fb();
      function fb() { var ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { I.toast('No se pudo copiar'); } ta.remove(); }
    };
    ACT.cobAuto = function () {
      var un = S.clients.filter(function (c) { return cActive(c) && !(c.acct && accById(c.acct) && isCobro(accById(c.acct))); }); if (!un.length) return;
      I.snap(); un.forEach(function (c) { c.acct = cobPick(c.id); c.acctM = 0; }); I.commit(un.length + (un.length === 1 ? ' cliente asignado' : ' clientes asignados') + ' a tus cuentas', true);
    };
    ACT.cobBal = function (el) {
      if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'Toca de nuevo para confirmar'; return; }
      I.snap(); var mv = S.clients.filter(function (c) { return cActive(c) && c.acctM !== 1; }).sort(function (a, b) { return String(a.joined).localeCompare(String(b.joined)) || String(a.id).localeCompare(String(b.id)); });
      mv.forEach(function (c) { c.acct = ''; }); mv.forEach(function (c) { c.acct = cobPick(c.id); c.acctM = 0; });
      I.commit('Clientes repartidos de forma pareja', true);
    };
    ACT.cobView = function (el) {
      var a = accById(el.dataset.id); if (!a) return; var cs = cobClients(a.id).sort(function (x, y) { return (cActive(y) - cActive(x)) || x.name.localeCompare(y.name); }), act = cs.filter(cActive);
      var mon = act.reduce(function (t, c) { return t + (+c.fee || 0); }, 0), rows = cobRows(a);
      vwOpen(vwHead('Cuenta de cobro')
        + '<section class="vw-sec"><div class="cob-i big">' + lead(a, 48) + '<div class="grow"><b>' + esc(a.name) + '</b><small>' + (a.scope === 'negocio' ? 'Cuenta del negocio' : 'Cuenta personal y de negocio') + (a.code ? ' · ' + esc(a.code) : '') + '</small></div></div>'
        + '<div class="vw-kp"><div><span>Clientes</span><b class="num">' + act.length + (a.cap > 0 ? ' / ' + a.cap : '') + '</b></div><div><span>Cuotas al mes</span><b class="num in">' + copRaw(mon) + '</b></div><div><span>Saldo</span><b class="num">' + cop((balances()[a.id] || { bal: 0 }).bal) + '</b></div></div></section>'
        + vwSec('Datos para transferir', rows.length > 1 ? '<dl class="cob-d">' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' : '<p class="vw-none">Aún no hay datos. Edita la cuenta para agregar titular, CC y número.</p>')
        + vwSec('Clientes en esta cuenta (' + cs.length + ')', cs.length ? '<div class="ul cob-cl">' + cs.map(function (c) { return '<div class="li" data-act="openClient" data-id="' + esc(c.id) + '" tabindex="0" role="button"><div class="grow"><b>' + esc(c.name) + '</b><small>' + esc(c.plan || 'Sin plan') + (c.acctM === 1 ? ' · fijado a mano' : '') + (cActive(c) ? '' : ' · inactivo') + '</small></div><b class="num">' + copRaw(c.fee || 0) + '</b></div>'; }).join('') + '</div>' : '<p class="vw-none">Todavía no hay clientes en esta cuenta.</p>')
        + vwFoot('<button type="button" class="btn ghost" data-act="cobCopy" data-a="' + esc(a.id) + '">' + ico('copy') + 'Copiar datos</button>', '<button type="button" class="btn ghost" data-act="cobPdf" data-a="' + esc(a.id) + '">' + ico('upload') + 'Compartir PDF</button><button type="button" class="btn pri" data-act="doEditAcc" data-id="' + esc(a.id) + '">' + ico('edit') + 'Editar</button>'));
    };
    function sumCard(title, total, chips) {
      return '<article class="card sg s12 rev sumc" style="--d:1"><div class="sumc-h"><span class="lbl">' + title + '</span><b class="mid num">' + total + '</b></div><div class="sumc-r n' + chips.length + '">'
        + chips.map(function (c) { return '<button type="button" class="sumc-c' + (c.bad ? ' bad' : '') + '" data-act="fxGo" data-t="' + c.t + '"><span class="sumc-i">' + ico(c.ic) + '</span><span class="sumc-t"><small>' + c.l + '</small><b class="num">' + c.v + '</b><em>' + c.s + '</em></span></button>'; }).join('') + '</div></article>';
    }
    ACT.fxGo = function (el) { var t = document.querySelector(el.dataset.t); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); t.classList.remove('pulse'); void t.offsetWidth; t.classList.add('pulse'); } };
    function kpi(label, val, icon, d, sub, cls) {
      return '<div class="card sg s3 rev fx-k ' + (cls || '') + '" style="--d:' + d + ';padding:16px"><div class="flex sb"><span class="lbl">' + label + '</span><span style="color:var(--fg2)">' + ico(icon) + '</span></div><div class="mid">' + val + '</div>' + (sub ? '<div class="fx-sub">' + sub + '</div>' : '') + '</div>';
    }
    function bar(p, cls) { return '<div class="fx-bar ' + (cls || pctCls(p)) + '"><i style="width:' + Math.max(2, Math.min(100, p)) + '%"></i></div>'; }
    function empty(t, s, btn) { return '<div class="empty"><b>' + t + '</b>' + (s || '') + (btn ? '<br>' + btn : '') + '</div>'; }
    function bars(ms, scope) {
      if (!ms.some(function (m) { return m.inc || m.exp; })) return empty('Sin datos todavía', 'Cuando registres ingresos y gastos verás cómo se mueven mes a mes.');
      if (I.trade) return I.trade(scope || 'personal', { label: 'Ingresos y gastos' });
      return I.candles(ms, function (m) { return ' data-tip="' + esc(I.mlong(m.key) + '\nIngresos ' + copRaw(m.inc) + '\nGastos ' + copRaw(m.exp) + '\nBalance ' + copRaw(m.inc - m.exp)) + '"'; }, 'Ingresos y gastos por mes');
    }
    function catLine(c) { return c ? '<span class="fx-cat">' + esc(c.ic) + ' ' + esc(c.name) + '</span>' : '<span class="fx-cat">🧩 Sin categoría</span>'; }

    /* ----- lista unificada de movimientos ----- */
    function rowsAll(scopeSel) {
      var out = [];
      if (scopeSel !== 'personal') S.transactions.forEach(function (x) {
        var c = catByName(x.category, 'negocio'), a = x.account && accById(x.account) || defNeg();
        out.push({ k: 'n', id: x.id, date: x.date, type: x.type, amount: x.amount, title: x.concept || x.category, cat: c, catName: x.category, acc: a, code: x.code, status: x.status, scope: 'negocio', act: 'editTx' });
      });
      if (scopeSel !== 'negocio') {
        F().ptx.forEach(function (x) { var c = catById(x.cat); out.push({ k: 'p', id: x.id, date: x.date, type: x.type, amount: x.amount, title: x.concept || (c ? c.name : 'Movimiento'), cat: c, catName: c ? c.name : 'Sin categoría', acc: accById(x.acc), code: x.code, status: x.status, scope: 'personal', act: 'editPTx' }); });
        F().xf.forEach(function (x) { var a = accById(x.from), b = accById(x.to); out.push({ k: 'x', id: x.id, date: x.date, type: 'transf', amount: x.amount, title: (x.kind === 'sueldo' ? 'Sueldo · ' : 'Transferencia · ') + (a ? a.name : '?') + ' → ' + (b ? b.name : '?'), cat: null, catName: x.kind === 'sueldo' ? 'Sueldo del negocio' : 'Transferencia interna', acc: b, code: x.code, status: 'Completado', scope: x.kind === 'sueldo' ? 'ambos' : (a && b && a.scope === b.scope ? a.scope : 'ambos'), act: 'editXfer', note: x.note }); });
      }
      return out.sort(function (a, b) { return b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)); });
    }
    function rowHtml(r, showScope) {
      var cls = r.type === 'ingreso' ? 'in' : r.type === 'egreso' ? 'out' : 'tf';
      var sign = r.type === 'ingreso' ? '+' : r.type === 'egreso' ? '-' : '';
      var lead = r.k === 'x' ? '<span class="fx-ic tf" style="--s:38px">' + ico('transfer') + '</span>' : tile(r.cat ? r.cat.ic : (r.type === 'ingreso' ? '💰' : '🧾'), 38);
      var pay = r.k === 'p' && r.status === 'Pendiente' ? '<button class="iconbtn sm" data-act="payPTx" data-id="' + esc(r.id) + '" aria-label="Marcar como pagado" data-tip="Marcar como pagado">' + ico('tick') + '</button>' : '';
      var tagS = showScope ? '<span class="fx-tag ' + r.scope + '">' + (r.scope === 'negocio' ? 'Negocio' : r.scope === 'personal' ? 'Personal' : 'Entre bolsillos') + '</span>' : '';
      return '<div class="li fx-row" data-act="' + r.act + '" data-id="' + esc(r.id) + '" tabindex="0" role="button">' + lead
        + '<div class="grow"><b>' + esc(r.title) + '</b><small>' + esc(r.catName || '') + (r.acc ? ' · ' + esc(r.acc.name) : '') + ' · ' + fdate(r.date) + (r.code ? ' · <span class="tcode">' + esc(r.code) + '</span>' : '') + ' ' + (r.k === 'p' || r.k === 'n' || r.k === 'x' ? I.clipHtml((r.k === 'p' ? 'ptx:' : r.k === 'x' ? 'xf:' : 'tx:') + r.id) : '') + '</small></div>'
        + tagS + (r.status === 'Pendiente' ? '<span class="pill warn">Pendiente</span>' : '')
        + '<div class="fx-amt ' + cls + '">' + sign + cop(r.amount) + '</div><div class="fx-acts">' + pay + '<button class="iconbtn sm exp" data-act="expRow" data-k="' + r.k + '" data-id="' + esc(r.id) + '" aria-label="Exportar comprobante" data-tip="Exportar comprobante (PDF)">' + ico('download') + '</button></div></div>';
    }

    /* ----- formularios: categorías nuevas con logo y código ----- */
    function emojiGrid(except) {
      var used = {}; F().cats.forEach(function (c) { if (c.id !== except) used[c.ic] = 1; });
      return '<div class="emogrid">' + EMO.map(function (e) { var u = used[e]; return '<label class="emo' + (u ? ' used' : '') + '" title="' + (u ? 'Ya está en uso' : '') + '"><input type="radio" name="nc_ic" value="' + e + '"' + (u ? ' disabled' : '') + '><span>' + e + '</span></label>'; }).join('') + '</div>';
    }
    function ncBlock(scope) {
      return '<div class="full fx-nc"><button type="button" class="btn sm ghost" data-act="ncToggle">' + ico('plus') + 'Nueva categoría con logo y código</button>'
        + '<div class="ncbox" hidden><div class="fg"><label class="fl">Nombre<input name="nc_name" maxlength="30" placeholder="Ej. Mascotas"></label>'
        + '<label class="fl">Código (editable)<input name="nc_code" maxlength="8" placeholder="Auto" autocapitalize="characters"></label>'
        + '<div class="full"><div class="elbl">Logo único para esta categoría</div>' + emojiGrid('') + '</div></div></div></div>';
    }
    ACT.ncToggle = function (el) { var box = el.parentNode.querySelector('.ncbox'); if (!box) return; box.hidden = !box.hidden; if (!box.hidden) { var i = box.querySelector('[name=nc_name]'); if (i) i.focus({ preventScroll: true }); } I.get.setDirty(); };
    function readNewCat(v, scope, kind) {
      var name = String(v.nc_name || '').trim().slice(0, 30);
      if (!name) return null;
      if (catByName(name, scope)) return { error: 'Ya existe una categoría llamada «' + name + '»' };
      var ic = String(v.nc_ic || ''); if (!ic) return { error: 'Elige un logo para la nueva categoría' };
      if (F().cats.some(function (c) { return c.ic === ic; })) return { error: 'Ese logo ya está en uso. Elige otro.' };
      var code = normCode(v.nc_code, 8);
      if (code && F().cats.some(function (c) { return c.code === code; })) return { error: 'El código ' + code + ' ya existe en otra categoría' };
      if (!code) { var b = normCode(name.replace(/[^A-Za-z]/g, ''), 3) || 'CAT', n = 0; code = b; while (F().cats.some(function (c) { return c.code === code; })) { n++; code = b + n; } }
      var c = { id: 'c-' + I.uid(), name: name, code: code, ic: ic, scope: scope, kind: kind || 'ambos' };
      return { cat: c };
    }
    function catTiles(type, selId) {
      var list = F().cats.filter(function (c) { return (c.scope === 'personal' || c.scope === 'ambos'); });
      return '<div class="ctiles" id="ctiles">' + list.map(function (c) {
        var show = c.kind === 'ambos' || c.kind === type;
        return '<button type="button" class="ctile' + (c.id === selId ? ' on' : '') + '" data-act="catPick" data-id="' + esc(c.id) + '" data-kind="' + c.kind + '"' + (show ? '' : ' hidden') + '><span class="ce">' + esc(c.ic) + '</span><b>' + esc(c.name) + '</b></button>';
      }).join('') + '</div>';
    }
    function catCombo(selId) {
      var c = selId && F().cats.filter(function (k) { return k.id === selId; })[0];
      return '<div class="cbx" data-cbx="p"><span class="cbx-ic">' + (c ? esc(c.ic) : '🏷️') + '</span><input class="cbx-in" type="text" role="combobox" aria-expanded="false" aria-label="Categoría" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Busca: gasolina, parqueadero…" value="' + (c ? esc(c.name) : '') + '" data-sel="' + esc(c ? c.name : '') + '"></div>';
    }
    /* combobox de categorías: logo + filtro al escribir (personal: tiles ocultos; negocio: texto libre) */
    (function () {
      var KW = { transporte: 'gasolina parqueadero parqueo peaje taxi uber bus moto carro combustible', comida: 'restaurante almuerzo cena desayuno mercado domicilio cafe supermercado', hogar: 'arriendo alquiler servicios luz agua internet gas', salud: 'medico farmacia drogueria medicina dentista eps', ocio: 'cine fiesta juego juegos salida concierto streaming netflix', educacion: 'curso universidad colegio libros', ropa: 'zapatos vestuario' };
      var nz = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }, cur = null, hi = -1;
      function host(inp) { return inp.closest('.cbx') || inp.closest('.catq'); }
      function items(inp) {
        var h = host(inp), out = [];
        if (h.classList.contains('cbx')) {
          [].forEach.call(h.parentNode.querySelectorAll('.ctile'), function (t) { if (t.hidden) return; var c = F().cats.filter(function (k) { return k.id === t.dataset.id; })[0] || {}; out.push({ name: t.querySelector('b').textContent, ic: t.querySelector('.ce').textContent, code: c.code || '', el: t, on: t.classList.contains('on') }); });
        } else {
          [].forEach.call(h.querySelectorAll('.catchip[data-v]'), function (t) { var c = F().cats.filter(function (k) { return nz(k.name) === nz(t.dataset.v); })[0]; out.push({ name: t.dataset.v, ic: c ? c.ic : '🏷️', code: c ? c.code || '' : '', el: t, on: t.classList.contains('on') }); });
        }
        return out;
      }
      function close() { if (!cur) return; var l = cur.h.querySelector('.cbx-list'); if (l) l.hidden = true; cur.inp.setAttribute('aria-expanded', 'false'); cur = null; hi = -1; }
      function paint(inp, q) {
        var h = host(inp), l = h.querySelector('.cbx-list'); if (!l) { l = document.createElement('div'); l.className = 'cbx-list'; l.setAttribute('role', 'listbox'); h.appendChild(l); }
        var n = nz(q), all = items(inp), kwOf = function (o) { var k = ''; nz(o.name).split(/[^a-z]+/).forEach(function (w) { if (KW[w]) k += ' ' + KW[w]; }); return k; }, list = all.filter(function (o) { return !n || nz(o.name).indexOf(n) >= 0 || (o.code && nz(o.code).indexOf(n) === 0) || kwOf(o).split(' ').some(function (w) { return w && w.indexOf(n) === 0; }); });
        list.sort(function (a, b) { var A = nz(a.name).indexOf(n) === 0 || nz(a.code).indexOf(n) === 0 ? 0 : 1, B = nz(b.name).indexOf(n) === 0 || nz(b.code).indexOf(n) === 0 ? 0 : 1; return n ? A - B : 0; });
        l.innerHTML = list.length ? list.map(function (o, i) { return '<button type="button" role="option" class="cbx-o' + (o.on ? ' on' : '') + (i === 0 && n ? ' hi' : '') + '" data-i="' + i + '"><span class="cbx-ic">' + esc(o.ic) + '</span><span>' + esc(o.name) + '</span></button>'; }).join('') : '<div class="cbx-e">Sin coincidencias' + (h.classList.contains('catq') ? ' · se usará lo que escribas' : '') + '</div>';
        l._items = list; hi = n && list.length ? 0 : -1;
        var r = inp.getBoundingClientRect(), hr = h.getBoundingClientRect(); l.style.top = (r.bottom - hr.top + 4) + 'px'; l.hidden = false;
        inp.setAttribute('aria-expanded', 'true'); cur = { inp: inp, h: h, l: l };
      }
      function pick(o) {
        var inp = cur.inp, h = cur.h; if (!o) return;
        if (h.classList.contains('cbx')) { o.el.click(); inp.value = o.name; inp.dataset.sel = o.name; h.querySelector('.cbx-ic').textContent = o.ic; }
        else { inp.value = o.name; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        close(); try { inp.blur(); } catch (e) {}
      }
      function isIn(e) { var t = e.target; return t && t.matches && (t.matches('.cbx-in') || t.matches('.catq [data-catq]')) ? t : null; }
      document.addEventListener('focusin', function (e) { var i = isIn(e); if (!i) return; if (i.classList.contains('cbx-in')) i.select(); paint(i, i.classList.contains('cbx-in') ? '' : i.value); });
      document.addEventListener('input', function (e) { var i = isIn(e); if (i) paint(i, i.value); });
      document.addEventListener('keydown', function (e) {
        var i = isIn(e); if (!i || !cur) return; var l = cur.l, n = (l._items || []).length;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!n) return; hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; [].forEach.call(l.querySelectorAll('.cbx-o'), function (b, k) { b.classList.toggle('hi', k === hi); }); var b = l.querySelectorAll('.cbx-o')[hi]; if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); }
        else if (e.key === 'Enter') { if (hi >= 0 && l._items[hi]) { e.preventDefault(); pick(l._items[hi]); } else if (i.classList.contains('cbx-in') && n) { e.preventDefault(); pick(l._items[0]); } }
        else if (e.key === 'Escape') { if (cur) { e.stopPropagation(); close(); } }
      }, true);
      document.addEventListener('pointerdown', function (e) {
        var o = e.target.closest && e.target.closest('.cbx-o');
        if (o && cur) { e.preventDefault(); pick(cur.l._items[+o.dataset.i]); return; }
        if (cur && !(e.target.closest && (e.target.closest('.cbx-list') || e.target === cur.inp))) { var inp = cur.inp; if (inp.classList.contains('cbx-in')) inp.value = inp.dataset.sel || ''; close(); }
      }, true);
      document.addEventListener('focusout', function (e) { var i = isIn(e); if (!i) return; setTimeout(function () { if (cur && cur.inp === i && document.activeElement !== i) { if (i.classList.contains('cbx-in')) i.value = i.dataset.sel || ''; close(); } }, 150); });
    })();
    ACT.catPick = function (el) {
      var f = el.closest('form'); if (!f) return; f.elements.cat.value = el.dataset.id;
      f.querySelectorAll('.ctile').forEach(function (b) { b.classList.toggle('on', b === el); }); I.get.setDirty();
    };
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-act="txType"]'); if (!b) return;
      var f = b.closest('form[data-form="ptx"]'); if (!f) return;
      var t = b.dataset.v, cur = f.elements.cat.value;
      f.querySelectorAll('.ctile').forEach(function (c) { var ok = c.dataset.kind === 'ambos' || c.dataset.kind === t; c.hidden = !ok; if (!ok && c.classList.contains('on')) { c.classList.remove('on'); f.elements.cat.value = ''; } });
      var ci = f.querySelector('.cbx-in'); if (ci && !f.elements.cat.value) { ci.value = ''; ci.dataset.sel = ''; f.querySelector('.cbx .cbx-ic').textContent = '🏷️'; }
    });
    E.catNames = function (scope) { return F().cats.filter(function (c) { return c.scope === scope || c.scope === 'ambos'; }).map(function (c) { return c.name; }); };

    /* ----- extras del formulario de movimientos del NEGOCIO (código y bolsillo) ----- */
    E.txExtra = function (x) {
      var accs = F().acc.filter(function (a) { return a.scope === 'negocio' || (a.cob === 1 && !isCard(a)); }), sel = x.account || (x.clientId && clientAcct(x.clientId)) || (accs[0] ? accs[0].id : '');
      var code = x.code || '';
      return {
        code: '<label class="fl">Código del movimiento<input name="code" maxlength="24" value="' + esc(code) + '" placeholder="Auto (' + (x.id ? 'sin código' : 'NEG-…') + ')" autocapitalize="characters"></label>',
        acct: '<label class="fl full">Bolsillo / cuenta del negocio<select name="account">' + accOptGroups(accs, sel, 'Cuentas del negocio') + (accs.length ? '' : '<option value="">Sin bolsillos</option>') + '</select></label>'
          + '<label class="fl full cc-inst"' + (isCard(accById(sel)) ? '' : ' hidden') + '>Cuotas de la compra con tarjeta<input name="inst" type="number" min="1" max="60" inputmode="numeric" value="' + (x.id ? instOf(x.id) : 1) + '" placeholder="1"></label>',
        nc: ncBlock('negocio')
      };
    };
    E.txSave = function (v, old, tid) {
      var code = normCode(v.code), used = usedCodes(tid);
      if (code && used[code]) return { error: 'El código ' + code + ' ya está en otro apunte. Usa otro.' };
      if (!code) code = old.code || genCode('NEG', used);
      var acc0 = accById(v.account);
      if (isCard(acc0) && v.type === 'egreso' && v.status !== 'Pendiente') { var ce = cardCheck(acc0.id, I.numOnly(v.amount), old && old.id && old.type === 'egreso' && old.status !== 'Pendiente' && old.account === acc0.id ? old.amount : 0); if (ce) return { error: ce }; }
      F().binst = F().binst || {}; var ni = isCard(acc0) && v.type === 'egreso' ? Math.max(1, Math.min(60, I.numOnly(v.inst) || 1)) : 1; if (ni > 1) F().binst[tid] = ni; else delete F().binst[tid];
      var res = readNewCat(v, 'negocio', v.type === 'egreso' ? 'egreso' : 'ingreso');
      if (res && res.error) return { error: res.error };
      if (res && res.cat) { F().cats.push(res.cat); v.category = res.cat.name; }
      return { fields: { code: code, account: String(v.account || '').slice(0, 40) } };
    };

    /* ----- formularios personales ----- */
    function ptxForm(x, type) {
      var isNew = !x.id; type = x.type || type || 'egreso';
      var accs = F().acc.filter(function (a) { return a.scope === 'personal'; }), selAcc = x.acc || (accs[0] ? accs[0].id : '');
      var code = x.code || ''; I.setOwner(x.id ? 'ptx:' + x.id : '');
      return '<div class="mh"><h2>' + (isNew ? 'Nuevo movimiento personal' : 'Editar movimiento personal') + '</h2>' + I.xbtn + '</div>'
        + '<form class="ef-form" data-form="ptx" data-id="' + esc(x.id || '') + '" autocomplete="off"><input type="hidden" name="type" value="' + type + '"><input type="hidden" name="cat" value="' + esc(x.cat || '') + '"><div class="ef">'
        + I.fhero({ seg: '<button type="button" class="' + (type === 'ingreso' ? 'on in' : '') + '" data-act="txType" data-v="ingreso">Ingreso</button><button type="button" class="' + (type === 'egreso' ? 'on out' : '') + '" data-act="txType" data-v="egreso">Gasto</button>', amount: x.amount, date: x.date })
        + I.fsec('Detalles', '<label class="fl full">Concepto<input name="concept" maxlength="120" value="' + esc(x.concept || '') + '" placeholder="Ej. Almuerzo, gasolina, Netflix…"></label>'
          + '<div class="full cbx-w"><div class="elbl">Categoría</div>' + catCombo(x.cat) + catTiles(type, x.cat) + '</div>' + ncBlock('personal'))
        + I.fsec('Cuenta y estado', '<label class="fl full">Cuenta / bolsillo<select name="acc">' + accOptGroups(accs, selAcc, 'Mis cuentas') + (accs.length ? '' : '<option value="">Crea un bolsillo primero</option>') + '</select></label>'
          + '<label class="fl full cc-inst"' + (isCard(accById(selAcc)) ? '' : ' hidden') + '>Cuotas de la compra con tarjeta<input name="inst" type="number" min="1" max="60" inputmode="numeric" value="' + (x.inst || 1) + '" placeholder="1"></label>'
          + '<label class="fl">Estado<select name="status">' + ['Completado', 'Pendiente'].map(function (s) { return '<option' + ((x.status || 'Completado') === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>'
          + '<label class="fl">Código del apunte<input name="code" maxlength="24" value="' + esc(code) + '" placeholder="Auto: PER-0001" autocapitalize="characters"></label>')
        + '<section class="vw-sec fsec nohead">' + I.filesBox(x.status === 'Pendiente' ? 'Pendiente por cobrar' : 'Comprobante de pago') + '</section>' + I.noteSec(x.note) + '</div>'
        + '<div class="mf">' + (isNew ? '<span></span>' : '<button type="button" class="btn ghost danger" data-act="delPTx" data-id="' + esc(x.id) + '">' + ico('trash') + 'Eliminar</button>') + '<div class="flex">' + (isNew ? '' : '<button type="button" class="btn ghost" data-act="expRow" data-k="p" data-id="' + esc(x.id) + '">' + ico('download') + 'Comprobante</button>') + '<button class="btn pri" type="submit">Guardar</button></div></div></form>';
    }
    function xferForm(x) {
      var isNew = !x.id, accs = F().acc;
      function opts(sel, noCard) {
        return ['negocio', 'personal'].map(function (sc) { return accOptGroups(accs.filter(function (a) { return a.scope === sc && !(noCard && isCard(a)); }), sel, sc === 'negocio' ? 'Negocio' : 'Personal'); }).join('');
      }
      I.setOwner(x.id ? 'xf:' + x.id : '');
      var from = x.from || (defNeg() ? defNeg().id : (accs[0] ? accs[0].id : '')), to0 = accs.filter(function (a) { return a.scope === 'personal' && !isCard(a); })[0], to = x.to || (to0 || accs[0] || {}).id;
      return '<div class="mh"><h2>' + (isNew ? 'Transferencia interna' : 'Editar transferencia') + '</h2>' + I.xbtn + '</div>'
        + '<form class="ef-form" data-form="xfer" data-id="' + esc(x.id || '') + '" autocomplete="off"><div class="ef">'
        + I.fhero({ cap: 'Monto a transferir', amount: x.amount, date: x.date })
        + I.fsec('De dónde a dónde', '<p class="full pn-line" style="margin:0">Mueve dinero entre tus bolsillos o abona a una tarjeta sin contarlo como ingreso ni gasto.</p>'
          + '<label class="fl">Desde<select name="from">' + opts(from, true) + '</select></label><label class="fl">Hacia<select name="to">' + opts(to) + '</select></label>')
        + I.fsec('Detalles', '<label class="fl full">Tipo<select name="kind"><option value=""' + (x.kind ? '' : ' selected') + '>Transferencia entre bolsillos</option><option value="sueldo"' + (x.kind === 'sueldo' ? ' selected' : '') + '>Sueldo / retiro del negocio</option></select></label>'
          + '<label class="fl full">Código del apunte<input name="code" maxlength="24" value="' + esc(x.code || '') + '" placeholder="Auto: TRF-0001" autocapitalize="characters"></label>')
        + '<section class="vw-sec fsec nohead tx-note"><label class="fl full">Nota (opcional)<textarea name="note" rows="2" maxlength="240" placeholder="Ej. Sueldo de noviembre">' + esc(x.note || '') + '</textarea></label></section>'
        + '<section class="vw-sec fsec nohead">' + I.filesBox('Comprobante de pago') + '</section>'
        + '</div><div class="mf">' + (isNew ? '<span></span>' : '<button type="button" class="btn ghost danger" data-act="delXfer" data-id="' + esc(x.id) + '">' + ico('trash') + 'Eliminar</button>') + '<div class="flex"><button class="btn pri" type="submit">Guardar</button></div></div></form>';
    }
    function accForm(a) {
      var isNew = !a.id, cc = a.kind === 'credito', fs = I.fsec;
      var pays = F().acc.filter(function (x) { return !isCard(x) && x.id !== a.id; });
      function dayIn(n, l, v, ph) { return '<label class="fl">' + l + '<input name="' + n + '" type="number" min="1" max="31" inputmode="numeric" value="' + (v || '') + '" placeholder="' + ph + '"></label>'; }
      return '<div class="mh"><h2>' + (isNew ? 'Nueva cuenta, banco o tarjeta' : (cc ? 'Editar tarjeta de crédito' : 'Editar cuenta')) + '</h2>' + I.xbtn + '</div>'
        + '<form class="ef-form' + (cc ? ' cc-mode' : '') + '" data-vis="' + accVis(a) + '" data-uso="' + usoOf(a) + '" data-form="acc" data-id="' + esc(a.id || '') + '" autocomplete="off"><input type="hidden" name="kind" value="' + (cc ? 'credito' : 'cuenta') + '"><div class="ef">'
        + '<div class="ef-hero ef-kind"><div class="ef-cap">¿Qué vas a crear?</div><div class="seg2" role="group" aria-label="Tipo de cuenta"><button type="button" class="' + (cc ? '' : 'on') + '" data-act="accKind" data-v="cuenta">Cuenta o bolsillo</button><button type="button" class="' + (cc ? 'on' : '') + '" data-act="accKind" data-v="credito">Tarjeta de crédito</button></div></div>'
        + '<div class="ef-hero ccprev" data-ccprev>' + accFace(a, { cls: 'prev', bal: prevBal(a) }) + '</div>'
        + fs('Banco y nombre', '<div class="full">' + I.entPicker('ent', a.ent || '', { label: 'Banco o billetera: elígelo o escribe uno nuevo' }) + '</div>'
          + '<label class="fl full">Nombre (opcional)<input name="name" maxlength="40" value="' + esc(a.name || '') + '" placeholder="Opcional: uso el nombre del banco"></label>'
          + '<label class="fl cc-on">Pertenece a<select name="scope"><option value="personal"' + (a.scope !== 'negocio' ? ' selected' : '') + '>Personal</option><option value="negocio"' + (a.scope === 'negocio' ? ' selected' : '') + '>Negocio</option></select></label>'
          + '<label class="fl cc-off">Uso de la cuenta<select name="uso"><option value="personal"' + (usoOf(a) === 'personal' ? ' selected' : '') + '>Solo personal</option><option value="negocio"' + (usoOf(a) === 'negocio' ? ' selected' : '') + '>Solo negocio</option><option value="ambas"' + (usoOf(a) === 'ambas' ? ' selected' : '') + '>Personal y negocio</option></select></label>'
          + '<label class="fl">Código<input name="code" maxlength="8" value="' + esc(a.code || '') + '" placeholder="Auto" autocapitalize="characters"></label>')
        + fs('Saldo', '<label class="fl full">Saldo inicial (COP)<input name="open" data-money inputmode="numeric" value="' + (a.open && !cc ? I.group(Math.abs(a.open)) : '') + '" placeholder="0"></label>'
          + '<label class="fl full">Cómo se ve<select name="vis"><option value="">Automática</option><option value="card"' + (a.vis === 'card' ? ' selected' : '') + '>Tarjeta del banco</option><option value="cash"' + (a.vis === 'cash' ? ' selected' : '') + '>Billetera de efectivo</option><option value="pocket"' + (a.vis === 'pocket' ? ' selected' : '') + '>Bolsillo con billetes</option></select></label>', 'cc-off')
        + fs('Datos para recibir pagos de clientes', '<label class="fl full">Titular de la cuenta<input name="titular" maxlength="60" value="' + esc(a.titular || '') + '" placeholder="Nombre completo del titular"></label>'
          + '<label class="fl">CC o NIT del titular<input name="doc" maxlength="24" inputmode="numeric" value="' + esc(a.doc || '') + '" placeholder="1.234.567.890"></label>'
          + '<label class="fl">Tipo<select name="tipo">' + ['', 'Ahorros', 'Corriente', 'Billetera digital', 'Depósito electrónico'].map(function (t) { return '<option value="' + t + '"' + ((a.tipo || '') === t ? ' selected' : '') + '>' + (t || 'Sin definir') + '</option>'; }).join('') + '</select></label>'
          + '<label class="fl">N.º de cuenta o celular<input name="num" maxlength="34" value="' + esc(a.num || '') + '" placeholder="Ej. 123-456789-01 o 300 000 0000"></label>'
          + '<label class="fl">Llave Bre-B (opcional)<input name="llave" maxlength="40" value="' + esc(a.llave || '') + '" placeholder="@usuario o celular"></label>'
          + '<label class="fl full">Máximo de clientes en esta cuenta (0 = sin tope)<input name="cap" type="number" min="0" max="999" inputmode="numeric" value="' + (a.cap || '') + '" placeholder="Sin tope"></label>'
          + '<p class="hint full">Estos datos salen en el PDF y en «Copiar datos» que le envías al cliente. El sistema reparte los clientes nuevos entre tus cuentas de cobro y respeta este tope.</p>', 'cob-on')
        + fs('Cupo y deuda', '<label class="fl">Cupo total (COP)<input name="limit" data-money inputmode="numeric" value="' + (a.limit ? I.group(a.limit) : '') + '" placeholder="5.000.000"></label>'
          + '<label class="fl">Deuda actual (COP)<input name="debt" data-money inputmode="numeric" value="' + (cc && a.open ? I.group(Math.abs(a.open)) : '') + '" placeholder="0"></label>', 'cc-on')
        + fs('Datos de la tarjeta', '<label class="fl full">Titular<input name="holder" maxlength="26" value="' + esc(a.holder || '') + '" placeholder="Como aparece en la tarjeta" autocapitalize="characters"></label>'
          + '<label class="fl">Últimos 4 dígitos<input name="last4" inputmode="numeric" maxlength="4" value="' + esc(a.last4 || '') + '" placeholder="1234"></label>'
          + '<label class="fl">Vence (MM/AA)<input name="exp" inputmode="numeric" maxlength="5" value="' + esc(a.exp || '') + '" placeholder="08/29"></label>'
          + '<label class="fl full">Red<select name="net"><option value="">Sin red</option><option value="visa"' + (a.net === 'visa' ? ' selected' : '') + '>Visa</option><option value="mc"' + (a.net === 'mc' ? ' selected' : '') + '>Mastercard</option><option value="amex"' + (a.net === 'amex' ? ' selected' : '') + '>American Express</option></select></label>'
          + '<p class="hint full">Solo guardamos los últimos 4 dígitos. Nunca escribas el número completo ni el código de seguridad.</p>', 'vc-on')
        + fs('Color', '<div class="full"><div class="ccsw"><label class="sw auto" title="Color del banco"><input type="radio" name="color" value=""' + (a.color ? '' : ' checked') + '><span>Auto</span></label>' + CC_COLORS.map(function (c) { return '<label class="sw" title="' + c + '"><input type="radio" name="color" value="' + c + '"' + (a.color === c ? ' checked' : '') + '><span style="--c:' + c + '"></span></label>'; }).join('') + '</div></div>')
        + fs('Fechas del extracto', dayIn('cut', 'Día de corte (1-31)', a.cut, 'Ej. 15') + dayIn('due', 'Día límite de pago (1-31)', a.due, 'Ej. 5')
          + '<p class="hint full" id="ccprev">Lo que compres hasta el corte se paga el día límite siguiente. Ej.: corte el 15 y límite el 5: una compra del 8 se paga el 5 del mes siguiente; una del 17, el 5 del mes que sigue a ese.</p>', 'cc-on')
        + fs('Cuota de manejo y pago', '<label class="fl">Cuota de manejo mensual (COP)<input name="fee" data-money inputmode="numeric" value="' + (a.fee ? I.group(a.fee) : '') + '" placeholder="0 si no tiene"></label>' + dayIn('feeDay', 'Día en que se cobra la cuota', a.feeDay, 'Ej. 5')
          + '<label class="fl full">Bolsillo con el que pagas la tarjeta<select name="pay"><option value="">Elegir al abonar</option>' + pays.map(function (x) { return '<option value="' + esc(x.id) + '"' + (a.pay === x.id ? ' selected' : '') + '>' + esc(x.name) + (x.scope === 'negocio' ? ' (negocio)' : '') + '</option>'; }).join('') + '</select></label>', 'cc-on')
        + fs('Ícono', '<div class="full"><div class="elbl">Si no usas el logo de un banco</div>' + accEmoji(a.ic) + '</div>')
        + '</div><div class="mf">' + (isNew ? '<span></span>' : '<button type="button" class="btn ghost danger" data-act="delAcc" data-id="' + esc(a.id) + '">' + ico('trash') + 'Eliminar</button>') + '<div class="flex"><button class="btn pri" type="submit">Guardar</button></div></div></form>';
    }
    function accEmoji(sel) {
      return '<div class="emogrid">' + EMO.map(function (e) { return '<label class="emo"><input type="radio" name="ic" value="' + e + '"' + (e === sel ? ' checked' : '') + '><span>' + e + '</span></label>'; }).join('') + '</div>';
    }
    function catForm(c) {
      var isNew = !c.id;
      return '<div class="mh"><h2>' + (isNew ? 'Nueva categoría' : 'Editar categoría') + '</h2>' + I.xbtn + '</div>'
        + '<form data-form="cat" data-id="' + esc(c.id || '') + '" autocomplete="off"><div class="fg">'
        + '<label class="fl full">Nombre<input name="name" required maxlength="30" value="' + esc(c.name || '') + '" placeholder="Ej. Mascotas"></label>'
        + '<label class="fl">Se usa en<select name="scope">' + [['personal', 'Personal'], ['negocio', 'Negocio'], ['ambos', 'Ambos']].map(function (s) { return '<option value="' + s[0] + '"' + ((c.scope || 'personal') === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label>'
        + '<label class="fl">Tipo<select name="kind">' + [['egreso', 'Gastos'], ['ingreso', 'Ingresos'], ['ambos', 'Ambos']].map(function (s) { return '<option value="' + s[0] + '"' + ((c.kind || 'egreso') === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label>'
        + '<label class="fl full">Código único (editable)<input name="code" maxlength="8" value="' + esc(c.code || '') + '" placeholder="Auto" autocapitalize="characters"></label>'
        + '<div class="full"><div class="elbl">Logo único</div>' + (function () { var u = {}; F().cats.forEach(function (x) { if (x.id !== c.id) u[x.ic] = 1; }); return '<div class="emogrid">' + EMO.map(function (e) { var us = u[e]; return '<label class="emo' + (us ? ' used' : '') + '"><input type="radio" name="ic" value="' + e + '"' + (e === c.ic ? ' checked' : '') + (us ? ' disabled' : '') + '><span>' + e + '</span></label>'; }).join('') + '</div>'; })() + '</div>'
        + '</div><div class="mf">' + (isNew ? '<span></span>' : '<button type="button" class="btn ghost danger" data-act="delCat" data-id="' + esc(c.id) + '">' + ico('trash') + 'Eliminar</button>') + '<div class="flex"><button class="btn pri" type="submit">Guardar</button></div></div></form>';
    }
    function budForm(c) {
      var cur = F().bud[c.id] || 0;
      return '<div class="mh"><h2>Tope mensual · ' + esc(c.ic) + ' ' + esc(c.name) + '</h2>' + I.xbtn + '</div>'
        + '<form data-form="pbud" data-id="' + esc(c.id) + '" autocomplete="off"><div class="fg"><label class="fl full">Máximo a gastar al mes (COP)<input name="amount" data-money inputmode="numeric" value="' + (cur ? I.group(cur) : '') + '" placeholder="400.000"></label>'
        + '<p class="full pn-line" style="margin:0">La barra cambia de verde a amarillo (80%) y a rojo (100%) a medida que registras gastos. Déjalo vacío para quitar el tope.</p></div>'
        + '<div class="mf"><span></span><div class="flex"><button class="btn pri" type="submit">Guardar tope</button></div></div></form>';
    }
    ACT.addPTx = function (el) { I.closeQuick(); I.openOverlay(ptxForm({}, el && el.dataset.type)); };
    ACT.editPTx = function (el) { var x = F().ptx.filter(function (t) { return t.id === el.dataset.id; })[0]; if (x) I.openOverlay(ptxForm(x)); };
    ACT.delPTx = function (el) {
      if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'Toca de nuevo para confirmar'; return; }
      I.snap(); F().ptx = F().ptx.filter(function (x) { return x.id !== el.dataset.id; }); I.dropFilesOf('ptx:' + el.dataset.id); I.closeOverlay(true); I.commit('Movimiento eliminado', true);
    };
    ACT.payPTx = function (el) { var x = F().ptx.filter(function (t) { return t.id === el.dataset.id; })[0]; if (!x) return; I.snap(); x.status = 'Completado'; x.paidAt = today(); I.commit(x.type === 'ingreso' ? 'Marcado como cobrado' : 'Marcado como pagado', true); };
    ACT.addXfer = function (el) { I.closeQuick(); I.openOverlay(xferForm({ from: el && el.dataset && el.dataset.from || '' })); };
    ACT.editXfer = function (el) { var x = F().xf.filter(function (t) { return t.id === el.dataset.id; })[0]; if (x) I.openOverlay(xferForm(x)); };
    ACT.delXfer = function (el) {
      if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'Toca de nuevo para confirmar'; return; }
      I.snap(); F().xf = F().xf.filter(function (x) { return x.id !== el.dataset.id; }); I.dropFilesOf('xf:' + el.dataset.id); I.closeOverlay(true); I.commit('Transferencia eliminada', true);
    };
    ACT.addAcc = function (el) { I.closeQuick(); var cc = el && el.dataset && el.dataset.k === 'credito'; I.openOverlay(accForm({ scope: mode === 'negocio' ? 'negocio' : 'personal', ic: cc ? '💳' : '🏦', kind: cc ? 'credito' : 'cuenta' })); };
    ACT.editAcc = function (el) { var a = accById(el.dataset.id); if (a) I.openOverlay(accForm(a)); };
    ACT.delAcc = function (el) {
      var id = el.dataset.id, n = F().ptx.filter(function (x) { return x.acc === id; }).length + F().xf.filter(function (x) { return x.from === id || x.to === id; }).length + S.transactions.filter(function (x) { return x.account === id; }).length;
      if (n) { I.toast('Este bolsillo tiene ' + n + ' movimientos. Edita o cambia esos movimientos antes de eliminarlo.'); return; }
      if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'Toca de nuevo para confirmar'; return; }
      I.snap(); F().acc = F().acc.filter(function (a) { return a.id !== id; }); I.closeOverlay(true); I.commit('Bolsillo eliminado', true);
    };
    ACT.addCat = function () { I.openOverlay(catForm({ scope: mode === 'negocio' ? 'negocio' : 'personal', kind: 'egreso' }), true); };
    ACT.editCat = function (el) { var c = catById(el.dataset.id); if (c) I.openOverlay(catForm(c), true); };
    ACT.delCat = function (el) {
      var c = catById(el.dataset.id); if (!c) return;
      var n = F().ptx.filter(function (x) { return x.cat === c.id; }).length + S.transactions.filter(function (x) { return String(x.category).toLowerCase() === c.name.toLowerCase(); }).length;
      if (n) { I.toast('La categoría tiene ' + n + ' movimientos. Cámbialos de categoría antes de eliminarla.'); return; }
      if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'Toca de nuevo para confirmar'; return; }
      I.snap(); F().cats = F().cats.filter(function (x) { return x.id !== c.id; }); delete F().bud[c.id]; I.closeOverlay(true); I.commit('Categoría eliminada', true); setTimeout(function () { I.openPanel('categorias'); }, 50);
    };
    ACT.setBud = function (el) { var c = catById(el.dataset.id); if (c) I.openOverlay(budForm(c)); };

    E.forms = {
      ptx: async function (v, f) {
        var amt = I.numOnly(v.amount); if (!amt) { I.toast('Escribe un monto mayor a cero'); return; }
        if (!isD(v.date)) { I.toast('Escribe una fecha válida'); return; }
        var type = v.type === 'ingreso' ? 'ingreso' : 'egreso', id = f.dataset.id || I.uid(), old = F().ptx.filter(function (x) { return x.id === id; })[0] || {};
        if (!accById(v.acc)) { I.toast('Elige o crea un bolsillo'); return; }
        var code = normCode(v.code), used = usedCodes(id);
        if (code && used[code]) { I.toast('El código ' + code + ' ya está en otro apunte. Usa otro.'); return; }
        if (!code) code = old.code || genCode('PER', used);
        var isC = isCard(accById(v.acc)), stt = v.status === 'Pendiente' ? 'Pendiente' : 'Completado';
        if (isC && type === 'egreso' && stt === 'Completado') { var ce = cardCheck(v.acc, amt, old.id && old.type === 'egreso' && old.status === 'Completado' && old.acc === v.acc ? old.amount : 0); if (ce) { I.toast(ce); return; } }
        var res = readNewCat(v, 'personal', type); if (res && res.error) { I.toast(res.error); return; }
        var cat = v.cat; if (res && res.cat) cat = res.cat.id;
        if (!cat) cat = 'c-otr';
        var metas = await I.flushDraft('ptx:' + id);
        I.snap(); if (res && res.cat) { F().cats.push(res.cat); } S.files.push.apply(S.files, metas);
        var o = { id: id, type: type, date: v.date, amount: amt, cat: cat, concept: String(v.concept || '').trim().slice(0, 120), acc: v.acc, code: code, status: stt, paidAt: old.paidAt || '', inst: isC && type === 'egreso' ? Math.max(1, Math.min(60, I.numOnly(v.inst) || 1)) : 1 };
        var nt = String(v.note || '').trim().slice(0, 240); if (nt) o.note = nt;
        if (o.status === 'Completado' && old.status === 'Pendiente') o.paidAt = today();
        var i = F().ptx.findIndex(function (x) { return x.id === id; }); if (i >= 0) F().ptx[i] = o; else F().ptx.push(o);
        I.playTxFeedback(type, { id: id, act: 'editPTx', msg: f.dataset.id ? 'Movimiento actualizado' : (type === 'egreso' ? 'Gasto registrado' : 'Ingreso registrado') });
      },
      xfer: async function (v, f) {
        var amt = I.numOnly(v.amount); if (!amt) { I.toast('Escribe un monto mayor a cero'); return; }
        if (!isD(v.date)) { I.toast('Escribe una fecha válida'); return; }
        if (!accById(v.from) || !accById(v.to)) { I.toast('Elige los dos bolsillos'); return; }
        if (v.from === v.to) { I.toast('Elige bolsillos distintos'); return; }
        var id = f.dataset.id || I.uid(), old = F().xf.filter(function (x) { return x.id === id; })[0] || {}, code = normCode(v.code), used = usedCodes(id);
        if (code && used[code]) { I.toast('El código ' + code + ' ya está en otro apunte. Usa otro.'); return; }
        if (!code) code = old.code || genCode('TRF', used);
        var kind = v.kind === 'sueldo' ? 'sueldo' : '';
        var o = { id: id, date: v.date, amount: amt, from: v.from, to: v.to, note: String(v.note || '').trim().slice(0, 240), code: code, kind: kind };
        var metas = await I.flushDraft('xf:' + id);
        I.snap(); S.files.push.apply(S.files, metas); var i = F().xf.findIndex(function (x) { return x.id === id; }); if (i >= 0) F().xf[i] = o; else F().xf.push(o);
        I.closeOverlay(true); I.commit(f.dataset.id ? 'Transferencia actualizada' : 'Transferencia registrada', true);
      },
      acc: async function (v, f) {
        var cc = v.kind === 'credito', ent = I.resolveEnt(v.ent || '').slice(0, 40), name = String(v.name || '').trim().slice(0, 40);
        if (!name && ent) { try { name = String(I.entName(ent) || '').slice(0, 30); } catch (e) {} if (name && cc) name += ' crédito'; }
        if (!name) { I.toast('Elige un banco o escribe un nombre'); return; }
        var id = f.dataset.id || 'a-' + I.uid(), uso = cc ? '' : (['personal', 'negocio', 'ambas'].indexOf(v.uso) >= 0 ? v.uso : 'personal'), scope = cc ? (v.scope === 'negocio' ? 'negocio' : 'personal') : (uso === 'negocio' ? 'negocio' : 'personal'), old = accById(id) || {};
        if (F().acc.some(function (a) { return a.id !== id && a.name.toLowerCase() === name.toLowerCase() && a.scope === scope; })) { I.toast('Ya tienes una cuenta con ese nombre. Cámbiale el nombre.'); return; }
        var code = normCode(v.code, 8);
        if (code && F().acc.some(function (a) { return a.id !== id && a.code === code; })) { I.toast('El código ' + code + ' ya existe en otra cuenta'); return; }
        if (!code) { var b = normCode(name.replace(/[^A-Za-z]/g, ''), 3) || 'BOL', n = 0; code = b; while (F().acc.some(function (a) { return a.id !== id && a.code === code; })) { n++; code = b + n; } }
        var o = { id: id, name: name, scope: scope, ent: ent, code: code, open: I.numOnly(v.open), ic: String(v.ic || (cc ? '💳' : '🏦')).slice(0, 4) };
        o.vis = ['card', 'cash', 'pocket'].indexOf(v.vis) >= 0 ? v.vis : '';
        o.holder = String(v.holder || '').trim().toUpperCase().slice(0, 26); o.last4 = String(v.last4 || '').replace(/\D/g, '').slice(0, 4); if (o.last4 && o.last4.length < 4) { I.toast('Escribe los 4 últimos dígitos'); return; }
        o.exp = String(v.exp || '').trim(); if (o.exp && !/^(0[1-9]|1[0-2])\/\d{2}$/.test(o.exp)) { I.toast('La fecha de vencimiento va como MM/AA'); return; }
        if (!cc) { o.cob = uso === 'personal' ? 0 : 1; o.titular = String(v.titular || '').trim().slice(0, 60); o.doc = String(v.doc || '').trim().slice(0, 24); o.tipo = String(v.tipo || '').slice(0, 24); o.num = String(v.num || '').replace(/[^\dA-Za-z\-\s@._]/g, '').trim().slice(0, 34); o.llave = String(v.llave || '').trim().slice(0, 40); o.cap = Math.max(0, Math.min(999, I.numOnly(v.cap))); if (old.fx === 1 || old.fx === 0) o.fx = old.fx; }
        o.net = ['visa', 'mc', 'amex'].indexOf(v.net) >= 0 ? v.net : ''; o.color = /^#[0-9a-fA-F]{6}$/.test(v.color || '') ? v.color : '';
        if (cc) {
          function dd(x, l) { x = I.numOnly(x); if (x && (x < 1 || x > 31)) { I.toast(l + ' debe estar entre 1 y 31'); return -1; } return x; }
          var limit = I.numOnly(v.limit); if (!limit) { I.toast('Escribe el cupo de la tarjeta'); return; }
          var cut = dd(v.cut, 'El día de corte'), due = dd(v.due, 'El día límite de pago'), fd = dd(v.feeDay, 'El día de cobro'); if (cut < 0 || due < 0 || fd < 0) return;
          var fee = I.numOnly(v.fee); if (fee && !fd) { I.toast('Indica el día del mes en que se cobra la cuota de manejo'); return; }
          o.kind = 'credito'; o.open = -I.numOnly(v.debt); o.limit = limit; o.cut = cut; o.due = due; o.fee = fee; o.feeDay = fd; o.feeSince = fee ? (old.feeSince || curMK()) : ''; o.pay = String(v.pay || '').slice(0, 40);
        }
        I.snap(); var i = F().acc.findIndex(function (a) { return a.id === id; }); if (i >= 0) F().acc[i] = o; else F().acc.push(o);
        I.closeOverlay(true); I.commit(f.dataset.id ? (cc ? 'Tarjeta actualizada' : 'Cuenta actualizada') : (cc ? 'Tarjeta creada' : 'Cuenta creada'), true);
        if (cc) setTimeout(postFees, 300);
      },
      cat: async function (v, f) {
        var name = String(v.name || '').trim().slice(0, 30); if (!name) { I.toast('Escribe un nombre'); return; }
        var id = f.dataset.id || 'c-' + I.uid(), old = catById(id), scope = ['negocio', 'personal', 'ambos'].indexOf(v.scope) >= 0 ? v.scope : 'personal', kind = ['ingreso', 'egreso', 'ambos'].indexOf(v.kind) >= 0 ? v.kind : 'ambos';
        if (F().cats.some(function (c) { return c.id !== id && c.name.toLowerCase() === name.toLowerCase() && (c.scope === scope || c.scope === 'ambos' || scope === 'ambos'); })) { I.toast('Ya existe una categoría con ese nombre'); return; }
        var ic = String(v.ic || ''); if (!ic) { I.toast('Elige un logo'); return; }
        if (F().cats.some(function (c) { return c.id !== id && c.ic === ic; })) { I.toast('Ese logo ya está en uso'); return; }
        var code = normCode(v.code, 8);
        if (code && F().cats.some(function (c) { return c.id !== id && c.code === code; })) { I.toast('El código ' + code + ' ya existe'); return; }
        if (!code) { var b = normCode(name.replace(/[^A-Za-z]/g, ''), 3) || 'CAT', n = 0; code = b; while (F().cats.some(function (c) { return c.id !== id && c.code === code; })) { n++; code = b + n; } }
        I.snap();
        if (old && old.name !== name) S.transactions.forEach(function (x) { if (String(x.category).toLowerCase() === old.name.toLowerCase()) x.category = name; });
        var o = { id: id, name: name, code: code, ic: ic, scope: scope, kind: kind }; var i = F().cats.findIndex(function (c) { return c.id === id; }); if (i >= 0) F().cats[i] = o; else F().cats.push(o);
        I.closeOverlay(true); I.commit(f.dataset.id ? 'Categoría actualizada' : 'Categoría creada', true); setTimeout(function () { I.openPanel('categorias'); }, 50);
      },
      pbud: async function (v, f) {
        var amt = I.numOnly(v.amount), id = f.dataset.id; I.snap(); if (amt) F().bud[id] = amt; else delete F().bud[id];
        I.closeOverlay(true); I.commit(amt ? 'Tope guardado' : 'Tope quitado', true);
      }
    };
    E.merge = function (fin) {
      if (!fin) return;
      ['acc', 'cats', 'ptx', 'xf'].forEach(function (k) { var have = {}; F()[k].forEach(function (x) { have[x.id] = 1; }); (fin[k] || []).forEach(function (x) { if (!have[x.id]) F()[k].push(x); }); });
      Object.keys(fin.bud || {}).forEach(function (k) { if (!F().bud[k]) F().bud[k] = fin.bud[k]; });
    };

    /* ----- vistas: Resumen personal ----- */
    function head(t, sub, acts) { return I.head(t, sub, acts); }
    function persActs() {
      return '<button class="btn ghost" data-act="addXfer">' + ico('transfer') + 'Transferir</button><button class="btn ghost" data-act="addPTx" data-type="egreso">' + ico('out') + 'Gasto</button><button class="btn pri" data-act="addPTx" data-type="ingreso">' + ico('in') + 'Ingreso</button>';
    }

    /* ===== fijar / quitar / ordenar cuentas (2.4.1) ===== */
    function orgRows(scope) {
      var bal = balances(), all = F().acc.filter(function (a) { return a.scope === scope && !isCard(a); });
      return all.map(function (a, i) {
        var o = bal[a.id], on = isShown(o), peers = all.filter(function (q) { return isShown(bal[q.id]); }), k = peers.indexOf(a);
        return '<div class="org-r' + (on ? ' on' : '') + '"><button type="button" class="org-sw" role="switch" aria-checked="' + on + '" data-act="orgTog" data-id="' + esc(a.id) + '" aria-label="' + (on ? 'Quitar ' : 'Fijar ') + esc(a.name) + '"><i></i></button>'
          + '<div class="org-n">' + lead(a, 30) + '<div class="grow"><b>' + esc(a.name) + '</b><small>' + cop(o.bal) + '</small></div></div>'
          + (on ? '<button type="button" class="iconbtn sm" data-act="orgMove" data-id="' + esc(a.id) + '" data-d="-1"' + (k <= 0 ? ' disabled' : '') + ' aria-label="Subir">' + ico('up') + '</button><button type="button" class="iconbtn sm" data-act="orgMove" data-id="' + esc(a.id) + '" data-d="1"' + (k >= peers.length - 1 ? ' disabled' : '') + ' aria-label="Bajar">' + ico('down') + '</button>' : '') + '</div>';
      }).join('');
    }
    function orgInner() {
      var sc = mode === 'global' ? ['negocio', 'personal'] : ['personal'];
      return sc.map(function (k) {
        var n = F().acc.filter(function (a) { return a.scope === k && !isCard(a); }).length;
        return '<div class="org-s"><div class="flex sb"><b>' + (k === 'negocio' ? 'Negocio' : 'Personal') + '</b><span class="org-b"><button type="button" class="btn sm ghost" data-act="orgAll" data-s="' + k + '" data-v="1">Todas</button><button type="button" class="btn sm ghost" data-act="orgAll" data-s="' + k + '" data-v="0">Ninguna</button><button type="button" class="btn sm ghost" data-act="orgAll" data-s="' + k + '" data-v="">Automático</button></span></div>' + (n ? orgRows(k) : '<p class="sub">Aún no hay cuentas.</p>') + '</div>';
      }).join('');
    }
    function orgRefresh() { var e = document.getElementById('accorg'); if (e) { var y = e.parentNode.scrollTop; e.innerHTML = orgInner(); e.parentNode.scrollTop = y; } I.save(); I.render(false); }
    ACT.accOrg = function () {
      I.openOverlay('<div class="mh"><h2>Cuentas en pantalla</h2>' + I.xbtn + '</div><p class="sub org-h">Activa las que quieres ver como tarjetas en Cuentas. Las demás quedan en «Más cuentas». «Automático» muestra solo las que tienen movimiento.</p><div id="accorg">' + orgInner() + '</div>');
    };
    ACT.fixAcc = function (el) {
      var a = accById(el.dataset.id); if (!a) return; I.snap(); a.fx = el.dataset.v === '1' ? 1 : 0;
      I.commit(a.fx ? a.name + ' fijada en Cuentas' : a.name + ' quitada de Cuentas', true);
    };
    ACT.orgTog = function (el) { var a = accById(el.dataset.id); if (!a) return; var o = balances()[a.id]; a.fx = isShown(o) ? 0 : 1; orgRefresh(); };
    ACT.orgAll = function (el) {
      F().acc.forEach(function (a) { if (a.scope === el.dataset.s && !isCard(a)) { if (el.dataset.v === '') delete a.fx; else a.fx = +el.dataset.v; } }); orgRefresh();
    };
    ACT.orgMove = function (el) {
      var A = F().acc, a = accById(el.dataset.id); if (!a) return; var bal = balances(), d = +el.dataset.d, i = A.indexOf(a), j = i + d;
      while (j >= 0 && j < A.length && !(A[j].scope === a.scope && !isCard(A[j]) && isShown(bal[A[j].id]))) j += d;
      if (j < 0 || j >= A.length) return; A.splice(i, 1); A.splice(j, 0, a); orgRefresh();
    };
    /* ===== mantener presionada una cuenta fijada para moverla (2.4.1b) ===== */
    (function () {
      var st = null, sup = 0;
      function tm(e) { if (st && st.on) e.preventDefault(); }
      document.addEventListener('touchmove', tm, { passive: false });
      document.addEventListener('click', function (e) { if (Date.now() < sup && e.target.closest && e.target.closest('.accg')) { e.stopPropagation(); e.preventDefault(); } }, true);
      document.addEventListener('pointerdown', function (e) {
        var c = e.target.closest && e.target.closest('.accg .acc-c'); if (!c || (e.pointerType === 'mouse' && e.button !== 0)) return;
        var g = c.parentNode; st = { c: c, g: g, x: e.clientX, y: e.clientY, on: false, id: e.pointerId, tid: setTimeout(function () { start(); }, 420) };
      });
      function start() {
        if (!st) return; var c = st.c, r = c.getBoundingClientRect(); st.on = true; st.r = r; c.classList.add('adrag'); st.g.classList.add('sorting');
        try { c.setPointerCapture(st.id); } catch (_) {} if (navigator.vibrate) { try { navigator.vibrate(12); } catch (_) {} }
        st.sx = st.x; st.sy = st.y; st.sl = st.g.scrollLeft; st.over = null;
      }
      document.addEventListener('pointermove', function (e) {
        if (!st) return;
        if (!st.on) { if (Math.abs(e.clientX - st.x) > 8 || Math.abs(e.clientY - st.y) > 8) { clearTimeout(st.tid); st = null; } return; }
        var g = st.g, gr = g.getBoundingClientRect();
        if (e.clientX > gr.right - 40) g.scrollLeft += 12; else if (e.clientX < gr.left + 40) g.scrollLeft -= 12;
        st.c.style.transform = 'translate(' + (e.clientX - st.sx + (g.scrollLeft - st.sl)) + 'px,' + (e.clientY - st.sy) + 'px) scale(1.04)';
        var best = null, bd = 1e9; [].forEach.call(g.children, function (k) { if (k === st.c) return; var r = k.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY); if (d < bd) { bd = d; best = k; } });
        if (st.over !== best) { if (st.over) st.over.classList.remove('aover'); st.over = best; if (best) best.classList.add('aover'); }
      });
      function end(cancel) {
        if (!st) return; clearTimeout(st.tid); var s0 = st; st = null; if (!s0.on) return;
        s0.c.classList.remove('adrag'); s0.c.style.transform = ''; s0.g.classList.remove('sorting'); sup = Date.now() + 400;
        var t = s0.over; if (t) t.classList.remove('aover'); if (cancel || !t) return;
        var A = F().acc, a = accById(s0.c.dataset.aid), b = accById(t.dataset.aid); if (!a || !b || a === b) return;
        var ids = [].map.call(s0.g.children, function (k) { return k.dataset.aid; }), ia = ids.indexOf(a.id), ib = ids.indexOf(b.id);
        A.splice(A.indexOf(a), 1); var pos = A.indexOf(b); A.splice(ia < ib ? pos + 1 : pos, 0, a);
        I.save(); I.render(false);
      }
      document.addEventListener('pointerup', function () { end(false); });
      document.addEventListener('pointercancel', function () { end(true); });
    })();
    /* ===== 2.6.2 · widgets de cuenta con balance neto y gráfica animada ===== */
    function kcop(n) { var a = Math.abs(n), sg = n < 0 ? '-' : ''; return sg + '$' + (a >= 1e6 ? (n / 1e6 * (n < 0 ? -1 : 1)).toFixed(a >= 1e7 ? 0 : 1).replace('.', ',') + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'k' : String(Math.round(a))); }
    function accSeries(o, n) {
      var a = o.acc, id = a.id, t = today(), dl = {}, dn = defNeg(), fut = 0;
      function add(d, v) { if (d > t) { fut += v; return; } dl[d] = (dl[d] || 0) + v; }
      S.transactions.forEach(function (x) { if (!done(x)) return; var aid = x.account && accById(x.account) ? x.account : (dn ? dn.id : ''); if (aid === id) add(x.date, x.type === 'ingreso' ? x.amount : -x.amount); });
      F().ptx.forEach(function (x) { if (done(x) && x.acc === id) add(x.date, x.type === 'ingreso' ? x.amount : -x.amount); });
      F().xf.forEach(function (x) { if (x.from === id) add(x.date, -x.amount); if (x.to === id) add(x.date, x.amount); });
      var pts = new Array(n + 1); pts[n] = o.bal - fut;
      for (var i = n; i >= 1; i--) pts[i - 1] = pts[i] - (dl[addD(t, i - n)] || 0);
      return pts;
    }
    function sparkSvg(pts, cls) {
      var W = 120, H = 40, pd = 5, mn = Math.min.apply(null, pts), mx = Math.max.apply(null, pts), rg = mx - mn, n = pts.length;
      var xy = pts.map(function (v, i) { return [pd + (W - pd * 2) * i / (n - 1), rg ? H - pd - (v - mn) / rg * (H - pd * 2) : H / 2]; });
      var d = 'M' + xy[0][0].toFixed(1) + ' ' + xy[0][1].toFixed(1);
      for (var i = 1; i < n; i++) { var p0 = xy[i - 1], p1 = xy[i], mx2 = (p0[0] + p1[0]) / 2; d += ' C' + mx2.toFixed(1) + ' ' + p0[1].toFixed(1) + ' ' + mx2.toFixed(1) + ' ' + p1[1].toFixed(1) + ' ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1); }
      var last = xy[n - 1], area = d + ' L' + last[0].toFixed(1) + ' ' + H + ' L' + xy[0][0].toFixed(1) + ' ' + H + ' Z';
      return '<svg class="wn-sp ' + cls + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="wsg-' + cls + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".38"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>'
        + '<clipPath id="wcp-' + cls + '"><rect class="wn-cr" x="0" y="-8" width="120" height="56"/></clipPath><g clip-path="url(#wcp-' + cls + ')"><path class="wn-ar" d="' + area + '" fill="url(#wsg-' + cls + ')"/><path class="wn-ln" d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" vector-effect="non-scaling-stroke"/></g></svg>'
        + '<i class="wn-dot" style="left:' + (last[0] / W * 100).toFixed(1) + '%;top:' + (last[1] / H * 100).toFixed(1) + '%"></i>';
    }
    function accCard(o, d) {
      var a = o.acc, v = accVis(a), nm = a.name || (v === 'cash' ? 'Efectivo' : v === 'pocket' ? 'Bolsillo' : 'Cuenta');
      var ent = a.ent ? I.entName(a.ent) : '', sub = (ent ? esc(ent) + ' · ' : '') + (a.scope === 'negocio' ? 'Negocio' : 'Personal') + ' · ' + esc(a.code);
      var inn = o.inn || 0, out = o.out || 0, net = inn - out, mxv = Math.max(inn, out), pc = mxv ? Math.round(net / mxv * 100) : 0, up = net >= 0;
      var cls = up ? 'up' : 'dn';
      return '<article class="card sg rev wgt wgt-n acc-c ' + cls + '" data-aid="' + esc(a.id) + '" data-act="editAcc" data-id="' + esc(a.id) + '" role="button" tabindex="0" aria-label="Ver ' + esc(nm) + '" style="--d:' + (d || 1) + ';--cc:' + accColor(a) + '">'
        + '<div class="wn-p wgt-p"><span class="wn-wm" aria-hidden="true">' + lead(a, 150) + '</span>'
        + '<div class="wn-h"><span class="wn-l">' + lead(a, 40) + '</span><span class="wn-t"><b>' + esc(nm) + '</b><small>' + sub + '</small></span></div>'
        + '<div class="wn-bd"><div class="wn-a"><div class="wn-amt num mv ' + (o.bal < 0 ? 'out' : '') + '">' + cop(o.bal) + '</div>'
        + '<div class="wn-chips"><span class="wn-ch wgt-ch in">' + ico('in') + I.kfmt(inn) + '</span><span class="wn-ch wgt-ch out">' + ico('out') + I.kfmt(out) + '</span></div></div>'
        + '<div class="wn-r"><small class="wn-k">Balance neto ' + ico('target') + '</small><div class="wn-net"><b class="num mv">' + kcop(net) + '</b><span class="wn-pc">' + ico(up ? 'trend' : 'out') + (up ? '+' : '') + pc + '%</span></div>'
        + '<div class="wn-spw">' + sparkSvg(accSeries(o, 30), cls) + '</div></div></div></div>'
        + '<div class="wn-b wgt-b"><button type="button" class="wn-btn wgt-btn" data-act="addXfer" data-from="' + esc(a.id) + '">' + ico('transfer') + '<span>Transferir</span></button><button type="button" class="wn-btn wgt-btn" data-act="editAcc" data-id="' + esc(a.id) + '">' + ico('eye') + '<span>Ver</span></button></div></article>';
    }
    function accGrid(list, d) { return '<div class="accg">' + list.map(function (o, i) { return accCard(o, (d || 1) + i); }).join('') + '</div>'; }
    function accRow(o, big) {
      var a = o.acc;
      return '<div class="li fx-acc" data-act="editAcc" data-id="' + esc(a.id) + '" tabindex="0" role="button">' + lead(a, big ? 44 : 38) + '<div class="grow"><b>' + esc(a.name) + '</b><small>' + (a.scope === 'negocio' ? 'Negocio' : 'Personal') + ' · ' + esc(a.code) + '</small></div><div class="fx-amt ' + (o.bal < 0 ? 'out' : '') + '">' + cop(o.bal) + '</div></div>';
    }
    I.V['p-resumen'] = function () {
      var ck = curMK(), pm = persMonth(ck), prev = persMonth(monthsBack(2)[0]), sv = pm.inc - pm.exp, rate = pm.inc ? Math.round(sv / pm.inc * 100) : 0;
      var bal = balances(), accs = Object.keys(bal).map(function (k) { return bal[k]; }).filter(function (o) { return o.acc.scope === 'personal' && isShown(o); });
      var cats = spendByCat(ck), total = sum(cats, function (c) { return c.v; });
      var ms = monthsBack(6).map(function (k) { var p = persMonth(k); return { key: k, inc: p.inc, exp: p.exp }; });
      var bud = F().cats.filter(function (c) { return F().bud[c.id]; }).map(function (c) { var sp = (cats.filter(function (x) { return x.id === c.id; })[0] || { v: 0 }).v, lim = F().bud[c.id]; return { c: c, sp: sp, lim: lim, p: Math.round(sp / lim * 100) }; }).sort(function (a, b) { return b.p - a.p; });
      var recent = rowsAll('personal').slice(0, 6);
      return head('Resumen personal', 'Tus finanzas de ' + I.mlong(ck) + ', separadas del negocio.', persActs())
        + '<div class="grid">'
        + kpi('Saldo personal', I.count(scopeBal('personal')), 'wallet', 1, accs.length + (accs.length === 1 ? ' bolsillo' : ' bolsillos'))
        + kpi('Ingresos del mes', I.count(pm.inc), 'in', 2, pm.sueldo ? 'Incluye ' + copRaw(pm.sueldo) + ' del negocio' : '')
        + kpi('Gastos del mes', I.count(pm.exp), 'out', 3, prev.exp ? (pm.exp <= prev.exp ? 'Menos' : 'Más') + ' que el mes pasado (' + copRaw(prev.exp) + ')' : '')
        + kpi('Ahorro del mes', I.count(sv), 'target', 4, pm.inc ? rate + '% de tus ingresos' : 'Aún sin ingresos', sv < 0 ? 'neg' : '')
        + '<article class="card sg s8 rev" style="--d:5"><div class="flex sb wrap"><div><h2 class="ct">Ingresos vs gastos</h2><p class="sub">Velas de balance · toca o desliza para ver cada día</p></div><button class="btn sm ghost" data-act="nav" data-v="p-reporte">'+ico('chart')+'Reporte completo</button><div class="legend"><span><i style="background:var(--c1)"></i>Ingresos</span><span><i style="background:var(--c5)"></i>Gastos</span></div></div><div class="chartbox">' + bars(ms, 'personal') + '</div></article>'
        + '<article class="card sg s4 rev" style="--d:6"><h2 class="ct">Gastos por categoría</h2><div class="donutwrap">'
        + (cats.length ? I.donut(cats.slice(0, 6), total) + '<div class="lg">' + cats.slice(0, 6).map(function (c, i) { return '<div class="fx-lg"><i style="background:' + I.COLORS[i % 6] + '"></i><span>' + esc(c.ic) + ' ' + esc(c.k) + '</span><b class="num">' + Math.round(c.v / total * 100) + '%</b></div>'; }).join('') + '</div>' : empty('Sin gastos este mes', 'Registra tu primer gasto para ver la distribución.', '<button class="btn pri" data-act="addPTx" data-type="egreso">' + ico('plus') + 'Registrar gasto</button>')) + '</div></article>'
        + '<article class="card sg s6 rev" style="--d:7"><div class="flex sb"><h2 class="ct">Presupuesto del mes</h2><button class="btn sm ghost" data-act="nav" data-v="p-presup">Ver todo</button></div>'
        + (bud.length ? bud.slice(0, 5).map(function (b) { return '<div class="fx-bud"><div class="flex sb"><span>' + esc(b.c.ic) + ' <b>' + esc(b.c.name) + '</b></span><small class="num">' + copRaw(b.sp) + ' / ' + copRaw(b.lim) + '</small></div>' + bar(b.p) + '</div>'; }).join('') : empty('Aún no defines topes', 'Ponle un máximo mensual a Comida, Ocio o lo que quieras controlar.', '<button class="btn ghost" data-act="nav" data-v="p-presup">Definir presupuesto</button>')) + '</article>'
        + '<article class="card sg s6 rev" style="--d:8"><div class="flex sb"><h2 class="ct">Bolsillos personales</h2><button class="btn sm ghost" data-act="nav" data-v="p-cuentas">Gestionar</button></div><div class="ul">' + (accs.length ? accs.map(function (o) { return accRow(o); }).join('') : empty('Sin bolsillos', '', '<button class="btn pri" data-act="addAcc">Crear bolsillo</button>')) + '</div></article>'
        + '<article class="card sg s12 rev" style="--d:9"><div class="flex sb"><h2 class="ct">Últimos movimientos</h2><button class="btn sm ghost" data-act="nav" data-v="p-mov">Ver todos</button></div><div class="ul">' + (recent.length ? recent.map(function (r) { return rowHtml(r); }).join('') : empty('Todavía no hay movimientos personales', 'Registra un gasto o un ingreso. No se mezcla con tus clientes.', '<button class="btn pri" data-act="addPTx" data-type="egreso">' + ico('plus') + 'Registrar gasto</button>')) + '</div></article>'
        + '</div>';
    };

    /* ----- Movimientos personales y globales ----- */
    var pf = { type: 'todos', month: 'todos', cat: 'todos', acc: 'todos', scope: 'todos', q: '', from: '', to: '', dow: '', lim: 40 };
    function filtRows(all) {
      var q = pf.q.trim().toLowerCase();
      return rowsAll(all ? (pf.scope === 'negocio' ? 'negocio' : pf.scope === 'personal' ? 'personal' : 'all') : 'personal').filter(function (r) {
        if (all && pf.scope === 'personal' && r.scope === 'negocio') return false;
        if (pf.type !== 'todos' && r.type !== pf.type) return false;
        if (pf.month !== 'todos' && mkOf(r.date) !== pf.month) return false;
        if (pf.from && r.date < pf.from) return false;
        if (pf.to && r.date > pf.to) return false;
        if (pf.dow !== '' && pf.dow != null && new Date(r.date + 'T12:00:00').getDay() !== +pf.dow) return false;
        if (pf.cat !== 'todos' && r.catName !== pf.cat) return false;
        if (pf.acc !== 'todos' && (!r.acc || r.acc.id !== pf.acc)) return false;
        if (q && (r.title + ' ' + r.catName + ' ' + (r.code || '') + ' ' + (r.acc ? r.acc.name : '')).toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
    }
    function plist(all) {
      var l = filtRows(all), rows = l.slice(0, pf.lim);
      var inc = sum(l.filter(function (r) { return r.type === 'ingreso' && r.status !== 'Pendiente'; }), function (r) { return r.amount; }), exp = sum(l.filter(function (r) { return r.type === 'egreso' && r.status !== 'Pendiente'; }), function (r) { return r.amount; });
      return '<div class="fx-sum"><span>Ingresos <b class="in">' + cop(inc) + '</b></span><span>Gastos <b class="out">' + cop(exp) + '</b></span><span>Balance <b>' + cop(inc - exp) + '</b></span><span>' + l.length + ' apuntes</span></div>'
        + '<div class="ul dgl">' + (rows.length ? I.dgGroup(rows, function (r) { return r.date; }, function (r) { return r.status === 'Pendiente' || r.type === 'transf' ? 0 : (r.type === 'ingreso' ? r.amount : -r.amount); }, function (r) { return rowHtml(r, all); }) : empty('Sin resultados', 'Cambia los filtros o registra un movimiento.')) + '</div>'
        + (l.length > rows.length ? '<div class="more"><button class="btn ghost" data-act="pfMore">Ver más (' + (l.length - rows.length) + ')</button></div>' : '');
    }
    function pbar(all) {
      var base = rowsAll(all ? 'all' : 'personal');
      var months = Array.from(new Set(base.map(function (r) { return mkOf(r.date); }))).sort().reverse();
      var cats = Array.from(new Set(base.map(function (r) { return r.catName; }).filter(Boolean))).sort();
      var accs = F().acc.filter(function (a) { return all || a.scope === 'personal'; });
      return '<div class="tools"><label class="field" aria-label="Buscar">' + ico('search') + '<input data-fx="q" type="search" value="' + esc(pf.q) + '" placeholder="Buscar por concepto, categoría o código" autocomplete="off"></label>'
        + '<div class="chips">' + [['todos', 'Todo'], ['ingreso', 'Ingresos'], ['egreso', 'Gastos'], ['transf', 'Transferencias']].map(function (t) { return '<button class="chip' + (pf.type === t[0] ? ' on' : '') + '" data-act="pfSet" data-k="type" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>'
        + (all ? '<div class="chips">' + [['todos', 'Negocio + personal'], ['negocio', 'Negocio'], ['personal', 'Personal']].map(function (t) { return '<button class="chip' + (pf.scope === t[0] ? ' on' : '') + '" data-act="pfSet" data-k="scope" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' : '')
        + '<div class="drng" role="group" aria-label="Rango de fechas"><label><span>Desde</span><input type="date" data-fx="from" value="' + esc(pf.from) + '" max="' + esc(pf.to) + '"></label><label><span>Hasta</span><input type="date" data-fx="to" value="' + esc(pf.to) + '" min="' + esc(pf.from) + '"></label></div>'
        + (pf.dow !== '' ? '<button type="button" class="chip on" data-act="fxClearRange" aria-label="Quitar filtro de día de la semana">Solo ' + ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'][+pf.dow] + ' ✕</button>' : '')
        + '<select class="sel" data-fx="month" aria-label="Mes"><option value="todos">Todos los meses</option>' + months.map(function (m) { return '<option value="' + m + '"' + (pf.month === m ? ' selected' : '') + '>' + I.mlong(m) + '</option>'; }).join('') + '</select>'
        + '<select class="sel" data-fx="cat" aria-label="Categoría"><option value="todos">Todas las categorías</option>' + cats.map(function (c) { return '<option value="' + esc(c) + '"' + (pf.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>'
        + '<select class="sel" data-fx="acc" aria-label="Bolsillo"><option value="todos">Todos los bolsillos</option>' + accOptGroups(accs, pf.acc, 'Cuentas') + '</select></div>';
    }
    I.V['p-mov'] = function () {
      return head('Gastos e ingresos', 'Tu contabilidad personal con código único en cada apunte', '<button class="btn ghost" data-act="addXfer">' + ico('transfer') + 'Transferir</button><button class="btn ghost" data-act="addPTx" data-type="egreso">' + ico('out') + 'Gasto</button><button class="btn pri" data-act="addPTx" data-type="ingreso">' + ico('in') + 'Ingreso</button>')
        + '<article class="card sg rev" style="--d:1">' + pbar(false) + '<div id="pflist">' + plist(false) + '</div></article>';
    };
    I.V['g-mov'] = function () {
      return head('Todos los movimientos', 'Negocio y personal juntos, cada uno con su etiqueta', '<button class="btn ghost" data-act="addXfer">' + ico('transfer') + 'Transferir</button>')
        + '<article class="card sg rev" style="--d:1">' + pbar(true) + '<div id="pflist">' + plist(true) + '</div></article>';
    };
    /* 2.5.7 · desde una vela: abre Dinero ya filtrado por el rango de fechas */
    ACT.rpGoCats = function () {
      I.get.navigate('p-reporte');
      var n = 0, t = setInterval(function () { var e = document.getElementById('rp-cats'); if (e || ++n > 12) { clearInterval(t); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 120);
    };
    ACT.fxClearRange = function () { pf.from = ''; pf.to = ''; pf.dow = ''; pf.lim = 40; I.render(false); };
    I.fxRange = function (scope, from, to, dow) {
      var g = scope === 'global' || scope === 'todos';
      pf.type = 'todos'; pf.cat = 'todos'; pf.acc = 'todos'; pf.q = ''; pf.scope = 'todos'; pf.month = 'todos'; pf.from = from; pf.to = to; pf.dow = dow || ''; pf.lim = 40;
      var v = g && mode === 'global' ? 'g-mov' : 'p-mov';
      if (g && mode !== 'global') setMode('global'), v = 'g-mov';
      else if (!g && mode === 'negocio') { setMode('personal'); }
      if (I.ui.view === v) { I.render(false); window.scrollTo(0, 0); } else { I.get.navigate(v); }
    };
    ACT.fxDrill = function (el) { pf.from = ''; pf.to = ''; pf.dow = ''; pf.type = 'todos'; pf.cat = 'todos'; pf.acc = 'todos'; pf.q = ''; pf.scope = 'todos'; pf.month = el.dataset.m || 'todos'; pf.lim = 40; I.get.navigate(el.dataset.v || 'p-mov'); };
    ACT.pfSet = function (el) { pf[el.dataset.k] = el.dataset.v; pf.lim = 40; I.render(false); };
    ACT.pfMore = function () { pf.lim += 40; var l = $('#pflist'); if (l) l.innerHTML = plist(I.ui.view === 'g-mov'); };
    function pfUpdate() { var l = $('#pflist'); if (l) l.innerHTML = plist(I.ui.view === 'g-mov'); }
    document.addEventListener('input', function (e) { var t = e.target; if (t && t.dataset && t.dataset.fx === 'q') { pf.q = t.value; pf.lim = 40; pfUpdate(); } });
    document.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.dataset || !t.dataset.fx) return; var k = t.dataset.fx;
      if (k === 'month' || k === 'cat' || k === 'acc') { pf[k] = t.value; pf.lim = 40; pfUpdate(); }
      else if (k === 'from' || k === 'to') { pf[k] = t.value; pf.lim = 40; I.render(false); }
      else if (k === 'inbDay') { inb.day = t.value; inb.range = t.value ? 'day' : '7'; try { t.blur(); } catch (x) {} I.refreshPanel(); }
      else if (k === 'outDay') { out.day = t.value; try { t.blur(); } catch (x) {} I.refreshPanel(); }
    });

    /* ----- Bolsillos ----- */
    I.V['p-cuentas'] = function () {
      var bal = balances(), all = Object.keys(bal).map(function (k) { return bal[k]; });
      var negAll = all.filter(function (o) { return o.acc.scope === 'negocio' && !isCard(o.acc); }), perAll = all.filter(function (o) { return o.acc.scope === 'personal' && !isCard(o.acc); });
      var neg = negAll.filter(isShown), negOther = negAll.filter(function (o) { return !isShown(o); }), per = perAll.filter(isShown), perOther = perAll.filter(function (o) { return !isShown(o); });
      var tn = sum(negAll, function (o) { return o.bal; }), tp = sum(perAll, function (o) { return o.bal; });
      var xs = F().xf.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 8);
      var xr = xs.map(function (x) { var r = rowsAll('personal').filter(function (q) { return q.k === 'x' && q.id === x.id; })[0]; return r ? rowHtml(r, true) : ''; }).join('');
      var showNeg = mode === 'global';
      return head('Bolsillos', 'Dónde está tu dinero: negocio y personal, cada uno por separado', '<button class="btn ghost" data-act="addXfer">' + ico('transfer') + 'Transferir</button><button class="btn ghost" data-act="addAcc" data-k="credito">' + ico('card') + 'Nueva tarjeta</button><button class="btn pri" data-act="addAcc">' + ico('plus') + 'Nueva cuenta o banco</button>')
        + '<div class="grid">'
        + sumCard('Total en bolsillos', I.count(tn + tp), [
          showNeg ? { l: 'Negocio', v: cop(tn), s: neg.length + (neg.length === 1 ? ' cuenta' : ' cuentas'), ic: 'briefcase', t: '#fx-neg' } : { l: 'Negocio', v: cop(tn), s: 'Solo lectura', ic: 'briefcase', t: '#fx-biz' },
          { l: 'Personal', v: cop(tp), s: per.length + (per.length === 1 ? ' cuenta' : ' cuentas'), ic: 'person', t: '#fx-per' }
        ].concat(cardList('all').length ? [{ l: 'Deuda en tarjetas', v: cop(debtTotal('all')), s: cardList('all').length + (cardList('all').length === 1 ? ' tarjeta' : ' tarjetas'), ic: 'card', t: '#fx-cards', bad: debtTotal('all') > 0 }] : []))
        + (showNeg ? '<article id="fx-neg" class="card sg s6 rev fx-accs" style="--d:5"><div class="flex sb"><h2 class="ct">Negocio</h2><button class="btn sm ghost" data-act="accOrg">' + ico('gear') + 'Organizar</button></div>' + (neg.length ? accGrid(neg, 1) : empty('Sin bolsillos fijados', 'Fija los que quieras ver aquí.', '<button class="btn pri" data-act="accOrg">Elegir cuentas</button>')) + moreAcc(negOther, 'Más cuentas del negocio') + '</article>' : '')
        + '<article id="fx-per" class="card sg ' + (showNeg ? 's6' : 's12') + ' rev fx-accs" style="--d:6"><div class="flex sb"><h2 class="ct">Personal</h2><button class="btn sm ghost" data-act="accOrg">' + ico('gear') + 'Organizar</button></div>' + (per.length ? accGrid(per, 1) : empty('Sin cuentas fijadas', 'Fija Efectivo, Nequi, Bancolombia o las que uses.', '<button class="btn pri" data-act="accOrg">Elegir cuentas</button>')) + moreAcc(perOther, 'Más cuentas') + '</article>'
        + (showNeg || perAll.some(function (o) { return isCobro(o.acc); }) ? cobSection(7) : '')
        + cardsSection(showNeg ? 'all' : 'personal', 6)
        + (!showNeg ? '<article id="fx-biz" class="card sg s12 rev" style="--d:7"><div class="flex sb"><div><h2 class="ct">Dinero del negocio</h2><p class="sub">Solo lectura. Para recibir tu sueldo, usa «Transferir».</p></div><b class="num">' + cop(tn) + '</b></div></article>' : '')
        + '<article class="card sg s12 rev" style="--d:8"><div class="flex sb"><div><h2 class="ct">Transferencias internas</h2><p class="sub">Mover dinero entre bolsillos no cuenta como ingreso ni gasto</p></div><button class="btn sm ghost" data-act="addXfer">Nueva</button></div><div class="ul">' + (xr || empty('Aún no hay transferencias', 'Cuando te pagues el sueldo desde el negocio, regístralo aquí.', '<button class="btn pri" data-act="addXfer">' + ico('transfer') + 'Registrar transferencia</button>')) + '</div></article>'
        + '</div>';
    };

    /* ----- Presupuesto personal ----- */
    I.V['p-presup'] = function () {
      var ck = curMK(), sp = spendByCat(ck), spm = {}; sp.forEach(function (x) { spm[x.id] = x.v; });
      var cats = F().cats.filter(function (c) { return (c.scope === 'personal' || c.scope === 'ambos') && c.kind !== 'ingreso'; });
      var rows = cats.map(function (c) { var s = spm[c.id] || 0, lim = F().bud[c.id] || 0; return { c: c, s: s, lim: lim, p: lim ? Math.round(s / lim * 100) : 0 }; }).sort(function (a, b) { return (b.lim ? 1 : 0) - (a.lim ? 1 : 0) || b.p - a.p || b.s - a.s; });
      var tl = sum(rows, function (r) { return r.lim; }), ts = sum(rows.filter(function (r) { return r.lim; }), function (r) { return r.s; }), tp = tl ? Math.round(ts / tl * 100) : 0;
      return head('Presupuesto personal', 'Topes mensuales por categoría en ' + I.mlong(ck), '<button class="btn ghost" data-act="panel" data-p="categorias">' + ico('tag') + 'Categorías</button>')
        + '<div class="grid"><article class="card sg s12 rev" style="--d:1"><div class="flex sb wrap"><div><h2 class="ct">Total presupuestado</h2><p class="sub">' + (tl ? copRaw(ts) + ' gastados de ' + copRaw(tl) : 'Aún no defines topes') + '</p></div><b class="num fx-big ' + (tl ? pctCls(tp) : '') + '">' + (tl ? tp + '%' : '—') + '</b></div>' + (tl ? bar(tp) : '') + '</article>'
        + rows.map(function (r, i) {
          return '<article class="card sg s4 rev fx-bcard" style="--d:' + (2 + i % 6) + '"><div class="flex sb"><div class="fx-bh">' + tile(r.c.ic, 38) + '<div><b>' + esc(r.c.name) + '</b><small>' + esc(r.c.code) + '</small></div></div><button class="iconbtn sm" data-act="setBud" data-id="' + esc(r.c.id) + '" aria-label="Definir tope de ' + esc(r.c.name) + '" data-tip="' + (r.lim ? 'Cambiar tope' : 'Definir tope') + '">' + ico(r.lim ? 'edit' : 'plus') + '</button></div>'
            + '<div class="fx-bn"><b class="num">' + cop(r.s) + '</b><small>' + (r.lim ? 'de ' + copRaw(r.lim) : 'sin tope') + '</small></div>'
            + (r.lim ? bar(r.p) + '<small class="fx-rem ' + pctCls(r.p) + '">' + (r.s > r.lim ? 'Te pasaste por ' + copRaw(r.s - r.lim) : 'Te quedan ' + copRaw(r.lim - r.s) + ' · ' + r.p + '%') + '</small>' : '<small class="fx-rem">Toca el lápiz para definir un máximo mensual</small>') + '</article>';
        }).join('') + '</div>';
    };

    /* ----- Vista global ----- */
    I.V['g-resumen'] = function () {
      var ck = curMK(), b = bizMonth(ck), p = persMonth(ck), dr = draws(ck), util = b.inc - b.exp, patr = scopeBal('negocio') + scopeBal('personal');
      var ms = monthsBack(6).map(function (k) { var bb = bizMonth(k), pp = persMonth(k); return { key: k, inc: bb.inc + pp.extra, exp: bb.exp + pp.exp }; });
      var bal = balances(), all = Object.keys(bal).map(function (k) { return bal[k]; });
      var it = inboxItems('all').open.filter(function (x) { return x.date <= addD(today(), 7); }).slice(0, 5);
      var flow = [['Ingresos del negocio', b.inc, 'in'], ['Egresos del negocio', -b.exp, 'out'], ['Utilidad del negocio', util, util < 0 ? 'out' : 'in'], ['Retirado como sueldo', -dr, 'tf'], ['Otros ingresos personales', p.extra, 'in'], ['Gastos personales', -p.exp, 'out']];
      var net = util - dr + p.extra - p.exp + dr; /* el sueldo no se resta dos veces: sale del negocio y entra a personal */
      return head('Vista global', 'Negocio y finanzas personales juntos en ' + I.mlong(ck), '<button class="btn ghost" data-act="addXfer">' + ico('transfer') + 'Transferir</button>')
        + '<div class="grid">'
        + kpi('Patrimonio en bolsillos', I.count(patr), 'wallet', 1, 'Negocio ' + copRaw(scopeBal('negocio')) + ' · Personal ' + copRaw(scopeBal('personal')))
        + kpi('Utilidad del negocio', I.count(util), 'briefcase', 2, 'Este mes', util < 0 ? 'neg' : '')
        + kpi('Gastos personales', I.count(p.exp), 'person', 3, 'Este mes')
        + kpi('Sueldo retirado', I.count(dr), 'transfer', 4, util > 0 ? Math.round(dr / util * 100) + '% de la utilidad' : 'Este mes')
        + '<article class="card sg s8 rev" style="--d:5"><div class="flex sb wrap"><div><h2 class="ct">Flujo consolidado</h2><p class="sub">Ingresos y gastos de todo, sin contar transferencias entre bolsillos</p></div><div class="legend"><span><i style="background:var(--c1)"></i>Ingresos</span><span><i style="background:var(--c5)"></i>Gastos</span></div></div><div class="chartbox">' + bars(ms, 'global') + '</div></article>'
        + '<article class="card sg s4 rev" style="--d:6"><h2 class="ct">Cómo se movió el mes</h2><div class="fx-flow">' + flow.map(function (f) { return '<div class="fx-fl"><span>' + f[0] + '</span><b class="num ' + f[2] + '">' + cop(f[1]) + '</b></div>'; }).join('') + '<div class="fx-fl tot"><span>Resultado del mes</span><b class="num ' + (net < 0 ? 'out' : 'in') + '">' + cop(net) + '</b></div></div></article>'
        + '<article class="card sg s6 rev" style="--d:7"><div class="flex sb"><h2 class="ct">Bolsillos</h2><button class="btn sm ghost" data-act="nav" data-v="p-cuentas">Gestionar</button></div><div class="ul">' + all.map(function (o) { return accRow(o); }).join('') + '</div></article>'
        + '<article class="card sg s6 rev" style="--d:8"><div class="flex sb"><h2 class="ct">Pendientes próximos</h2><button class="btn sm ghost" data-act="panel" data-p="inbox">Abrir buzón</button></div><div class="ul">' + (it.length ? it.map(inboxRow).join('') : empty('Nada pendiente en los próximos días', 'Cuando tengas cobros, pagos o tareas aparecerán aquí.')) + '</div></article>'
        + '</div>';
    };

    /* ----- Extra en el Resumen del negocio ----- */
    var r0 = I.V.resumen;
    I.V.resumen = function () {
      var h = r0(); if (mode !== 'negocio' || !F().acc.length) return h;
      var neg = scopeBal('negocio'), dr = draws(curMK()), b = bizMonth(curMK()), util = b.inc - b.exp;
      var ex = '<article class="card sg s12 rev fx-bizx" style="--d:9"><div class="flex sb wrap"><div><h2 class="ct">Bolsillos del negocio y retiros</h2><p class="sub">Lo que tienes en el negocio y lo que te has pagado este mes</p></div><button class="btn sm ghost" data-act="addXfer">' + ico('transfer') + 'Pagarme sueldo</button></div>'
        + '<div class="pn-kpis">' + I.pnK('Disponible en negocio', cop(neg), neg < 0 ? 'bad' : '') + I.pnK('Utilidad del mes', cop(util), util < 0 ? 'bad' : '') + I.pnK('Retirado a personal', cop(dr), '') + '</div></article>';
      var i = h.lastIndexOf('</div>'); return i < 0 ? h : h.slice(0, i) + ex + h.slice(i);
    };
    E.quickTop = function () {
      if (mode === 'personal') return '<button data-act="addPTx" data-type="egreso" role="menuitem">' + ico('out') + 'Registrar gasto</button><button data-act="addPTx" data-type="ingreso" role="menuitem">' + ico('in') + 'Registrar ingreso</button><button data-act="addXfer" role="menuitem">' + ico('transfer') + 'Transferir entre bolsillos</button><button data-act="addCat" role="menuitem">' + ico('tag') + 'Nueva categoría</button><button data-act="nav" data-v="p-reporte" role="menuitem">' + ico('chart') + 'Reportes y PDF</button>';
      if (mode === 'global') return '<button data-act="addTx" data-type="ingreso" role="menuitem">' + ico('in') + 'Ingreso del negocio</button><button data-act="addTx" data-type="egreso" role="menuitem">' + ico('out') + 'Egreso del negocio</button><button data-act="addPTx" data-type="egreso" role="menuitem">' + ico('out') + 'Gasto personal</button><button data-act="addXfer" role="menuitem">' + ico('transfer') + 'Transferir entre bolsillos</button>';
      return '<button data-act="addClient" role="menuitem">' + ico('users') + 'Nuevo cliente</button><button data-act="addTx" data-type="ingreso" role="menuitem">' + ico('in') + 'Registrar ingreso</button><button data-act="addTx" data-type="egreso" role="menuitem">' + ico('out') + 'Registrar egreso</button><button data-act="addXfer" role="menuitem">' + ico('transfer') + 'Pagarme sueldo</button><button data-act="quickTask" role="menuitem">' + ico('check') + 'Tarea de hoy</button>';
    };

    /* ====================================================================
       TARJETAS DE CRÉDITO · cupo, corte, pago, cuotas y cuota de manejo
       ==================================================================== */
    function mDiff(a, b) { return (+a.slice(0, 4) - +b.slice(0, 4)) * 12 + (+a.slice(5, 7) - +b.slice(5, 7)); }
    function nextOcc(day, from) {
      from = from || today(); var y = +from.slice(0, 4), m = +from.slice(5, 7) - 1, i;
      for (i = 0; i < 3; i++) { var dim = new Date(y, m + 1, 0).getDate(), iso = y + '-' + pad(m + 1) + '-' + pad(Math.min(day, dim)); if (iso >= from) return iso; m++; if (m > 11) { m = 0; y++; } }
      return from;
    }
    function afterDay(date, day) {
      var y = +date.slice(0, 4), m = +date.slice(5, 7) - 1, i;
      for (i = 0; i < 4; i++) { var dim = new Date(y, m + 1, 0).getDate(), iso = y + '-' + pad(m + 1) + '-' + pad(Math.min(day, dim)); if (iso > date) return iso; m++; if (m > 11) { m = 0; y++; } }
      return date;
    }
    function prevOcc(day, from) {
      from = from || today(); var y = +from.slice(0, 4), m = +from.slice(5, 7) - 1, i;
      for (i = 0; i < 3; i++) { var dim = new Date(y, m + 1, 0).getDate(), iso = y + '-' + pad(m + 1) + '-' + pad(Math.min(day, dim)); if (iso <= from) return iso; m--; if (m < 0) { m = 11; y--; } }
      return from;
    }
    /* el límite de pago SIEMPRE cae después del corte: corte 15 dic + día 5 → 5 ene */
    function cardDue(a) {
      if (!a.due) return ''; if (!a.cut) return nextOcc(a.due);
      var d = afterDay(prevOcc(a.cut), a.due); if (d >= today()) return d;
      return afterDay(nextOcc(a.cut), a.due);
    }
    function dleft(iso) { return I.diffDays(iso, today()); }
    function instOf(id) { return (F().binst || {})[id] || 1; }
    function cardPurch(id) {
      var l = [];
      F().ptx.forEach(function (x) { if (x.acc === id && x.type === 'egreso' && done(x)) l.push({ a: x.amount, d: x.date, n: x.inst || 1 }); });
      S.transactions.forEach(function (x) { if (x.account === id && x.type === 'egreso' && done(x)) l.push({ a: x.amount, d: x.date, n: instOf(x.id) }); });
      return l;
    }
    /* Motor de extractos: cada compra cae en el primer corte >= su fecha y se paga el día límite
       posterior a ese corte. Las cuotas se reparten corte a corte. Los abonos pagan lo más antiguo primero. */
    function cardInfo(id, bal) {
      var a = accById(id), b = bal || balances()[id], t = today();
      var c = { acc: a, debt: 0, limit: 0, avail: 0, util: 0, exig: 0, over: 0, unb: 0, min: 0, rec: 0, recPct: 0, stm: [], first: null, nextUnb: null, deferred: 0, cuotas: 0 };
      if (!a || !b) return c;
      var lim = a.limit || 0, B = {}, i, k;
      function bk(cut, due) { var key = cut + '|' + due; return B[key] || (B[key] = { cut: cut, due: due, tot: 0, inst: 0 }); }
      function dueOf(cut) { return a.due ? afterDay(cut, a.due) : ''; }
      function cutAfter(cut, ref) { return a.cut ? afterDay(cut, a.cut) : I.addMonths(cut, 1); }
      cardPurch(id).forEach(function (p) {
        var n = Math.max(1, p.n || 1), base = a.cut ? nextOcc(a.cut, p.d) : p.d, per = Math.floor(p.a / n), cut = base;
        for (k = 0; k < n; k++) {
          var amt = per + (k === 0 ? p.a - per * n : 0), bb = bk(cut, dueOf(cut)); bb.tot += amt; if (n > 1) bb.inst += amt;
          cut = cutAfter(cut);
        }
      });
      if (b.open < 0) bk('0000-01-01', a.due ? nextOcc(a.due) : '').tot += -b.open;
      var pay = 0;
      F().xf.forEach(function (x) { if (x.to === id) pay += x.amount; if (x.from === id) pay -= x.amount; });
      F().ptx.forEach(function (x) { if (x.acc === id && x.type === 'ingreso' && done(x)) pay += x.amount; });
      S.transactions.forEach(function (x) { if (x.account === id && x.type === 'ingreso' && done(x)) pay += x.amount; });
      var list = Object.keys(B).map(function (q) { return B[q]; }).sort(function (x, y) { return (x.due || '9999').localeCompare(y.due || '9999') || x.cut.localeCompare(y.cut); });
      var debt = 0, ex = 0, ov = 0, unb = 0, instB = 0;
      list.forEach(function (s2) {
        var take = Math.min(Math.max(0, pay), s2.tot); pay -= take; s2.amt = s2.tot - take; s2.instAmt = Math.min(s2.inst, s2.amt); s2.billed = s2.cut <= t; s2.over = s2.billed && !!s2.due && s2.due < t;
        if (s2.amt <= 0) return; debt += s2.amt; c.stm.push(s2);
        if (s2.billed) { ex += s2.amt; instB += s2.instAmt; if (s2.over) ov += s2.amt; if (!c.first) c.first = s2; } else { unb += s2.amt; if (!c.nextUnb) c.nextUnb = s2; }
      });
      c.debt = debt; c.limit = lim; c.avail = lim ? Math.max(0, lim - debt) : 0; c.util = lim ? Math.round(debt / lim * 100) : 0;
      c.exig = ex; c.over = ov; c.unb = unb; c.deferred = unb; c.cuotas = instB;
      c.min = ex ? Math.min(ex, Math.round(instB + 0.05 * Math.max(0, ex - instB))) : 0;
      function recFor(amount) { if (amount <= 0) return 0; var r = Math.max(c.min, Math.round(amount * .5), debt - Math.round(lim * .3)); return Math.min(amount, Math.ceil(r / 1000) * 1000); }
      c.rec = ex > 0 ? recFor(ex) : (c.nextUnb ? recFor(c.nextUnb.amt) : 0);
      c.recPct = debt ? Math.round(c.rec / debt * 100) : 0;
      c.state = !debt ? 'zero' : ov > 0 ? 'mora' : ex > 0 ? 'pagar' : 'alDia';
      return c;
    }
    function cardCheck(id, amt, back) {
      var a = accById(id); if (!isCard(a) || !a.limit) return '';
      var c = cardInfo(id); if (amt > c.avail + (back || 0)) return 'Supera el cupo disponible de ' + a.name + ' (' + copRaw(c.avail + (back || 0)) + '). Edita el cupo o abona primero.';
      return '';
    }
    function debtTotal(scope) { var b = balances(); return sum(Object.keys(b).filter(function (k) { return isCard(b[k].acc) && (scope === 'all' || b[k].acc.scope === scope); }), function (k) { return Math.max(0, -b[k].bal); }); }
    function cardList(scope) { return F().acc.filter(function (a) { return isCard(a) && (scope === 'all' || a.scope === scope); }); }
    var CCK = 'euko-ccok';
    function ccOkSet() { try { return JSON.parse(localStorage.getItem(CCK) || '{}') || {}; } catch (e) { return {}; } }
    ACT.ccOk = function (el) { var s = ccOkSet(), k = el.dataset.k; if (k) { s[k] = 1; try { localStorage.setItem(CCK, JSON.stringify(s)); } catch (e) {} } badges(); I.refreshPanel(); };
    function nextDueDate(a) { /* próximo límite de pago futuro, aunque no haya nada por pagar */
      if (!a.due) return ''; if (!a.cut) return nextOcc(a.due);
      var d = afterDay(prevOcc(a.cut), a.due); return d >= today() ? d : afterDay(nextOcc(a.cut), a.due);
    }
    function cardInbox(scope, push) {
      var dis = ccOkSet();
      F().acc.forEach(function (a) {
        if (!isCard(a) || (scope !== 'all' && scope !== a.scope)) return;
        var c = cardInfo(a.id), f = c.first, d, cd;
        if (f && f.due) {
          push({ key: 'cc' + a.id + f.due, date: f.over ? f.due : addD(f.due, -5), show: f.due, rem: f.over ? 0 : 1, dir: 'pagar', scope: a.scope, title: (f.over ? 'Pago vencido de ' : 'Pago de tarjeta ') + a.name, sub: (f.over ? 'Venció hace ' + (-dleft(f.due)) + ' d' : (dleft(f.due) === 0 ? 'Límite de pago hoy' : 'Límite de pago en ' + dleft(f.due) + ' d')) + ' · mínimo ' + copRaw(Math.min(c.min, f.amt)) + ' · extracto ' + copRaw(f.amt), amt: f.amt, ic: 'card', act: 'editAcc', id: a.id, btn: ['ccAbonar', 'Abonar', 'exig'] });
        } else {
          d = nextDueDate(a);
          if (d && !dis[a.id + d]) push({ key: 'ccz' + a.id + d, date: addD(d, -5), show: d, rem: 1, dir: 'tarea', scope: a.scope, title: c.debt ? 'Estás al día con ' + a.name : '¡Paz y salvo con ' + a.name + '!', sub: c.debt ? 'Nada por pagar el ' + fdate(d) + (c.nextUnb ? ' · por facturar ' + copRaw(c.unb) + ' (se paga el ' + fdate(c.nextUnb.due) + ')' : '') : 'No debes nada. Cupo disponible ' + copRaw(c.avail), amt: 0, ic: 'tick', act: 'editAcc', id: a.id, btn: ['ccOk', 'Entendido', a.id + d] });
        }
        if (a.cut && c.debt > 0) {
          cd = nextOcc(a.cut);
          push({ key: 'ccc' + a.id + cd, date: addD(cd, -5), show: cd, rem: 1, dir: 'pagar', scope: a.scope, title: 'Corte de ' + a.name + (dleft(cd) === 0 ? ' hoy' : ' en ' + dleft(cd) + ' d'), sub: 'Abona ' + copRaw(c.rec) + ' (' + c.recPct + '% de lo que debes) para llegar al corte con buen manejo', amt: c.rec, ic: 'card', act: 'editAcc', id: a.id, btn: ['ccAbonar', 'Abonar', 'rec'] });
        }
      });
    }
    ACT.ccAbonar = function (el) {
      var a = accById(el.dataset.id); if (!a) return; var c = cardInfo(a.id);
      var amt = el.dataset.v === 'rec' ? (c.rec || c.debt) : el.dataset.v === 'min' ? (c.min || c.debt) : el.dataset.v === 'tot' ? c.debt : (c.first ? c.first.amt : (c.exig || c.debt));
      var from = a.pay && accById(a.pay) && !isCard(accById(a.pay)) ? a.pay : (F().acc.filter(function (x) { return !isCard(x) && x.scope === a.scope; })[0] || {}).id;
      I.closeQuick();
      I.openOverlay(xferForm({ from: from, to: a.id, amount: amt, note: 'Abono a tarjeta ' + a.name }));
    };
    ACT.ccSpend = function (el) {
      var a = accById(el.dataset.id); if (!a) return; I.closeQuick();
      if (a.scope === 'personal') { I.openOverlay(ptxForm({ acc: a.id }, 'egreso')); return; }
      if (ACT.addTx) { ACT.addTx({ dataset: { type: 'egreso' } }); setTimeout(function () { var s = document.querySelector('select[name=account]'); if (s) { s.value = a.id; s.dispatchEvent(new Event('change', { bubbles: true })); } }, 60); }
    };
    /* vista previa en vivo de la tarjeta mientras se crea o edita */
    var ccRaf = 0;
    function ccPrev(f) {
      var w = f.querySelector('[data-ccprev]'); if (!w) return; var g = function (n) { var el = f.elements[n]; return el ? el.value : ''; }, col = f.querySelector('input[name=color]:checked');
      var id = f.dataset.id, old = id ? accById(id) : null, open = I.numOnly(g('open'));
      var a = { id: id, kind: g('kind'), vis: g('vis'), ent: I.resolveEnt(g('ent')), name: g('name'), code: g('code'), ic: (f.querySelector('input[name=ic]:checked') || {}).value || '', holder: g('holder').toUpperCase(), last4: g('last4').replace(/\D/g, '').slice(0, 4), exp: g('exp'), net: g('net'), color: col ? col.value : '' };
      var bal = a.kind === 'credito' ? 0 : (old ? prevBal(old) - (old.open || 0) + open : open);
      f.dataset.vis = accVis(a); w.innerHTML = accFace(a, { cls: 'prev', bal: bal });
    }
    ['input', 'change', 'click'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var t = e.target; if (!t || !t.closest) return; var f = t.closest('form[data-form=acc]'); if (!f) return;
        if (ev === 'input' && t.name === 'exp') { var d = t.value.replace(/\D/g, '').slice(0, 4); t.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; }
        if (ev === 'input' && t.name === 'last4') t.value = t.value.replace(/\D/g, '').slice(0, 4);
        cancelAnimationFrame(ccRaf); ccRaf = requestAnimationFrame(function () { setTimeout(function () { ccPrev(f); }, 0); });
      }, true);
    });
    /* inclinación 3D y brillo que sigue al puntero */
    (function () {
      var cur = null;
      document.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return; var c = e.target.closest && e.target.closest('.ccf');
        if (cur && cur !== c) { cur.classList.remove('hov'); cur.style.removeProperty('--rx'); cur.style.removeProperty('--ry'); }
        cur = c; if (!c) return; var b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
        c.classList.add('hov'); c.style.setProperty('--rx', ((.5 - y) * 14).toFixed(2) + 'deg'); c.style.setProperty('--ry', ((x - .5) * 18).toFixed(2) + 'deg'); c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      }, { passive: true });
      document.addEventListener('pointerleave', function () { if (cur) { cur.classList.remove('hov'); cur.style.removeProperty('--rx'); cur.style.removeProperty('--ry'); cur = null; } }, true);
    })();
    ACT.accKind = function (el) {
      var f = el.closest('form'); if (!f) return; var cc = el.dataset.v === 'credito';
      f.elements.kind.value = cc ? 'credito' : 'cuenta'; f.classList.toggle('cc-mode', cc);
      f.querySelectorAll('[data-act=accKind]').forEach(function (b) { b.classList.toggle('on', b === el); });
    };
    /* campo de cuotas: solo si el bolsillo elegido es una tarjeta */
    document.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.name || (t.name !== 'acc' && t.name !== 'account')) return;
      var f = t.closest('form'); if (!f) return; var w = f.querySelector('.cc-inst'); if (!w) return;
      w.hidden = !isCard(accById(t.value));
    });
    /* cuota de manejo automática (una vez por mes, sin duplicar) */
    document.addEventListener('input', function (e) {
      var t = e.target; if (!t || (t.name !== 'cut' && t.name !== 'due')) return; var f = t.closest('form'), h = f && f.querySelector('#ccprev'); if (!h) return;
      var c = +f.elements.cut.value, d = +f.elements.due.value; if (!(c >= 1 && c <= 31 && d >= 1 && d <= 31)) return;
      var nc = nextOcc(c), nd = afterDay(nc, d); h.innerHTML = 'Próximo corte: <b>' + fdate(nc) + '</b> → pagar antes del <b>' + fdate(nd) + '</b>';
    });
    function postFees() {
      var t = today(), cur = curMK(), added = 0;
      F().acc.forEach(function (a) {
        if (!isCard(a) || !a.fee || !a.feeDay) return;
        var since = a.feeSince || cur, mk = since, guard = 0;
        while (mk <= cur && guard++ < 60) {
          var day = Math.min(a.feeDay, new Date(+mk.slice(0, 4), +mk.slice(5, 7), 0).getDate()), iso = mk + '-' + pad(day), id = 'fee-' + a.id + '-' + mk.replace('-', '');
          if (iso <= t) {
            if (a.scope === 'personal') { if (!F().ptx.some(function (x) { return x.id === id; })) { F().ptx.push({ id: id, type: 'egreso', date: iso, amount: a.fee, cat: 'c-otr', concept: 'Cuota de manejo · ' + a.name, acc: a.id, code: genCode('PER', usedCodes()), status: 'Completado', paidAt: '', inst: 1 }); added++; } }
            else if (!S.transactions.some(function (x) { return x.id === id; })) { S.transactions.push({ id: id, type: 'egreso', date: iso, amount: a.fee, category: 'Otros', concept: 'Cuota de manejo · ' + a.name, clientId: '', status: 'Completado', method: '', entity: '', installments: 0, code: genCode('NEG', usedCodes()), account: a.id }); added++; }
          }
          var y = +mk.slice(0, 4), m = +mk.slice(5, 7) + 1; if (m > 12) { m = 1; y++; } mk = y + '-' + pad(m);
        }
      });
      if (added) { try { I.save(); I.render(false); I.toast('Cuota de manejo registrada en tu tarjeta'); } catch (e) {} }
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(postFees, 800); });
    setTimeout(postFees, 1400); setInterval(postFees, 30 * 60 * 1000);

    function dueLine(c) {
      var fi = c.first, a = c.acc;
      if (fi) return '<b class="' + (fi.over ? 'bad' : '') + '">' + (fi.over ? 'Pago vencido: ' : 'Pagar ') + copRaw(fi.amt) + '</b>' + (fi.due ? (fi.over ? ' · venció el ' : ' antes del ') + fdate(fi.due) + (fi.over ? '' : ' · en ' + dleft(fi.due) + ' d') : '');
      if (!c.debt) return '<b class="good">✅ Paz y salvo</b> · no debes nada';
      return '<b class="good">Al día</b> · nada por pagar ahora';
    }

    /* ===== tarjeta de crédito visual: color del banco, chip, número, titular, vence y red ===== */
    function hexRgb(h) { h = String(h || '').replace('#', ''); if (h.length !== 6) return null; var n = parseInt(h, 16); return isNaN(n) ? null : [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    function lum(c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }
    function hslHex(h, s, l) { s /= 100; l /= 100; var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l), f = function (n) { var v = l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return ('0' + Math.round(v * 255).toString(16)).slice(-2); }; return '#' + f(0) + f(8) + f(4); }
    function accEnt(a) { var raw = a && a.ent ? I.resolveEnt(a.ent) : ''; return raw ? (I.entById(raw) || null) : null; }
    function accColor(a) {
      if (a && /^#[0-9a-fA-F]{6}$/.test(a.color || '')) return a.color;
      var e = accEnt(a);
      if (e) { var bg = hexRgb(e.bg), fg = hexRgb(e.fg); return (bg && lum(bg) < 0.14 && fg && lum(fg) > 0.15) ? e.fg : e.bg; }
      if (a && a.ent) { var h = 0, v = String(a.ent); for (var i = 0; i < v.length; i++) h = (h * 31 + v.charCodeAt(i)) >>> 0; return hslHex(h % 360, 55, 46); }
      var v = accVis(a || {}); return v === 'cash' ? '#9a6a43' : v === 'pocket' ? '#4a6fa5' : '#5b7cff';
    }
    function accVis(a) {
      if (!a) return 'card'; if (a.kind === 'credito') return 'card'; if (a.vis === 'card' || a.vis === 'cash' || a.vis === 'pocket') return a.vis;
      if (a.ent) return 'card'; if (a.code === 'EFE' || a.ic === '💵' || /efectivo|caja|cash/i.test(a.name || '')) return 'cash'; return 'pocket';
    }
    function prevBal(a) { if (!a || !a.id) return Math.max(0, a && a.open || 0); var b = balances()[a.id]; return b ? b.bal : (a.open || 0); }
    var CC_COLORS = ['#5b7cff', '#820AD1', '#E6007E', '#CC0000', '#FF5A00', '#FDDA24', '#00A94F', '#0F7B5C', '#0A3A8C', '#1B1B1F'];
    function ccNet(n) {
      return n === 'visa' ? '<i class="ccf-visa">VISA</i>' : n === 'mc' ? '<i class="ccf-mc"><b></b><b></b></i>' : n === 'amex' ? '<i class="ccf-amex">AMEX</i>' : '';
    }
    function ccFace(a, o) {
      o = o || {}; var col = accColor(a), rgb = hexRgb(col), lt = rgb && lum(rgb) > 0.6, e = accEnt(a);
      var last = /^\d{4}$/.test(a.last4 || '') ? a.last4 : '••••', bank = e ? e.n : (a.ent ? I.entName(a.ent) : (a.name || 'Tu banco'));
      return '<div class="ccf' + (lt ? ' lt' : '') + (o.cls ? ' ' + o.cls : '') + '" style="--cc:' + col + '" data-ccf>'
        + '<div class="ccf-t">' + lead(a, 32) + '<b class="ccf-bk">' + esc(bank) + '</b><svg class="ccf-nfc" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8.5a5 5 0 0 1 0 7M10.5 6a8.5 8.5 0 0 1 0 12M14 3.5a12 12 0 0 1 0 17"/></svg></div>'
        + '<div class="ccf-m"><span class="ccf-chip"><i></i><i></i><i></i></span></div>'
        + '<div class="ccf-n num">•••• •••• •••• ' + esc(last) + '</div>'
        + '<div class="ccf-b"><div><small>Titular</small><b>' + esc(a.holder || (/prev/.test(o.cls || '') ? 'NOMBRE DEL TITULAR' : String(a.name || '').toUpperCase())) + '</b></div><div><small>Vence</small><b>' + esc(a.exp || (/prev/.test(o.cls || '') ? 'MM/AA' : '••/••')) + '</b></div><span class="ccf-net">' + ccNet(a.net) + '</span></div></div>';
    }

    /* ===== billetera de efectivo y bolsillo con billetes (se llenan según el saldo) ===== */
    var BILLS = [[100000, '#3f9d6a', '#2b7a50'], [50000, '#9a62c8', '#6f3f9c'], [20000, '#ec9a45', '#c4701f'], [10000, '#d4505a', '#a52f3a'], [5000, '#b27553', '#85503a'], [2000, '#6d97c4', '#4a729c']];
    function billsFor(n) {
      var out = [], r = Math.max(0, Math.floor(n || 0)), total = 0;
      BILLS.forEach(function (b) { while (r >= b[0] && total < 400) { out.push(b); r -= b[0]; total++; } });
      var c1 = Math.floor(r / 1000); r -= c1 * 1000; var c5 = Math.floor(r / 500); r -= c5 * 500;
      return { shown: out.slice(0, 6), count: total, coins: c1 + c5, c1: c1, c5: c5, rest: r };
    }
    var svgN = 0;
    function shade(hex, f) { var c = hexRgb(hex) || [120, 90, 60], t = f < 0 ? 0 : 255, k = Math.abs(f); return '#' + c.map(function (v) { var x = Math.round(v + (t - v) * k); return ('0' + Math.max(0, Math.min(255, x)).toString(16)).slice(-2); }).join(''); }
    function fnum(n) { return Math.round(n * 10) / 10; }
    var SVN = 0;
    /* billete colombiano estilizado: degradado, guilloche, retrato, holograma, hilo de seguridad y denominación */
    function billSvg(b, k, n, cx, base, u) {
      var m = (n - 1) / 2, d = k - m, ang = n > 1 ? d * 6 : 0, val = b[0], lab = (val / 1000) + '.000', id = u + 'b' + k;
      var c1 = shade(b[1], .2), c2 = shade(b[2], -.1), W = 124, H = 58;
      return '<g class="bill" transform="translate(' + fnum(cx + d * 11) + ' ' + base + ') rotate(' + ang.toFixed(1) + ')">'
        + '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset=".55" stop-color="' + b[1] + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>'
        + '<pattern id="' + id + 'p" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="3.6" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".6"/><circle cx="4.5" cy="4.5" r="1.8" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width=".5"/></pattern>'
        + '<linearGradient id="' + id + 'h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ff"/><stop offset=".5" stop-color="#f9f"/><stop offset="1" stop-color="#ff9"/></linearGradient></defs>'
        + '<rect x="' + -W / 2 + '" y="' + -H + '" width="' + W + '" height="' + (H + 40) + '" rx="4.5" fill="url(#' + id + 'g)" stroke="rgba(0,0,0,.3)" stroke-width=".8"/>'
        + '<rect x="' + (-W / 2 + 3.5) + '" y="' + (-H + 3.5) + '" width="' + (W - 7) + '" height="' + (H - 7) + '" rx="2.5" fill="url(#' + id + 'p)" stroke="#fff" stroke-opacity=".42" stroke-width=".8"/>'
        + '<ellipse cx="-34" cy="' + (-H / 2) + '" rx="15.5" ry="19.5" fill="#fff" fill-opacity=".2" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>'
        + '<circle cx="-34" cy="' + (-H / 2 - 5) + '" r="6.2" fill="#000" fill-opacity=".34"/><path d="M-47 ' + (-H / 2 + 15) + ' Q-34 ' + (-H / 2 + 1) + ' -21 ' + (-H / 2 + 15) + ' Z" fill="#000" fill-opacity=".34"/>'
        + '<rect x="2" y="' + (-H + 7) + '" width="5" height="' + (H - 14) + '" rx="1.5" fill="url(#' + id + 'h)" fill-opacity=".55"/>'
        + '<path d="M11 ' + (-H + 8) + ' V' + -8 + '" stroke="#fff" stroke-opacity=".35" stroke-dasharray="1.6 1.6" stroke-width=".8"/>'
        + '<text x="37" y="' + (-H / 2 + 6) + '" text-anchor="middle" font-size="' + (lab.length > 6 ? 13.5 : 15.5) + '" font-weight="800" fill="#fff" stroke="rgba(0,0,0,.25)" stroke-width=".5" paint-order="stroke" font-family="Inter,system-ui,sans-serif" letter-spacing="-.2">' + lab + '</text>'
        + '<text x="37" y="' + (-H + 15) + '" text-anchor="middle" font-size="5.6" font-weight="700" fill="#fff" fill-opacity=".8" letter-spacing="1.4" font-family="Inter,system-ui,sans-serif">COP</text>'
        + '<text x="' + (-W / 2 + 8) + '" y="' + (-H + 12) + '" font-size="6.4" font-weight="800" fill="#fff" fill-opacity=".85" font-family="Inter,system-ui,sans-serif">' + (val / 1000) + '</text>'
        + '<text x="' + (W / 2 - 8) + '" y="' + -9 + '" text-anchor="end" font-size="4.6" fill="#fff" fill-opacity=".6" font-family="ui-monospace,Menlo,monospace" letter-spacing=".6">A' + (7 + k) + '3914' + (k * 3 + 2) + 'C</text>'
        + '</g>';
    }
    function billsSvg(bl, cx, base, u) { var o = ''; bl.shown.forEach(function (b, k) { o += billSvg(b, k, bl.shown.length, cx, base, u); }); return o; }
    function coinSvg(cx, cy, v, u) {
      var g = v === 1000, o1 = g ? '#f2d57a' : '#e8edf2', o2 = g ? '#b8902f' : '#9aa5b1', i1 = g ? '#e4e8ec' : '#f1d98a', i2 = g ? '#9aa4af' : '#b08a2e', r = g ? 13 : 11.5, id = u + 'c' + v;
      return '<g class="coin"><defs><linearGradient id="' + id + 'o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + o1 + '"/><stop offset="1" stop-color="' + o2 + '"/></linearGradient><linearGradient id="' + id + 'i" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + i1 + '"/><stop offset="1" stop-color="' + i2 + '"/></linearGradient></defs>'
        + '<ellipse cx="' + cx + '" cy="' + (cy + 2.2) + '" rx="' + r + '" ry="' + (r * .9) + '" fill="' + o2 + '"/>'
        + '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + r + '" ry="' + (r * .9) + '" fill="url(#' + id + 'o)" stroke="rgba(0,0,0,.35)" stroke-width=".6"/>'
        + '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (r - 1.6) + '" ry="' + ((r - 1.6) * .9) + '" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".6" stroke-dasharray="1 1.1"/>'
        + '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (r - 4.4) + '" ry="' + ((r - 4.4) * .9) + '" fill="url(#' + id + 'i)" stroke="rgba(0,0,0,.3)" stroke-width=".5"/>'
        + '<text x="' + cx + '" y="' + (cy + 2.4) + '" text-anchor="middle" font-size="' + (g ? 6.4 : 6) + '" font-weight="800" fill="rgba(30,25,10,.7)" font-family="Inter,system-ui,sans-serif">' + v + '</text></g>';
    }
    function coinsSvg(bl, x, y, u) { return (bl.c5 ? coinSvg(x + 25, y + 6, 500, u) : '') + (bl.c1 ? coinSvg(x, y, 1000, u) : ''); }
    /* defs comunes: grano de cuero/tela, sombra suave */
    function sceneDefs(u, col, leather) {
      return '<defs><filter id="' + u + 'gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + (leather ? '.9' : '1.4 .5') + '" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ' + (leather ? '.55' : '.7') + ' -.12"/></filter>'
        + '<filter id="' + u + 'sh" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="5"/></filter></defs>';
    }
    function walletSvg(bal, col) {
      var u = 'w' + (++SVN) + '-', bl = billsFor(bal), n = bl.shown.length, dp = 3 + Math.min(11, Math.round(Math.sqrt(bl.count) * 3));
      var ft = shade(col, .12), fm = col, fb = shade(col, -.34), bk = shade(col, -.5), st = shade(col, .5);
      var X0 = 44, X1 = 256, YT = 84, YB = 194, sc = 34, cx = 150;
      var fp = 'M' + X0 + ' ' + (YT + 24) + ' Q' + X0 + ' ' + YT + ' ' + (X0 + 24) + ' ' + YT + ' H' + (cx - sc) + ' A' + sc + ' ' + sc + ' 0 0 0 ' + (cx + sc) + ' ' + YT + ' H' + (X1 - 24) + ' Q' + X1 + ' ' + YT + ' ' + X1 + ' ' + (YT + 24) + ' V' + (YB - 24) + ' Q' + X1 + ' ' + YB + ' ' + (X1 - 24) + ' ' + YB + ' H' + (X0 + 24) + ' Q' + X0 + ' ' + YB + ' ' + X0 + ' ' + (YB - 24) + ' Z';
      var ins = 'M' + (X0 + 9) + ' ' + (YT + 26) + ' Q' + (X0 + 9) + ' ' + (YT + 9) + ' ' + (X0 + 26) + ' ' + (YT + 9) + ' H' + (cx - sc - 4) + ' A' + (sc + 4) + ' ' + (sc + 4) + ' 0 0 0 ' + (cx + sc + 4) + ' ' + (YT + 9) + ' H' + (X1 - 26) + ' Q' + (X1 - 9) + ' ' + (YT + 9) + ' ' + (X1 - 9) + ' ' + (YT + 26) + ' V' + (YB - 26) + ' Q' + (X1 - 9) + ' ' + (YB - 9) + ' ' + (X1 - 26) + ' ' + (YB - 9) + ' H' + (X0 + 26) + ' Q' + (X0 + 9) + ' ' + (YB - 9) + ' ' + (X0 + 9) + ' ' + (YB - 26) + ' Z';
      return '<svg class="acw-svg" viewBox="0 0 300 214" aria-hidden="true" preserveAspectRatio="xMidYMax meet">' + sceneDefs(u, col, 1)
        + '<defs><linearGradient id="' + u + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + ft + '"/><stop offset=".4" stop-color="' + fm + '"/><stop offset="1" stop-color="' + fb + '"/></linearGradient>'
        + '<linearGradient id="' + u + 'k" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + shade(col, -.3) + '"/><stop offset="1" stop-color="' + bk + '"/></linearGradient>'
        + '<pattern id="' + u + 'cr" width="30" height="21" patternUnits="userSpaceOnUse"><g fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1"><rect x="1.5" y="1.5" width="26" height="8" rx="3.5"/><rect x="-13.5" y="11.5" width="26" height="8" rx="3.5"/><rect x="16.5" y="11.5" width="26" height="8" rx="3.5"/></g><g fill="#fff" fill-opacity=".09"><rect x="3" y="2.5" width="23" height="3" rx="1.5"/><rect x="-12" y="12.5" width="23" height="3" rx="1.5"/><rect x="18" y="12.5" width="23" height="3" rx="1.5"/></g></pattern>'
        + '<linearGradient id="' + u + 'hl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>'
        + '<clipPath id="' + u + 'cf"><path d="' + fp + '"/></clipPath></defs>'
        + '<ellipse cx="' + (150 + dp / 2) + '" cy="200" rx="116" ry="8" fill="#000" fill-opacity=".45" filter="url(#' + u + 'sh)"/>'
        /* lomo / grosor */
        + '<path d="' + fp + '" transform="translate(' + dp + ' ' + -Math.round(dp * .45) + ')" fill="url(#' + u + 'k)" stroke="#000" stroke-opacity=".3" stroke-width=".8"/>'
        + '<path d="M' + (X0 + 20 + dp) + ' ' + (YT - Math.round(dp * .45) + 1) + ' H' + (cx - sc + dp) + ' M' + (cx + sc + dp) + ' ' + (YT - Math.round(dp * .45) + 1) + ' H' + (X1 - 20 + dp) + '" stroke="#fff" stroke-opacity=".16" stroke-width="1"/>'
        /* billetes asomando por la ranura */
        + (n ? '<g class="wal-bills">' + billsSvg(bl, 150 + dp / 2, YT + 34, u) + '</g>' : '')
        /* frente de cuero con textura tipo cocodrilo */
        + '<path d="' + fp + '" fill="url(#' + u + 'f)"/>'
        + '<g clip-path="url(#' + u + 'cf)"><rect x="' + X0 + '" y="' + YT + '" width="' + (X1 - X0) + '" height="' + (YB - YT) + '" fill="url(#' + u + 'cr)"/>'
        + '<rect x="' + X0 + '" y="' + YT + '" width="' + (X1 - X0) + '" height="' + (YB - YT) + '" filter="url(#' + u + 'gr)" opacity=".4"/>'
        + '<rect x="' + X0 + '" y="' + YT + '" width="' + (X1 - X0) + '" height="' + (YB - YT) + '" fill="url(#' + u + 'hl)"/>'
        + '<path d="' + fp + '" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2.2"/></g>'
        + '<path d="' + fp + '" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1"/>'
        + '<path d="' + ins + '" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.1" stroke-dasharray="4 3" transform="translate(0 1)"/>'
        + '<path d="' + ins + '" fill="none" stroke="' + st + '" stroke-opacity=".62" stroke-width="1.1" stroke-dasharray="4 3"/>'
        + coinsSvg(bl, 70, 190, u)
        + '</svg>';
    }
    function pocketSvg(bal, col) {
      var u = 'p' + (++SVN) + '-', bl = billsFor(bal), n = bl.shown.length, bu = Math.min(1, Math.sqrt(bl.count) / 5), T = 96, ft = shade(col, .12), fb = shade(col, -.26), amber = '#e6b25a';
      var pk = 'M58 ' + T + ' Q150 ' + (T - 2 - bu * 7) + ' 242 ' + T + ' V158 Q242 168 233 174 L160 207 Q150 211 140 207 L67 174 Q58 168 58 158 Z';
      return '<svg class="acw-svg" viewBox="0 0 300 214" aria-hidden="true" preserveAspectRatio="xMidYMax meet">' + sceneDefs(u, col, 0)
        + '<defs><linearGradient id="' + u + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + ft + '"/><stop offset="1" stop-color="' + fb + '"/></linearGradient>'
        + '<linearGradient id="' + u + 'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + shade(col, -.34) + '"/><stop offset="1" stop-color="' + shade(col, -.55) + '"/></linearGradient>'
        + '<pattern id="' + u + 'tw" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="3.4" height="1.5" fill="#fff" fill-opacity=".085"/><rect y="1.7" width="3.4" height="1" fill="#000" fill-opacity=".09"/></pattern>'
        + '<linearGradient id="' + u + 'hl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>'
        + '<linearGradient id="' + u + 'op" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>'
        + '<radialGradient id="' + u + 'rv" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffd9a8"/><stop offset=".5" stop-color="#c47a3a"/><stop offset="1" stop-color="#6a3b14"/></radialGradient>'
        + '<clipPath id="' + u + 'pc"><path d="' + pk + '"/></clipPath><clipPath id="' + u + 'bc"><rect x="22" y="40" width="256" height="166" rx="20"/></clipPath></defs>'
        /* tela del jean al fondo */
        + '<g clip-path="url(#' + u + 'bc)"><rect x="22" y="40" width="256" height="166" fill="url(#' + u + 'bg)"/><rect x="22" y="40" width="256" height="166" fill="url(#' + u + 'tw)"/><rect x="22" y="40" width="256" height="166" filter="url(#' + u + 'gr)" opacity=".45"/>'
        + '<path d="M22 58 H278" stroke="' + amber + '" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="4 3"/><path d="M22 64 H278" stroke="#000" stroke-opacity=".3" stroke-width="3"/></g>'
        /* billetes */
        + (n ? '<g class="wal-bills" clip-path="url(#' + u + 'bc)">' + billsSvg(bl, 150, T + 22, u) + '</g>' : '')
        /* bolsillo */
        + '<path d="' + pk + '" fill="#000" fill-opacity=".38" transform="translate(0 5)" filter="url(#' + u + 'sh)"/>'
        + '<path d="' + pk + '" fill="url(#' + u + 'f)"/>'
        + '<g clip-path="url(#' + u + 'pc)"><rect x="58" y="' + (T - 10) + '" width="184" height="124" fill="url(#' + u + 'tw)"/><rect x="58" y="' + (T - 10) + '" width="184" height="124" filter="url(#' + u + 'gr)" opacity=".5"/><rect x="58" y="' + (T - 10) + '" width="184" height="124" fill="url(#' + u + 'hl)"/>'
        + '<rect x="58" y="' + (T - 4) + '" width="184" height="14" fill="url(#' + u + 'op)"/>'
        + '<rect x="58" y="' + T + '" width="184" height="19" fill="#000" fill-opacity=".16"/><rect x="58" y="' + (T + 19) + '" width="184" height="1.6" fill="#000" fill-opacity=".28"/><rect x="58" y="' + (T + 20.6) + '" width="184" height="1" fill="#fff" fill-opacity=".14"/>'
        + '<path d="M150 ' + (T + 22) + ' V176" stroke="#000" stroke-opacity=".1" stroke-width="10" filter="url(#' + u + 'sh)"/></g>'
        + '<path d="M58 ' + (T + 6.5) + ' H242 M58 ' + (T + 13.5) + ' H242" stroke="' + amber + '" stroke-width="1.5" stroke-dasharray="4.5 3" stroke-opacity=".95"/>'
        + '<path d="M65 ' + (T + 27) + ' H235 V158 Q235 164 229 169 L158 200 Q150 203 142 200 L71 169 Q65 164 65 158 Z" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.5" stroke-dasharray="4.5 3" transform="translate(0 1.2)"/>'
        + '<path d="M65 ' + (T + 27) + ' H235 V158 Q235 164 229 169 L158 200 Q150 203 142 200 L71 169 Q65 164 65 158 Z" fill="none" stroke="' + amber + '" stroke-width="1.5" stroke-dasharray="4.5 3" stroke-opacity=".95"/>'
        + '<path d="M82 ' + (T + 38) + ' Q112 ' + (T + 76) + ' 150 ' + (T + 96) + ' Q188 ' + (T + 76) + ' 218 ' + (T + 38) + '" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.4" stroke-dasharray="4 3" transform="translate(0 1.2)"/>'
        + '<path d="M82 ' + (T + 38) + ' Q112 ' + (T + 76) + ' 150 ' + (T + 96) + ' Q188 ' + (T + 76) + ' 218 ' + (T + 38) + '" fill="none" stroke="' + amber + '" stroke-width="1.4" stroke-dasharray="4 3" stroke-opacity=".95"/>'
        + '<circle cx="66" cy="' + (T + 8) + '" r="4.6" fill="url(#' + u + 'rv)" stroke="#4a2808" stroke-opacity=".6" stroke-width=".6"/><circle cx="234" cy="' + (T + 8) + '" r="4.6" fill="url(#' + u + 'rv)" stroke="#4a2808" stroke-opacity=".6" stroke-width=".6"/>'
        + coinsSvg(bl, 84, 196, u)
        + '</svg>';
    }
    function sceneFace(a, o, vis) {
      o = o || {}; var col = accColor(a), bal = o.bal || 0, bl = billsFor(bal), name = a.name || (vis === 'cash' ? 'Efectivo' : 'Bolsillo');
      var cap = bal <= 0 ? 'Vacío' : (bl.count ? (bl.count === 1 ? '1 billete' : bl.count + ' billetes') + (bl.coins ? ' · ' + bl.coins + (bl.coins === 1 ? ' moneda' : ' monedas') : '') : (bl.coins ? bl.coins + (bl.coins === 1 ? ' moneda' : ' monedas') : 'Menos de $500'));
      return '<div class="ccf acs ' + vis + (o.cls ? ' ' + o.cls : '') + '" style="--cc:' + col + '" data-ccf data-vis="' + vis + '">'
        + '<div class="ccf-t"><b class="ccf-bk">' + esc(name) + '</b><small class="acs-cap">' + cap + '</small></div>'
        + '<div class="acs-sc">' + (vis === 'cash' ? walletSvg(bal, col) : pocketSvg(bal, col)) + '</div>'
        + '</div>';
    }
    /* cualquier cuenta: tarjeta, billetera o bolsillo según corresponda */
    function accFace(a, o) { var v = accVis(a); return v === 'card' ? ccFace(a, o) : sceneFace(a, o, v); }
    /* LED del estado de pago: verde = al día · amarillo = extracto pendiente de pago · rojo = faltan menos de 10 días (o ya venció) */
    function ccLed(c) {
      var f = c.first;
      if (f && c.exig > 0) {
        var dd = f.due ? dleft(f.due) : null;
        if (c.over > 0 || (dd !== null && dd < 10)) return { k: 'red', t: c.over > 0 ? 'Pago vencido · ' + copRaw(c.exig) : 'Pagar antes del ' + fdate(f.due) + (dd === 0 ? ' (hoy)' : ' (faltan ' + dd + ' d)') };
        return { k: 'yel', t: 'Pendiente de pago' + (f.due ? ' · límite ' + fdate(f.due) : '') + ' · mínimo ' + copRaw(c.min) };
      }
      return { k: 'grn', t: c.debt ? 'Al día · nada por pagar ahora' : 'Al día · sin deuda' };
    }
    function cardHtml(c, d, cls) {
      var a = c.acc, nc = a.cut ? nextOcc(a.cut) : '', pd = cardDue(a), pc = c.util >= 90 ? 'bad' : c.util >= 70 ? 'warn' : 'good', last = /^\d{4}$/.test(a.last4 || '') ? a.last4 : '••••';
      return '<article class="card sg ' + (cls || 's6') + ' rev wgt wgt-cc fx-cc" data-act="editAcc" data-id="' + esc(a.id) + '" role="button" tabindex="0" aria-label="Ver tarjeta ' + esc(a.name) + '" style="--d:' + (d || 1) + ';--cc:' + accColor(a) + '">'
        + '<div class="wgt-p"><div class="wgt-h"><span class="wgt-l">' + lead(a, 26) + '</span><span class="wgt-t"><b>' + esc(a.name) + '</b><small>' + (a.scope === 'negocio' ? 'Negocio' : 'Personal') + ' · •••• ' + esc(last) + '</small></span>' + (function () { var l = ccLed(c); return '<span class="cc-led ' + l.k + '" role="img" aria-label="' + esc(l.t) + '" data-tip="' + esc(l.t) + '"><i></i></span>'; })() + '</div>'
        + '<small class="wgt-k">Cupo disponible</small><div class="wgt-amt num">' + cop(a.limit ? c.avail : 0) + '</div>'
        + (a.limit ? '<div class="wgt-bar ' + pc + '"><i style="width:' + Math.min(100, c.util) + '%"></i></div>' : '')
        + '<div class="wgt-chips"><span class="wgt-ch ' + (c.debt ? 'out' : 'in') + '">' + (c.debt ? 'Deuda ' + I.kfmt(c.debt) : 'Sin deuda') + '</span>' + (a.limit ? '<span class="wgt-ch">Usado ' + I.kfmt(Math.max(0, a.limit - c.avail)) + ' · ' + c.util + '%</span>' : '') + '</div>'
        + '<div class="wgt-dates">' + (nc ? '<span class="wgt-dt">' + ico('clock') + '<small>Próx. corte</small><b>' + fdate(nc) + '</b></span>' : '') + (pd ? '<span class="wgt-dt">' + ico('card') + '<small>Límite de pago</small><b>' + fdate(pd) + '</b></span>' : '') + '</div></div>'
        + '<div class="wgt-b"><button type="button" class="wgt-btn" data-act="ccAbonar" data-id="' + esc(a.id) + '" data-v="rec">' + ico('transfer') + '<span>Abonar</span></button><button type="button" class="wgt-btn" data-act="ccSpend" data-id="' + esc(a.id) + '">' + ico('out') + '<span>Gastar</span></button></div></article>';
    }
    function cardsSection(scope, d) {
      var l = cardList(scope), b = balances(); if (!l.length) return '';
      return '<article id="fx-cards" class="card sg s12 rev fx-ccs" style="--d:' + (d || 6) + '"><div class="flex sb wrap"><div><h2 class="ct">Tarjetas de crédito</h2><p class="sub">Gastar consume el cupo · abonar lo restaura · deuda total ' + copRaw(debtTotal(scope)) + '</p></div><button class="btn sm ghost" data-act="addAcc" data-k="credito">' + ico('plus') + 'Nueva tarjeta</button></div><div class="grid fx-ccg">'
        + l.map(function (a, i) { return cardHtml(cardInfo(a.id, b[a.id]), 1 + i, 's6'); }).join('') + '</div></article>';
    }

    var qt0 = E.quickTop;
    E.quickTop = function () { return qt0() + '<button data-act="addAcc" role="menuitem">' + ico('wallet') + 'Nueva cuenta, banco o tarjeta</button>'; };

    /* ====================================================================
       INICIO de Personal y Global (misma estructura que el inicio de Negocio)
       ==================================================================== */
    /* 2.5.8 · «Saldo personal» → carrusel de cuentas (auto 5 s, swipe, toque abre la cuenta) */
    function accCar(accs, d) {
      if (!accs.length) return hkpi('Saldo personal', 'wallet', I.count(scopeBal('personal')), '<span class="sub">0 cuentas</span>', d, true, tapK('p-cuentas', '', 'Ver mis cuentas'));
      var n = accs.length;
      return '<div class="kpi sg hero acc-car rev" style="--d:' + d + '" data-n="' + n + '"><div class="top2"><span class="lbl">Cuentas</span><span class="ico">' + ico('wallet') + '</span></div>'
        + '<div class="acc-track" tabindex="0" aria-roledescription="carrusel" aria-label="Mis cuentas">'
        + accs.map(function (o, i) {
          return '<div class="acc-sl" data-act="editAcc" data-id="' + esc(o.acc.id) + '" role="button" tabindex="0" aria-label="' + esc(o.acc.name) + ' ' + (i + 1) + ' de ' + n + '"><span class="acc-nm">' + esc(o.acc.name) + '</span><b class="acc-v num">' + copRaw(o.bal) + '</b></div>';
        }).join('') + '</div>'
        + '<div class="acc-ft"><span class="sub" title="Total en cuentas"><span class="tl">Total </span>' + copRaw(scopeBal('personal')) + '</span>' + (n > 1 ? '<span class="acc-dots" aria-hidden="true">' + accs.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</span>' : '') + '</div></div>';
    }
    (function accCarInit() {
      if (window.__accCar) return; window.__accCar = 1;
      var hold = 0;
      function hit() { hold = Date.now() + 9000; }
      ['pointerdown', 'wheel', 'keydown', 'pointerenter'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.target.closest && e.target.closest('.acc-track')) hit(); }, true); });
      document.addEventListener('scroll', function (e) {
        var t = e.target; if (!t || !t.classList || !t.classList.contains('acc-track')) return;
        var w = t.clientWidth || 1, i = Math.round(t.scrollLeft / w), ds = t.parentNode.querySelectorAll('.acc-dots i');
        for (var k = 0; k < ds.length; k++) ds[k].classList.toggle('on', k === i);
      }, true);
      setInterval(function () {
        if (document.hidden || Date.now() < hold) return;
        var t = document.querySelector('.acc-track'); if (!t || !t.isConnected) return;
        var n = t.children.length; if (n < 2 || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches)) return;
        var r = t.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        var w = t.clientWidth, i = Math.round(t.scrollLeft / w) + 1; if (i >= n) i = 0;
        t.scrollTo({ left: i * w, behavior: 'smooth' });
      }, 5000);
    })();
    function tapK(v, m, tip) { return ' data-act="fxDrill" data-v="' + v + '" data-m="' + (m || '') + '" data-tip="' + esc(tip) + '" role="button" tabindex="0" aria-label="' + esc(tip) + '"'; }
    function hkpi(label, icon, val, extra, d, hero, tap) {
      return '<div class="kpi sg ' + (hero ? 'hero ' : '') + (tap ? 'tap ' : '') + 'rev" style="--d:' + d + '"' + (tap || '') + '><div class="top2"><span class="lbl">' + label + '</span><span class="ico">' + ico(icon) + '</span></div><div class="mid">' + val + '</div>' + (extra || '') + '</div>';
    }
    function greet() { var h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; }
    function miniCards(scope) {
      var l = cardList(scope), b = balances(); if (!l.length) return '';
      return '<article class="card sg rev fx-ccs hm-cc" style="--d:4"><div class="flex sb"><div class="lbl up">Tarjetas de crédito</div><button class="btn sm ghost" data-act="nav" data-v="p-cuentas">Ver todas</button></div><div class="grid fx-ccg">'
        + l.slice(0, 6).map(function (a, i) { return cardHtml(cardInfo(a.id, b[a.id]), 1 + i, 's12'); }).join('') + '</div></article>';
    }
    /* ===== tarjetas del inicio: seguro para gastar, presupuesto y obligaciones (2.3.6b) ===== */
    function monthEnd(d) { var p = d.split('-'), e = new Date(+p[0], +p[1], 0); return p[0] + '-' + p[1] + '-' + pad(e.getDate()); }
    function safeInfo(scope) {
      var t = today(), end = monthEnd(t), left = Math.max(1, dleft(end) + 1);
      var liquid = scope === 'all' ? scopeBal('personal') + scopeBal('negocio') : scopeBal(scope);
      var ob = inboxItems(scope).open.filter(function (x) { return x.dir === 'pagar' && x.amt > 0 && (x.show || x.date) <= end; });
      var tot = sum(ob, function (x) { return x.amt; }), safe = liquid - tot;
      var ratio = liquid > 0 ? safe / liquid : (safe > 0 ? 1 : 0);
      var empty = liquid <= 0 && !tot;
      return { liquid: liquid, ob: ob, tot: tot, safe: safe, left: left, end: end, per: Math.max(0, safe) / left, empty: empty, tone: empty ? 'warn' : safe <= 0 ? 'bad' : ratio < .3 ? 'warn' : 'good', commit: liquid > 0 ? Math.min(100, Math.round(tot / liquid * 100)) : (tot ? 100 : 0) };
    }
    function safeHero(scope) {
      var o = safeInfo(scope), msg = o.empty ? 'Registra tus cuentas e ingresos para calcular cuánto puedes gastar' : o.tone === 'bad' ? 'Tus pagos del mes superan lo que tienes disponible' : o.tone === 'warn' ? 'Ojo: te queda poco margen después de pagar' : 'Después de tus pagos del mes, esto sí puedes gastar';
      return '<article class="card sg s12 rev ssh ssh-' + o.tone + '" style="--d:1"><div class="ssh-main"><div class="lbl up">' + ico('shield') + 'Seguro para gastar</div>'
        + '<div class="big">' + I.count(o.safe) + '</div>'
        + '<div class="ssh-chip">' + msg + '</div>'
        + '<p class="sub" style="margin:8px 0 0">Hasta el ' + fdate(o.end) + ' · quedan ' + o.left + (o.left === 1 ? ' día' : ' días') + (o.safe > 0 ? ' · unos <b class="num">' + cop(Math.round(o.per)) + '</b> por día' : '') + '</p></div>'
        + '<div class="ssh-calc"><div class="ssh-r"><span>Disponible hoy</span><b class="num">' + cop(o.liquid) + '</b></div>'
        + '<div class="ssh-r out"><span>Pagos por hacer (' + o.ob.length + ')</span><b class="num">− ' + cop(o.tot) + '</b></div>'
        + bar(o.commit, o.tone) + '<small class="sub">' + o.commit + '% de lo disponible ya está comprometido</small></div>'
        + '<div class="ssh-act"><button class="btn pri" data-act="panel" data-p="inbox">' + ico('inbox') + 'Ver pagos</button>'
        + (scope === 'all' ? '<button class="btn ghost" data-act="addXfer">' + ico('transfer') + 'Transferir</button>' : '<button class="btn ghost" data-act="nav" data-v="p-agenda">' + ico('check') + 'Agenda</button>') + '</div></article>';
    }
    function budgetList() {
      var ck = curMK(), cats = spendByCat(ck);
      var bud = F().cats.filter(function (c) { return F().bud[c.id]; }).map(function (c) { var sp = (cats.filter(function (x) { return x.id === c.id; })[0] || { v: 0 }).v, lim = F().bud[c.id]; return { c: c, sp: sp, lim: lim, p: Math.round(sp / lim * 100) }; }).sort(function (a, b) { return b.p - a.p; });
      var tl = sum(bud, function (b) { return b.lim; }), ts = sum(bud, function (b) { return b.sp; }), tp = tl ? Math.round(ts / tl * 100) : 0;
      return '<article class="card sg s6 rev bpl" style="--d:2"><div class="flex sb"><div class="lbl up">' + ico('target') + 'Presupuesto del mes</div><button class="btn sm ghost" data-act="nav" data-v="p-presup">' + (tl ? 'Ajustar' : 'Definir') + '</button></div>'
        + (tl ? '<div class="bpl-top"><b class="num">' + cop(ts) + '</b><span class="sub num">de ' + cop(tl) + '</span><span class="bpl-pct ' + pctCls(tp) + '">' + tp + '%</span></div>' + bar(tp)
          + '<div class="bpl-list">' + bud.slice(0, 6).map(function (b) { var left = b.lim - b.sp; return '<button type="button" class="bpl-r" data-act="fxDrill" data-v="p-mov" data-m="' + ck + '"><span class="bpl-e">' + esc(b.c.ic) + '</span><span class="bpl-n"><b>' + esc(b.c.name) + '</b><small class="num">' + (left >= 0 ? 'Quedan ' + copRaw(left) : 'Te pasaste ' + copRaw(-left)) + '</small></span><span class="bpl-v"><small class="num">' + copRaw(b.sp) + ' / ' + copRaw(b.lim) + '</small>' + bar(b.p) + '</span></button>'; }).join('') + '</div>'
          + (bud.length > 6 ? '<button class="btn sm ghost bpl-more" data-act="nav" data-v="p-presup">Ver los ' + bud.length + ' topes</button>' : '')
          : '<p class="sub" style="margin:10px 0 12px">Ponle un tope mensual a Comida, Ocio o lo que quieras controlar y verás aquí cómo vas.</p><button class="btn pri sm" data-act="nav" data-v="p-presup">' + ico('target') + 'Definir topes</button>') + '</article>';
    }
    function fixedPanel(scope) {
      var t = today(), end = monthEnd(t), mk = mkOf(t), it = inboxItems(scope);
      var open = it.open.filter(function (x) { return x.dir === 'pagar' && x.amt > 0 && (x.show || x.date) <= end; }), paid = it.hist.filter(function (x) { return x.dir === 'pagar' && x.amt > 0 && mkOf(x.date) === mk; });
      var po = sum(open, function (x) { return x.amt; }), pp = sum(paid, function (x) { return x.amt; }), tot = po + pp, pc = tot ? Math.round(pp / tot * 100) : 0;
      return '<article class="card sg s6 rev fop" style="--d:3"><div class="flex sb"><div class="lbl up">' + ico('clock') + 'Obligaciones del mes</div><button class="btn sm ghost" data-act="panel" data-p="inbox">Abrir bandeja</button></div>'
        + (tot ? '<div class="bpl-top"><b class="num">' + cop(po) + '</b><span class="sub">por pagar</span><span class="bpl-pct ' + (pc >= 100 ? 'good' : 'warn') + '">' + pc + '% pagado</span></div>' + bar(pc, 'good') + '<small class="sub num">Pagado ' + copRaw(pp) + ' de ' + copRaw(tot) + ' este mes</small>' : '')
        + (open.length ? '<div class="ul fop-l">' + open.slice(0, 5).map(inboxRow).join('') + '</div>' + (open.length > 5 ? '<small class="sub">+ ' + (open.length - 5) + ' más en la bandeja</small>' : '') : '<div class="empty" style="padding:18px 0"><b>Todo al día</b>No tienes pagos pendientes este mes.</div>') + '</article>';
    }
    function trioHtml(scope) { return safeHero(scope) + budgetList() + fixedPanel(scope); }
    function legendIE() { return '<div class="legend"><span><i style="background:var(--c1)"></i>Ingresos</span><span><i style="background:var(--c5)"></i>Gastos</span></div>'; }
    function actRows(scope, n) { var r = rowsAll(scope).slice(0, 6); return r.length ? r.map(function (x) { return rowHtml(x, scope === 'all'); }).join('') : empty('Todavía no hay movimientos', 'Registra un ingreso o un gasto y aparecerá aquí.'); }

    I.V['p-resumen'] = function () {
      var ck = curMK(), pk = monthsBack(2)[0], pm = persMonth(ck), prev = persMonth(pk), sv = pm.inc - pm.exp, psv = prev.inc - prev.exp;
      var bal = balances(), accs = Object.keys(bal).map(function (k) { return bal[k]; }).filter(function (o) { return o.acc.scope === 'personal' && !isCard(o.acc) && isShown(o); });
      var cats = spendByCat(ck), ms = monthsBack(6).map(function (k) { var p = persMonth(k); return { key: k, inc: p.inc, exp: p.exp }; });
      var pend = F().ptx.filter(function (x) { return x.status === 'Pendiente' && x.type === 'egreso'; }), pendSum = sum(pend, function (x) { return x.amount; });
      var bud = F().cats.filter(function (c) { return F().bud[c.id]; }).map(function (c) { var sp = (cats.filter(function (x) { return x.id === c.id; })[0] || { v: 0 }).v, lim = F().bud[c.id]; return { c: c, sp: sp, lim: lim, p: Math.round(sp / lim * 100) }; }).sort(function (a, b) { return b.p - a.p; });
      var tl = sum(bud, function (b) { return b.lim; }), ts = sum(bud, function (b) { return b.sp; }), tp = tl ? Math.round(ts / tl * 100) : 0;
      var it = inboxItems('personal').open.filter(function (x) { return x.dir !== 'alerta' && x.date <= addD(today(), 10); }).slice(0, 4);
      return head(greet() + ', EUKO', 'Tus finanzas de ' + I.mlong(ck) + ', separadas del negocio. Toca cualquier dato para ver su detalle.', '<button class="btn ghost" data-act="addPTx" data-type="egreso">' + ico('out') + 'Gasto</button><button class="btn pri" data-act="addPTx" data-type="ingreso">' + ico('plus') + 'Ingreso</button>')
        + '<div class="grid">'
        + safeHero('personal')
        + '<div class="kpis">'
        + accCar(accs, 2)
        + hkpi('Ingresos', 'in', I.count(pm.inc), I.delta(pm.inc, prev.inc), 3, false, tapK('p-mov', ck, 'Ver movimientos del mes'))
        + hkpi('Gastos', 'out', I.count(pm.exp), I.delta(pm.exp, prev.exp, true), 4, false, tapK('p-mov', ck, 'Ver movimientos del mes'))
        + (cardList('personal').length ? hkpi('Deuda tarjetas', 'card', I.count(debtTotal('personal')), '<span class="sub">' + cardList('personal').length + ' tarjeta' + (cardList('personal').length === 1 ? '' : 's') + '</span>', 5, false, tapK('p-cuentas', '', 'Ver mis tarjetas')) : hkpi('Por pagar', 'clock', I.count(pendSum), '<span class="sub">' + pend.length + (pend.length === 1 ? ' pago pendiente' : ' pagos pendientes') + '</span>', 5, false, tapK('p-mov', '', 'Ver movimientos')))
        + '</div>'
        + '<article class="card sg s4 rev" style="--d:3"><div class="flex sb wrap"><h2 class="ct">Ingresos vs gastos</h2>' + legendIE() + '</div><p class="sub" style="margin:2px 0 8px">Velas de balance · toca o desliza para ver cada día</p><div class="chartbox">' + bars(ms, 'personal') + '</div></article>'
        + '<article class="card sg s4 rev" style="--d:1"><div class="lbl up">Ahorro del mes</div><div class="big">' + I.count(sv) + '</div><div class="flex">' + I.delta(sv, psv) + '<span class="sub">vs. mes anterior</span></div>'
        + '<div class="minis">' + (cats.length ? cats.slice(0, 3).map(function (c) { return '<button class="mini tap" data-act="fxDrill" data-v="p-mov" data-m="' + ck + '"><b class="num mv">' + I.kfmt(c.v) + '</b><span>' + esc(c.k) + '</span></button>'; }).join('') : '<div class="mini" style="grid-column:1/-1"><span>Sin gastos este mes todavía</span></div>') + '</div>'
        + '<div class="btnrow"><button class="btn dark" data-act="rpGoCats">' + ico('tag') + 'Gastos por categoría</button><button class="btn ghost" data-act="panel" data-p="diagnostico">' + ico('pulse') + 'Salud</button></div></article>'
        + (cardList('personal').length ? '<div class="s4 stack">' + miniCards('personal') + '</div>' : '')
        + '<article class="card sg ' + (cardList('personal').length ? 's8' : 's12') + ' rev" style="--d:6"><div class="flex sb" style="margin-bottom:8px"><h2 class="ct">Actividad reciente</h2><button class="btn sm ghost" data-act="nav" data-v="p-mov">Ver todo</button></div><div class="ul">' + actRows('personal') + '</div></article>'
        + budgetList() + fixedPanel('personal')
        + '</div>';
    };

    I.V['g-resumen'] = function () {
      var ck = curMK(), pk = monthsBack(2)[0], b = bizMonth(ck), bp = bizMonth(pk), p = persMonth(ck), pp = persMonth(pk), dr = draws(ck), util = b.inc - b.exp, putil = bp.inc - bp.exp;
      var patr = scopeBal('negocio') + scopeBal('personal'), debt = debtTotal('all');
      var ms = monthsBack(6).map(function (k) { var bb = bizMonth(k), q = persMonth(k); return { key: k, inc: bb.inc + q.extra, exp: bb.exp + q.exp }; });
      var inc = b.inc + p.extra, exp = b.exp + p.exp, pinc = bp.inc + pp.extra, pexp = bp.exp + pp.exp;
      var act = S.clients.filter(function (c) { return c.status === 'Activo'; }).length, actPrev = S.clients.filter(function (c) { return c.status !== 'Inactivo' && c.joined <= I.addMonths(today(), -1); }).length;
      var it = inboxItems('all').open.filter(function (x) { return x.dir !== 'alerta' && x.date <= addD(today(), 7); }).slice(0, 5);
      var flow = [['Ingresos del negocio', b.inc, 'in'], ['Egresos del negocio', -b.exp, 'out'], ['Retirado como sueldo', -dr, 'tf'], ['Otros ingresos personales', p.extra, 'in'], ['Gastos personales', -p.exp, 'out']];
      var net = util + p.extra - p.exp;
      return head(greet() + ', EUKO', 'Negocio y finanzas personales juntos en ' + I.mlong(ck) + '. Toca cualquier dato para ver su detalle.', '<button class="btn ghost" data-act="addXfer">' + ico('transfer') + 'Transferir</button><button class="btn pri" data-act="addTx" data-type="ingreso">' + ico('plus') + 'Ingreso</button>')
        + '<div class="grid">'
        + safeHero('all')
        + '<article class="card sg s4 rev" style="--d:1"><div class="lbl up">Utilidad del negocio del mes</div><div class="big">' + I.count(util) + '</div><div class="flex">' + I.delta(util, putil) + '<span class="sub">vs. mes anterior</span></div>'
        + '<div class="minis"><div class="mini"><b class="num mv">' + I.kfmt(scopeBal('negocio')) + '</b><span>Negocio</span></div><div class="mini"><b class="num mv">' + I.kfmt(scopeBal('personal')) + '</b><span>Personal</span></div><div class="mini"><b class="num mv">' + I.kfmt(dr) + '</b><span>Sueldo</span></div></div>'
        + '<div class="btnrow"><button class="btn dark" data-act="addClient">' + ico('users') + 'Nuevo cliente</button><button class="btn ghost" data-act="nav" data-v="g-reporte">' + ico('chart') + 'Reportes</button></div></article>'
        + '<div class="kpis">'
        + hkpi('Clientes activos', 'users', I.count(act, 'n'), I.delta(S.clients.filter(function (c) { return c.status !== 'Inactivo'; }).length, actPrev), 2, true, tapK('g-mov', '', 'Ver movimientos'))
        + hkpi('Ingresos', 'in', I.count(inc), I.delta(inc, pinc), 3, false, tapK('g-mov', ck, 'Ver movimientos del mes'))
        + hkpi('Egresos', 'out', I.count(exp), I.delta(exp, pexp, true), 4, false, tapK('g-mov', ck, 'Ver movimientos del mes'))
        + hkpi(debt ? 'Deuda tarjetas' : 'Patrimonio', debt ? 'card' : 'wallet', I.count(debt ? debt : patr), '<span class="sub">' + (debt ? 'Patrimonio ' + copRaw(patr) : 'En todos tus bolsillos') + '</span>', 5, false, tapK('p-cuentas', '', 'Ver bolsillos'))
        + '</div>'
        + '<article class="card sg s4 rev" style="--d:3"><div class="flex sb wrap"><h2 class="ct">Flujo consolidado</h2>' + legendIE() + '</div><p class="sub" style="margin:2px 0 8px">Velas de balance · negocio + personal</p><div class="chartbox">' + bars(ms, 'global') + '</div></article>'
        + '<div class="s4 stack">'
        + '<article class="card sg rev" style="--d:4"><div class="lbl up" style="margin-bottom:6px">Cómo se movió el mes</div><div class="fx-flow">' + flow.map(function (f) { return '<div class="fx-fl"><span>' + f[0] + '</span><b class="num ' + f[2] + '">' + cop(f[1]) + '</b></div>'; }).join('') + '<div class="fx-fl tot"><span>Resultado del mes</span><b class="num ' + (net < 0 ? 'out' : 'in') + '">' + cop(net) + '</b></div></div></article>'
        + miniCards('all')

        + budgetList() + fixedPanel('all')
        + '</div>';
    };

    /* ====================================================================
       MODO VISUALIZACIÓN: ficha de solo lectura de movimientos, transferencias,
       cuentas y tarjetas. Para modificar se usa el botón «Editar».
       ==================================================================== */
    var eTx = ACT.editTx, ePTx = ACT.editPTx, eXfer = ACT.editXfer, eAcc = ACT.editAcc;
    ACT.doEditTx = eTx; ACT.doEditPTx = ePTx; ACT.doEditXfer = eXfer; ACT.doEditAcc = eAcc;
    function vwRow(l, v, full) { return (v === '' || v == null) ? '' : '<div class="vw-r' + (full ? ' full' : '') + '"><span>' + l + '</span><b>' + v + '</b></div>'; }
    function vwSec(t, body, cls) { return body ? '<section class="vw-sec ' + (cls || '') + '"><h3>' + t + '</h3>' + body + '</section>' : ''; }
    function vwHead(t) { return '<div class="mh"><h2>' + t + '</h2>' + I.xbtn + '</div>'; }
    function vwTicket(o) {
      return '<div class="vw-tk ' + o.cls + '"><div class="vw-tk-t"><span class="vw-ic">' + o.ic + '</span><div class="grow"><small>' + o.kicker + '</small><b>' + esc(o.title) + '</b></div>' + (o.pill || '') + '</div>'
        + '<div class="vw-amt num">' + o.amount + '</div><div class="vw-tk-b"><span>' + ico('calendar') + fdate(o.date) + '</span>' + (o.code ? '<span class="vw-code">' + esc(o.code) + '</span>' : '') + '</div></div>';
    }
    function vwFiles(owner) {
      var fs = S.files.filter(function (f) { return f.owner === owner; });
      if (!fs.length) return vwSec('Soportes', '<p class="vw-none">' + ico('clip') + 'Sin archivos adjuntos. Puedes agregarlos desde «Editar».</p>');
      return vwSec('Soportes (' + fs.length + ')', '<div class="vw-files">' + fs.map(function (f) {
        var img = /^image\//.test(f.mime);
        return '<button type="button" class="vw-f" data-act="viewFile" data-id="' + esc(f.id) + '" aria-label="Ver ' + esc(f.name) + '">' + (img ? '<img data-fid="' + esc(f.id) + '" alt="">' : '<span class="pdf">' + ico('doc') + 'PDF</span>') + '<em>' + esc(f.kind) + '</em><small>' + esc(f.name) + '</small></button>';
      }).join('') + '</div>');
    }
    function vwHydrate() {
      setTimeout(function () {
        document.querySelectorAll('.vw img[data-fid]').forEach(function (im) {
          I.fileBlob(im.dataset.fid).then(function (b) { if (b && im.isConnected) im.src = URL.createObjectURL(b); }).catch(function () {});
        });
      }, 30);
    }
    function vwOpen(html) { I.openOverlay('<div class="vw">' + html + '</div>', false); vwHydrate(); }
    function accChip(a) { return a ? '<span class="vw-acc">' + lead(a, 26) + esc(a.name) + (isCard(a) ? ' <i>crédito</i>' : '') + '</span>' : '—'; }
    function vwFoot(left, right) { return '<div class="mf vw-mf">' + (left || '<span></span>') + '<div class="flex">' + right + '</div></div>'; }
    function instNote(n, amt) { return n > 1 ? n + ' cuotas de ' + copRaw(Math.round(amt / n)) : ''; }

    ACT.editTx = function (el) {
      var x = I.D().transactions.filter(function (t) { return t.id === el.dataset.id; })[0]; if (!x) return;
      var c = catByName(x.category, 'negocio'), a = x.account && accById(x.account) || defNeg(), inn = x.type === 'ingreso', cl = x.clientId ? I.cname(x.clientId) : '';
      var n = instOf(x.id);
      vwOpen(vwHead('Movimiento del negocio')
        + vwTicket({ cls: inn ? 'in' : 'out', ic: c ? esc(c.ic) : (inn ? '💰' : '🧾'), kicker: 'Negocio · ' + esc(x.category || 'Sin categoría') + ' · ' + (inn ? 'Ingreso' : 'Egreso'), title: x.concept || x.category || 'Movimiento', amount: (inn ? '+' : '-') + cop(x.amount), date: x.date, code: x.code, pill: I.statusPill(x.status) })
        + vwSec('Detalles', '<div class="vw-g">' + vwRow('Cliente', cl ? esc(cl) : '') + vwRow('Método', esc(x.method || '')) + vwRow('Entidad', x.entity ? '<span class="vw-acc">' + I.logoHtml(x.entity, 26) + esc(I.entName(x.entity)) + '</span>' : '') + vwRow('Cuenta / bolsillo', accChip(a), 1) + vwRow('Cuotas de la tarjeta', instNote(n, x.amount)) + vwRow('Crédito al cliente', x.installments > 1 ? x.installments + ' cuotas' : '') + vwRow('Categoría', c ? esc(c.ic + ' ' + c.name) : esc(x.category || '')) + '</div>')
        + (x.note ? vwSec('Nota', '<p class="vw-note">' + esc(x.note) + '</p>') : '')
        + vwFiles('tx:' + x.id)
        + vwFoot('', '<button type="button" class="btn ghost" data-act="expRow" data-k="n" data-id="' + esc(x.id) + '">' + ico('download') + 'Comprobante PDF</button>' + (x.status === 'Pendiente' && inn ? '<button type="button" class="btn ghost" data-act="markPaid" data-id="' + esc(x.id) + '">' + ico('tick') + 'Marcar cobrado</button>' : '') + '<button type="button" class="btn pri" data-act="doEditTx" data-id="' + esc(x.id) + '">' + ico('edit') + 'Editar</button>'));
    };
    ACT.editPTx = function (el) {
      var x = F().ptx.filter(function (t) { return t.id === el.dataset.id; })[0]; if (!x) return;
      var c = catById(x.cat), a = accById(x.acc), inn = x.type === 'ingreso', pend = x.status === 'Pendiente';
      vwOpen(vwHead('Movimiento personal')
        + vwTicket({ cls: inn ? 'in' : 'out', ic: c ? esc(c.ic) : '🧾', kicker: 'Personal · ' + esc(c ? c.name : 'Sin categoría') + ' · ' + (inn ? 'Ingreso' : 'Gasto'), title: x.concept || (c ? c.name : 'Movimiento'), amount: (inn ? '+' : '-') + cop(x.amount), date: x.date, code: x.code, pill: I.statusPill(x.status) })
        + vwSec('Detalles', '<div class="vw-g">' + vwRow('Cuenta / bolsillo', accChip(a), 1) + vwRow('Categoría', c ? esc(c.ic + ' ' + c.name) : 'Sin categoría') + vwRow(pend ? 'Estado' : 'Pagado el', pend ? 'Pendiente' : (x.paidAt ? fdate(x.paidAt) : '')) + vwRow('Cuotas', instNote(x.inst || 1, x.amount)) + '</div>')
        + (x.note ? vwSec('Nota', '<p class="vw-note">' + esc(x.note) + '</p>') : '')
        + vwFiles('ptx:' + x.id)
        + vwFoot('', '<button type="button" class="btn ghost" data-act="expRow" data-k="p" data-id="' + esc(x.id) + '">' + ico('download') + 'Comprobante PDF</button>' + (pend ? '<button type="button" class="btn ghost" data-act="payPTx" data-id="' + esc(x.id) + '">' + ico('tick') + (inn ? 'Marcar cobrado' : 'Marcar pagado') + '</button>' : '') + '<button type="button" class="btn pri" data-act="doEditPTx" data-id="' + esc(x.id) + '">' + ico('edit') + 'Editar</button>'));
    };
    ACT.editXfer = function (el) {
      var x = F().xf.filter(function (t) { return t.id === el.dataset.id; })[0]; if (!x) return;
      var a = accById(x.from), b = accById(x.to);
      function side(l, o) { return '<div class="vw-side"><span>' + l + '</span>' + (o ? lead(o, 46) + '<b>' + esc(o.name) + '</b><small>' + (o.scope === 'negocio' ? 'Negocio' : 'Personal') + '</small>' : '<b>?</b>') + '</div>'; }
      vwOpen(vwHead(x.kind === 'sueldo' ? 'Sueldo / retiro del negocio' : 'Transferencia interna')
        + vwTicket({ cls: 'tf', ic: ico('transfer'), kicker: x.kind === 'sueldo' ? 'Sueldo del negocio' : 'Entre bolsillos', title: x.note || (x.kind === 'sueldo' ? 'Sueldo' : 'Transferencia'), amount: cop(x.amount), date: x.date, code: x.code, pill: '<span class="pill ok">Completado</span>' })
        + '<section class="vw-sec"><div class="vw-flow">' + side('Sale de', a) + '<span class="vw-arr">' + ico('transfer') + '</span>' + side('Entra a', b) + '</div></section>'
        + vwSec('Detalles', '<div class="vw-g">' + vwRow('Tipo', x.kind === 'sueldo' ? 'Sueldo / retiro' : 'Transferencia') + vwRow('Nota', esc(x.note || '')) + '</div>')
        + vwFiles('xf:' + x.id)
        + vwFoot('', '<button type="button" class="btn pri" data-act="doEditXfer" data-id="' + esc(x.id) + '">' + ico('edit') + 'Editar</button>'));
    };
    function accMovs(id, n) {
      var xs = {}; F().xf.forEach(function (x) { if (x.from === id || x.to === id) xs[x.id] = 1; });
      return rowsAll('all').filter(function (r) { return r.k === 'x' ? xs[r.id] : (r.acc && r.acc.id === id); }).slice(0, n || 8);
    }
    ACT.editAcc = function (el) {
      var a = accById(el.dataset.id); if (!a) return; var b = balances()[a.id] || { open: a.open, inn: 0, out: 0, bal: a.open };
      var mv = accMovs(a.id, 8), list = '<div class="ul">' + mv.map(function (r) { return rowHtml(r, true); }).join('') + '</div>';
      if (isCard(a)) { vwCard(a, b, mv.length ? list : ''); return; }
      vwOpen(vwHead(a.scope === 'negocio' ? 'Cuenta del negocio' : 'Cuenta personal')
        + accFace(a, { cls: 'big flipin', bal: b.bal }) + '<div class="vw-face ccd" style="--cc:' + accColor(a) + '"><small class="lbl">Saldo actual</small><div class="vw-amt num ' + (b.bal < 0 ? 'neg' : '') + '">' + cop(b.bal) + '</div></div>'
        + '<div class="vw-kp"><div><span>Saldo inicial</span><b class="num">' + cop(b.open) + '</b></div><div><span>Entradas</span><b class="num in">' + cop(b.inn) + '</b></div><div><span>Salidas</span><b class="num out">' + cop(b.out) + '</b></div></div>'
        + (isCobro(a) ? vwSec('Cuenta de cobro', '<p class="sub" style="margin:0 0 8px">' + cobLoad(a.id) + (cobLoad(a.id) === 1 ? ' cliente deposita aquí' : ' clientes depositan aquí') + (a.cap > 0 ? ' (tope ' + a.cap + ')' : '') + '</p><button type="button" class="btn sm ghost" data-act="cobView" data-id="' + esc(a.id) + '">Ver clientes y datos</button>') : '')
        + vwSec('Últimos movimientos', mv.length ? list : '<p class="vw-none">Aún no hay movimientos en esta cuenta.</p>')
        + vwFoot('', '<button type="button" class="btn ghost" data-act="addXfer">' + ico('transfer') + 'Transferir</button><button type="button" class="btn pri" data-act="doEditAcc" data-id="' + esc(a.id) + '">' + ico('edit') + 'Editar</button>'));
    };
    function vwCard(a, b, list) {
      var c = cardInfo(a.id, b), nc = a.cut ? nextOcc(a.cut) : '', pc = c.util >= 90 ? 'bad' : c.util >= 70 ? 'warn' : 'good', cur = curMK();
      var ins = [];
      F().ptx.forEach(function (x) { if (x.acc === a.id && x.type === 'egreso' && done(x) && (x.inst || 1) > 1) ins.push({ t: x.concept || 'Compra', a: x.amount, d: x.date, n: x.inst }); });
      S.transactions.forEach(function (x) { if (x.account === a.id && x.type === 'egreso' && done(x) && instOf(x.id) > 1) ins.push({ t: x.concept || x.category, a: x.amount, d: x.date, n: instOf(x.id) }); });
      ins = ins.map(function (p) { var k = 0, cut = a.cut ? nextOcc(a.cut, p.d) : p.d; while (k < p.n && cut <= today()) { k++; cut = a.cut ? afterDay(cut, a.cut) : I.addMonths(cut, 1); } return { t: p.t, a: p.a, n: p.n, k: k, m: Math.round(p.a / p.n), left: p.a * (p.n - k) / p.n }; });
      var insHtml = ins.length ? '<div class="vw-ins">' + ins.map(function (p) { return '<div class="vw-in"><div class="flex sb"><b>' + esc(p.t) + '</b><span class="num">' + copRaw(p.m) + '/mes</span></div>' + bar(Math.round(p.k / p.n * 100), 'good') + '<small>' + p.k + ' de ' + p.n + ' cuotas facturadas · total ' + copRaw(p.a) + (p.left ? ' · faltan ' + copRaw(Math.round(p.left)) + ' por facturar' : ' · completada') + '</small></div>'; }).join('') + '</div>' : '';
      var stm = c.stm.length ? '<div class="vw-stm">' + c.stm.map(function (s2) {
        var st = s2.over ? '<span class="pill bad">Vencido</span>' : s2.billed ? '<span class="pill warn">Pagar antes del ' + fdate(s2.due) + '</span>' : '<span class="pill off">Se factura el ' + fdate(s2.cut) + '</span>';
        return '<div class="vw-sm"><div class="grow"><b>' + (s2.cut < '1000' ? 'Saldo inicial' : 'Corte del ' + fdate(s2.cut)) + '</b><small>' + (s2.due ? 'Límite de pago ' + fdate(s2.due) : 'Sin límite definido') + '</small></div>' + st + '<b class="num">' + cop(s2.amt) + '</b></div>';
      }).join('') + '</div>' : '<p class="vw-none">' + ico('tick') + 'No hay extractos pendientes.</p>';
      var pay = a.pay && accById(a.pay) ? accChip(accById(a.pay)) : '';
      var estado = c.state === 'zero' ? '<div class="vw-state ok">✅ Paz y salvo · no debes nada</div>' : c.state === 'mora' ? '<div class="vw-state bad">⚠️ Tienes ' + copRaw(c.over) + ' vencidos. Abónalos cuanto antes.</div>' : c.state === 'pagar' ? '<div class="vw-state warn">Debes pagar ' + copRaw(c.first.amt) + (c.first.due ? ' antes del ' + fdate(c.first.due) + ' (en ' + dleft(c.first.due) + ' d)' : '') + '</div>' : '<div class="vw-state ok">Al día · nada por pagar ahora, solo lo que está por facturar</div>';
      vwOpen(vwHead('Tarjeta de crédito')
        + ccFace(a, { cls: 'big flipin' }) + '<div class="vw-face cc ccd" style="--cc:' + accColor(a) + '">'
        + '<small class="lbl">Cupo disponible</small><div class="vw-amt num">' + cop(a.limit ? c.avail : 0) + '</div>' + (a.limit ? bar(c.util, pc) + '<div class="flex sb"><small>Usado ' + c.util + '%</small><small>Cupo ' + copRaw(a.limit) + '</small></div>' : '<small>Sin cupo definido</small>') + '</div>'
        + estado
        + '<div class="vw-kp"><div><span>Deuda total</span><b class="num out">' + cop(c.debt) + '</b></div><div><span>Pagar ahora</span><b class="num">' + cop(c.exig) + '</b></div><div><span>Por facturar</span><b class="num">' + cop(c.unb) + '</b></div></div>'
        + vwSec('Extractos pendientes', stm)
        + vwSec('Fechas y condiciones', '<div class="vw-g">' + vwRow('Próximo corte', nc ? fdate(nc) + ' · en ' + dleft(nc) + ' d' : '') + vwRow('Pago mínimo', c.min ? copRaw(c.min) : '') + vwRow('Pago justo recomendado', c.rec ? copRaw(c.rec) + ' (' + c.recPct + '%)' : '') + vwRow('Cuota de manejo', a.fee ? copRaw(a.fee) + ' · día ' + a.feeDay : 'Sin cuota') + vwRow('Se paga desde', pay, 1) + '</div>')
        + vwSec('Compras en cuotas', insHtml)
        + vwSec('Últimos movimientos', list)
        + vwFoot('<button type="button" class="btn ghost" data-act="ccSpend" data-id="' + esc(a.id) + '">' + ico('out') + 'Gastar</button>', '<button type="button" class="btn ghost" data-act="ccAbonar" data-id="' + esc(a.id) + '" data-v="rec">' + ico('transfer') + 'Abonar</button><button type="button" class="btn pri" data-act="doEditAcc" data-id="' + esc(a.id) + '">' + ico('edit') + 'Editar</button>'));
    }

    /* ----- categorías (panel) ----- */
    function addD(d, n) { return I.addDays(d, n); }
    function catUse(c) { return F().ptx.filter(function (x) { return x.cat === c.id; }).length + S.transactions.filter(function (x) { return String(x.category).toLowerCase() === c.name.toLowerCase(); }).length; }
    function categoriasHtml() {
      function sec(t, list) { return I.pnSec(t, list.length, list.length ? '<div class="ul">' + list.map(function (c) { return '<div class="li" data-act="editCat" data-id="' + esc(c.id) + '" tabindex="0" role="button">' + tile(c.ic, 38) + '<div class="grow"><b>' + esc(c.name) + '</b><small>Código ' + esc(c.code) + ' · ' + (c.kind === 'ambos' ? 'ingresos y gastos' : c.kind === 'ingreso' ? 'ingresos' : 'gastos') + ' · ' + catUse(c) + ' usos</small></div>' + ico('chevR') + '</div>'; }).join('') + '</div>' : I.pnEmpty('Sin categorías.')); }
      return '<div class="flex sb" style="margin-bottom:10px"><p class="pn-line" style="margin:0">Cada categoría tiene un código y un logo únicos.</p><button class="btn sm pri" data-act="addCat">' + ico('plus') + 'Nueva</button></div>'
        + sec('Personales', F().cats.filter(function (c) { return c.scope === 'personal'; })) + sec('Del negocio', F().cats.filter(function (c) { return c.scope === 'negocio'; })) + sec('Compartidas', F().cats.filter(function (c) { return c.scope === 'ambos'; }));
    }

    /* ----- Diagnóstico ----- */
    function diagnose(m) {
      var f = [], ck = curMK(), ms = monthsBack(3), i;
      function add(lvl, title, text, tip) { f.push({ lvl: lvl, title: title, text: text, tip: tip || '' }); }
      var hasBiz = S.transactions.length || S.clients.length, hasPers = F().ptx.length || F().xf.length;
      if (m !== 'personal') {
        var b = bizMonth(ck), inc3 = sum(ms, function (k) { return bizMonth(k).inc; }), exp3 = sum(ms, function (k) { return bizMonth(k).exp; });
        if (!hasBiz) add('info', 'Negocio sin datos', 'Registra clientes e ingresos para evaluar el negocio.');
        else {
          if (b.inc > 0) { var mg = Math.round((b.inc - b.exp) / b.inc * 100); add(mg >= 30 ? 'ok' : mg >= 10 ? 'warn' : 'bad', 'Margen del negocio: ' + mg + '%', 'Este mes entraron ' + copRaw(b.inc) + ' y salieron ' + copRaw(b.exp) + '.', mg < 30 ? 'Revisa tus mayores egresos o sube tus tarifas. Un negocio sano deja 30% o más.' : ''); }
          else if (b.exp > 0) add('bad', 'Egresos sin ingresos este mes', 'Llevas ' + copRaw(b.exp) + ' en egresos y ningún ingreso registrado.', 'Registra los cobros recibidos o revisa tus gastos.');
          var pv = bizMonth(ms[1]).inc; if (pv > 0 && b.inc > 0 && new Date().getDate() > 15) { var ch = Math.round((b.inc - pv) / pv * 100); if (ch <= -20) add('warn', 'Ingresos ' + Math.abs(ch) + '% por debajo del mes pasado', 'Pasaste de ' + copRaw(pv) + ' a ' + copRaw(b.inc) + '.', 'Contacta a clientes que no han renovado.'); else if (ch >= 10) add('ok', 'Ingresos +' + ch + '% vs mes pasado', 'Vas de ' + copRaw(pv) + ' a ' + copRaw(b.inc) + '.'); }
          var act = S.clients.filter(function (c) { return c.status !== 'Inactivo'; }), mrr = sum(act, function (c) { return +c.fee || 0; }), over = act.filter(function (c) { var d = I.dueInfo(c); return d && d.d < 0; }), os = sum(over, function (c) { return +c.fee || 0; });
          if (mrr > 0) { var sh = Math.round(os / mrr * 100); add(sh > 25 ? 'bad' : sh > 10 ? 'warn' : 'ok', over.length ? 'Cartera vencida: ' + over.length + ' cliente' + (over.length === 1 ? '' : 's') + ' (' + sh + '%)' : 'Cartera al día', over.length ? 'Tienes ' + copRaw(os) + ' vencidos de ' + copRaw(mrr) + ' mensuales.' : 'Ningún cliente activo tiene el pago vencido.', over.length ? 'Cobra primero a los más antiguos desde el panel «Cobros y cartera».' : ''); }
          var byC = {}; S.transactions.forEach(function (x) { if (x.type === 'ingreso' && done(x) && x.clientId && ms.indexOf(mkOf(x.date)) >= 0) byC[x.clientId] = (byC[x.clientId] || 0) + x.amount; });
          var top = Object.keys(byC).map(function (k) { return byC[k]; }).sort(function (a, c) { return c - a; })[0] || 0;
          if (inc3 > 0 && top) { var cs = Math.round(top / inc3 * 100); if (cs >= 50) add('bad', 'Dependes de un solo cliente (' + cs + '%)', 'Un cliente aporta más de la mitad de tus ingresos de 3 meses.', 'Diversifica: busca nuevos clientes para no depender de uno.'); else if (cs >= 35) add('warn', 'Concentración de ingresos (' + cs + '%)', 'Tu cliente principal aporta ' + cs + '% de los ingresos.', 'Intenta que ningún cliente pase del 35%.'); }
          var goal = S.settings.goal || 0; if (goal > 0) { var gp = Math.round(b.inc / goal * 100), el = new Date().getDate() / new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() * 100; add(gp >= el ? 'ok' : gp >= el * .6 ? 'warn' : 'bad', 'Meta mensual: ' + gp + '%', 'Llevas ' + copRaw(b.inc) + ' de ' + copRaw(goal) + ' y va ' + Math.round(el) + '% del mes.', gp < el ? 'Aún puedes cerrar la brecha con cobros pendientes.' : ''); }
          var pend = sum(S.transactions.filter(function (x) { return x.type === 'ingreso' && !done(x); }), function (x) { return x.amount; }); if (pend > 0) add('warn', 'Por cobrar: ' + copRaw(pend), 'Hay ingresos registrados que aún no se han cobrado.', 'Abre el buzón de entrada para ver cuáles.');
          var ec = {}; S.transactions.forEach(function (x) { if (x.type === 'egreso' && done(x) && ms.indexOf(mkOf(x.date)) >= 0) ec[x.category] = (ec[x.category] || 0) + x.amount; });
          var tk = Object.keys(ec).sort(function (a, c) { return ec[c] - ec[a]; })[0]; if (tk && exp3 > 0 && ec[tk] / exp3 > .4) add('warn', 'Un solo egreso pesa ' + Math.round(ec[tk] / exp3 * 100) + '%', '«' + tk + '» concentra tus egresos de 3 meses.', 'Evalúa si puedes reducirlo o renegociarlo.');
          var dr = draws(ck); if (dr > 0 && b.inc - b.exp > 0 && dr > (b.inc - b.exp)) add('warn', 'Te pagaste más de lo que ganó el negocio', 'Retiraste ' + copRaw(dr) + ' y la utilidad fue ' + copRaw(b.inc - b.exp) + '.', 'Ajusta tu sueldo a la utilidad real para no descapitalizar el negocio.');
        }
      }
      if (m !== 'negocio') {
        var p = persMonth(ck), pi3 = sum(ms, function (k) { return persMonth(k).inc; }), pe3 = sum(ms, function (k) { return persMonth(k).exp; });
        if (!hasPers) add('info', 'Finanzas personales sin datos', 'Registra tus gastos e ingresos personales para evaluarlos.');
        else {
          if (p.inc > 0) { var rate = Math.round((p.inc - p.exp) / p.inc * 100); add(rate >= 20 ? 'ok' : rate >= 5 ? 'warn' : 'bad', 'Ahorro personal: ' + rate + '%', 'Este mes ingresaron ' + copRaw(p.inc) + ' y gastaste ' + copRaw(p.exp) + '.', rate < 20 ? 'Intenta ahorrar al menos 20% de lo que ingresa.' : ''); }
          else if (p.exp > 0) add('bad', 'Gastas sin ingresos registrados', 'Este mes llevas ' + copRaw(p.exp) + ' en gastos personales y ningún ingreso.', 'Registra tu sueldo o ingresos para ver el balance real.');
          var sp = spendByCat(ck), tsp = sum(sp, function (c) { return c.v; });
          if (sp.length && tsp > 0 && sp[0].v / tsp > .4 && sp.length > 1) add('warn', sp[0].ic + ' ' + sp[0].k + ' es el ' + Math.round(sp[0].v / tsp * 100) + '% de tus gastos', 'Es la categoría que más pesa este mes.', 'Ponle un tope en el presupuesto para controlarla.');
          var over2 = 0, near = 0; sp.forEach(function (c) { var l = F().bud[c.id]; if (l) { if (c.v >= l) over2++; else if (c.v >= l * .8) near++; } });
          var nb = Object.keys(F().bud).length;
          if (!nb) add('warn', 'Sin presupuesto definido', 'No tienes topes por categoría.', 'Define un tope en Comida, Ocio y Transporte.');
          else if (over2) add('bad', over2 + ' categoría' + (over2 === 1 ? '' : 's') + ' por encima del tope', 'Ya superaste el máximo que definiste.', 'Frena esos gastos lo que queda del mes.');
          else if (near) add('warn', near + ' categoría' + (near === 1 ? '' : 's') + ' cerca del tope', 'Estás al 80% o más del máximo.');
          else add('ok', 'Presupuesto bajo control', 'Todas las categorías con tope van por debajo del 80%.');
          var debt = sum(F().ptx.filter(function (x) { return x.type === 'egreso' && done(x) && x.cat === 'c-deu' && mkOf(x.date) === ck; }), function (x) { return x.amount; });
          if (p.inc > 0 && debt > 0) { var dp = Math.round(debt / p.inc * 100); if (dp >= 30) add('bad', 'Deudas: ' + dp + '% de tus ingresos', 'Pagas ' + copRaw(debt) + ' este mes en deudas y créditos.', 'Prioriza pagar la deuda más cara. Lo sano es menos del 30%.'); else if (dp >= 15) add('warn', 'Deudas: ' + dp + '% de tus ingresos', 'Pagas ' + copRaw(debt) + ' este mes.'); }
          var avg = pe3 / 3, cash = scopeBal('personal');
          if (avg > 0) { var mo = cash / avg; add(mo >= 3 ? 'ok' : mo >= 1 ? 'warn' : 'bad', 'Colchón: ' + (mo < 0 ? '0' : mo.toFixed(1).replace('.', ',')) + ' meses de gastos', 'Tienes ' + copRaw(cash) + ' en bolsillos personales y gastas ~' + copRaw(avg) + ' al mes.', mo < 3 ? 'Apunta a tener 3 meses de gastos guardados como fondo de emergencia.' : ''); }
          var pp = F().ptx.filter(function (x) { return x.type === 'egreso' && !done(x) && x.date < today(); }); if (pp.length) add('warn', pp.length + ' pago' + (pp.length === 1 ? '' : 's') + ' personal' + (pp.length === 1 ? '' : 'es') + ' vencido' + (pp.length === 1 ? '' : 's'), copRaw(sum(pp, function (x) { return x.amount; })) + ' sin pagar.', 'Revísalos en el buzón de entrada.');
        }
      }
      var score = null, real = f.filter(function (x) { return x.lvl !== 'info'; });
      if (real.length) { score = 100; real.forEach(function (x) { score -= x.lvl === 'bad' ? 16 : x.lvl === 'warn' ? 7 : 0; }); score = Math.max(5, Math.min(100, score)); }
      return { f: f, score: score, label: score == null ? '' : score >= 80 ? 'Saludable' : score >= 60 ? 'Estable' : score >= 40 ? 'En riesgo' : 'Crítico' };
    }
    function diagHtml() {
      var m = mode === 'negocio' ? 'negocio' : mode === 'personal' ? 'personal' : 'global', d = diagnose(m), R = 44, C = 2 * Math.PI * R;
      var cls = d.score == null ? '' : d.score >= 80 ? 'good' : d.score >= 60 ? 'ok' : d.score >= 40 ? 'warn' : 'bad';
      var tips = d.f.filter(function (x) { return x.tip && x.lvl !== 'ok'; }).sort(function (a, b) { return (b.lvl === 'bad') - (a.lvl === 'bad'); }).slice(0, 3);
      return '<div class="fx-diag"><div class="fx-score ' + cls + '"><svg viewBox="0 0 100 100" width="132" height="132" role="img" aria-label="Puntaje ' + (d.score == null ? 'sin datos' : d.score + ' de 100') + '"><circle cx="50" cy="50" r="' + R + '" fill="none" stroke="var(--line)" stroke-width="6"/>' + (d.score == null ? '' : '<circle class="seg" style="--i:0" cx="50" cy="50" r="' + R + '" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + C * d.score / 100 + ' ' + C + '" transform="rotate(-90 50 50)"/>') + '</svg><div class="fx-sc"><b class="num">' + (d.score == null ? '—' : d.score) + '</b><small>' + (d.label || 'Sin datos') + '</small></div></div>'
        + '<div class="fx-sd"><b>' + (m === 'negocio' ? 'Salud del negocio' : m === 'personal' ? 'Salud de tus finanzas personales' : 'Salud financiera global') + '</b><p>Calculado con tus datos reales de este mes y los 3 últimos. Es una guía orientativa, no una asesoría financiera.</p></div></div>'
        + (tips.length ? '<div class="fx-todo"><h3>Qué hacer primero</h3>' + tips.map(function (t) { return '<div class="fx-t ' + t.lvl + '">' + ico(t.lvl === 'bad' ? 'warn' : 'target') + '<span>' + esc(t.tip) + '</span></div>'; }).join('') + '</div>' : '')
        + '<div class="fx-finds">' + (d.f.length ? d.f.map(function (x) { return '<div class="fx-f ' + x.lvl + '"><i></i><div><b>' + esc(x.title) + '</b><small>' + esc(x.text) + '</small></div></div>'; }).join('') : empty('Aún no hay datos para diagnosticar', 'Registra movimientos y vuelve.')) + '</div>';
    }
    I.V['p-diag'] = function () { return head('Diagnóstico financiero', 'Cómo van tus finanzas, con recomendaciones claras', '') + '<article class="card sg rev" style="--d:1">' + diagHtml() + '</article>'; };

    /* ----- buzón de entrada ----- */
    var inb = { scope: '', tab: 'open', range: '7', day: '' };
    function inboxItems(scope) {
      var t = today(), open = [], hist = [];
      function push(o) { (o.done ? hist : open).push(o); }
      if (scope !== 'personal') {
        S.clients.forEach(function (c) { if (c.status === 'Inactivo' || !c.nextPay) return; push({ key: 'c' + c.id, date: c.nextPay, dir: 'cobrar', scope: 'negocio', title: 'Cobro: ' + c.name, sub: (c.plan || 'Sin plan') + ' · membresía', amt: +c.fee || 0, ic: 'users', act: 'openClient', id: c.id, btn: ['payClient', 'Cobrar'] }); });
        S.transactions.forEach(function (x) {
          if (x.status === 'Pendiente') push({ key: 't' + x.id, date: x.date, dir: x.type === 'ingreso' ? 'cobrar' : 'pagar', scope: 'negocio', title: (x.type === 'ingreso' ? 'Por cobrar: ' : 'Por pagar: ') + (x.concept || x.category), sub: 'Negocio · ' + x.category + (x.code ? ' · ' + x.code : ''), amt: x.amount, ic: x.type === 'ingreso' ? 'in' : 'out', act: 'editTx', id: x.id, btn: x.type === 'ingreso' ? ['markPaid', 'Cobrado'] : null });
          else if (x.type === 'ingreso' && x.clientId) push({ key: 'h' + x.id, date: x.date, dir: 'cobrar', scope: 'negocio', done: true, title: 'Cobro recibido: ' + (x.concept || x.category), sub: 'Negocio · ' + x.category, amt: x.amount, ic: 'tick', act: 'editTx', id: x.id });
        });
      }
      if (scope !== 'negocio') {
        F().ptx.forEach(function (x) {
          var c = catById(x.cat);
          if (x.status === 'Pendiente') push({ key: 'p' + x.id, date: x.date, dir: x.type === 'ingreso' ? 'cobrar' : 'pagar', scope: 'personal', title: (x.type === 'ingreso' ? 'Me deben: ' : 'Por pagar: ') + (x.concept || (c ? c.name : 'Movimiento')), sub: 'Personal · ' + (c ? c.name : 'Sin categoría') + (x.code ? ' · ' + x.code : ''), amt: x.amount, ic: x.type === 'ingreso' ? 'in' : 'out', act: 'editPTx', id: x.id, btn: ['payPTx', x.type === 'ingreso' ? 'Cobrado' : 'Pagado'] });
          else if (x.paidAt) push({ key: 'ph' + x.id, date: x.paidAt, dir: x.type === 'ingreso' ? 'cobrar' : 'pagar', scope: 'personal', done: true, title: (x.type === 'ingreso' ? 'Cobrado: ' : 'Pagado: ') + (x.concept || (c ? c.name : '')), sub: 'Personal', amt: x.amount, ic: 'tick', act: 'editPTx', id: x.id });
        });
        var ck = curMK(), sp = spendByCat(ck);
        sp.forEach(function (s) { var l = F().bud[s.id]; if (l && s.v >= l * .8) push({ key: 'b' + s.id + ck, date: t, dir: 'alerta', scope: 'personal', title: s.v >= l ? 'Te pasaste del tope en ' + s.k : 'Cerca del tope en ' + s.k, sub: copRaw(s.v) + ' de ' + copRaw(l) + ' este mes', amt: 0, ic: 'warn', act: 'nav', id: 'p-presup', nav: 'p-presup' }); });
      }
      S.tasks.forEach(function (k) {
        var tp = k.scope === 'personal' ? 'personal' : 'negocio'; if (scope !== 'all' && scope !== tp) return;
        push({ key: 'k' + k.id, date: k.date, tm: k.time || '', dir: 'tarea', scope: tp, done: !!k.done, title: k.text, sub: (k.time ? 'Recordatorio ' + k.time : 'Tarea') + (tp === 'personal' ? ' · Personal' : '') + (k.clientId ? ' · ' + (I.cname(k.clientId) || '') : '') + (k.note ? ' · ' + (k.note.length > 34 ? k.note.slice(0, 34) + '…' : k.note) : ''), amt: 0, ic: k.time ? 'clock' : 'check', act: 'editTask', id: k.id, clip: 'task:' + k.id, btn: k.done ? ['toggleTask', 'Reabrir'] : ['toggleTask', 'Hecha'] });
      });
      cardInbox(scope, push);
      var bal = balances(); Object.keys(bal).forEach(function (k) { var o = bal[k]; if (o.bal < 0 && !isCard(o.acc) && (scope === 'all' || scope === o.acc.scope)) push({ key: 'n' + k, date: t, dir: 'alerta', scope: o.acc.scope, title: 'Saldo negativo en ' + o.acc.name, sub: copRaw(o.bal), amt: 0, ic: 'warn', act: 'nav', id: 'p-cuentas', nav: 'p-cuentas' }); });
      open.sort(function (a, b) { return a.date.localeCompare(b.date) || (a.tm || '').localeCompare(b.tm || ''); }); hist.sort(function (a, b) { return b.date.localeCompare(a.date); });
      return { open: open, hist: hist };
    }
    function inboxRow(x) {
      var inn = x.dir === 'cobrar', isAlert = x.dir === 'alerta';
      var dl = x.date < today() && !x.done && !x.rem ? '<span class="due bad">Vencido</span>' : (x.tm && x.date === today() && !x.done && x.tm < (function () { var n = new Date(); return ('0' + n.getHours()).slice(-2) + ':' + ('0' + n.getMinutes()).slice(-2); })() ? '<span class="due bad">Ya pasó la hora</span>' : '');
      return '<div class="li fx-in ' + x.dir + (x.done ? ' dn' : '') + '"><span class="fx-di ' + x.dir + '">' + ico(x.ic) + '</span><div class="grow" data-act="' + x.act + '" data-id="' + esc(x.id) + '"' + (x.nav ? ' data-v="' + x.nav + '"' : '') + ' tabindex="0" role="button"><b>' + esc(x.title) + '</b><small>' + esc(x.sub) + ' · ' + fdate(x.show || x.date) + (x.tm ? ' · ' + x.tm : '') + ' ' + dl + (x.clip ? ' ' + I.clipHtml(x.clip) : '') + '</small></div>'
        + (x.amt ? '<span class="fx-amt ' + (inn ? 'in' : 'out') + '">' + cop(x.amt) + '</span>' : '')
        + (x.btn ? '<button class="btn sm pri" data-act="' + x.btn[0] + '" data-id="' + esc(x.id) + '"' + (x.btn[2] ? (x.btn[0] === 'ccOk' ? ' data-k="' : ' data-v="') + esc(x.btn[2]) + '"' : '') + '>' + x.btn[1] + '</button>' : '') + '</div>';
    }
    function inRangeD(d) {
      var t = today();
      if (inb.range === 'day') return d === inb.day;
      if (inb.range === 'today') return d <= t;
      if (inb.range === '7') return d <= addD(t, 7);
      if (inb.range === '30') return d <= addD(t, 30);
      return true;
    }
    function countOpen(scope) { var t = today(); return inboxItems(scope).open.filter(function (x) { return x.date <= t; }).length; }
    function scopeNow() { return inb.scope || (mode === 'personal' ? 'personal' : mode === 'global' ? 'all' : 'negocio'); }
    function inboxHtml() {
      var sc = scopeNow(), it = inboxItems(sc), list = inb.tab === 'hist' ? it.hist.filter(function (x) { return inb.range === 'day' ? x.date === inb.day : true; }) : it.open.filter(function (x) { return x.dir === 'alerta' || inRangeD(x.date); });
      var t = today(), tm = addD(t, 1), groups = [];
      if (inb.tab === 'hist') {
        var by = {}; list.forEach(function (x) { (by[x.date] = by[x.date] || []).push(x); });
        Object.keys(by).sort().reverse().slice(0, 40).forEach(function (d) { groups.push([d === t ? 'Hoy' : fdate(d), by[d]]); });
      } else {
        var g = { v: [], h: [], m: [], s: [], l: [] };
        list.forEach(function (x) { (x.date < t ? g.v : x.date === t ? g.h : x.date === tm ? g.m : x.date <= addD(t, 7) ? g.s : g.l).push(x); });
        [['Vencidos', g.v, 'bad'], ['Hoy', g.h, 'warn'], ['Mañana', g.m, ''], ['Esta semana', g.s, ''], ['Más adelante', g.l, '']].forEach(function (a) { if (a[1].length) groups.push([a[0], a[1], a[2]]); });
      }
      var chips = function (k, arr2) { return '<div class="chips">' + arr2.map(function (a) { return '<button class="chip' + (inb[k] === a[0] || (k === 'scope' && sc === a[0]) ? ' on' : '') + '" data-act="inb" data-k="' + k + '" data-v="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>'; };
      var perm = ('Notification' in window) ? Notification.permission : 'unsupported';
      var cnt = it.open.filter(function (x) { return x.date <= t; }).length;
      return '<div class="pn-kpis">' + I.pnK('Para hoy o vencidos', String(cnt), cnt ? 'bad' : '') + I.pnK('Por cobrar', cop(sum(it.open.filter(function (x) { return x.dir === 'cobrar'; }), function (x) { return x.amt; })), '') + I.pnK('Por pagar', cop(sum(it.open.filter(function (x) { return x.dir === 'pagar'; }), function (x) { return x.amt; })), '') + '</div>'
        + chips('scope', [['negocio', 'Negocio'], ['personal', 'Personal'], ['all', 'Todo']])
        + chips('tab', [['open', 'Pendientes'], ['hist', 'Historial']])
        + (inb.tab === 'open' ? chips('range', [['today', 'Hoy'], ['7', '7 días'], ['30', '30 días'], ['all', 'Todo']]) : '')
        + '<div class="fx-dayrow"><label class="btn sm ghost datepick">' + ico('calendar') + (inb.range === 'day' && inb.day ? fdate(inb.day) : 'Elegir un día') + '<input type="date" data-fx="inbDay" value="' + esc(inb.day) + '"></label>' + (inb.range === 'day' ? '<button class="btn sm ghost" data-act="inb" data-k="range" data-v="7">Quitar día</button>' : '') + '</div>'
        + (groups.length ? groups.map(function (g2) { return '<div class="fx-grp ' + (g2[2] || '') + '"><h3>' + g2[0] + ' <span class="sub">(' + g2[1].length + ')</span></h3><div class="ul">' + g2[1].map(inboxRow).join('') + '</div></div>'; }).join('') : '<p class="pn-empty">' + (inb.tab === 'hist' ? 'Sin historial para este filtro.' : 'Todo al día. No tienes pendientes en este rango.') + '</p>')
        + (perm === 'default' ? '<div class="setrow" style="margin-top:12px"><button class="btn ghost" data-act="notifOn">' + ico('bell') + 'Activar avisos del navegador</button></div><p class="pn-line">Te avisamos de cobros, pagos y tareas del día mientras el panel esté abierto.</p>' : perm === 'denied' ? '<p class="pn-line">Los avisos del navegador están bloqueados. Puedes activarlos en los permisos del sitio.</p>' : '');
    }
    ACT.inb = function (el) { inb[el.dataset.k] = el.dataset.v; if (el.dataset.k === 'range' && el.dataset.v !== 'day') inb.day = ''; I.refreshPanel(); };
    ACT.openInbox = function () { band = 'in'; I.openPanel('inbox'); };
    ACT.openOutbox = function () { band = 'out'; I.openPanel('inbox'); };
    ACT.band = function (el) { band = el.dataset.v === 'out' ? 'out' : 'in'; I.refreshPanel(); };
    ACT.notifOn = function () {
      if (!('Notification' in window)) { I.toast('Este navegador no permite avisos'); return; }
      Notification.requestPermission().then(function (p) { I.toast(p === 'granted' ? 'Avisos activados' : 'No se activaron los avisos'); I.refreshPanel(); notifyCheck(true); });
    };
    var oB = ACT.panel; var band = 'in';

    /* ----- buzón de salida (historial de lo que hiciste) ----- */
    var out = { kind: 'todos', day: '' };
    var KINDS = [['todos', 'Todo'], ['cliente', 'Clientes'], ['movimiento', 'Dinero'], ['tarea', 'Tareas'], ['personal', 'Personal'], ['transferencia', 'Transferencias'], ['otro', 'Otros']];
    var KICO = { cliente: 'users', movimiento: 'swap', tarea: 'check', soporte: 'clip', personal: 'wallet', transferencia: 'transfer', bolsillo: 'bank', categoria: 'tag', meta: 'target' };
    function outboxHtml() {
      var l = F().log.slice().reverse().filter(function (x) {
        if (out.day && String(x.t).slice(0, 10) !== out.day && localDay(x.t) !== out.day) return false;
        if (out.kind === 'todos') return true; if (out.kind === 'otro') return ['soporte', 'bolsillo', 'categoria', 'meta'].indexOf(x.k) >= 0; return x.k === out.kind;
      });
      var by = {}, order = []; l.forEach(function (x) { var d = localDay(x.t); if (!by[d]) { by[d] = []; order.push(d); } by[d].push(x); });
      var t = today(), y = addD(t, -1), todayN = (by[t] || []).length;
      return '<div class="pn-kpis">' + I.pnK('Acciones hoy', String(todayN), '') + I.pnK('Registradas', String(F().log.length), '') + I.pnK('Último', F().log.length ? hhmm(F().log[F().log.length - 1].t) : '—', '') + '</div>'
        + '<div class="chips">' + KINDS.map(function (k) { return '<button class="chip' + (out.kind === k[0] ? ' on' : '') + '" data-act="outf" data-v="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>'
        + '<div class="fx-dayrow"><label class="btn sm ghost datepick">' + ico('calendar') + (out.day ? fdate(out.day) : 'Elegir un día') + '<input type="date" data-fx="outDay" value="' + esc(out.day) + '"></label>' + (out.day ? '<button class="btn sm ghost" data-act="outf" data-v="__day">Quitar día</button>' : '') + '</div>'
        + (order.length ? order.slice(0, 60).map(function (d) { return '<div class="fx-grp"><h3>' + (d === t ? 'Hoy' : d === y ? 'Ayer' : fdate(d)) + ' <span class="sub">(' + by[d].length + ')</span></h3><div class="ul">' + by[d].map(function (x) { return '<div class="li fx-out"><span class="fx-di ' + x.a + '">' + ico(KICO[x.k] || 'check') + '</span><div class="grow"><b>' + esc(x.x) + '</b><small>' + hhmm(x.t) + ' · ' + ({ add: 'Agregado', edit: 'Editado', del: 'Eliminado', done: 'Completado' }[x.a] || '') + '</small></div></div>'; }).join('') + '</div></div>'; }).join('') : '<p class="pn-empty">Aún no hay acciones registradas' + (out.kind !== 'todos' || out.day ? ' con este filtro' : '') + '. Todo lo que hagas (clientes, movimientos, tareas…) aparecerá aquí con su día y hora.</p>');
    }
    ACT.outf = function (el) { if (el.dataset.v === '__day') out.day = ''; else out.kind = el.dataset.v; I.refreshPanel(); };
    function localDay(iso) { var d = new Date(iso); if (isNaN(d.getTime())) return String(iso).slice(0, 10); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function hhmm(iso) { var d = new Date(iso); return isNaN(d.getTime()) ? '' : pad(d.getHours()) + ':' + pad(d.getMinutes()); }

    function outSeen() { try { var v = localStorage.getItem('euko-outseen'); if (!v) { v = new Date().toISOString(); localStorage.setItem('euko-outseen', v); } return v; } catch (e) { return new Date().toISOString(); } }
    function markOutSeen() { try { localStorage.setItem('euko-outseen', new Date().toISOString()); } catch (e) { } }
    function countOut() { var sn = outSeen(); return F().log.filter(function (x) { return String(x.t) > sn; }).length; }
    function bandejaHtml() {
      var sc = mode === 'personal' ? 'personal' : mode === 'global' ? 'all' : 'negocio', ni = countOpen(sc), no = countOut();
      var seg = '<div class="bseg" role="tablist"><button role="tab" aria-selected="' + (band === 'in') + '" class="' + (band === 'in' ? 'on' : '') + '" data-act="band" data-v="in">' + ico('inbox') + '<span>Entrada</span>' + (ni ? '<em>' + (ni > 9 ? '9+' : ni) + '</em>' : '') + '</button><button role="tab" aria-selected="' + (band === 'out') + '" class="' + (band === 'out' ? 'on' : '') + '" data-act="band" data-v="out">' + ico('outbox') + '<span>Salida</span>' + (no ? '<em>' + (no > 9 ? '9+' : no) + '</em>' : '') + '</button></div>';
      var body = band === 'out' ? outboxHtml() : inboxHtml();
      if (band === 'out') setTimeout(function () { if (band === 'out') { markOutSeen(); badges(); } }, 1200);
      return seg + body;
    }
    E.panels = { inbox: bandejaHtml, outbox: outboxHtml, diagnostico: diagHtml, categorias: categoriasHtml };

    /* ----- registro automático de acciones (buzón de salida) ----- */
    function log(k, a, x, ref) { F().log.push({ id: I.uid(), t: new Date().toISOString(), k: k, a: a, x: x, ref: ref || '' }); if (F().log.length > 600) F().log.splice(0, F().log.length - 600); }
    function byId(a) { var m = {}; (a || []).forEach(function (x) { if (x && x.id != null) m[x.id] = x; }); return m; }
    function diffColl(prev, cur, spec, evts) {
      var p = byId(prev), c = byId(cur);
      Object.keys(c).forEach(function (id) {
        if (!p[id]) evts.push([spec.k, 'add', spec.add(c[id]), id]);
        else if (!(spec.eq ? spec.eq(p[id], c[id]) : JSON.stringify(p[id]) === JSON.stringify(c[id]))) { var r = spec.edit ? spec.edit(p[id], c[id]) : null; if (r) evts.push([spec.k, r[0], r[1], id]); }
      });
      Object.keys(p).forEach(function (id) { if (!c[id]) evts.push([spec.k, 'del', spec.del(p[id]), id]); });
    }
    var tyn = function (x) { return x.type === 'ingreso' ? 'ingreso' : 'egreso'; };
    var SPECS = {
      clients: { k: 'cliente', add: function (c) { return 'Agregaste al cliente ' + c.name; }, edit: function (a, b) { return ['edit', 'Editaste al cliente ' + b.name]; }, del: function (c) { return 'Eliminaste al cliente ' + c.name; } },
      transactions: { k: 'movimiento', eq: function (a, b) { if (!a.code) { a = Object.assign({}, a); b = Object.assign({}, b); delete a.code; delete b.code; delete a.account; delete b.account; } return JSON.stringify(a) === JSON.stringify(b); }, add: function (x) { return 'Registraste un ' + tyn(x) + ' de ' + copRaw(x.amount) + ' · ' + (x.concept || x.category) + (x.code ? ' (' + x.code + ')' : ''); },
        edit: function (a, b) { if (a.status === 'Pendiente' && b.status !== 'Pendiente') return ['done', (b.type === 'ingreso' ? 'Cobraste ' : 'Pagaste ') + copRaw(b.amount) + ' · ' + (b.concept || b.category)]; return ['edit', 'Editaste el ' + tyn(b) + ' ' + (b.concept || b.category) + ' (' + copRaw(b.amount) + ')']; }, del: function (x) { return 'Eliminaste el ' + tyn(x) + ' ' + (x.concept || x.category) + ' (' + copRaw(x.amount) + ')'; } },
      tasks: { k: 'tarea', add: function (t) { return 'Agregaste la tarea «' + t.text + '»'; }, edit: function (a, b) { return !a.done && b.done ? ['done', 'Completaste la tarea «' + b.text + '»'] : ['edit', 'Editaste la tarea «' + b.text + '»']; }, del: function (t) { return 'Eliminaste la tarea «' + t.text + '»'; } },
      files: { k: 'soporte', add: function (f) { return 'Adjuntaste un soporte (' + f.name + ')'; }, edit: null, del: function (f) { return 'Quitaste el soporte ' + f.name; } }
    };
    var FSPECS = {
      ptx: { k: 'personal', add: function (x) { return 'Registraste ' + (x.type === 'ingreso' ? 'un ingreso' : 'un gasto') + ' personal de ' + copRaw(x.amount) + ' · ' + (x.concept || '') + (x.code ? ' (' + x.code + ')' : ''); }, edit: function (a, b) { if (a.status === 'Pendiente' && b.status !== 'Pendiente') return ['done', (b.type === 'ingreso' ? 'Cobraste' : 'Pagaste') + ' ' + copRaw(b.amount) + ' · ' + (b.concept || '')]; return ['edit', 'Editaste un movimiento personal de ' + copRaw(b.amount)]; }, del: function (x) { return 'Eliminaste un movimiento personal de ' + copRaw(x.amount); } },
      xf: { k: 'transferencia', add: function (x) { return (x.kind === 'sueldo' ? 'Te pagaste sueldo: ' : 'Transferiste ') + copRaw(x.amount) + (x.code ? ' (' + x.code + ')' : ''); }, edit: function (a, b) { return ['edit', 'Editaste la transferencia de ' + copRaw(b.amount)]; }, del: function (x) { return 'Eliminaste la transferencia de ' + copRaw(x.amount); } },
      acc: { k: 'bolsillo', add: function (a) { return 'Creaste el bolsillo ' + a.name; }, edit: function (a, b) { return ['edit', 'Editaste el bolsillo ' + b.name]; }, del: function (a) { return 'Eliminaste el bolsillo ' + a.name; } },
      cats: { k: 'categoria', add: function (c) { return 'Creaste la categoría ' + c.ic + ' ' + c.name; }, edit: function (a, b) { return ['edit', 'Editaste la categoría ' + b.ic + ' ' + b.name]; }, del: function (c) { return 'Eliminaste la categoría ' + c.name; } }
    };
    E.onSave = function (prevStr) {
      if (!prevStr) return; var p; try { p = JSON.parse(prevStr); } catch (e) { return; }
      var evts = [], f = F();
      Object.keys(SPECS).forEach(function (k) { diffColl(p[k], S[k], SPECS[k], evts); });
      var pf0 = p.fin || {}; if (p.fin) Object.keys(FSPECS).forEach(function (k) { diffColl(pf0[k], f[k], FSPECS[k], evts); });
      if (p.settings && S.settings && p.settings.goal !== S.settings.goal) evts.push(['meta', 'edit', 'Actualizaste la meta mensual a ' + copRaw(S.settings.goal), '']);
      if (p.settings && JSON.stringify(p.settings.budgets || {}) !== JSON.stringify(S.settings.budgets || {})) evts.push(['meta', 'edit', 'Actualizaste los presupuestos del negocio', '']);
      if (p.fin && JSON.stringify(pf0.bud || {}) !== JSON.stringify(f.bud || {})) evts.push(['meta', 'edit', 'Actualizaste los topes del presupuesto personal', '']);
      /* no perder historial: unir el registro previo con el actual (aunque se deshaga algo) */
      var have = {}; f.log.forEach(function (l) { have[l.id] = 1; });
      var prevLog = (pf0.log || []).filter(function (l) { return l && !have[l.id]; });
      if (prevLog.length) { f.log = prevLog.concat(f.log).sort(function (a, b) { return String(a.t).localeCompare(String(b.t)); }); }
      if (evts.length > 30) { log('otro', 'edit', 'Se actualizaron ' + evts.length + ' registros a la vez (importación, restauración o limpieza)', ''); }
      else evts.forEach(function (e) { if (!f.log.some(function (l) { return l.ref === e[3] && l.x === e[2] && Date.now() - new Date(l.t).getTime() < 1500; })) log(e[0], e[1], e[2], e[3]); });
      if (f.log.length > 600) f.log.splice(0, f.log.length - 600);
    };

    /* ----- avisos y distintivos ----- */
    function badges() {
      var sc = mode === 'personal' ? 'personal' : mode === 'global' ? 'all' : 'negocio', n = countOpen(sc) + countOut(), s = n > 9 ? '9+' : String(n);
      var ib = $('#inboxbtn'); if (ib) { if (n) ib.setAttribute('data-badge', s); else ib.removeAttribute('data-badge'); ib.classList.toggle('alert', n > 0); }
      document.querySelectorAll('#rail .rbtn[data-p="inbox"]').forEach(function (b) { if (n) b.setAttribute('data-badge', s); else b.removeAttribute('data-badge'); });
    }
    /* puntos del riel: verde = aviso, amarillo = alerta, rojo = pendiente */
    E.railState = function () {
      var sc = mode === 'personal' ? 'personal' : mode === 'global' ? 'all' : 'negocio', it = inboxItems(sc).open, o = {}, t = today();
      var al = it.filter(function (x) { return x.dir === 'alerta'; });
      if (mode !== 'negocio') { o.diagnostico = al.some(function (x) { return /^(Te pasaste|Saldo negativo)/.test(x.title); }) ? 'bad' : al.some(function (x) { return /^Cerca/.test(x.title); }) ? 'warn' : ''; }
      var neg = al.some(function (x) { return /^Saldo negativo/.test(x.title); });
      var cc = it.filter(function (x) { return x.dir === 'pagar' && /^cc/.test(x.key); });
      var ccOver = cc.some(function (x) { return !x.rem; }), ccSoon = cc.some(function (x) { return x.rem && x.date <= t; });
      o.cuentas = (neg || ccOver) ? 'bad' : ccSoon ? 'warn' : '';
      return o;
    };
    E.afterRender = function () { badges(); };
    var NK = 'euko-notified';
    function notifyCheck(manual) {
      try {
        if (!manual && document.body.classList.contains('lock')) return;
        var sc = mode === 'personal' ? 'personal' : mode === 'global' ? 'all' : 'negocio', t = today();
        var due = inboxItems('all').open.filter(function (x) { return x.dir !== 'alerta' && x.date <= t; });
        var st = {}; try { st = JSON.parse(localStorage.getItem(NK) || '{}') || {}; } catch (e) {} if (st.d !== t) st = { d: t, ids: [] };
        var fresh = due.filter(function (x) { return st.ids.indexOf(x.key) < 0; });
        if (!fresh.length) { if (manual && due.length) I.toast('Tienes ' + due.length + ' pendientes. Abre el buzón.', 'Abrir', 'openInbox'); return; }
        fresh.forEach(function (x) { st.ids.push(x.key); }); try { localStorage.setItem(NK, JSON.stringify(st)); } catch (e) {}
        var msg = fresh.length === 1 ? fresh[0].title : fresh.length + ' pendientes para hoy o vencidos';
        if (document.hidden && 'Notification' in window && Notification.permission === 'granted') { try { new Notification('EUKO · Buzón de entrada', { body: msg, tag: 'euko-' + t }); } catch (e) {} }
        else I.toast('🔔 ' + msg, 'Abrir', 'openInbox');
      } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { badges(); setTimeout(function () { notifyCheck(false); }, 600); } });
    setInterval(function () { badges(); notifyCheck(false); }, 5 * 60 * 1000);
    setTimeout(function () { renderModeBar(); badges(); notifyCheck(false); }, 900);
    var ib = $('#inboxbtn');
    if (ib) { ib.innerHTML = ico('inbox'); }
    renderModeBar();
  });
})();
