const CACHE_NAME = 'tj-pwa-v1';
const STATIC_ASSETS = [
  '/',
  '/login',
  '/register',
  '/dashboard',
  '/add-transaction',
  '/transactions',
  '/profile',
  '/about',
  '/index.html',
  '/login.html',
  '/register.html',
  '/css/style.css',
  '/css/dashboard.css',
  '/css/transactions.css',
  '/css/forms.css',
  '/css/responsive.css',
  '/js/agentation.js',
  '/favicon.ico',
  '/manifest.json',
  '/images/icon-192.png',
  '/images/icon-512.png'
];

// Helper to store shared file in IndexedDB within Service Worker
function storeSharedFileInIDB(file) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('TJ_PWA_DB', 1);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('shared_files')) {
        db.createObjectStore('shared_files', { keyPath: 'id' });
      }
    };
    request.onsuccess = (event) => {
      const db = event.target.result;
      const tx = db.transaction('shared_files', 'readwrite');
      const store = tx.objectStore('shared_files');
      store.put({
        id: 'pending_receipt',
        file: file,
        name: file.name || 'shared_receipt.jpg',
        type: file.type || 'image/jpeg',
        timestamp: Date.now()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = (err) => reject(err);
    };
    request.onerror = (err) => reject(err);
  });
}

// SW Install: Precache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// SW Activate: Clean up old caches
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

// SW Fetch: Route network requests safely
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // 1. Web Share Target POST handler
  if (event.request.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          // Android Web Share Target may use 'receipt', 'image', 'file', or 'media'
          const file = formData.get('receipt') || formData.get('image') || formData.get('file') || formData.get('media');
          if (file && file.size > 0) {
            await storeSharedFileInIDB(file);
          }
        } catch (err) {
          console.error('[SW] Share target processing error:', err);
        }
        return Response.redirect('/add-transaction?shared=1', 303);
      })()
    );
    return;
  }

  // 2. Ignore non-GET requests for caching (POST, PUT, DELETE)
  if (event.request.method !== 'GET') {
    return;
  }

  // 3. Ignore API routes and non-HTTP schemes (e.g. extension schemes)
  if (url.pathname.startsWith('/api/') || !url.protocol.startsWith('http')) {
    return;
  }

  // 4. Network-first strategy for static assets & app shell
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html');
          }
        });
      })
  );
});
