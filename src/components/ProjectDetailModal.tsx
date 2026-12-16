import { useEffect, useState, type ChangeEvent } from 'react';
import { ImagePlus, Pencil, Play, Plus, Trash2, Upload, X } from 'lucide-react';
import type { PortfolioProject } from '../types/portfolio';
import { useResolvedMedia } from '../hooks/useResolvedMedia';
import {
  addImageSlot,
  getVideoFormat,
  parseVideoEmbed,
  removeImageSlot,
  updateImageSlot,
} from '../utils/portfolioLogic';
import { optimizeImageFile, saveMediaAsset } from '../utils/mediaStorage';
import { uploadRemoteMediaAsset } from '../services/portfolioFirestore';
import { ImageUploader } from './ImageUploader';

interface ProjectDetailModalProps {
  project: PortfolioProject | null;
  primaryYellow: string;
  radiusPx: number;
  canEdit?: boolean;
  ownerUid?: string;
  onClose: () => void;
  onEditProject: (project: PortfolioProject) => void;
  onUpdateProject: (updated: PortfolioProject) => void;
}

function MediaItem({
  mediaRef,
  alt,
  index,
  canEdit,
}: {
  mediaRef: string;
  alt: string;
  index: number;
  canEdit: boolean;
}) {
  const { src } = useResolvedMedia(mediaRef);
  if (!src) {
    return (
      <div className="w-full h-44 rounded-xl border border-dashed border-[#202020]/20 bg-[#FAFAF7] flex flex-col items-center justify-center p-4 text-center">
        <span className="font-mono text-xs text-[#777777]">Image Frame {index + 2}</span>
        <span className="text-xs text-[#777777] mt-1">
          {canEdit
            ? 'Click "Manage Image Slots" above to upload an image here.'
            : 'Preview frame pending.'}
        </span>
      </div>
    );
  }
  return (
    <div className="w-full rounded-xl border border-[#202020]/15 bg-white p-2 flex items-center justify-center overflow-hidden">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className="w-full h-auto max-h-[540px] object-contain rounded-lg"
      />
    </div>
  );
}

