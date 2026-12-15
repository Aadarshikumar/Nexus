const CACHE_NAME = 'nexus-v1';
const RUNTIME_CACHE = 'nexus-runtime-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== RUNTIME_CACHE) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { method, url } = request;

  if (method !== 'GET') {
    return;
  }

  // Skip API calls - they need network-first strategy
  if (url.includes('/api/')) {
    event.respondWith(networkFirst(request));
    return;
  }

  // Rewrite legacy API paths (missing /api prefix)
  if (url.includes('/auth/') || url.includes('/users') || url.includes('/conversations') || url.includes('/messages') || url.includes('/block') || url.includes('/push')) {
    const rewrittenUrl = url.replace('://', '://').replace(/\/auth\//, '/api/auth/')
      .replace(/\/users/, '/api/users')
      .replace(/\/conversations/, '/api/conversations')
      .replace(/\/messages/, '/api/messages')
      .replace(/\/block/, '/api/block')
      .replace(/\/push/, '/api/push');

    const rewrittenRequest = new Request(rewrittenUrl, request);
    event.respondWith(networkFirst(rewrittenRequest));
    return;
  }

  // Cache-first for static assets
  event.respondWith(cacheFirst(request));
});

async function cacheFirst(request) {
  try {
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }

    const response = await fetch(request);
    if (!response || response.status !== 200 || response.type === 'error') {
      return response;
    }

    const cloned = response.clone();
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(request, cloned);

    return response;
  } catch (error) {
    const cachedIndex = await caches.match('/index.html');
    if (cachedIndex && !request.url.includes('.')) {
      return cachedIndex;
    }
    return new Response('Offline - Page not available', {
      status: 503,
      statusText: 'Service Unavailable',
      headers: new Headers({
        'Content-Type': 'text/plain'
      })
    });
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      const cache = await caches.open(RUNTIME_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    return new Response('Offline - Unable to fetch data', {
      status: 503,
      statusText: 'Service Unavailable',
      headers: new Headers({
        'Content-Type': 'text/plain'
      })
    });
  }
}

self.addEventListener('push', (event) => {
  if (event.data) {
    try {
      const data = event.data.json();
      const options = {
        body: data.body || 'You have a new message',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: data.tag || 'nexus-notification',
        data: data.data || {},
        vibrate: [200, 100, 200],
        requireInteraction: false,
      };

      event.waitUntil(
        self.registration.showNotification(data.title || 'Nexus', options)
      );
    } catch (error) {
      console.error('Error showing notification:', error);
    }
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data = event.notification.data;
  let url = '/';

  if (data.conversationId) {
    url = `/chat/${data.conversationId}`;
  } else if (data.userId) {
    url = `/profile/${data.userId}`;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url === url && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});

self.addEventListener('notificationclose', (event) => {
  console.log('Notification closed:', event.notification.tag);
});

// Background sync for pending messages
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-messages') {
    event.waitUntil(syncPendingMessages());
  }
});

async function syncPendingMessages() {
  try {
    const cache = await caches.open(RUNTIME_CACHE);
    const requests = await cache.keys();

    for (const request of requests) {
      if (request.url.includes('/api/messages') && request.method === 'POST') {
        try {
          const response = await fetch(request.clone());
          if (response.ok) {
            await cache.delete(request);
          }
        } catch (error) {
          console.error('Failed to sync message:', error);
        }
      }
    }
  } catch (error) {
    console.error('Sync failed:', error);
  }
}

// Periodic background sync (every 24 hours)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'update-cache') {
    event.waitUntil(updateCache());
  }
});

async function updateCache() {
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(urlsToCache);
  } catch (error) {
    console.error('Cache update failed:', error);
  }
}

