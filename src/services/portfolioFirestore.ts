import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from '../lib/firebase';
import { uploadToSupabaseMedia } from '../lib/supabase';
import type { PortfolioProject, YellowCreativePortfolio } from '../types/portfolio';
import { getMediaAsset } from '../utils/mediaStorage';
import { mergePortfolioStorage } from '../utils/portfolioLogic';
import {
  isValidFirestoreDocId,
  sanitizeFirestoreDocId,
  sanitizePortfolioForFirestore,
} from '../utils/portfolioSecurity';

const remoteMediaCache = new Map<string, string>();

export async function verifyOwnerAdminRecord(uid: string): Promise<{
  isOwner: boolean;
  error?: string;
}> {
  if (!uid || !isValidFirestoreDocId(uid)) {
    return { isOwner: false };
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    if (!snap.exists()) {
      return { isOwner: false };
    }
    const data = snap.data();
    return { isOwner: data?.role === 'owner' };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Permission denied means either unverified email or non-existent admin access
    if (message.includes('permission-denied') || message.includes('Missing or insufficient permissions')) {
      return { isOwner: false };
    }
    return { isOwner: false, error: `Owner verification check failed for ${path}: ${message}` };
  }
}

export async function fetchPublishedPortfolio(
  defaults: YellowCreativePortfolio
): Promise<{
  data: YellowCreativePortfolio;
  hasRemoteData: boolean;
  projectIds: string[];
}> {
  try {
    const [profileSnap, projectsSnap, skillsSnap, contactSnap, settingsSnap] = await Promise.all([
      getDoc(doc(db, 'portfolio_profile', 'main')).catch((err) =>
        handleFirestoreError(err, OperationType.GET, 'portfolio_profile/main')
      ),
      getDocs(
        query(collection(db, 'portfolio_projects'), orderBy('sortOrder', 'asc'), limit(100))
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'portfolio_projects')),
      getDoc(doc(db, 'portfolio_skills', 'main')).catch((err) =>
        handleFirestoreError(err, OperationType.GET, 'portfolio_skills/main')
      ),
      getDoc(doc(db, 'portfolio_contact', 'main')).catch((err) =>
        handleFirestoreError(err, OperationType.GET, 'portfolio_contact/main')
      ),
      getDoc(doc(db, 'portfolio_settings', 'main')).catch((err) =>
        handleFirestoreError(err, OperationType.GET, 'portfolio_settings/main')
      ),
    ]);

    const hasRemoteData =
      profileSnap.exists() ||
      !projectsSnap.empty ||
      skillsSnap.exists() ||
      contactSnap.exists() ||
      settingsSnap.exists();

    if (!hasRemoteData) {
      return { data: defaults, hasRemoteData: false, projectIds: [] };
    }

    const partial: Partial<YellowCreativePortfolio> = {};

    if (profileSnap.exists()) {
      const p = profileSnap.data();
      if (p.personal) partial.personal = p.personal;
      if (p.hero) partial.hero = p.hero;
      if (p.profilePhoto) partial.profilePhoto = p.profilePhoto;
    }

    const remoteProjectIds: string[] = [];
    if (!projectsSnap.empty) {
      partial.projects = projectsSnap.docs.map((d) => {
        remoteProjectIds.push(d.id);
        const raw = d.data() as PortfolioProject & { videoFormat?: string };
        return {
          ...raw,
          id: raw.id || d.id,
          videoFormat:
            raw.videoFormat === 'short-vertical' || raw.videoFormat === 'long-horizontal'
              ? raw.videoFormat
              : undefined,
        };
      });
    }

    if (skillsSnap.exists()) {
      const s = skillsSnap.data();
      if (Array.isArray(s.skillGroups)) partial.skillGroups = s.skillGroups;
      if (Array.isArray(s.softwareTools)) partial.softwareTools = s.softwareTools;
      if (Array.isArray(s.processSteps)) partial.processSteps = s.processSteps;
    }

    if (contactSnap.exists()) {
      const c = contactSnap.data();
      if (c.contact) partial.contact = c.contact;
    }

    if (settingsSnap.exists()) {
      const st = settingsSnap.data();
      if (st.appearance) partial.appearance = st.appearance;
      if (typeof st.version === 'number') partial.version = st.version;
    }

    return {
      data: mergePortfolioStorage(JSON.stringify(partial), defaults),
      hasRemoteData: true,
      projectIds: remoteProjectIds,
    };
  } catch (err) {
    console.warn('Could not load published Firestore portfolio, falling back safely:', err);
    return { data: defaults, hasRemoteData: false, projectIds: [] };
  }
}

