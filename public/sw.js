// Simbion Film High-Performance Asset & 3D Frame Caching Service Worker (100% Free)
const CACHE_NAME = 'simbion-cache-v27';

// Static external CDN assets to pre-cache immediately on install
const PRECACHE_ASSETS = [
    'https://cdn.tailwindcss.com',
    'https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght@6..144,1..1000&family=Google+Sans:ital,opsz,wght@0,17..18,400..700;1,17..18,400..700&display=swap'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(PRECACHE_ASSETS).catch((err) => {
                console.warn('[SW] Pre-cache warning:', err);
            });
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((name) => {
                    if (name !== CACHE_NAME) {
                        return caches.delete(name);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Skip non-GET requests, byte-range streaming (videos), Firebase, API calls, and Vite dev internals
    if (
        event.request.method !== 'GET' ||
        event.request.headers.has('range') ||
        /\.(webm|mp4)$/i.test(url.pathname) ||
        url.pathname.includes('firestore') ||
        url.pathname.includes('firebase') ||
        url.pathname.startsWith('/api/') ||
        url.pathname.startsWith('/@') ||
        url.pathname.includes('node_modules')
    ) {
        return;
    }

    // 1. Cache-First for 3D Glass Sequence Frames & Static Media (Supabase images, WebP, PNG, JPG, GIF, Woff2, etc.)
    const is3DFrame = url.href.includes('3d%20glass') || url.href.includes('ezgif-frame');
    const isMediaAsset = /\.(webp|png|jpg|jpeg|gif|svg|ico|woff2?|ttf|mp3)$/i.test(url.pathname);

    if (is3DFrame || isMediaAsset) {
        event.respondWith(
            caches.open(CACHE_NAME).then((cache) => {
                return cache.match(event.request).then((cachedResponse) => {
                    if (cachedResponse) {
                        return cachedResponse;
                    }
                    return fetch(event.request).then((networkResponse) => {
                        // Cache valid full responses or opaque cross-origin responses
                        if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
                            cache.put(event.request, networkResponse.clone());
                        }
                        return networkResponse;
                    }).catch(() => {
                        return new Response('', { status: 408, statusText: 'Request Timed Out' });
                    });
                });
            })
        );
        return;
    }

    // Only intercept same-origin HTML/JS/CSS; let external CDN scripts/modules use native browser HTTP cache
    if (url.origin !== self.location.origin) {
        return;
    }

    // 2. Network-First for same-origin HTML, JS, CSS so code & portfolio updates always appear immediately
    event.respondWith(
        fetch(event.request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
                const responseToCache = networkResponse.clone();
                caches.open(CACHE_NAME).then((cache) => {
                    cache.put(event.request, responseToCache);
                });
            }
            return networkResponse;
        }).catch(() => {
            return caches.open(CACHE_NAME)
                .then((cache) => cache.match(event.request))
                .then((cached) => cached || Response.error());
        })
    );
});
