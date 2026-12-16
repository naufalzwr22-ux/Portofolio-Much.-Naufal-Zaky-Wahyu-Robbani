const DB_NAME = 'yellow_creative_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'media_assets';

export interface StoredMediaAsset {
  id: string;
  name: string;
  mimeType: string;
  blob: Blob;
  updatedAt: number;
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB.'));
  });
}

export async function saveMediaAsset(
  blob: Blob,
  name: string,
  customId?: string
): Promise<string> {
  const id =
    customId || `media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const record: StoredMediaAsset = {
      id,
      name,
      mimeType: blob.type || 'application/octet-stream',
      blob,
      updatedAt: Date.now(),
    };
    store.put(record);
    tx.oncomplete = () => resolve(`idb://${id}`);
    tx.onerror = () => reject(tx.error || new Error('Failed to store media asset.'));
  });
}

export async function getMediaAsset(mediaRef: string): Promise<StoredMediaAsset | null> {
  if (!mediaRef || !mediaRef.startsWith('idb://')) return null;
  const id = mediaRef.replace('idb://', '');
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => resolve((req.result as StoredMediaAsset) || null);
    req.onerror = () => reject(req.error || new Error('Failed to read media asset.'));
  });
}

export async function deleteMediaAsset(mediaRef: string): Promise<void> {
  if (!mediaRef || !mediaRef.startsWith('idb://')) return;
  const id = mediaRef.replace('idb://', '');
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful no-op if DB is unavailable
  }
}

export async function clearAllMediaAssets(): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful no-op
  }
}

/**
 * Optimizes large uploaded images using an offscreen Canvas (max 1800px edge)
 * to keep portfolio rendering fast and IndexedDB lean.
 */
export async function optimizeImageFile(file: File, maxDimension = 1800): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width <= maxDimension && height <= maxDimension && file.size < 900_000) {
        resolve(file);
        return;
      }
      if (width > height && width > maxDimension) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else if (height >= width && height > maxDimension) {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      canvas.toBlob(
        (blob) => resolve(blob || file),
        outType,
        0.88
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

/**
 * Generates a permanently cropped Blob from an image source + zoom/offset inside a target aspect ratio.
 */
export async function renderCroppedPortraitBlob(
  imageSrc: string,
  zoom: number,
  offsetXPercent: number,
  offsetYPercent: number,
  outWidth = 960,
  outHeight = 1200
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = outWidth;
      canvas.height = outHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable.'));
        return;
      }

      ctx.fillStyle = '#FFF2BF';
      ctx.fillRect(0, 0, outWidth, outHeight);

      const targetRatio = outWidth / outHeight;
      const imgRatio = img.width / img.height;
      let baseW = outWidth;
      let baseH = outHeight;
      if (imgRatio > targetRatio) {
        baseH = outHeight;
        baseW = outHeight * imgRatio;
      } else {
        baseW = outWidth;
        baseH = outWidth / imgRatio;
      }

      const drawW = baseW * zoom;
      const drawH = baseH * zoom;
      const dx = (outWidth - drawW) / 2 + (offsetXPercent / 100) * outWidth;
      const dy = (outHeight - drawH) / 2 + (offsetYPercent / 100) * outHeight;

      ctx.drawImage(img, dx, dy, drawW, drawH);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to render cropped portrait.'));
        },
        'image/jpeg',
        0.9
      );
    };
    img.onerror = () => reject(new Error('Failed to load image for cropping.'));
    img.src = imageSrc;
  });
}
