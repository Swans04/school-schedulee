// ==================== SERVICE WORKER ====================
// Стратегия network-first: свежие данные в приоритете, кеш — только когда сети нет.
// Firestore и Firebase SDK не кешируем: это живые данные и чужие домены.

const CACHE = 'school-schedule-v2';

const ASSETS = [
    '/',
    '/index.html',
    '/register.html',
    '/superadmin.html',
    '/css/styles.css',
    '/manifest.webmanifest',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/icons/icon-maskable-512.png',
    '/js/escape.js',
    '/js/config.js',
    '/js/theme.js',
    '/js/firebase-init.js',
    '/js/state.js',
    '/js/notifications.js',
    '/js/landing.js',
    '/js/db.js',
    '/js/auth.js',
    '/js/bell-times.js',
    '/js/teachers-subjects.js',
    '/js/multiselect.js',
    '/js/lessons-count.js',
    '/js/reset.js',
    '/js/filters.js',
    '/js/date-utils.js',
    '/js/conflicts.js',
    '/js/overrides.js',
    '/js/render.js',
    '/js/admin-ops.js',
    '/js/context-menu.js',
    '/js/import-export.js',
    '/js/stats.js',
    '/js/keyboard.js',
    '/js/init.js',
    '/js/pwa.js',
    '/js/register.js',
    '/js/superadmin.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then((cache) => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    event.respondWith(networkFirst(request));
});

async function networkFirst(request) {
    try {
        const response = await fetch(request);
        if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
    } catch (error) {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
            const shell = await caches.match('/index.html');
            if (shell) return shell;
        }
        throw error;
    }
}
