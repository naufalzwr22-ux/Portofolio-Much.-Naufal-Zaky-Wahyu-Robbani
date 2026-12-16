import { useState, type ChangeEvent } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { useResolvedMedia } from '../hooks/useResolvedMedia';
import { uploadRemoteMediaAsset } from '../services/portfolioFirestore';
import { optimizeImageFile, saveMediaAsset } from '../utils/mediaStorage';

interface ImageUploaderProps {
  label: string;
  mediaRef: string;
  ownerUid?: string;
  onChange: (nextRef: string) => void;
  helperText?: string;
}

export function ImageUploader({
  label,
  mediaRef,
  ownerUid,
  onChange,
  helperText,
}: ImageUploaderProps) {
  const { src } = useResolvedMedia(mediaRef);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isManagedMediaRef =
    mediaRef.startsWith('idb://') ||
    mediaRef.startsWith('fbmedia://') ||
    mediaRef.startsWith('data:');

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const optimized = await optimizeImageFile(file, 1600);
      const ref = ownerUid
        ? await uploadRemoteMediaAsset(optimized, file.name, ownerUid)
        : await saveMediaAsset(optimized, file.name);
      onChange(ref);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not upload and save image.'
      );
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2.5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#202020] break-words">{label}</span>
        {mediaRef && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 min-h-[36px] px-2 -mr-2 text-xs font-medium text-rose-600 hover:underline cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Remove</span>
          </button>
        )}
      </div>

      {src && (
        <div className="w-full rounded-xl overflow-hidden border border-[#202020]/15 bg-[#FAFAF7] p-2 flex items-center justify-center">
          <img
            src={src}
            alt={label}
            referrerPolicy="no-referrer"
            className="w-full h-auto max-h-64 sm:max-h-80 object-contain rounded-lg"
          />
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
        <label className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] py-2 rounded-lg border border-[#202020]/20 bg-white hover:bg-[#FAFAF7] text-xs font-semibold text-[#202020] cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{busy ? 'Uploading...' : src ? 'Replace Image' : 'Upload Image'}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="sr-only"
            disabled={busy}
          />
        </label>

        <input
          type="text"
          aria-label={`${label} URL`}
          value={isManagedMediaRef ? '' : mediaRef}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            mediaRef.startsWith('fbmedia://')
              ? 'Stored in Cloud Firestore media (upload or paste URL to replace)'
              : mediaRef.startsWith('idb://')
              ? 'Stored locally in browser (upload or paste URL to sync)'
              : 'Or paste image URL...'
          }
          className="w-full sm:w-auto sm:flex-1 min-w-0 min-h-[44px] px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-base sm:text-xs text-[#202020]"
        />
      </div>

      {helperText && <p className="text-[11px] text-[#777777] break-words">{helperText}</p>}
      {error && (
        <p className="text-[11px] text-rose-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
