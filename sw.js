/* EUKO · modo sin conexión (2.6.2)
   Guarda la app en el dispositivo para que abra sin internet. Los datos ya viven en el dispositivo;
   cuando vuelve la señal, la nube sincroniza los cambios pendientes por su cuenta. */
var V = 'euko-262';
var SHELL = ['./', 'index.html', 'style.css', 'admin.html', 'index1.css?v=541', 'index1.js?v=541', 'finanzas.js?v=541', 'reportes.js?v=541', 'session.js', 'cloud.js', 'manifest.webmanifest'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V && k.indexOf('euko-') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function put(req, res) { if (res && (res.ok || res.type === 'opaque')) { var c = res.clone(); caches.open(V).then(function (ch) { ch.put(req, c); }); } return res; }
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url), same = u.origin === self.location.origin;
  var ext = /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname) || (u.hostname === 'www.gstatic.com' && u.pathname.indexOf('/firebasejs/') === 0);
  if (!same && !ext) return;            /* Firestore y demás: siempre directo a la red */
  if (r.mode === 'navigate') {          /* páginas: red primero (para recibir actualizaciones) y, sin señal, la copia guardada */
    e.respondWith(fetch(r).then(function (res) { return put(r, res); }).catch(function () { return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || caches.match('admin.html') || caches.match('index.html'); }); }));
    return;
  }
  e.respondWith(caches.match(r).then(function (m) {
    var net = fetch(r).then(function (res) { return put(r, res); }).catch(function () { return m; });
    return m || net;                    /* archivos: lo guardado al instante y se refresca de fondo */
  }));
});
