import { useMemo, useState, type ChangeEvent } from 'react';
import { Film, Pencil, Play, Plus, Trash2, Upload } from 'lucide-react';
import type { AppearanceConfig, PortfolioProject, VideoFormat } from '../types/portfolio';
import { useResolvedMedia } from '../hooks/useResolvedMedia';
import { uploadRemoteMediaAsset } from '../services/portfolioFirestore';
import { saveMediaAsset } from '../utils/mediaStorage';
import {
  getVideoFormat,
  parseVideoEmbed,
  splitVideoProjectsByFormat,
} from '../utils/portfolioLogic';

interface VideoPortfolioSectionProps {
  videoProjects: PortfolioProject[];
  appearance: AppearanceConfig;
  radiusPx: number;
  canEdit?: boolean;
  ownerUid?: string;
  onSelectProject: (project: PortfolioProject) => void;
  onQuickUploadNewVideos: (
    uploadedRefs: { name: string; ref: string }[],
    videoFormat: VideoFormat
  ) => void;
  onReplaceProjectVideo: (projectId: string, nextVideoUrl: string) => void;
  onAddEmptyVideoSlot: (videoFormat: VideoFormat) => void;
  onDeleteVideoProject: (projectId: string) => void;
  onEditVideoProject: (projectId: string) => void;
}

type VideoFilterTab = 'all' | 'short-vertical' | 'long-horizontal';

interface VideoSlotCardProps {
  project: PortfolioProject;
  primaryYellow: string;
  radiusPx: number;
  format: VideoFormat;
  canEdit: boolean;
  ownerUid?: string;
  onOpenDetails: () => void;
  onEditDetails: () => void;
  onReplaceVideo: (nextUrl: string) => void;
  onDelete: () => void;
}