function blobToCompressedImageDataUrl(blob: Blob, maxDimension = 1200): Promise<{ dataUrl: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > height && width > maxDimension) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else if (height >= width && height > maxDimension) {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable for image compression.'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const preferredType: 'image/jpeg' | 'image/png' | 'image/webp' =
        blob.type === 'image/png' ? 'image/webp' : 'image/jpeg';
      let quality = 0.85;
      let dataUrl = canvas.toDataURL(preferredType, quality);

      while (dataUrl.length > 820_000 && quality > 0.35) {
        quality -= 0.12;
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }

      if (dataUrl.length > 880_000) {
        reject(new Error('Image exceeds maximum 880 KB Firestore asset limit.'));
        return;
      }

      const finalMime = dataUrl.startsWith('data:image/webp')
        ? 'image/webp'
        : dataUrl.startsWith('data:image/png')
        ? 'image/png'
        : 'image/jpeg';
      resolve({ dataUrl, mimeType: finalMime });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image for upload.'));
    };
    img.src = url;
  });
}

export async function uploadRemoteMediaAsset(
  blobOrFile: Blob | File,
  fileName: string,
  ownerUid: string
): Promise<string> {
  if (!auth.currentUser || auth.currentUser.uid !== ownerUid) {
    throw new Error('Only the authenticated owner can upload portfolio media.');
  }

  const mediaId = sanitizeFirestoreDocId(
    `media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    'media'
  );
  const safeName = (fileName || 'asset').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const objectPath = `${ownerUid}/${mediaId}_${safeName}`;

  // 1. Try Supabase Storage portfolio-media bucket first (authorized via Firebase ID token)
  try {
    const supabaseUrl = await uploadToSupabaseMedia(blobOrFile, objectPath);
    if (supabaseUrl) {
      return supabaseUrl;
    }
  } catch (supabaseErr) {
    console.warn('Supabase storage upload skipped or failed, trying fallback:', supabaseErr);
  }

  // 2. Try Firebase Storage if configured on this project
  try {
    const objectRef = storageRef(storage, `portfolio-media/${ownerUid}/${mediaId}_${safeName}`);
    const uploadTask = uploadBytes(objectRef, blobOrFile, {
      contentType: blobOrFile.type || 'application/octet-stream',
    });
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Storage upload timed out')), 10000)
    );
    await Promise.race([uploadTask, timeoutPromise]);
    const downloadUrl = await getDownloadURL(objectRef);
    return downloadUrl;
  } catch {
    // Storage may not be activated on the project yet; handle images via Firestore media doc
  }

  // 2. For images, store optimized base64 DataURL in Firestore `portfolio_media/{mediaId}` (< 900 KB)
  if (blobOrFile.type.startsWith('image/')) {
    const { dataUrl, mimeType } = await blobToCompressedImageDataUrl(blobOrFile);
    const batch = writeBatch(db);
    const mediaDocRef = doc(db, 'portfolio_media', mediaId);
    batch.set(mediaDocRef, {
      id: mediaId,
      name: safeName,
      mimeType,
      dataUrl,
      sizeBytes: dataUrl.length,
      ownerUid,
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
      remoteMediaCache.set(`fbmedia://${mediaId}`, dataUrl);
      return `fbmedia://${mediaId}`;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `portfolio_media/${mediaId}`);
    }
  }

  throw new Error(
    'Direct video file upload requires Firebase Storage to be enabled, or paste a YouTube, Vimeo, or external MP4 URL.'
  );
}

export async function resolveFirebaseMediaRef(mediaRef: string): Promise<string> {
  if (!mediaRef || !mediaRef.startsWith('fbmedia://')) return mediaRef;
  const cached = remoteMediaCache.get(mediaRef);
  if (cached) return cached;

  const mediaId = mediaRef.slice('fbmedia://'.length);
  if (!isValidFirestoreDocId(mediaId)) return '';

  try {
    const snap = await getDoc(doc(db, 'portfolio_media', mediaId));
    if (!snap.exists()) return '';
    const dataUrl = snap.data()?.dataUrl;
    if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
      remoteMediaCache.set(mediaRef, dataUrl);
      return dataUrl;
    }
    return '';
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `portfolio_media/${mediaId}`);
  }
}

