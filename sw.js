const CACHE_NAME = 'nuvio-v69';
const STATIC_ASSETS = [
    './',
    './index.html',
    './ai.html',
    './manifest.json',
    './assets/layer-group.svg',
    './css/base.css?v=10',
    './css/layout.css',
    './css/components.css?v=2',
    './css/dashboard.css?v=7',
    './css/tasks-focus.css?v=4',
    './css/productivity.css',
    './css/tracking.css',
    './css/personal.css',
    './css/responsive.css?v=11',
    './css/auth.css?v=2',
    './css/motion.css?v=2',
    './css/ai-chat.css?v=4',
    './css/ai-page.css?v=20',
    './js/app.js?v=6',
    './js/supabase-config.js',
    './js/supabase-client.js',
    './js/auth.js?v=8',
    './js/cloud-sync.js?v=13',
    './js/i18n.js?v=9',
    './js/storage.js',
    './js/ui.js?v=9',
    './js/dashboard.js?v=2',
    './js/tasks.js?v=6',
    './js/focus.js?v=9',
    './js/habits.js?v=2',
    './js/tracking.js',
    './js/prayer-reports.js',
    './js/main.js?v=2',
    './js/ai-page.js?v=37'
];

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);

        // A single missing/stale asset must not cancel the entire SW install.
        // Successful assets are cached; failed ones remain available online
        // and can be retried by the normal fetch handler later.
        await Promise.allSettled(STATIC_ASSETS.map(async (asset) => {
            const response = await fetch(asset, { cache: 'reload' });
            if (!response.ok) throw new Error(`Asset unavailable: ${asset} (${response.status})`);
            await cache.put(asset, response);
        }));

        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => Promise.all(
                cacheNames
                    .filter((name) => name.startsWith('nuvio-') && name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) {
        return;
    }

    event.respondWith((async () => {
        try {
            const response = await fetch(event.request);
            if (response.ok) {
                const cache = await caches.open(CACHE_NAME);
                await cache.put(event.request, response.clone());
                return response;
            }

            // Prefer a previously cached working asset if the server currently
            // returns an error for a versioned/static resource.
            const cached = await caches.match(event.request);
            return cached || response;
        } catch (error) {
            const cached = await caches.match(event.request);
            if (cached) return cached;

            if (event.request.mode === 'navigate') {
                const fallback = await caches.match('./index.html');
                if (fallback) return fallback;
            }
            return Response.error();
        }
    })());
});
