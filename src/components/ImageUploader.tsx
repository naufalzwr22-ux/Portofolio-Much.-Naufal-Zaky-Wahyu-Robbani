import { useState, type ChangeEvent } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { useResolvedMedia } from '../hooks/useResolvedMedia';
import { optimizeImageFile, saveMediaAsset } from '../utils/mediaStorage';

interface ImageUploaderProps {
  label: string;
  mediaRef: string;
  onChange: (nextRef: string) => void;
  helperText?: string;
}

export function ImageUploader({
  label,
  mediaRef,
  onChange,
  helperText,
}: ImageUploaderProps) {
  const { src } = useResolvedMedia(mediaRef);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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
      const optimized = await optimizeImageFile(file, 1800);
      const ref = await saveMediaAsset(optimized, file.name);
      onChange(ref);
    } catch {
      // Fallback to DataURL if IndexedDB is blocked
      try {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            onChange(reader.result);
          }
        };
        reader.readAsDataURL(file);
      } catch {
        setError('Could not save uploaded image.');
      }
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#202020]">{label}</span>
        {mediaRef && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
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
            className="w-full h-auto max-h-80 object-contain rounded-lg"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#202020]/20 bg-white hover:bg-[#FAFAF7] text-xs font-semibold text-[#202020] cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{busy ? 'Optimizing...' : src ? 'Replace Image' : 'Upload Image'}</span>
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
          value={mediaRef.startsWith('idb://') || mediaRef.startsWith('data:') ? '' : mediaRef}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            mediaRef.startsWith('idb://')
              ? 'Stored in browser IndexedDB (upload or paste URL to replace)'
              : 'Or paste image URL...'
          }
          className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-xs text-[#202020]"
        />
      </div>

      {helperText && <p className="text-[11px] text-[#777777]">{helperText}</p>}
      {error && (
        <p className="text-[11px] text-rose-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
