// 本機示範照片儲存模組模板（IndexedDB，純診所裝置本機保存，不上傳雲端）
// 建立新遊戲時可將 DB_NAME 改為該遊戲專屬名稱，或共用同一個 DB_NAME 讓所有遊戲共用診所示範照！
window.PT_PHOTO_STORAGE = (function () {
  const DB_NAME = 'PediatricPTExercisePhotosDB';
  const STORE_NAME = 'exercisePhotos';
  const DB_VERSION = 1;
  let dbPromise = null;
  let photoCache = {};

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!window.indexedDB) {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => {
        console.warn('IndexedDB unavailable, falling back to memory:', e);
        resolve(null);
      };
    });
    return dbPromise;
  }

  async function loadAllPhotos() {
    const db = await openDB();
    if (!db) return photoCache;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        photoCache = {};
        (req.result || []).forEach((item) => {
          photoCache[item.id] = item.dataUrl;
        });
        resolve(photoCache);
      };
      req.onerror = () => resolve(photoCache);
    });
  }

  async function savePhoto(exerciseId, dataUrl) {
    photoCache[exerciseId] = dataUrl;
    const db = await openDB();
    if (!db) return true;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ id: exerciseId, dataUrl, updatedAt: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async function deletePhoto(exerciseId) {
    delete photoCache[exerciseId];
    const db = await openDB();
    if (!db) return true;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(exerciseId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  function getPhotoSync(exerciseId) {
    return photoCache[exerciseId] || null;
  }

  function getPhotoCount() {
    return Object.keys(photoCache).length;
  }

  // 將圖片壓縮為最大 640px JPEG（保留 GIF 原樣以維持動圖）
  function processImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (e) => {
        const result = e.target.result;
        if (file.type === 'image/gif') {
          resolve(result);
          return;
        }
        const img = new Image();
        img.onload = () => {
          const maxDim = 640;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = () => resolve(result);
        img.src = result;
      };
      reader.readAsDataURL(file);
    });
  }

  return {
    loadAllPhotos,
    savePhoto,
    deletePhoto,
    getPhotoSync,
    getPhotoCount,
    processImageFile
  };
})();