function VideoSlotCard({
  project,
  primaryYellow,
  radiusPx,
  format,
  canEdit,
  ownerUid,
  onOpenDetails,
  onEditDetails,
  onReplaceVideo,
  onDelete,
}: VideoSlotCardProps) {
  const { src: resolvedVideoSrc, loading: videoLoading } = useResolvedMedia(project.videoUrl);
  const { src: resolvedPosterSrc } = useResolvedMedia(project.coverMediaRef);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const isVertical = format === 'short-vertical';
  const parsed = parseVideoEmbed(project.videoUrl);
  const playableVideoSrc =
    parsed.kind === 'direct'
      ? project.videoUrl.startsWith('idb://')
        ? resolvedVideoSrc
        : parsed.src
      : '';

  const handleCardVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!canEdit) return;
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file (MP4, MOV, WebM).');
      return;
    }
    if (file.size > 120 * 1024 * 1024) {
      setError('Please keep video files under 120 MB or link YouTube/Vimeo.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const ref = ownerUid
        ? await uploadRemoteMediaAsset(file, file.name, ownerUid)
        : await saveMediaAsset(file, file.name);
      onReplaceVideo(ref);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not upload video file.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <article
      className="flex flex-col overflow-hidden border border-white/15 bg-[#202020] text-white"
      style={{ borderRadius: `${radiusPx}px` }}
    >
      {/* Vertical 9:16 (Short Form) or Horizontal 16:9 (Long Form) Video Frame */}
      <div
        className={`relative w-full bg-[#121212] border-b border-white/10 overflow-hidden ${
          isVertical ? 'aspect-[9/16]' : 'aspect-video'
        }`}
      >
        {parsed.kind !== 'empty' ? (
          parsed.kind === 'youtube' || parsed.kind === 'vimeo' ? (
            <iframe
              src={parsed.embedUrl}
              title={project.title}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : playableVideoSrc ? (
            <video
              src={playableVideoSrc}
              poster={resolvedPosterSrc || undefined}
              controls
              playsInline
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs font-mono text-white/60">
              {videoLoading ? 'Loading video file...' : 'Preparing video preview...'}
            </div>
          )
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-2.5 sm:p-5 text-center space-y-1.5 sm:space-y-3">
            <div
              className="w-7 h-7 sm:w-11 sm:h-11 rounded-md sm:rounded-xl flex items-center justify-center text-[#202020]"
              style={{ backgroundColor: primaryYellow }}
            >
              <Film className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <p className="font-display text-[11px] sm:text-sm font-bold text-white leading-tight">
                {uploading
                  ? 'Saving...'
                  : isVertical
                  ? 'Short-Form (9:16)'
                  : 'Long-Form (16:9)'}
              </p>
              <p className="hidden sm:block text-xs text-white/65 max-w-[22ch] mx-auto">
                {canEdit
                  ? isVertical
                    ? 'Upload vertical Reel (MP4, MOV, WebM) or link YouTube Shorts.'
                    : 'Upload horizontal widescreen video or link YouTube / Vimeo.'
                  : isVertical
                  ? 'Vertical 9:16 video reel showcase.'
                  : 'Horizontal 16:9 video showcase.'}
              </p>
            </div>

            {canEdit && (
              <label
                className="inline-flex items-center gap-1 sm:gap-2 px-2.5 py-1 sm:px-3.5 sm:py-2 rounded-md sm:rounded-lg text-[10px] sm:text-xs font-semibold text-[#202020] cursor-pointer hover:opacity-90"
                style={{ backgroundColor: primaryYellow }}
              >
                <Upload className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                <span className="sm:hidden">{uploading ? 'Saving...' : 'Upload'}</span>
                <span className="hidden sm:inline">
                  {uploading ? 'Uploading...' : 'Choose Video File'}
                </span>
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleCardVideoUpload}
                  className="sr-only"
                  disabled={uploading}
                />
              </label>
            )}
          </div>
        )}
      </div>

      {/* Video Metadata & Direct File/Slot Actions */}
      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
        <div className="space-y-1.5 min-w-0">
          <p className="text-[11px] font-mono text-white/70 leading-snug break-words">
            {isVertical ? 'Vertical · 9:16' : 'Horizontal · 16:9'} <span aria-hidden="true">·</span>{' '}
            {project.contextLabel}
          </p>
          <button
            type="button"
            onClick={onOpenDetails}
            className="text-left font-display text-sm sm:text-base font-bold text-white hover:underline underline-offset-4 cursor-pointer line-clamp-2 leading-snug break-words py-0.5"
          >
            {project.title}
          </button>
          <p className="hidden sm:line-clamp-2 text-xs sm:text-sm text-white/75 leading-relaxed">
            {project.shortDescription}
          </p>
          <p className="hidden sm:block text-[11px] font-mono text-white/55 truncate">
            {project.toolsUsed}
          </p>
          {error && (
            <p className="text-[11px] text-rose-400" role="alert">
              {error}
            </p>
          )}
        </div>

        {canEdit ? (
          <div
            className={`pt-2.5 border-t border-white/10 flex gap-1.5 ${
              isVertical
                ? 'flex-col sm:flex-row sm:items-center sm:justify-between'
                : 'flex-wrap items-center justify-between'
            }`}
          >
            <label
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 min-h-[38px] py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0 ${
                isVertical ? 'w-full sm:w-auto' : ''
              }`}
            >
              <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {uploading
                  ? 'Uploading...'
                  : parsed.kind !== 'empty'
                  ? 'Replace'
                  : 'Upload'}
              </span>
              <input
                type="file"
                accept="video/*"
                onChange={handleCardVideoUpload}
                className="sr-only"
                disabled={uploading}
              />
            </label>

            <div
              className={`flex items-center gap-1.5 ${
                isVertical ? 'w-full sm:w-auto sm:flex-1 sm:justify-between' : 'flex-1 justify-between'
              }`}
            >
              <button
                type="button"
                onClick={onEditDetails}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 min-h-[38px] py-1.5 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-medium text-white cursor-pointer whitespace-nowrap ${
                  isVertical ? 'flex-1 sm:flex-none' : ''
                }`}
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Edit</span>
              </button>

              <button
                type="button"
                onClick={onDelete}
                aria-label={`Remove video ${project.title}`}
                className="inline-flex items-center justify-center gap-1 min-w-[38px] min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/15 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Remove</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="pt-2.5 border-t border-white/10">
            <button
              type="button"
              onClick={onOpenDetails}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>View Video Details</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export function VideoPortfolioSection({
  videoProjects,
  appearance,
  radiusPx,
  canEdit = false,
  ownerUid,
  onSelectProject,
  onQuickUploadNewVideos,
  onReplaceProjectVideo,
  onAddEmptyVideoSlot,
  onDeleteVideoProject,
  onEditVideoProject,
}: VideoPortfolioSectionProps) {
  const [activeFilter, setActiveFilter] = useState<VideoFilterTab>('all');
  const [bulkBusyFormat, setBulkBusyFormat] = useState<VideoFormat | null>(null);
  const [bulkError, setBulkError] = useState('');

  const { shortFormVideos, longFormVideos } = useMemo(
    () => splitVideoProjectsByFormat(videoProjects),
    [videoProjects]
  );

  const handleBulkVideoUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    videoFormat: VideoFormat
  ) => {
    if (!canEdit) return;
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setBulkBusyFormat(videoFormat);
    setBulkError('');
    try {
      const uploaded: { name: string; ref: string }[] = [];
      for (const file of files) {
        if (!file.type.startsWith('video/')) {
          setBulkError('Skipped non-video files. Please upload MP4, MOV, or WebM.');
          continue;
        }
        if (file.size > 120 * 1024 * 1024) {
          setBulkError('Each video file should be under 120 MB.');
          continue;
        }
        const ref = ownerUid
          ? await uploadRemoteMediaAsset(file, file.name, ownerUid)
          : await saveMediaAsset(file, file.name);
        uploaded.push({ name: file.name, ref });
      }
      if (uploaded.length > 0) {
        onQuickUploadNewVideos(uploaded, videoFormat);
      }
    } catch (err) {
      setBulkError(
        err instanceof Error ? err.message : 'Failed to upload video files.'
      );
    } finally {
      setBulkBusyFormat(null);
      e.target.value = '';
    }
  };

  const showShort = activeFilter === 'all' || activeFilter === 'short-vertical';
  const showLong = activeFilter === 'all' || activeFilter === 'long-horizontal';

  return (
    <section
      id="video-portfolio"
      className="bg-[#181818] text-white border-y border-[#202020] py-12 sm:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-12">
        {/* Section Header + Category Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 border-b border-white/15 pb-5 sm:pb-8">
          <div className="space-y-2 sm:space-y-3 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-white/60">
              Video Editing & Motion Showreel
            </p>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
              Video Editing Studio
            </h2>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed">
              Organized into two dedicated video slots: vertical Short-Form Reels (Cinematic Video &
              Simple Documentation) and horizontal Long-Form Edits.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter video portfolio by format"
            className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#202020] border border-white/15 self-start lg:self-auto max-w-full"
          >
            {(
              [
                { id: 'all', label: `All Videos (${videoProjects.length})` },
                { id: 'short-vertical', label: `Short Form · Vertical (${shortFormVideos.length})` },
                { id: 'long-horizontal', label: `Long Form · Horizontal (${longFormVideos.length})` },
              ] as { id: VideoFilterTab; label: string }[]
            ).map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#202020] font-semibold' : 'text-white/75 hover:text-white'
                  }`}
                  style={{
                    backgroundColor: active ? appearance.primaryYellow : 'transparent',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {bulkError && (
          <div
            role="alert"
            className="px-4 py-3 rounded-xl border border-rose-400/40 bg-rose-950/50 text-xs text-rose-200"
          >
            {bulkError}
          </div>
        )}

        {/* 01 · SHORT FORM VIDEO (VERTICAL 9:16) */}
        {showShort && (
          <div data-testid="short-form-video-section" className="space-y-4 sm:space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-white/10">
              <div className="space-y-1 min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-wider text-white/55">
                  Category 01 · Vertical Reels (9:16)
                </p>
                <h3 className="font-display text-lg sm:text-2xl font-bold text-white">
                  Short Form Video (Vertical)
                </h3>
                <p className="text-xs sm:text-sm text-white/70">
                  Cinematic reels and simple documentation formatted for vertical 9:16 playback.
                </p>
              </div>

              {canEdit && (
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <label
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] py-2 text-xs font-semibold text-[#202020] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
                    style={{
                      backgroundColor: appearance.primaryYellow,
                      borderRadius: `${Math.min(radiusPx, 10)}px`,
                    }}
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {bulkBusyFormat === 'short-vertical' ? 'Uploading...' : 'Upload Vertical Video'}
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      multiple
                      onChange={(e) => handleBulkVideoUpload(e, 'short-vertical')}
                      className="sr-only"
                      disabled={bulkBusyFormat !== null}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => onAddEmptyVideoSlot('short-vertical')}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] py-2 text-xs font-semibold text-white border border-white/25 hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ borderRadius: `${Math.min(radiusPx, 10)}px` }}
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Vertical Slot</span>
                  </button>
                </div>
              )}
            </div>

            {shortFormVideos.length === 0 ? (
              <div
                className="border border-dashed border-white/20 bg-[#202020] p-8 text-center space-y-3"
                style={{ borderRadius: `${radiusPx}px` }}
              >
                <p className="font-display text-base font-bold text-white">
                  No Short Form (Vertical) videos published yet
                </p>
                <p className="text-xs text-white/70 max-w-md mx-auto">
                  {canEdit
                    ? 'Add a slot for Cinematic Reels or Simple Documentation, or upload vertical MP4 / MOV files directly.'
                    : 'Cinematic Reels and Short Documentation videos will appear here once published.'}
                </p>
              </div>
            ) : (
              <div
                data-testid="short-form-video-grid"
                className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 items-start"
              >
                {shortFormVideos.map((project) => (
                  <VideoSlotCard
                    key={project.id}
                    project={project}
                    primaryYellow={appearance.primaryYellow}
                    radiusPx={radiusPx}
                    format={getVideoFormat(project)}
                    canEdit={canEdit}
                    ownerUid={ownerUid}
                    onOpenDetails={() => onSelectProject(project)}
                    onEditDetails={() => onEditVideoProject(project.id)}
                    onReplaceVideo={(nextUrl) => onReplaceProjectVideo(project.id, nextUrl)}
                    onDelete={() => onDeleteVideoProject(project.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* 02 · LONG FORM VIDEO (HORIZONTAL 16:9) */}
        {showLong && (
          <div data-testid="long-form-video-section" className="space-y-4 sm:space-y-6 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-white/10">
              <div className="space-y-1">
                <p className="font-mono text-[11px] uppercase tracking-wider text-white/55">
                  Category 02 · Widescreen Cuts (16:9)
                </p>
                <h3 className="font-display text-lg sm:text-2xl font-bold text-white">
                  Long Form Video (Horizontal)
                </h3>
                <p className="text-xs sm:text-sm text-white/70">
                  Full-length horizontal edits, cinematic films, and widescreen storytelling.
                </p>
              </div>

              {canEdit && (
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <label
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] py-2 text-xs font-semibold text-[#202020] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
                    style={{
                      backgroundColor: appearance.primaryYellow,
                      borderRadius: `${Math.min(radiusPx, 10)}px`,
                    }}
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {bulkBusyFormat === 'long-horizontal'
                        ? 'Uploading...'
                        : 'Upload Horizontal Video'}
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      multiple
                      onChange={(e) => handleBulkVideoUpload(e, 'long-horizontal')}
                      className="sr-only"
                      disabled={bulkBusyFormat !== null}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => onAddEmptyVideoSlot('long-horizontal')}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[42px] py-2 text-xs font-semibold text-white border border-white/25 hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ borderRadius: `${Math.min(radiusPx, 10)}px` }}
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Horizontal Slot</span>
                  </button>
                </div>
              )}
            </div>

            {longFormVideos.length === 0 ? (
              <div
                className="border border-dashed border-white/20 bg-[#202020] p-8 text-center space-y-3"
                style={{ borderRadius: `${radiusPx}px` }}
              >
                <p className="font-display text-base font-bold text-white">
                  No Long Form (Horizontal) videos published yet
                </p>
                <p className="text-xs text-white/70 max-w-md mx-auto">
                  {canEdit
                    ? 'Upload a horizontal 16:9 video edit or add a slot for YouTube/Vimeo long-form projects.'
                    : 'Long Form (Horizontal) widescreen edits will appear here once published.'}
                </p>
              </div>
            ) : (
              <div
                data-testid="long-form-video-grid"
                className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 items-start"
              >
                {longFormVideos.map((project) => (
                  <VideoSlotCard
                    key={project.id}
                    project={project}
                    primaryYellow={appearance.primaryYellow}
                    radiusPx={radiusPx}
                    format={getVideoFormat(project)}
                    canEdit={canEdit}
                    ownerUid={ownerUid}
                    onOpenDetails={() => onSelectProject(project)}
                    onEditDetails={() => onEditVideoProject(project.id)}
                    onReplaceVideo={(nextUrl) => onReplaceProjectVideo(project.id, nextUrl)}
                    onDelete={() => onDeleteVideoProject(project.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
