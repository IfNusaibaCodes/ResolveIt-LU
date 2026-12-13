/* Shared report storage helpers. Report metadata uses localStorage; images use IndexedDB. */
(() => {
  const STORAGE_KEY = 'resolveitLU_reports_v1';
  const DB_NAME = 'ResolveItLUImages';
  const STORE_NAME = 'images';

  function readReports() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(value) ? value.filter(r => r && typeof r === 'object' && r.id) : [];
    } catch (error) {
      console.error('Could not read saved reports:', error);
      return [];
    }
  }

  function saveReports(reports) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
      return true;
    } catch (error) {
      console.error('Could not save reports:', error);
      return false;
    }
  }

  function openImageDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('Image storage is not supported by this browser.'));
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Unable to open image storage.'));
    });
  }

  async function putImage(key, blob) {
    const db = await openImageDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, key);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }

  async function getImage(key) {
    const db = await openImageDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(key);
      request.onsuccess = () => { const result = request.result || null; db.close(); resolve(result); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }

  async function deleteImage(key) {
    if (!key) return;
    try {
      const db = await openImageDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (error) { console.warn('Could not remove stored image:', error); }
  }

  window.ResolveItStore = { STORAGE_KEY, readReports, saveReports, putImage, getImage, deleteImage };
})();
