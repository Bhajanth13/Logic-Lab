/* Keeps the app working offline. Change VERSION with every release. */
const VERSION = 'kmap-studio-8.5.0';
const FILES = ['./', 'index.html', 'css/app.css', 'js/core.js', 'js/draw.js', 'js/learn.js', 'js/qm.js', 'js/decks.js', 'js/course.js', 'js/course2.js', 'js/quiz.js', 'js/icons.js', 'js/stage.js', 'js/lab.js', 'js/labwork.js', 'js/labui.js', 'js/fault.js', 'js/labfix.js', 'js/kit.js', 'js/parts.js', 'js/splash.js', 'js/coach.js', 'js/maker.js', 'js/guide.js', 'js/atlas.js', 'js/kikibrain.js', 'js/kikikey.js', 'js/kikiears.js', 'js/kikiname.js', 'js/kikiwake.js', 'js/kikipace.js', 'js/kiki.js', 'js/courses.js', 'js/lessons.js', 'js/classes.js', 'js/playground.js', 'js/app.js', 'js/scene.js', 'js/roll.js', 'js/vector.js', 'js/glyphs.js', 'js/vendor/three.module.min.js', 'js/vendor/three.core.min.js',
  'fonts/sans-400.woff2', 'fonts/sans-500.woff2', 'fonts/sans-600.woff2', 'fonts/mono-400.woff2', 'fonts/mono-600.woff2', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kmap-studio-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  /* Recorded lines are saved as they are first heard, and stay after an update. */
  if (u.pathname.includes('/voice/')) return e.respondWith(caches.open('lab-voice').then(c => c.match(e.request).then(r => r || fetch(e.request).then(f => { if (f.ok) c.put(e.request, f.clone()); return f; }))).catch(() => new Response('', { status: 504 })));
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)).catch(() => new Response('', { status: 504 })));
});
