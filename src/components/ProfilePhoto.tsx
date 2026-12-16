import { Camera, SlidersHorizontal } from 'lucide-react';
import type { ProfilePhotoConfig } from '../types/portfolio';
import { useResolvedMedia } from '../hooks/useResolvedMedia';

interface ProfilePhotoProps {
  photo: ProfilePhotoConfig;
  primaryYellow: string;
  softYellow?: string;
  radiusPx: number;
  compact?: boolean;
  onEditPhoto?: () => void;
}

export function ProfilePhoto({
  photo,
  primaryYellow,
  softYellow = '#FFF2BF',
  radiusPx,
  compact = false,
  onEditPhoto,
}: ProfilePhotoProps) {
  const { src, loading } = useResolvedMedia(photo.mediaRef);

  return (
    <div className={`relative w-full max-w-full ${!compact ? 'pr-3 pb-3 sm:pr-4 sm:pb-4' : ''}`}>
      {/* Creative Offset Yellow Accent Frame */}
      {!compact && (
        <div
          aria-hidden="true"
          className="absolute inset-0 translate-x-3 translate-y-3 sm:translate-x-4 sm:translate-y-4 w-[calc(100%-0.75rem)] h-[calc(100%-0.75rem)] sm:w-[calc(100%-1rem)] sm:h-[calc(100%-1rem)] border border-[#202020]/15 pointer-events-none"
          style={{
            backgroundColor: primaryYellow,
            borderRadius: `${radiusPx}px`,
          }}
        />
      )}

      {/* 4:5 Portrait Frame */}
      <div
        className="relative aspect-[4/5] w-full overflow-hidden border border-[#202020]/15 shadow-lg bg-white"
        style={{ borderRadius: `${radiusPx}px` }}
      >
        {src ? (
          <div className="w-full h-full overflow-hidden relative bg-[#FAFAF7]">
            <img
              src={src}
              alt={photo.altText || 'Personal portrait photograph'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-200 select-none"
              style={{
                transform: `translate(${photo.offsetX}%, ${photo.offsetY}%) scale(${photo.zoom})`,
                transformOrigin: 'center center',
              }}
            />
            {onEditPhoto && !compact && (
              <button
                type="button"
                onClick={onEditPhoto}
                className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 inline-flex items-center gap-1.5 px-3 min-h-[40px] py-2 rounded-lg text-xs font-semibold bg-[#202020]/85 text-white hover:bg-[#202020] transition-colors backdrop-blur-xs cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Adjust / Replace Photo</span>
              </button>
            )}
          </div>
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-between p-6 sm:p-8 text-center select-none"
            style={{ backgroundColor: softYellow }}
          >
            <div className="w-full flex items-center justify-between text-[11px] font-mono text-[#202020]/70">
              <span>PORTRAIT 4:5</span>
              <span>NZ IDENTITY</span>
            </div>

            <div className="flex flex-col items-center gap-4 my-auto">
              <div
                className="w-16 h-16 rounded-2xl border border-[#202020]/15 flex items-center justify-center shadow-xs"
                style={{ backgroundColor: primaryYellow }}
              >
                <Camera className="w-7 h-7 text-[#202020]" aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <p className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#202020]">
                  {loading ? 'LOADING PHOTO...' : onEditPhoto ? 'UPLOAD YOUR PHOTO' : 'CREATIVE PORTRAIT'}
                </p>
                {!compact && onEditPhoto && (
                  <p className="text-xs sm:text-sm text-[#202020]/75 max-w-[24ch] mx-auto leading-relaxed">
                    Add your personal portrait with live crop, zoom, and position controls.
                  </p>
                )}
              </div>

              {onEditPhoto && (
                <button
                  type="button"
                  onClick={onEditPhoto}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-[#202020] text-white hover:bg-[#202020]/90 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span>{compact ? 'Upload Photo' : 'Upload Portrait Photo'}</span>
                </button>
              )}
            </div>

            <div className="w-full border-t border-[#202020]/15 pt-3 flex items-center justify-between text-[11px] font-mono text-[#202020]/65">
              <span>PORTRAIT 4:5</span>
              <span>{onEditPhoto ? 'EDITABLE FRAME' : 'NZ PORTFOLIO'}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
