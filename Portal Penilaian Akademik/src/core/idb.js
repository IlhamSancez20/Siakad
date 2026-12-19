const DB_NAME = 'siakad_offline_db';
const DB_VERSION = 1;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv_cache')) db.createObjectStore('kv_cache');
      if (!db.objectStoreNames.contains('write_queue')) db.createObjectStore('write_queue', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function cacheSet(key, value) {
  try {
    const db = await openDb();
    const tx = db.transaction('kv_cache', 'readwrite');
    tx.objectStore('kv_cache').put({ value, savedAt: Date.now() }, key);
  } catch { /* ignore private mode quota */ }
}

export async function cacheGet(key) {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction('kv_cache', 'readonly');
      const req = tx.objectStore('kv_cache').get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function enqueueOffline(job) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('write_queue', 'readwrite');
    tx.objectStore('write_queue').put(job);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getOfflineQueue() {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction('write_queue', 'readonly');
      const req = tx.objectStore('write_queue').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function removeOfflineItem(id) {
  const db = await openDb();
  return new Promise((resolve) => {
    const tx = db.transaction('write_queue', 'readwrite');
    tx.objectStore('write_queue').delete(id);
    tx.oncomplete = () => resolve(true);
  });
}