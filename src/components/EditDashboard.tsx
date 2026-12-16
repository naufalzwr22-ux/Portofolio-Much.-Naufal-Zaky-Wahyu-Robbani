import { useEffect, useState, type ChangeEvent } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Globe,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  HeroLayoutPreset,
  PortfolioProject,
  ProjectCategory,
  VideoFormat,
  YellowCreativePortfolio,
} from '../types/portfolio';
import {
  buildStaticPublishBundle,
  collectMediaRefs,
  duplicateProject,
  getVideoFormat,
  reorderItem,
  validatePortfolioImport,
} from '../utils/portfolioLogic';
import { DEFAULT_PORTFOLIO } from '../data/defaultPortfolio';
import {
  getMediaAsset,
  optimizeImageFile,
  renderCroppedPortraitBlob,
  saveMediaAsset,
} from '../utils/mediaStorage';
import { buildZipArchive, parseZipArchive } from '../utils/zipBackup';
import { useResolvedMedia } from '../hooks/useResolvedMedia';
import { uploadRemoteMediaAsset } from '../services/portfolioFirestore';
import { ImageUploader } from './ImageUploader';
import { VideoUploader } from './VideoUploader';
import { ThemeEditor } from './ThemeEditor';

export type EditorSectionTab =
  | 'personal'
  | 'photo'
  | 'hero'
  | 'projects'
  | 'skills'
  | 'process'
  | 'appearance'
  | 'backup';

interface EditDashboardProps {
  isOpen: boolean;
  initialTab: EditorSectionTab;
  initialProjectId?: string | null;
  draft: YellowCreativePortfolio;
  hasUnsavedChanges: boolean;
  ownerUid?: string;
  ownerEmail?: string | null;
  savingCloud?: boolean;
  onUpdateDraft: (next: YellowCreativePortfolio) => void;
  onSaveChanges: () => Promise<void> | void;
  onCancelChanges: () => void;
  onRestoreDefaults: () => Promise<void>;
  onLogout?: () => Promise<void>;
  onClose: () => void;
}

const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Graphic Design',
  'Video Editing',
  'Photo Editing',
  'Photography',
  'Social Media Content',
];