async function migrateSingleMediaRefToRemote(
  mediaRef: string,
  ownerUid: string,
  label: string
): Promise<string> {
  if (!mediaRef) return '';
  if (mediaRef.startsWith('idb://')) {
    const asset = await getMediaAsset(mediaRef);
    if (!asset) return mediaRef;
    if (asset.mimeType.startsWith('image/')) {
      try {
        return await uploadRemoteMediaAsset(asset.blob, asset.name || label, ownerUid);
      } catch {
        return mediaRef;
      }
    }
    return mediaRef;
  }
  if (mediaRef.startsWith('data:image/')) {
    try {
      const res = await fetch(mediaRef);
      const blob = await res.blob();
      return await uploadRemoteMediaAsset(blob, `${label}.jpg`, ownerUid);
    } catch {
      return mediaRef;
    }
  }
  return mediaRef;
}

export async function savePortfolioToFirestore(
  portfolio: YellowCreativePortfolio,
  existingRemoteProjectIds: string[],
  ownerUid: string
): Promise<{ savedPortfolio: YellowCreativePortfolio; projectIds: string[] }> {
  if (!auth.currentUser || auth.currentUser.uid !== ownerUid) {
    throw new Error('Authentication required: Only the verified owner can save changes.');
  }

  // Upload any remaining browser-local images to Firebase so public visitors see them across devices
  const migratedPhotoRef = await migrateSingleMediaRefToRemote(
    portfolio.profilePhoto.mediaRef,
    ownerUid,
    'profile-portrait'
  );

  const migratedProjects: PortfolioProject[] = await Promise.all(
    portfolio.projects.map(async (p) => {
      const [coverMediaRef, beforeMediaRef, afterMediaRef, additionalMediaRefs] = await Promise.all([
        migrateSingleMediaRefToRemote(p.coverMediaRef, ownerUid, `${p.id}-cover`),
        migrateSingleMediaRefToRemote(p.beforeMediaRef, ownerUid, `${p.id}-before`),
        migrateSingleMediaRefToRemote(p.afterMediaRef, ownerUid, `${p.id}-after`),
        Promise.all(
          p.additionalMediaRefs.map((extra, idx) =>
            migrateSingleMediaRefToRemote(extra, ownerUid, `${p.id}-slot-${idx + 1}`)
          )
        ),
      ]);
      return {
        ...p,
        coverMediaRef,
        beforeMediaRef,
        afterMediaRef,
        additionalMediaRefs,
      };
    })
  );

  const migratedPortfolio: YellowCreativePortfolio = {
    ...portfolio,
    profilePhoto: {
      ...portfolio.profilePhoto,
      mediaRef: migratedPhotoRef,
    },
    projects: migratedProjects,
  };

  const sanitized = sanitizePortfolioForFirestore(migratedPortfolio, ownerUid);
  const nextProjectIds = sanitized.projectDocs.map((p) => p.id);
  const nextProjectIdSet = new Set(nextProjectIds);

  const batch = writeBatch(db);

  batch.set(doc(db, 'portfolio_profile', 'main'), {
    ...sanitized.profileDoc,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'portfolio_skills', 'main'), {
    ...sanitized.skillsDoc,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'portfolio_contact', 'main'), {
    ...sanitized.contactDoc,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'portfolio_settings', 'main'), {
    ...sanitized.settingsDoc,
    updatedAt: serverTimestamp(),
  });

  for (const projDoc of sanitized.projectDocs) {
    batch.set(doc(db, 'portfolio_projects', projDoc.id), {
      ...projDoc,
      updatedAt: serverTimestamp(),
    });
  }

  for (const oldId of existingRemoteProjectIds) {
    if (!nextProjectIdSet.has(oldId) && isValidFirestoreDocId(oldId)) {
      batch.delete(doc(db, 'portfolio_projects', oldId));
    }
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'portfolio_batch_commit');
  }

  return {
    savedPortfolio: {
      ...migratedPortfolio,
      projects: sanitized.projectDocs.map((p) => ({
        ...p,
        videoFormat:
          p.videoFormat === 'short-vertical' || p.videoFormat === 'long-horizontal'
            ? p.videoFormat
            : undefined,
      })),
    },
    projectIds: nextProjectIds,
  };
}