export function ProjectDetailModal({
  project,
  primaryYellow,
  radiusPx,
  canEdit = false,
  ownerUid,
  onClose,
  onEditProject,
  onUpdateProject,
}: ProjectDetailModalProps) {
  const [sliderPos, setSliderPos] = useState(50);
  const [managingSlots, setManagingSlots] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  const cover = useResolvedMedia(project?.coverMediaRef);
  const video = useResolvedMedia(project?.videoUrl);
  const beforeImg = useResolvedMedia(project?.beforeMediaRef);
  const afterImg = useResolvedMedia(project?.afterMediaRef);

  useEffect(() => {
    setSliderPos(50);
    setManagingSlots(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  if (!project) return null;

  const isVideoProject = project.category === 'Video Editing';
  const videoFormat = isVideoProject ? getVideoFormat(project) : null;
  const isVerticalVideo = videoFormat === 'short-vertical';
  const parsedVideo = parseVideoEmbed(project.videoUrl);
  const playableVideoSrc =
    parsedVideo.kind === 'direct'
      ? project.videoUrl.startsWith('idb://')
        ? video.src
        : parsedVideo.src
      : '';
  const hasBeforeAfter = Boolean(beforeImg.src && afterImg.src);

  const handleBulkAddImageSlots = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!canEdit) return;
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setBulkBusy(true);
    try {
      let next = project;
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const optimized = await optimizeImageFile(file, 1600);
        const ref = ownerUid
          ? await uploadRemoteMediaAsset(optimized, file.name, ownerUid)
          : await saveMediaAsset(optimized, file.name);
        if (!next.coverMediaRef) {
          next = { ...next, coverMediaRef: ref, isPlaceholder: false };
        } else {
          next = addImageSlot({ ...next, isPlaceholder: false }, ref);
        }
      }
      onUpdateProject(next);
    } finally {
      setBulkBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Project details: ${project.title}`}
      className="fixed inset-0 z-50 bg-[#202020]/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6 lg:p-8"
    >
      <div
        className="w-full max-w-5xl bg-[#FAFAF7] text-[#202020] border border-[#202020]/20 shadow-2xl max-h-[calc(100dvh-1rem)] sm:max-h-[92dvh] flex flex-col overflow-hidden"
        style={{ borderRadius: `${radiusPx}px` }}
      >
        {/* Modal Top Bar */}
        <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-[#202020]/10 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-start justify-between gap-3 w-full sm:w-auto min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs font-mono text-[#777777] min-w-0">
              <span>{project.category.toUpperCase()}</span>
              {isVideoProject && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{isVerticalVideo ? 'SHORT FORM (VERTICAL)' : 'LONG FORM (HORIZONTAL)'}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="break-words">{project.contextLabel}</span>
              {!isVideoProject && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{1 + project.additionalMediaRefs.length} image slots</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close project modal"
              className="sm:hidden w-11 h-11 rounded-lg border border-[#202020]/15 flex items-center justify-center hover:bg-[#202020]/5 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canEdit && !isVideoProject && (
              <button
                type="button"
                onClick={() => setManagingSlots((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-1.5 rounded-lg text-xs font-semibold text-[#202020] border border-[#202020]/20 bg-white hover:bg-[#FAFAF7] cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{managingSlots ? 'Done Managing Slots' : 'Manage Image Slots'}</span>
              </button>
            )}

            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditProject(project);
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-1.5 rounded-lg text-xs font-semibold text-[#202020] border border-[#202020]/15 cursor-pointer hover:opacity-90"
                style={{ backgroundColor: primaryYellow }}
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Edit Project</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close project modal"
              className="hidden sm:flex w-10 h-10 rounded-lg border border-[#202020]/15 items-center justify-center hover:bg-[#202020]/5 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Case Study Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-8 space-y-6 sm:space-y-8">
          {/* Header */}
          <div className="space-y-2.5 sm:space-y-3 min-w-0">
            <h2 className="font-display text-xl sm:text-4xl font-bold tracking-tight text-[#202020] break-words">
              {project.title}
            </h2>
            <p className="text-sm sm:text-base text-[#202020]/80 leading-relaxed max-w-3xl break-words">
              {project.overview}
            </p>
          </div>

          {/* Direct Graphic Design Image Slot Manager (Owner Only) */}
          {canEdit && !isVideoProject && managingSlots && (
            <div className="p-4 sm:p-5 rounded-2xl border border-[#202020]/15 bg-white space-y-4 sm:space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#202020]/10 pb-3">
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-[#202020]">
                    Graphic Design Image Slots ({1 + project.additionalMediaRefs.length})
                  </h3>
                  <p className="text-xs text-[#777777]">
                    Add or remove image slots freely, then save changes in Edit Portfolio to publish.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-1.5 rounded-lg border border-[#202020]/20 bg-[#FAFAF7] hover:bg-[#FFF2BF] text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{bulkBusy ? 'Uploading...' : 'Upload Multiple Images'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleBulkAddImageSlots}
                      className="sr-only"
                      disabled={bulkBusy}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => onUpdateProject(addImageSlot(project, ''))}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-1.5 rounded-lg text-xs font-semibold text-[#202020] border border-[#202020]/15 cursor-pointer"
                    style={{ backgroundColor: primaryYellow }}
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Image Slot</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 sm:p-4 rounded-xl border border-[#202020]/10 bg-[#FAFAF7] min-w-0">
                  <ImageUploader
                    label="Image Slot 01 (Main Cover)"
                    mediaRef={project.coverMediaRef}
                    ownerUid={ownerUid}
                    onChange={(ref) =>
                      onUpdateProject({ ...project, coverMediaRef: ref, isPlaceholder: false })
                    }
                  />
                </div>

                {project.additionalMediaRefs.map((ref, idx) => (
                  <div
                    key={`modal-slot-${idx}`}
                    className="p-4 rounded-xl border border-[#202020]/10 bg-[#FAFAF7] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#777777]">
                        Image Slot {String(idx + 2).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateProject(removeImageSlot(project, idx))}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        <span>Remove Slot</span>
                      </button>
                    </div>
                    <ImageUploader
                      label={`Slot ${idx + 2} Image`}
                      mediaRef={ref}
                      ownerUid={ownerUid}
                      onChange={(nextRef) =>
                        onUpdateProject(
                          updateImageSlot({ ...project, isPlaceholder: false }, idx, nextRef)
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Primary Video or Cover Display */}
          {parsedVideo.kind !== 'empty' ? (
            <div
              className={`rounded-2xl overflow-hidden border border-[#202020]/15 bg-[#202020] ${
                isVerticalVideo ? 'aspect-[9/16] max-w-[300px] sm:max-w-sm mx-auto w-full' : 'aspect-video w-full'
              }`}
            >
              {parsedVideo.kind === 'youtube' || parsedVideo.kind === 'vimeo' ? (
                <iframe
                  src={parsedVideo.embedUrl}
                  title={project.title}
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : playableVideoSrc ? (
                <video
                  src={playableVideoSrc}
                  poster={cover.src || undefined}
                  controls
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-mono text-white/60">
                  {video.loading ? 'Loading video file...' : 'Preparing video preview...'}
                </div>
              )}
            </div>
          ) : cover.src ? (
            <div className="rounded-2xl overflow-hidden border border-[#202020]/15 bg-white p-2 flex items-center justify-center">
              <img
                src={cover.src}
                alt={project.title}
                referrerPolicy="no-referrer"
                className="w-full h-auto max-h-[60dvh] sm:max-h-[75vh] object-contain mx-auto rounded-xl"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#202020]/25 bg-[#FFF2BF]/50 p-6 sm:p-10 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-[#FFD43B] mx-auto flex items-center justify-center">
                <Play className="w-5 h-5 text-[#202020]" aria-hidden="true" />
              </div>
              <p className="font-display text-lg font-bold text-[#202020]">
                {canEdit ? 'YOUR PROJECT HERE' : project.title}
              </p>
              <p className="text-xs sm:text-sm text-[#202020]/75 max-w-md mx-auto">
                {canEdit
                  ? isVideoProject
                    ? 'Upload a video file directly from Video Editing Studio or click Edit Project.'
                    : 'Click "Manage Image Slots" above to add, remove, or upload graphic design images.'
                  : 'Visual media preview for this project is currently being updated.'}
              </p>
            </div>
          )}

          {/* Additional Image Slots Gallery */}
          {!isVideoProject && project.additionalMediaRefs.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-[#202020]/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs uppercase text-[#777777]">
                  {canEdit
                    ? `Graphic Design Image Slots (${project.additionalMediaRefs.length})`
                    : `Project Gallery (${project.additionalMediaRefs.length})`}
                </p>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onUpdateProject(addImageSlot(project, ''))}
                    className="inline-flex items-center gap-1 min-h-[36px] py-1 text-xs font-semibold text-[#202020] underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Image Slot</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                {project.additionalMediaRefs.map((ref, idx) => (
                  <MediaItem
                    key={`${ref}-${idx}`}
                    mediaRef={ref}
                    index={idx}
                    canEdit={canEdit}
                    alt={`${project.title} slot ${idx + 2}`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Core Case Study Metadata Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#202020]/10 space-y-2 min-w-0">
              <p className="font-mono text-xs uppercase text-[#777777]">Creative Objective</p>
              <p className="text-sm text-[#202020]/85 leading-relaxed break-words">
                {project.creativeObjective}
              </p>
            </div>

            <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#202020]/10 space-y-2 min-w-0">
              <p className="font-mono text-xs uppercase text-[#777777]">My Role & Tools</p>
              <p className="text-sm font-semibold text-[#202020] break-words">{project.role}</p>
              <p className="text-xs font-mono text-[#777777] break-words">{project.toolsUsed}</p>
            </div>
          </div>

          {/* BEFORE / PROCESS / AFTER Case Study Breakdown */}
          <div className="space-y-4 pt-2 border-t border-[#202020]/10">
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#202020]">
              Before · Process · After
            </h3>

            {hasBeforeAfter && (
              <div className="space-y-3">
                <div className="relative w-full rounded-2xl overflow-hidden border border-[#202020]/15 bg-[#202020] select-none flex items-center justify-center">
                  <img
                    src={afterImg.src}
                    alt="After result"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-[55dvh] sm:max-h-[65vh] object-contain block"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden flex items-center justify-center"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    <img
                      src={beforeImg.src}
                      alt="Before original"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[#FFD43B] pointer-events-none"
                    style={{ left: `${sliderPos}%` }}
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded text-[11px] font-mono font-semibold bg-[#202020]/85 text-white">
                    BEFORE
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded text-[11px] font-mono font-semibold bg-[#FFD43B] text-[#202020]">
                    AFTER
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="ba-slider" className="text-xs font-mono text-[#777777] shrink-0">
                    Compare Split:
                  </label>
                  <input
                    id="ba-slider"
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    className="flex-1 min-w-[140px] min-h-[40px] accent-[#202020] cursor-pointer"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-white border border-[#202020]/10 space-y-2">
                <p className="font-mono text-xs font-semibold text-[#202020]">01 · BEFORE</p>
                {beforeImg.src ? (
                  <img
                    src={beforeImg.src}
                    alt="Before"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-64 object-contain rounded-lg border border-[#202020]/10 bg-[#FAFAF7]"
                  />
                ) : (
                  <p className="text-xs text-[#777777] leading-relaxed">
                    Initial state / unedited source or early rough sketch.
                  </p>
                )}
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#202020]/10 space-y-2">
                <p className="font-mono text-xs font-semibold text-[#202020]">02 · PROCESS</p>
                <p className="text-xs text-[#202020]/85 leading-relaxed">
                  {project.creativeProcess}
                </p>
                {project.processNotes && (
                  <p className="text-xs text-[#777777] leading-relaxed pt-1">
                    {project.processNotes}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#202020]/10 space-y-2">
                <p className="font-mono text-xs font-semibold text-[#202020]">03 · AFTER</p>
                {afterImg.src ? (
                  <img
                    src={afterImg.src}
                    alt="After"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-64 object-contain rounded-lg border border-[#202020]/10 bg-[#FAFAF7]"
                  />
                ) : (
                  <p className="text-xs text-[#777777] leading-relaxed">
                    Final design or edited output.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Typography & Color Palette */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-[#202020]/10">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase text-[#777777]">Typography Details</p>
              <p className="text-sm text-[#202020]/85">{project.typographyDetails}</p>
            </div>
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase text-[#777777]">Color Palette</p>
              <div className="flex flex-wrap items-center gap-3">
                {project.colorPalette.map((hex, i) => (
                  <div key={`${hex}-${i}`} className="flex items-center gap-1.5">
                    <span
                      className="w-6 h-6 rounded-md border border-[#202020]/20 inline-block"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="font-mono text-xs text-[#202020]">{hex}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
