/* Offline support: the page, pictures and sounds you have opened once keep working without a connection.
   Needs the site to be served over http(s) (GitHub Pages, Netlify, ...). Bump CACHE to force a refresh. */
var CACHE = 'teamdex-v2';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'fonts/jakarta-500.woff2', 'fonts/jakarta-700.woff2', 'fonts/sora-800.woff2'];

self.addEventListener('install', function(e) {
  e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(SHELL); }).then(function() { return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e) {
  e.waitUntil(caches.keys().then(function(keys) {
    return Promise.all(keys.filter(function(k) { return k !== CACHE; }).map(function(k) { return caches.delete(k); }));
  }).then(function() { return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e) {
  var req = e.request;
  if (req.method !== 'GET' || req.headers.get('range')) return;          // video / audio ranges go straight to the network
  var url = new URL(req.url);
  var ok = url.origin === location.origin || url.hostname === 'raw.githubusercontent.com' || url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com';
  if (!ok) return;
  e.respondWith(caches.open(CACHE).then(function(cache) {
    return cache.match(req).then(function(hit) {
      var net = fetch(req).then(function(res) {
        if (res && (res.status === 200 || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
      }).catch(function() { return hit; });
      return hit || net;                                                 // cached copy first, refreshed in the background
    });
  }));
});
