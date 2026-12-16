import { useState, type ChangeEvent } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { useResolvedMedia } from '../hooks/useResolvedMedia';
import { saveMediaAsset } from '../utils/mediaStorage';
import { parseVideoEmbed } from '../utils/portfolioLogic';

interface VideoUploaderProps {
  label: string;
  videoUrl: string;
  onChange: (nextUrl: string) => void;
}

export function VideoUploader({ label, videoUrl, onChange }: VideoUploaderProps) {
  const { src, loading } = useResolvedMedia(videoUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleVideoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file (MP4, WebM, MOV).');
      return;
    }
    if (file.size > 120 * 1024 * 1024) {
      setError('Please keep local video files under 120 MB or link YouTube / Vimeo.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const ref = await saveMediaAsset(file, file.name);
      onChange(ref);
    } catch {
      setError('Could not save video file in browser IndexedDB.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const parsed = parseVideoEmbed(videoUrl);
  const playableVideoSrc =
    parsed.kind === 'direct'
      ? videoUrl.startsWith('idb://')
        ? src
        : parsed.src
      : '';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#202020]">{label}</span>
        {videoUrl && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Remove Video</span>
          </button>
        )}
      </div>

      {parsed.kind !== 'empty' && (
        <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#202020]/15 bg-black">
          {parsed.kind === 'youtube' || parsed.kind === 'vimeo' ? (
            <iframe
              src={parsed.embedUrl}
              title={label}
              className="w-full h-full border-0"
              allowFullScreen
            />
          ) : playableVideoSrc ? (
            <video
              src={playableVideoSrc}
              controls
              playsInline
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs font-mono text-white/60">
              {loading ? 'Loading video file...' : 'Preparing video preview...'}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#202020]/20 bg-white hover:bg-[#FAFAF7] text-xs font-semibold text-[#202020] cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{busy ? 'Saving video...' : 'Upload Video File'}</span>
          <input
            type="file"
            accept="video/*"
            onChange={handleVideoFile}
            className="sr-only"
            disabled={busy}
          />
        </label>

        <input
          type="text"
          aria-label={`${label} URL`}
          value={videoUrl.startsWith('idb://') ? '' : videoUrl}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            videoUrl.startsWith('idb://')
              ? 'Video stored in IndexedDB (or paste YouTube / Vimeo URL)'
              : 'Or paste YouTube, Vimeo, or MP4 URL...'
          }
          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-xs text-[#202020]"
        />
      </div>

      {error && (
        <p className="text-[11px] text-rose-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
