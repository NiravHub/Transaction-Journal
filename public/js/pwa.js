// PWA Service Worker Registration & Web Share Target Handling

(function () {
  // Register Service Worker securely
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('[PWA] Service worker registration failed:', err);
      });
    });
  }

  // Retrieve & clear pending shared file from IndexedDB (SW flow)
  function getSharedFileFromIDB() {
    return new Promise((resolve) => {
      if (!('indexedDB' in window)) return resolve(null);
      const request = indexedDB.open('TJ_PWA_DB', 1);
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('shared_files')) {
          db.createObjectStore('shared_files', { keyPath: 'id' });
        }
      };
      request.onsuccess = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('shared_files')) return resolve(null);
        const tx = db.transaction('shared_files', 'readwrite');
        const store = tx.objectStore('shared_files');
        const getReq = store.get('pending_receipt');
        getReq.onsuccess = () => {
          const item = getReq.result;
          if (item && item.file) {
            store.delete('pending_receipt');
            resolve(item.file);
          } else {
            resolve(null);
          }
        };
        getReq.onerror = () => resolve(null);
      };
      request.onerror = () => resolve(null);
    });
  }

  // Retrieve & clear session shared image from Express server (Server fallback flow)
  async function getSharedFileFromSession() {
    try {
      const res = await fetch('/api/pwa/shared-image');
      if (!res.ok) return null;
      const data = await res.json();
      if (data.success && data.image && data.image.buffer) {
        const byteCharacters = atob(data.image.buffer);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: data.image.mimetype });
        return new File([blob], data.image.originalname || 'shared_receipt.jpg', {
          type: data.image.mimetype
        });
      }
    } catch (e) {
      console.warn('[PWA] Error fetching session shared image:', e);
    }
    return null;
  }

  // Check and populate shared image in the #image file input
  async function checkAndApplySharedImage() {
    const fileInput = document.getElementById('image');
    if (!fileInput) return;

    let sharedFile = await getSharedFileFromIDB();

    if (!sharedFile && location.search.includes('shared_session=1')) {
      sharedFile = await getSharedFileFromSession();
    }

    if (sharedFile) {
      try {
        const dt = new DataTransfer();
        dt.items.add(sharedFile);
        fileInput.files = dt.files;
        // Trigger input change event so file preview and name update automatically
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (err) {
        console.error('[PWA] Error setting shared file on input:', err);
      }
    }
  }

  // Expose function globally for SPA page switches
  window.checkAndApplySharedImage = checkAndApplySharedImage;

  // Run on initial DOM loading
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAndApplySharedImage);
  } else {
    checkAndApplySharedImage();
  }
})();