const TABS: { id: EditorSectionTab; label: string }[] = [
  { id: 'personal', label: 'Personal & About' },
  { id: 'photo', label: 'Profile Photo' },
  { id: 'hero', label: 'Hero' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills & Tools' },
  { id: 'process', label: 'Process & Contact' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'backup', label: 'Backup & Storage' },
];

export function EditDashboard({
  isOpen,
  initialTab,
  initialProjectId,
  draft,
  hasUnsavedChanges,
  ownerUid,
  ownerEmail,
  savingCloud = false,
  onUpdateDraft,
  onSaveChanges,
  onCancelChanges,
  onRestoreDefaults,
  onLogout,
  onClose,
}: EditDashboardProps) {
  const [activeTab, setActiveTab] = useState<EditorSectionTab>(initialTab);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    initialProjectId ?? draft.projects[0]?.id ?? null
  );
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [notice, setNotice] = useState('');
  const [croppingBusy, setCroppingBusy] = useState(false);

  const resolvedPortrait = useResolvedMedia(draft.profilePhoto.mediaRef);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (initialProjectId) {
      setSelectedProjectId(initialProjectId);
    }
  }, [initialProjectId]);

  if (!isOpen) return null;

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const activeProject =
    draft.projects.find((p) => p.id === selectedProjectId) || draft.projects[0] || null;

  const updateProject = (id: string, patch: Partial<PortfolioProject>) => {
    onUpdateDraft({
      ...draft,
      projects: draft.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const handleUploadPortrait = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotice('Please select a valid image file.');
      return;
    }
    try {
      const optimized = await optimizeImageFile(file, 1600);
      const ref = ownerUid
        ? await uploadRemoteMediaAsset(optimized, file.name, ownerUid)
        : await saveMediaAsset(optimized, file.name);
      onUpdateDraft({
        ...draft,
        profilePhoto: {
          ...draft.profilePhoto,
          mediaRef: ref,
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
        },
      });
      showNotice('Portrait uploaded. Adjust zoom or position below, then click Save & Publish.');
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Failed to upload portrait image.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyPermanentCrop = async () => {
    if (!resolvedPortrait.src) return;
    setCroppingBusy(true);
    try {
      const croppedBlob = await renderCroppedPortraitBlob(
        resolvedPortrait.src,
        draft.profilePhoto.zoom,
        draft.profilePhoto.offsetX,
        draft.profilePhoto.offsetY
      );
      const ref = ownerUid
        ? await uploadRemoteMediaAsset(croppedBlob, 'cropped-portrait.jpg', ownerUid)
        : await saveMediaAsset(croppedBlob, 'cropped-portrait.jpg');
      onUpdateDraft({
        ...draft,
        profilePhoto: {
          ...draft.profilePhoto,
          mediaRef: ref,
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
        },
      });
      showNotice('Crop applied to portrait! Click Save & Publish to keep.');
    } catch {
      showNotice('Could not apply crop to this image source.');
    } finally {
      setCroppingBusy(false);
    }
  };

  const handleAddProject = (
    category: ProjectCategory = 'Graphic Design',
    videoFormat: VideoFormat = 'short-vertical'
  ) => {
    const id = `proj-${Date.now()}`;
    const isVideo = category === 'Video Editing';
    const isVertical = videoFormat === 'short-vertical';
    const newProj: PortfolioProject = {
      id,
      title: isVideo
        ? isVertical
          ? 'New Short-Form Reel (Vertical)'
          : 'New Long-Form Video (Horizontal)'
        : 'New Graphic Design Project',
      category,
      videoFormat: isVideo ? videoFormat : undefined,
      contextLabel: isVideo
        ? isVertical
          ? 'Cinematic Video'
          : 'Long-Form Edit'
        : 'Personal Project',
      shortDescription: isVideo
        ? isVertical
          ? 'Vertical 9:16 reel (Cinematic Video or Simple Documentation).'
          : 'Horizontal 16:9 long-form video edit.'
        : 'Add and remove image slots below to showcase posters, layouts, or brand graphics.',
      toolsUsed: isVideo ? 'Add your video editing software' : 'Add your design tools',
      overview: isVideo
        ? isVertical
          ? 'YOUR PROJECT HERE — Upload a vertical 9:16 reel file (MP4, MOV, WebM) or link a short video.'
          : 'YOUR PROJECT HERE — Upload a horizontal 16:9 long-form video file or paste a YouTube/Vimeo link.'
        : 'YOUR PROJECT HERE — Upload design images across as many slots as you need.',
      creativeObjective: 'Define what visual or storytelling problem this project explores.',
      role: isVideo ? 'Video Editor' : 'Graphic Designer',
      creativeProcess: 'Outline sketches, drafts, editing steps, and refinements.',
      coverMediaRef: '',
      additionalMediaRefs: [],
      videoUrl: '',
      beforeMediaRef: '',
      afterMediaRef: '',
      processNotes: '',
      typographyDetails: 'Specify font pairings or visual layout choices.',
      colorPalette: [draft.appearance.primaryYellow, '#202020', '#FFF9E8'],
      featured: false,
      isPlaceholder: true,
    };
    onUpdateDraft({
      ...draft,
      projects: [newProj, ...draft.projects],
    });
    setSelectedProjectId(id);
    showNotice(
      isVideo
        ? isVertical
          ? 'New Short Form (Vertical) slot added.'
          : 'New Long Form (Horizontal) slot added.'
        : 'New graphic design project added.'
    );
  };

  const handleUploadMultipleSlots = async (
    project: PortfolioProject,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const addedRefs: string[] = [];
      let coverRef = project.coverMediaRef;
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const optimized = await optimizeImageFile(file, 1600);
        const ref = ownerUid
          ? await uploadRemoteMediaAsset(optimized, file.name, ownerUid)
          : await saveMediaAsset(optimized, file.name);
        if (!coverRef) {
          coverRef = ref;
        } else {
          addedRefs.push(ref);
        }
      }
      updateProject(project.id, {
        coverMediaRef: coverRef,
        additionalMediaRefs: [...project.additionalMediaRefs, ...addedRefs],
        isPlaceholder: false,
      });
      showNotice(`Added ${files.length} image slot(s). Click Save & Publish to persist.`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not upload some images.');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yellow-creative-portfolio-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showNotice('JSON backup exported.');
  };

  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const res = validatePortfolioImport(reader.result, DEFAULT_PORTFOLIO);
        if (res.ok) {
          onUpdateDraft(res.data);
          showNotice('JSON backup loaded into editor. Click Save Changes to persist.');
        } else {
          showNotice(res.error);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportZip = async () => {
    try {
      const encoder = new TextEncoder();
      const files: { path: string; data: Uint8Array }[] = [
        {
          path: 'portfolio.json',
          data: encoder.encode(JSON.stringify(draft, null, 2)),
        },
      ];
      const mediaIds = collectMediaRefs(draft);
      for (const id of mediaIds) {
        const asset = await getMediaAsset(`idb://${id}`);
        if (asset) {
          const buf = new Uint8Array(await asset.blob.arrayBuffer());
          files.push({
            path: `media/${id}__${asset.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
            data: buf,
          });
        }
      }
      const zipBytes = buildZipArchive(files);
      const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yellow-creative-full-backup-${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      showNotice(`ZIP backup exported (${files.length} files including media).`);
    } catch {
      showNotice('Failed to build ZIP media backup.');
    }
  };

  const handleExportGitHubBundle = async () => {
    try {
      const encoder = new TextEncoder();
      const mediaIds = collectMediaRefs(draft);
      const filenameMap: Record<string, string> = {};
      const files: { path: string; data: Uint8Array }[] = [];

      for (const id of mediaIds) {
        const asset = await getMediaAsset(`idb://${id}`);
        if (asset) {
          const safeName = `${id}__${asset.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
          filenameMap[id] = safeName;
          const buf = new Uint8Array(await asset.blob.arrayBuffer());
          files.push({
            path: `public/portfolio-data/media/${safeName}`,
            data: buf,
          });
        }
      }

      const bundle = buildStaticPublishBundle(draft, filenameMap);
      files.unshift({
        path: 'public/portfolio-data/portfolio.json',
        data: encoder.encode(JSON.stringify(bundle, null, 2)),
      });

      const zipBytes = buildZipArchive(files);
      const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `github-pages-portfolio-data-${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      showNotice(
        `GitHub Pages bundle exported (${files.length} files). Extract into your repo root & push.`
      );
    } catch {
      showNotice('Failed to export GitHub Pages bundle.');
    }
  };

  const handleImportZip = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const extracted = parseZipArchive(bytes);
      const jsonFile = extracted.find((f) => f.path === 'portfolio.json');
      if (!jsonFile) {
        showNotice('ZIP archive does not contain portfolio.json.');
        return;
      }
      const decoder = new TextDecoder();
      const jsonText = decoder.decode(jsonFile.data);
      const res = validatePortfolioImport(jsonText, DEFAULT_PORTFOLIO);
      if (!res.ok) {
        showNotice(res.error);
        return;
      }

      // Restore media files into IndexedDB under their exact original IDs
      for (const entry of extracted) {
        if (entry.path.startsWith('media/')) {
          const filename = entry.path.replace('media/', '');
          const splitIdx = filename.indexOf('__');
          const id = splitIdx > 0 ? filename.slice(0, splitIdx) : filename;
          const originalName = splitIdx > 0 ? filename.slice(splitIdx + 2) : filename;
          const blob = new Blob([entry.data.buffer as ArrayBuffer]);
          await saveMediaAsset(blob, originalName, id);
        }
      }

      onUpdateDraft(res.data);
      showNotice('ZIP backup & media restored. Click Save Changes to persist.');
    } catch {
      showNotice('Could not read ZIP backup file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit Portfolio Dashboard"
      className="fixed inset-0 z-50 flex justify-end bg-[#202020]/55 backdrop-blur-xs"
    >
      <div className="w-full max-w-3xl bg-[#FAFAF7] text-[#202020] border-l border-[#202020]/20 h-[100dvh] flex flex-col shadow-2xl overflow-hidden">
        {/* Top Bar */}
        <div className="px-4 py-3 sm:px-6 sm:py-4 bg-white border-b border-[#202020]/12 flex items-center justify-between gap-3 shrink-0">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#202020]">
                Edit Portfolio Mode
              </h2>
              {hasUnsavedChanges && (
                <span className="text-[10px] sm:text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-[#FFD43B] text-[#202020]">
                  UNSAVED CHANGES
                </span>
              )}
            </div>
            <p className="text-xs text-[#777777] leading-snug truncate">
              {ownerEmail
                ? `Signed in as ${ownerEmail} · Click Save & Publish to update the live site.`
                : 'Live preview updates immediately. Click Save & Publish to keep your edits.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onLogout && (
              <button
                type="button"
                onClick={() => void onLogout()}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg border border-[#202020]/15 bg-[#FAFAF7] hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold text-[#202020] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Edit Portfolio"
              className="w-11 h-11 rounded-lg border border-[#202020]/15 flex items-center justify-center hover:bg-[#202020]/5 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Notification */}
        {notice && (
          <div
            role="status"
            className="px-4 sm:px-6 py-2.5 text-xs font-medium bg-[#202020] text-white flex items-center gap-2 shrink-0"
          >
            <Check className="w-3.5 h-3.5 text-[#FFD43B] shrink-0" aria-hidden="true" />
            <span className="break-words">{notice}</span>
          </div>
        )}

        {/* Navigation Tabs — wraps cleanly on mobile so every section is immediately reachable without overflow */}
        <div
          role="tablist"
          aria-label="Edit portfolio sections"
          className="px-3.5 py-2 sm:px-6 sm:py-2.5 bg-white border-b border-[#202020]/10 flex flex-wrap sm:flex-nowrap sm:overflow-x-auto items-center gap-1.5 shrink-0"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[34px] sm:min-h-[40px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'text-[#202020] font-semibold'
                    : 'text-[#777777] hover:text-[#202020] hover:bg-[#FAFAF7]'
                }`}
                style={active ? { backgroundColor: draft.appearance.primaryYellow } : undefined}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Editor Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5 sm:space-y-6">
          {/* TAB: PERSONAL & ABOUT */}
          {activeTab === 'personal' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="cms-initials" className="block text-xs font-medium mb-1">
                    Brand Initials
                  </label>
                  <input
                    id="cms-initials"
                    type="text"
                    value={draft.personal.initials}
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        personal: { ...draft.personal, initials: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="cms-fullname" className="block text-xs font-medium mb-1">
                    Full Name
                  </label>
                  <input
                    id="cms-fullname"
                    type="text"
                    value={draft.personal.fullName}
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        personal: { ...draft.personal, fullName: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cms-title" className="block text-xs font-medium mb-1">
                    Professional Title
                  </label>
                  <input
                    id="cms-title"
                    type="text"
                    value={draft.personal.professionalTitle}
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        personal: { ...draft.personal, professionalTitle: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cms-edu" className="block text-xs font-medium mb-1">
                    Educational Background
                  </label>
                  <input
                    id="cms-edu"
                    type="text"
                    value={draft.personal.education}
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        personal: { ...draft.personal, education: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cms-prof-desc" className="block text-xs font-medium mb-1">
                  Professional Description Line
                </label>
                <input
                  id="cms-prof-desc"
                  type="text"
                  value={draft.personal.professionalDescription}
                  onChange={(e) =>
                    onUpdateDraft({
                      ...draft,
                      personal: { ...draft.personal, professionalDescription: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="cms-about-title" className="block text-xs font-medium mb-1">
                  About Section Heading
                </label>
                <input
                  id="cms-about-title"
                  type="text"
                  value={draft.personal.aboutTitle}
                  onChange={(e) =>
                    onUpdateDraft({
                      ...draft,
                      personal: { ...draft.personal, aboutTitle: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="cms-about-body" className="block text-xs font-medium mb-1">
                  Personal Introduction & About Me (separate paragraphs with blank line)
                </label>
                <textarea
                  id="cms-about-body"
                  rows={6}
                  value={draft.personal.aboutBody}
                  onChange={(e) =>
                    onUpdateDraft({
                      ...draft,
                      personal: { ...draft.personal, aboutBody: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="cms-interests" className="block text-xs font-medium mb-1">
                  Creative Interests (comma-separated)
                </label>
                <input
                  id="cms-interests"
                  type="text"
                  value={draft.personal.creativeInterests.join(', ')}
                  onChange={(e) =>
                    onUpdateDraft({
                      ...draft,
                      personal: {
                        ...draft.personal,
                        creativeInterests: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.personal.showPhotoInAbout}
                  onChange={(e) =>
                    onUpdateDraft({
                      ...draft,
                      personal: {
                        ...draft.personal,
                        showPhotoInAbout: e.target.checked,
                      },
                    })
                  }
                />
                <span>Reuse uploaded portrait inside About Me section</span>
              </label>
            </div>
          )}

          {/* TAB: PROFILE PHOTO */}
          {activeTab === 'photo' && (
            <div className="space-y-6">
              <div className="p-4 sm:p-5 rounded-xl border border-[#202020]/12 bg-white space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[#202020]">
                      Square Navbar Profile Photo
                    </h3>
                    <p className="text-xs text-[#777777]">
                      Displayed as a crisp square frame to the left of your &ldquo;{draft.personal.initials || 'NZ'}&rdquo; brand initials in the top bar.
                    </p>
                  </div>

                  {draft.profilePhoto.mediaRef && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDraft({
                          ...draft,
                          profilePhoto: {
                            ...draft.profilePhoto,
                            mediaRef: '',
                            zoom: 1,
                            offsetX: 0,
                            offsetY: 0,
                          },
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-1.5 rounded-lg text-xs font-medium text-rose-600 border border-rose-200 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Photo</span>
                    </button>
                  )}
                </div>

                {/* Live Navbar Square Preview */}
                <div className="p-3.5 rounded-xl bg-[#FAFAF7] border border-[#202020]/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#777777]">Top Bar Live Preview:</span>
                  <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-white border border-[#202020]/10">
                    <div
                      className="w-9 h-9 rounded-lg overflow-hidden border border-[#202020]/20 flex items-center justify-center shrink-0"
                      style={!resolvedPortrait.src ? { backgroundColor: draft.appearance.primaryYellow } : undefined}
                    >
                      {resolvedPortrait.src ? (
                        <img
                          src={resolvedPortrait.src}
                          alt="Square avatar preview"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          style={{
                            transform: `translate(${draft.profilePhoto.offsetX}%, ${draft.profilePhoto.offsetY}%) scale(${draft.profilePhoto.zoom})`,
                            transformOrigin: 'center center',
                          }}
                        />
                      ) : (
                        <span className="font-mono text-[10px] font-bold text-[#202020]">PHOTO</span>
                      )}
                    </div>
                    <span className="font-display text-lg font-extrabold text-[#202020]">
                      {draft.personal.initials || 'NZ'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
                  {/* Real-Time Square Framing Preview */}
                  <div className="sm:col-span-5 flex flex-col items-center gap-3">
                    <div className="w-40 h-40 sm:w-44 sm:h-44 max-w-full aspect-square rounded-xl overflow-hidden border-2 border-[#202020]/20 bg-[#FFF2BF] relative shadow-sm">
                      {resolvedPortrait.src ? (
                        <img
                          src={resolvedPortrait.src}
                          alt="Portrait crop preview"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          style={{
                            transform: `translate(${draft.profilePhoto.offsetX}%, ${draft.profilePhoto.offsetY}%) scale(${draft.profilePhoto.zoom})`,
                            transformOrigin: 'center center',
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-4 text-center">
                          <span className="font-display text-xs font-bold text-[#202020]">
                            UPLOAD YOUR PHOTO
                          </span>
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-[#777777]">1:1 Square Profile Frame</span>
                  </div>

                  {/* Upload & Crop Controls */}
                  <div className="sm:col-span-7 space-y-4 min-w-0">
                    <label className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 min-h-[44px] py-2.5 rounded-lg text-xs font-semibold text-[#202020] border border-[#202020]/15 cursor-pointer" style={{ backgroundColor: draft.appearance.primaryYellow }}>
                      <Upload className="w-4 h-4" />
                      <span>
                        {resolvedPortrait.src ? 'Replace Portrait Photo' : 'Upload Portrait Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadPortrait}
                        className="sr-only"
                      />
                    </label>

                    <div className="space-y-3 pt-2">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span>Zoom</span>
                          <span className="font-mono">{draft.profilePhoto.zoom.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          aria-label="Portrait zoom"
                          min={1}
                          max={2.5}
                          step={0.05}
                          value={draft.profilePhoto.zoom}
                          onChange={(e) =>
                            onUpdateDraft({
                              ...draft,
                              profilePhoto: {
                                ...draft.profilePhoto,
                                zoom: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full min-h-[36px] accent-[#202020] cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span>Horizontal Position</span>
                          <span className="font-mono">{draft.profilePhoto.offsetX}%</span>
                        </div>
                        <input
                          type="range"
                          aria-label="Portrait horizontal position"
                          min={-40}
                          max={40}
                          step={1}
                          value={draft.profilePhoto.offsetX}
                          onChange={(e) =>
                            onUpdateDraft({
                              ...draft,
                              profilePhoto: {
                                ...draft.profilePhoto,
                                offsetX: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full min-h-[36px] accent-[#202020] cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span>Vertical Position</span>
                          <span className="font-mono">{draft.profilePhoto.offsetY}%</span>
                        </div>
                        <input
                          type="range"
                          aria-label="Portrait vertical position"
                          min={-40}
                          max={40}
                          step={1}
                          value={draft.profilePhoto.offsetY}
                          onChange={(e) =>
                            onUpdateDraft({
                              ...draft,
                              profilePhoto: {
                                ...draft.profilePhoto,
                                offsetY: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full min-h-[36px] accent-[#202020] cursor-pointer"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDraft({
                              ...draft,
                              profilePhoto: {
                                ...draft.profilePhoto,
                                zoom: 1,
                                offsetX: 0,
                                offsetY: 0,
                              },
                            })
                          }
                          className="px-3.5 min-h-[40px] py-1.5 rounded-lg border border-[#202020]/15 text-xs font-medium hover:bg-[#FAFAF7] cursor-pointer"
                        >
                          Reset Framing
                        </button>

                        {resolvedPortrait.src && (
                          <button
                            type="button"
                            disabled={croppingBusy}
                            onClick={handleApplyPermanentCrop}
                            className="px-3.5 min-h-[40px] py-1.5 rounded-lg bg-[#202020] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                          >
                            {croppingBusy ? 'Cropping...' : 'Apply & Bake 4:5 Crop'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: HERO */}
          {activeTab === 'hero' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="cms-hero-label" className="block text-xs font-medium mb-1">
                  Top Section Label
                </label>
                <input
                  id="cms-hero-label"
                  type="text"
                  value={draft.hero.sectionLabel}
                  onChange={(e) =>
                    onUpdateDraft({
                      ...draft,
                      hero: { ...draft.hero, sectionLabel: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="cms-hero-lines" className="block text-xs font-medium mb-1">
                  Main Headline Lines (one line per row)
                </label>
                <textarea
                  id="cms-hero-lines"
                  rows={3}
                  value={draft.hero.headlineLines.join('\n')}
                  onChange={(e) =>
                    onUpdateDraft({
                      ...draft,
                      hero: {
                        ...draft.hero,
                        headlineLines: e.target.value.split('\n'),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm font-display"
                />
              </div>

              <div>
                <label htmlFor="cms-hero-hl" className="block text-xs font-medium mb-1">
                  Yellow Highlighted Words (comma-separated)
                </label>
                <input
                  id="cms-hero-hl"
                  type="text"
                  value={draft.hero.highlightedWords}
                  onChange={(e) =>
                    onUpdateDraft({
                      ...draft,
                      hero: { ...draft.hero, highlightedWords: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="cms-hero-desc" className="block text-xs font-medium mb-1">
                  Supporting Description
                </label>
                <textarea
                  id="cms-hero-desc"
                  rows={3}
                  value={draft.hero.supportingDescription}
                  onChange={(e) =>
                    onUpdateDraft({
                      ...draft,
                      hero: { ...draft.hero, supportingDescription: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cms-btn1" className="block text-xs font-medium mb-1">
                    Primary Button Label
                  </label>
                  <input
                    id="cms-btn1"
                    type="text"
                    value={draft.hero.exploreButtonLabel}
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        hero: { ...draft.hero, exploreButtonLabel: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cms-btn2" className="block text-xs font-medium mb-1">
                    Secondary Button Label
                  </label>
                  <input
                    id="cms-btn2"
                    type="text"
                    value={draft.hero.contactButtonLabel}
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        hero: { ...draft.hero, contactButtonLabel: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 bg-white text-sm"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium mb-2">Hero Column Layout</span>
                <div className="flex flex-col sm:flex-row gap-2">
                  {(
                    [
                      { id: 'text-left', label: 'Intro Left · Cards Right' },
                      { id: 'photo-left', label: 'Cards Left · Intro Right' },
                    ] as { id: HeroLayoutPreset; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateDraft({
                          ...draft,
                          hero: { ...draft.hero, layout: opt.id },
                        })
                      }
                      className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs border cursor-pointer text-left sm:text-center ${
                        draft.hero.layout === opt.id
                          ? 'border-[#202020] bg-[#FFD43B] font-semibold'
                          : 'border-[#202020]/15 bg-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: PROJECTS */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#777777]">
                  Manage visual design & video editing slots ({draft.projects.length} total).
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddProject('Graphic Design')}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-2 rounded-lg text-xs font-semibold text-[#202020] border border-[#202020]/15 cursor-pointer"
                    style={{ backgroundColor: draft.appearance.primaryYellow }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Graphic Design</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddProject('Video Editing', 'short-vertical')}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-2 rounded-lg text-xs font-semibold text-white bg-[#202020] hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Short-Form (Vertical)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddProject('Video Editing', 'long-horizontal')}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-2 rounded-lg text-xs font-semibold text-[#202020] bg-white border border-[#202020]/20 hover:bg-[#FAFAF7] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Long-Form (Horizontal)</span>
                  </button>
                </div>
              </div>

              {/* Project List */}
              <div className="space-y-2">
                {draft.projects.map((proj, idx) => {
                  const selected = activeProject?.id === proj.id;
                  const formatTag =
                    proj.category === 'Video Editing'
                      ? getVideoFormat(proj) === 'short-vertical'
                        ? 'Vertical'
                        : 'Horizontal'
                      : null;
                  return (
                    <div
                      key={proj.id}
                      className={`flex flex-col min-[430px]:flex-row min-[430px]:items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl border ${
                        selected
                          ? 'border-[#202020] bg-white'
                          : 'border-[#202020]/12 bg-white/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProjectId(proj.id)}
                        className="flex-1 min-w-0 min-h-[36px] text-left text-xs font-medium truncate cursor-pointer"
                      >
                        <span className="font-mono text-[#777777] mr-2">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {proj.title}
                        {formatTag && (
                          <span className="ml-2 font-mono text-[10px] text-[#777777]">
                            · {formatTag}
                          </span>
                        )}
                      </button>

                      <div className="flex items-center justify-end gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Move ${proj.title} up`}
                          onClick={() =>
                            onUpdateDraft({
                              ...draft,
                              projects: reorderItem(draft.projects, idx, 'up'),
                            })
                          }
                          className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[#FAFAF7] cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${proj.title} down`}
                          onClick={() =>
                            onUpdateDraft({
                              ...draft,
                              projects: reorderItem(draft.projects, idx, 'down'),
                            })
                          }
                          className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[#FAFAF7] cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Duplicate ${proj.title}`}
                          onClick={() => {
                            const next = duplicateProject(draft.projects, proj.id);
                            onUpdateDraft({ ...draft, projects: next });
                            showNotice('Project duplicated.');
                          }}
                          className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[#FAFAF7] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${proj.title}`}
                          onClick={() => {
                            const next = draft.projects.filter((p) => p.id !== proj.id);
                            onUpdateDraft({ ...draft, projects: next });
                            if (selected) setSelectedProjectId(next[0]?.id ?? null);
                          }}
                          className="w-9 h-9 flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Active Project Editor */}
              {activeProject && (
                <div className="p-5 rounded-xl border border-[#202020]/15 bg-white space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="cms-p-title" className="block text-xs font-medium mb-1">
                        Project Title
                      </label>
                      <input
                        id="cms-p-title"
                        type="text"
                        value={activeProject.title}
                        onChange={(e) =>
                          updateProject(activeProject.id, {
                            title: e.target.value,
                            isPlaceholder: false,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cms-p-cat" className="block text-xs font-medium mb-1">
                        Category
                      </label>
                      <select
                        id="cms-p-cat"
                        value={activeProject.category}
                        onChange={(e) =>
                          updateProject(activeProject.id, {
                            category: e.target.value as ProjectCategory,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 text-sm bg-white"
                      >
                        {PROJECT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="cms-p-ctx" className="block text-xs font-medium mb-1">
                        Project Context (e.g., Personal Project, Experiment)
                      </label>
                      <input
                        id="cms-p-ctx"
                        type="text"
                        value={activeProject.contextLabel}
                        onChange={(e) =>
                          updateProject(activeProject.id, { contextLabel: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cms-p-tools" className="block text-xs font-medium mb-1">
                        Tools Used
                      </label>
                      <input
                        id="cms-p-tools"
                        type="text"
                        value={activeProject.toolsUsed}
                        onChange={(e) =>
                          updateProject(activeProject.id, { toolsUsed: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="cms-p-short" className="block text-xs font-medium mb-1">
                      Short Card Description
                    </label>
                    <textarea
                      id="cms-p-short"
                      rows={2}
                      value={activeProject.shortDescription}
                      onChange={(e) =>
                        updateProject(activeProject.id, { shortDescription: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="cms-p-over" className="block text-xs font-medium mb-1">
                      Project Overview (Detail Modal)
                    </label>
                    <textarea
                      id="cms-p-over"
                      rows={2}
                      value={activeProject.overview}
                      onChange={(e) =>
                        updateProject(activeProject.id, { overview: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="cms-p-obj" className="block text-xs font-medium mb-1">
                        Creative Objective
                      </label>
                      <textarea
                        id="cms-p-obj"
                        rows={2}
                        value={activeProject.creativeObjective}
                        onChange={(e) =>
                          updateProject(activeProject.id, { creativeObjective: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="cms-p-role" className="block text-xs font-medium mb-1">
                        My Role
                      </label>
                      <textarea
                        id="cms-p-role"
                        rows={2}
                        value={activeProject.role}
                        onChange={(e) =>
                          updateProject(activeProject.id, { role: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="cms-p-proc" className="block text-xs font-medium mb-1">
                      Creative Process Explanation
                    </label>
                    <textarea
                      id="cms-p-proc"
                      rows={2}
                      value={activeProject.creativeProcess}
                      onChange={(e) =>
                        updateProject(activeProject.id, { creativeProcess: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#202020]/15 text-sm"
                    />
                  </div>

                  {activeProject.category === 'Video Editing' ? (
                    <>
                      <div className="p-4 rounded-xl border border-[#202020]/15 bg-[#FAFAF7] space-y-4">
                        <div className="space-y-2">
                          <p className="font-display text-sm font-bold text-[#202020]">
                            Video Category & Aspect Format
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(
                              [
                                {
                                  id: 'short-vertical',
                                  label: 'Short Form Video (Vertical · 9:16)',
                                  hint: 'Reels: Cinematic Video & Simple Documentation',
                                },
                                {
                                  id: 'long-horizontal',
                                  label: 'Long Form Video (Horizontal · 16:9)',
                                  hint: 'Widescreen films, vlogs & full storytelling edits',
                                },
                              ] as { id: VideoFormat; label: string; hint: string }[]
                            ).map((fmt) => {
                              const selected = getVideoFormat(activeProject) === fmt.id;
                              return (
                                <button
                                  key={fmt.id}
                                  type="button"
                                  onClick={() =>
                                    updateProject(activeProject.id, {
                                      videoFormat: fmt.id,
                                    })
                                  }
                                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                                    selected
                                      ? 'border-[#202020] bg-[#FFD43B] text-[#202020]'
                                      : 'border-[#202020]/15 bg-white text-[#202020] hover:bg-white/80'
                                  }`}
                                >
                                  <p className="text-xs font-bold">{fmt.label}</p>
                                  <p className="text-[11px] opacity-80 mt-0.5">{fmt.hint}</p>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="block text-xs font-medium text-[#202020]">
                            Quick Video Style Preset (updates Project Context label)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {['Cinematic Video', 'Simple Documentation', 'Long-Form Edit'].map(
                              (preset) => {
                                const isCurrent = activeProject.contextLabel === preset;
                                return (
                                  <button
                                    key={preset}
                                    type="button"
                                    onClick={() =>
                                      updateProject(activeProject.id, { contextLabel: preset })
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                                      isCurrent
                                        ? 'border-[#202020] bg-[#202020] text-white font-semibold'
                                        : 'border-[#202020]/15 bg-white text-[#202020] hover:bg-[#FFF2BF]'
                                    }`}
                                  >
                                    {preset}
                                  </button>
                                );
                              }
                            )}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#202020]/10 space-y-4">
                          <p className="font-display text-sm font-bold text-[#202020]">
                            Video Editing File Upload & Showreel Source
                          </p>
                          <VideoUploader
                            label="Upload Video File (MP4, MOV, WebM) or Paste YouTube / Vimeo URL"
                            videoUrl={activeProject.videoUrl}
                            ownerUid={ownerUid}
                            onChange={(url) =>
                              updateProject(activeProject.id, {
                                videoUrl: url,
                                isPlaceholder: false,
                              })
                            }
                          />
                          <ImageUploader
                            label="Optional Video Poster / Thumbnail Image"
                            mediaRef={activeProject.coverMediaRef}
                            ownerUid={ownerUid}
                            onChange={(ref) =>
                              updateProject(activeProject.id, {
                                coverMediaRef: ref,
                              })
                            }
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="p-4 rounded-xl border border-[#202020]/15 bg-[#FAFAF7] space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-display text-sm font-bold text-[#202020]">
                              Graphic Design Image Slots ({1 + activeProject.additionalMediaRefs.length})
                            </p>
                            <p className="text-[11px] text-[#777777]">
                              Add or remove image slots freely for posters, carousels, or layout variations.
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#202020]/20 bg-white hover:bg-[#FFF2BF] text-xs font-semibold cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload Multiple Images</span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) => handleUploadMultipleSlots(activeProject, e)}
                                className="sr-only"
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() =>
                                updateProject(activeProject.id, {
                                  additionalMediaRefs: [...activeProject.additionalMediaRefs, ''],
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#202020] border border-[#202020]/15 cursor-pointer"
                              style={{ backgroundColor: draft.appearance.primaryYellow }}
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Image Slot</span>
                            </button>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white border border-[#202020]/10">
                          <ImageUploader
                            label="Image Slot 01 · Main Cover / Thumbnail"
                            mediaRef={activeProject.coverMediaRef}
                            ownerUid={ownerUid}
                            onChange={(ref) =>
                              updateProject(activeProject.id, {
                                coverMediaRef: ref,
                                isPlaceholder: false,
                              })
                            }
                          />
                        </div>

                        {activeProject.additionalMediaRefs.map((ref, idx) => (
                          <div
                            key={`extra-${idx}`}
                            className="p-3.5 rounded-xl bg-white border border-[#202020]/10 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-semibold text-[#777777]">
                                Image Slot {String(idx + 2).padStart(2, '0')}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Move image slot ${idx + 2} up`}
                                  onClick={() =>
                                    updateProject(activeProject.id, {
                                      additionalMediaRefs: reorderItem(
                                        activeProject.additionalMediaRefs,
                                        idx,
                                        'up'
                                      ),
                                    })
                                  }
                                  className="p-1 rounded hover:bg-[#FAFAF7] cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Move image slot ${idx + 2} down`}
                                  onClick={() =>
                                    updateProject(activeProject.id, {
                                      additionalMediaRefs: reorderItem(
                                        activeProject.additionalMediaRefs,
                                        idx,
                                        'down'
                                      ),
                                    })
                                  }
                                  className="p-1 rounded hover:bg-[#FAFAF7] cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Remove image slot ${idx + 2}`}
                                  onClick={() => {
                                    const arr = [...activeProject.additionalMediaRefs];
                                    arr.splice(idx, 1);
                                    updateProject(activeProject.id, { additionalMediaRefs: arr });
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Remove Slot</span>
                                </button>
                              </div>
                            </div>

                            <ImageUploader
                              label={`Slot ${idx + 2} Image`}
                              mediaRef={ref}
                              ownerUid={ownerUid}
                              onChange={(nextRef) => {
                                const arr = [...activeProject.additionalMediaRefs];
                                arr[idx] = nextRef;
                                updateProject(activeProject.id, {
                                  additionalMediaRefs: arr,
                                  isPlaceholder: false,
                                });
                              }}
                            />
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#202020]/10">
                        <ImageUploader
                          label="BEFORE Image (Optional Comparison)"
                          mediaRef={activeProject.beforeMediaRef}
                          ownerUid={ownerUid}
                          onChange={(ref) =>
                            updateProject(activeProject.id, { beforeMediaRef: ref })
                          }
                        />
                        <ImageUploader
                          label="AFTER Image (Optional Comparison)"
                          mediaRef={activeProject.afterMediaRef}
                          ownerUid={ownerUid}
                          onChange={(ref) =>
                            updateProject(activeProject.id, { afterMediaRef: ref })
                          }
                        />
                      </div>

                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={activeProject.featured}
                          onChange={(e) =>
                            updateProject(activeProject.id, { featured: e.target.checked })
                          }
                        />
                        <span>Feature large card size in Visual Design Gallery</span>
                      </label>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: SKILLS & SOFTWARE */}
          {activeTab === 'skills' && (
            <div className="space-y-6">
              {draft.skillGroups.map((group, gIdx) => (
                <div
                  key={group.id}
                  className="p-4 rounded-xl border border-[#202020]/12 bg-white space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold">{group.category}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextGroups = [...draft.skillGroups];
                        nextGroups[gIdx] = {
                          ...group,
                          items: [
                            ...group.items,
                            {
                              id: `sk-${Date.now()}`,
                              name: 'New Skill',
                              description: '',
                              proficiencyLabel: '',
                            },
                          ],
                        };
                        onUpdateDraft({ ...draft, skillGroups: nextGroups });
                      }}
                      className="text-xs font-semibold underline cursor-pointer"
                    >
                      + Add Skill
                    </button>
                  </div>

                  <div className="space-y-2">
                    {group.items.map((sk, sIdx) => (
                      <div
                        key={sk.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                      >
                        <input
                          type="text"
                          aria-label="Skill name"
                          value={sk.name}
                          onChange={(e) => {
                            const nextGroups = [...draft.skillGroups];
                            const nextItems = [...group.items];
                            nextItems[sIdx] = { ...sk, name: e.target.value };
                            nextGroups[gIdx] = { ...group, items: nextItems };
                            onUpdateDraft({ ...draft, skillGroups: nextGroups });
                          }}
                          className="sm:col-span-4 px-2.5 py-1.5 rounded border border-[#202020]/15 text-xs font-medium"
                        />
                        <input
                          type="text"
                          aria-label="Skill description"
                          value={sk.description}
                          placeholder="Short description..."
                          onChange={(e) => {
                            const nextGroups = [...draft.skillGroups];
                            const nextItems = [...group.items];
                            nextItems[sIdx] = { ...sk, description: e.target.value };
                            nextGroups[gIdx] = { ...group, items: nextItems };
                            onUpdateDraft({ ...draft, skillGroups: nextGroups });
                          }}
                          className="sm:col-span-5 px-2.5 py-1.5 rounded border border-[#202020]/15 text-xs"
                        />
                        <input
                          type="text"
                          aria-label="Optional proficiency label"
                          value={sk.proficiencyLabel}
                          placeholder="Label (optional)"
                          onChange={(e) => {
                            const nextGroups = [...draft.skillGroups];
                            const nextItems = [...group.items];
                            nextItems[sIdx] = { ...sk, proficiencyLabel: e.target.value };
                            nextGroups[gIdx] = { ...group, items: nextItems };
                            onUpdateDraft({ ...draft, skillGroups: nextGroups });
                          }}
                          className="sm:col-span-2 px-2 py-1.5 rounded border border-[#202020]/15 text-xs"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${sk.name}`}
                          onClick={() => {
                            const nextGroups = [...draft.skillGroups];
                            nextGroups[gIdx] = {
                              ...group,
                              items: group.items.filter((x) => x.id !== sk.id),
                            };
                            onUpdateDraft({ ...draft, skillGroups: nextGroups });
                          }}
                          className="sm:col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer justify-self-end"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Software Tools */}
              <div className="p-4 rounded-xl border border-[#202020]/12 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold">
                    Software & Creative Tools
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDraft({
                        ...draft,
                        softwareTools: [
                          ...draft.softwareTools,
                          {
                            id: `sw-${Date.now()}`,
                            domain: 'Creative Tool',
                            name: 'Software Name',
                            note: '',
                            isPlaceholder: false,
                          },
                        ],
                      })
                    }
                    className="text-xs font-semibold underline cursor-pointer"
                  >
                    + Add Software
                  </button>
                </div>

                {draft.softwareTools.map((sw, idx) => (
                  <div key={sw.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      aria-label="Software category"
                      value={sw.domain}
                      onChange={(e) => {
                        const next = [...draft.softwareTools];
                        next[idx] = { ...sw, domain: e.target.value };
                        onUpdateDraft({ ...draft, softwareTools: next });
                      }}
                      className="sm:col-span-3 px-2.5 py-1.5 rounded border border-[#202020]/15 text-xs"
                    />
                    <input
                      type="text"
                      aria-label="Software name"
                      value={sw.name}
                      onChange={(e) => {
                        const next = [...draft.softwareTools];
                        next[idx] = { ...sw, name: e.target.value, isPlaceholder: false };
                        onUpdateDraft({ ...draft, softwareTools: next });
                      }}
                      className="sm:col-span-4 px-2.5 py-1.5 rounded border border-[#202020]/15 text-xs font-semibold"
                    />
                    <input
                      type="text"
                      aria-label="Software note"
                      value={sw.note}
                      placeholder="Optional note..."
                      onChange={(e) => {
                        const next = [...draft.softwareTools];
                        next[idx] = { ...sw, note: e.target.value };
                        onUpdateDraft({ ...draft, softwareTools: next });
                      }}
                      className="sm:col-span-4 px-2.5 py-1.5 rounded border border-[#202020]/15 text-xs"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${sw.name}`}
                      onClick={() =>
                        onUpdateDraft({
                          ...draft,
                          softwareTools: draft.softwareTools.filter((x) => x.id !== sw.id),
                        })
                      }
                      className="sm:col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer justify-self-end"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: PROCESS & CONTACT */}
          {activeTab === 'process' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl border border-[#202020]/12 bg-white space-y-3">
                <p className="font-display text-sm font-bold">Creative Process (4 Steps)</p>
                {draft.processSteps.map((step, idx) => (
                  <div key={step.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      aria-label={`Step ${idx + 1} title`}
                      value={step.title}
                      onChange={(e) => {
                        const next = [...draft.processSteps];
                        next[idx] = { ...step, title: e.target.value };
                        onUpdateDraft({ ...draft, processSteps: next });
                      }}
                      className="w-full min-w-0 min-h-[42px] sm:col-span-4 px-3 py-2 rounded-lg border border-[#202020]/15 text-base sm:text-xs font-bold"
                    />
                    <input
                      type="text"
                      aria-label={`Step ${idx + 1} description`}
                      value={step.description}
                      onChange={(e) => {
                        const next = [...draft.processSteps];
                        next[idx] = { ...step, description: e.target.value };
                        onUpdateDraft({ ...draft, processSteps: next });
                      }}
                      className="w-full min-w-0 min-h-[42px] sm:col-span-8 px-3 py-2 rounded-lg border border-[#202020]/15 text-base sm:text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl border border-[#202020]/12 bg-white space-y-3">
                <p className="font-display text-sm font-bold">Contact Information & Links</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="email"
                    aria-label="Email Address"
                    value={draft.contact.email}
                    placeholder="Email Address"
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        contact: { ...draft.contact, email: e.target.value },
                      })
                    }
                    className="w-full min-w-0 min-h-[42px] px-3 py-2 rounded-lg border border-[#202020]/15 text-base sm:text-xs"
                  />
                  <input
                    type="text"
                    aria-label="WhatsApp Number"
                    value={draft.contact.whatsapp}
                    placeholder="WhatsApp Number (e.g. +62...)"
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        contact: { ...draft.contact, whatsapp: e.target.value },
                      })
                    }
                    className="w-full min-w-0 min-h-[42px] px-3 py-2 rounded-lg border border-[#202020]/15 text-base sm:text-xs"
                  />
                  <input
                    type="url"
                    aria-label="LinkedIn URL"
                    value={draft.contact.linkedin}
                    placeholder="LinkedIn Profile URL"
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        contact: { ...draft.contact, linkedin: e.target.value },
                      })
                    }
                    className="w-full min-w-0 min-h-[42px] px-3 py-2 rounded-lg border border-[#202020]/15 text-base sm:text-xs"
                  />
                  <input
                    type="url"
                    aria-label="Instagram URL"
                    value={draft.contact.instagram}
                    placeholder="Instagram Profile URL"
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        contact: { ...draft.contact, instagram: e.target.value },
                      })
                    }
                    className="w-full min-w-0 min-h-[42px] px-3 py-2 rounded-lg border border-[#202020]/15 text-base sm:text-xs"
                  />
                  <input
                    type="url"
                    aria-label="Behance URL"
                    value={draft.contact.behance}
                    placeholder="Behance Profile URL"
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        contact: { ...draft.contact, behance: e.target.value },
                      })
                    }
                    className="w-full min-w-0 min-h-[42px] px-3 py-2 rounded-lg border border-[#202020]/15 text-base sm:text-xs"
                  />
                  <input
                    type="url"
                    aria-label="Other Portfolio URL"
                    value={draft.contact.otherLink}
                    placeholder="Other Portfolio Link"
                    onChange={(e) =>
                      onUpdateDraft({
                        ...draft,
                        contact: { ...draft.contact, otherLink: e.target.value },
                      })
                    }
                    className="w-full min-w-0 min-h-[42px] px-3 py-2 rounded-lg border border-[#202020]/15 text-base sm:text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB: APPEARANCE */}
          {activeTab === 'appearance' && (
            <ThemeEditor
              appearance={draft.appearance}
              onChange={(nextAppearance) =>
                onUpdateDraft({ ...draft, appearance: nextAppearance })
              }
            />
          )}

          {/* TAB: BACKUP & STORAGE */}
          {activeTab === 'backup' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl border border-[#202020]/15 bg-[#FFF2BF]/60 space-y-2">
                <p className="font-display text-sm font-bold text-[#202020]">
                  Cloud Publishing &amp; Offline Backups
                </p>
                <p className="text-xs text-[#202020]/85 leading-relaxed break-words">
                  Clicking <strong>Save &amp; Publish</strong> saves your portfolio directly to{' '}
                  <strong>Cloud Firestore</strong> so every public visitor sees your latest updates
                  automatically. You can also export JSON, full media ZIP archives, or static{' '}
                  <code className="font-mono break-all">public/portfolio-data/</code> GitHub Pages
                  bundles below.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-[#202020]/20 bg-white space-y-3">
                <div className="space-y-1">
                  <p className="font-display text-sm font-bold text-[#202020]">
                    Publish Assets to GitHub Pages (Static Site Bundle)
                  </p>
                  <p className="text-xs text-[#777777] leading-relaxed break-words">
                    Packages your profile photo, design slots, videos, and text into{' '}
                    <code className="font-mono break-all">public/portfolio-data/</code> so every visitor sees
                    all assets live on GitHub Pages.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportGitHubBundle}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] py-2 rounded-lg border border-[#202020]/15 text-xs font-semibold text-[#202020] cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: draft.appearance.primaryYellow }}
                >
                  <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Export GitHub Pages Assets ZIP</span>
                </button>
              </div>

              <div className="p-4 rounded-xl border border-[#202020]/12 bg-white space-y-3">
                <p className="font-display text-sm font-bold text-[#202020]">
                  JSON Backup (Content & Settings)
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] py-2 rounded-lg border border-[#202020]/15 bg-[#FAFAF7] hover:bg-[#FFF2BF] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>

                  <label className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] py-2 rounded-lg border border-[#202020]/15 bg-[#FAFAF7] hover:bg-[#FFF2BF] text-xs font-semibold cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import JSON</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportJson}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#202020]/12 bg-white space-y-3">
                <p className="font-display text-sm font-bold text-[#202020]">
                  Full Media Backup (ZIP Archive: JSON + Uploaded Photos & Videos)
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportZip}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] py-2 rounded-lg border border-[#202020]/15 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    style={{ backgroundColor: draft.appearance.primaryYellow }}
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Export Full ZIP Backup</span>
                  </button>

                  <label className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] py-2 rounded-lg border border-[#202020]/15 bg-[#FAFAF7] hover:bg-[#FFF2BF] text-xs font-semibold cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import ZIP Backup</span>
                    <input
                      type="file"
                      accept=".zip,application/zip"
                      onChange={handleImportZip}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-rose-200 bg-white space-y-3">
                <p className="font-display text-sm font-bold text-[#202020]">
                  Restore Default Portfolio
                </p>
                {!confirmRestore ? (
                  <button
                    type="button"
                    onClick={() => setConfirmRestore(true)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] py-2 rounded-lg border border-rose-300 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore Default Content</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await onRestoreDefaults();
                        setConfirmRestore(false);
                        showNotice('Portfolio restored to original defaults.');
                      }}
                      className="flex-1 sm:flex-none px-3.5 min-h-[44px] py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm Restore Defaults
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRestore(false)}
                      className="flex-1 sm:flex-none px-3.5 min-h-[44px] py-2 rounded-lg border border-[#202020]/15 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Save / Cancel Action Bar */}
        <div className="px-4 py-3 sm:px-6 sm:py-4 bg-white border-t border-[#202020]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <span className="text-xs text-[#777777]">
            {hasUnsavedChanges ? 'You have unsaved changes in preview.' : 'All changes saved.'}
          </span>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onCancelChanges}
              className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-lg border border-[#202020]/20 text-xs sm:text-sm font-medium text-[#202020] hover:bg-[#FAFAF7] cursor-pointer text-center"
            >
              {hasUnsavedChanges ? 'Cancel Changes' : 'Close'}
            </button>

            <button
              type="button"
              disabled={savingCloud}
              onClick={async () => {
                try {
                  await onSaveChanges();
                  showNotice('Changes saved & published live!');
                } catch (err) {
                  showNotice(
                    err instanceof Error ? err.message : 'Failed to publish changes to Cloud Firestore.'
                  );
                }
              }}
              className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold text-[#202020] border border-[#202020]/15 shadow-xs cursor-pointer hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: draft.appearance.primaryYellow }}
            >
              <Save className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{savingCloud ? 'Publishing...' : 'Save & Publish'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
