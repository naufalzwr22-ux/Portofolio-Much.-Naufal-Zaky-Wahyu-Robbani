import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Eye, LogOut, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { DEFAULT_PORTFOLIO } from './data/defaultPortfolio';
import type { PortfolioProject, VideoFormat, YellowCreativePortfolio } from './types/portfolio';
import {
  mergePortfolioStorage,
  PORTFOLIO_PUBLISHED_AT_KEY,
  PORTFOLIO_STORAGE_KEY,
  resolvePublishedPortfolio,
  splitProjectsByMedium,
  type StaticPublishedBundle,
} from './utils/portfolioLogic';
import { formatRouteUrl, parseAppRoute, resolveRouteAccess, type AppRoute } from './utils/portfolioSecurity';
import { clearAllMediaAssets } from './utils/mediaStorage';
import { useAuth } from './contexts/AuthContext';
import { fetchPublishedPortfolio, savePortfolioToFirestore } from './services/portfolioFirestore';
import { AdminLoginPage } from './components/AdminLoginPage';
import { Navbar, type SectionId } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { PortfolioGallery } from './components/PortfolioGallery';
import { VideoPortfolioSection } from './components/VideoPortfolioSection';
import { ProjectDetailModal } from './components/ProjectDetailModal';
import { SkillsSection } from './components/SkillsSection';
import { CreativeProcess } from './components/CreativeProcess';
import { ContactSection } from './components/ContactSection';
import { EditDashboard, type EditorSectionTab } from './components/EditDashboard';

export default function App() {
  const { authReady, user, isOwner, checkingOwner, signOutAdmin } = useAuth();

  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window === 'undefined'
      ? 'public'
      : parseAppRoute(window.location.pathname, window.location.hash)
  );

  const [savedPortfolio, setSavedPortfolio] = useState<YellowCreativePortfolio>(() => {
    if (typeof window === 'undefined') return DEFAULT_PORTFOLIO;
    try {
      const raw = window.localStorage.getItem(PORTFOLIO_STORAGE_KEY);
      return mergePortfolioStorage(raw, DEFAULT_PORTFOLIO);
    } catch {
      return DEFAULT_PORTFOLIO;
    }
  });

  // Live editable draft (updates preview immediately; persisted explicitly on Save & Publish)
  const [draftPortfolio, setDraftPortfolio] = useState<YellowCreativePortfolio>(savedPortfolio);
  const [remoteProjectIds, setRemoteProjectIds] = useState<string[]>([]);
  const [savingCloud, setSavingCloud] = useState(false);

  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorSectionTab>('personal');
  const [editorProjectId, setEditorProjectId] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState('');

  const navigateTo = useCallback((path: string, options?: { replace?: boolean }) => {
    if (typeof window === 'undefined') return;
    const targetUrl = formatRouteUrl(window.location.pathname, path);

    if (options?.replace) {
      window.history.replaceState(null, '', targetUrl);
    } else {
      window.history.pushState(null, '', targetUrl);
    }
    setRoute(parseAppRoute(window.location.pathname, window.location.hash));
    window.scrollTo({ top: 0 });
  }, []);

  // Normalize legacy or direct history routes (/admin, /admin/dashboard) to hash routes on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const path = window.location.pathname;
    if (path.includes('/admin')) {
      const target = path.includes('/admin/dashboard') ? '#/admin/dashboard' : '#/admin';
      const cleanUrl = formatRouteUrl(path, target);
      window.history.replaceState(null, '', cleanUrl);
      setRoute(parseAppRoute(window.location.pathname, window.location.hash));
    }
  }, []);

  // Listen to browser navigation (back/forward/hash)
  useEffect(() => {
    const syncRoute = () => {
      setRoute(parseAppRoute(window.location.pathname, window.location.hash));
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const effectiveAuthReady = authReady && (!user || !checkingOwner);

  const routeAccess = useMemo(
    () =>
      resolveRouteAccess({
        route,
        authReady: effectiveAuthReady,
        isAuthenticated: Boolean(user),
        isOwner: Boolean(user && isOwner),
      }),
    [route, effectiveAuthReady, user, isOwner]
  );

  // Enforce route redirects for /admin and /admin/dashboard
  useEffect(() => {
    if (routeAccess.redirectTo) {
      navigateTo(routeAccess.redirectTo, { replace: true });
    }
  }, [routeAccess.redirectTo, navigateTo]);

  // Strict owner gate: NEVER trust client flags, only verified Firestore owner on /admin/dashboard
  const canEdit =
    routeAccess.effectiveRoute === 'admin-dashboard' &&
    effectiveAuthReady &&
    Boolean(user) &&
    isOwner;
  const ownerUid = canEdit && user ? user.uid : undefined;

  // Ensure editor drawer never stays open if user logs out or leaves /admin/dashboard
  useEffect(() => {
    if (!canEdit && editorOpen) {
      setEditorOpen(false);
    }
  }, [canEdit, editorOpen]);

  const activeData = canEdit && editorOpen ? draftPortfolio : savedPortfolio;

  const selectedProject = useMemo(
    () => activeData.projects.find((p) => p.id === selectedProjectId) ?? null,
    [activeData.projects, selectedProjectId]
  );

  const { visualProjects, videoProjects } = useMemo(
    () => splitProjectsByMedium(activeData.projects),
    [activeData.projects]
  );

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draftPortfolio) !== JSON.stringify(savedPortfolio),
    [draftPortfolio, savedPortfolio]
  );

  // Hydrate portfolio from Cloud Firestore first (with static bundle fallback if Firestore is empty)
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      const remote = await fetchPublishedPortfolio(DEFAULT_PORTFOLIO);
      if (cancelled) return;

      if (remote.hasRemoteData) {
        setSavedPortfolio(remote.data);
        setDraftPortfolio(remote.data);
        setRemoteProjectIds(remote.projectIds);
        try {
          window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(remote.data));
        } catch {
          // Ignore storage restrictions
        }
        return;
      }

      // Fallback to static bundle if Firestore has not been published yet
      try {
        const res = await fetch('./portfolio-data/portfolio.json', { cache: 'no-cache' });
        if (!res.ok) return;
        const bundle = (await res.json()) as StaticPublishedBundle;
        if (cancelled || !bundle || bundle.published !== true) return;

        let localRaw: string | null = null;
        let lastSeenTs = 0;
        try {
          localRaw = window.localStorage.getItem(PORTFOLIO_STORAGE_KEY);
          lastSeenTs = Number(window.localStorage.getItem(PORTFOLIO_PUBLISHED_AT_KEY) || '0') || 0;
        } catch {
          // Ignore storage restrictions
        }
        const resolved = resolvePublishedPortfolio(localRaw, lastSeenTs, bundle, DEFAULT_PORTFOLIO);
        if (!resolved.shouldApply) return;
        setSavedPortfolio(resolved.data);
        setDraftPortfolio(resolved.data);
        try {
          window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(resolved.data));
          window.localStorage.setItem(PORTFOLIO_PUBLISHED_AT_KEY, String(resolved.publishedAt));
        } catch {
          // Ignore storage restrictions
        }
      } catch {
        // Silent fallback to defaults
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync appearance CSS tokens
  useEffect(() => {
    const root = document.documentElement;
    const { appearance } = activeData;
    root.style.setProperty('--yc-yellow', appearance.primaryYellow);
    root.style.setProperty('--yc-yellow-secondary', appearance.secondaryYellow);
    root.style.setProperty('--yc-cream', appearance.backgroundColor);
    root.style.setProperty('--yc-charcoal', appearance.textColor);

    if (appearance.typography === 'modern-manrope') {
      root.style.setProperty('--font-display', "'Manrope', sans-serif");
      root.style.setProperty('--font-body', "'DM Sans', sans-serif");
    } else if (appearance.typography === 'studio-jakarta') {
      root.style.setProperty('--font-display', "'Plus Jakarta Sans', sans-serif");
      root.style.setProperty('--font-body', "'Plus Jakarta Sans', sans-serif");
    } else {
      root.style.setProperty('--font-display', "'Bricolage Grotesque', sans-serif");
      root.style.setProperty('--font-body', "'DM Sans', sans-serif");
    }
  }, [activeData.appearance]);

  // Scroll spy for sticky navigation active indicator
  useEffect(() => {
    if (routeAccess.effectiveRoute === 'admin-login') return;
    const sectionIds: SectionId[] = [
      'home',
      'about',
      'portfolio',
      'video-portfolio',
      'skills',
      'process',
      'contact',
    ];
    const handleScroll = () => {
      const y = window.scrollY + 140;
      let current: SectionId = 'home';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) {
          current = id;
        }
      }
      setActiveSection(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [routeAccess.effectiveRoute]);

  const radiusPx = useMemo(() => {
    if (activeData.appearance.radius === 'sharp') return 6;
    if (activeData.appearance.radius === 'soft') return 24;
    return 16;
  }, [activeData.appearance.radius]);

  const showToastMessage = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(''), 3500);
  };

  const scrollToSection = (section: SectionId) => {
    setActiveSection(section);
    const el = document.getElementById(section);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openEditor = (tab: EditorSectionTab = 'personal', projectId: string | null = null) => {
    if (!canEdit) return;
    setDraftPortfolio(savedPortfolio);
    setEditorTab(tab);
    setEditorProjectId(projectId);
    setEditorOpen(true);
  };

  const persistToCloud = async (next: YellowCreativePortfolio, toastMsg?: string) => {
    if (!canEdit || !ownerUid) return;
    setSavingCloud(true);
    try {
      const res = await savePortfolioToFirestore(next, remoteProjectIds, ownerUid);
      setSavedPortfolio(res.savedPortfolio);
      setDraftPortfolio(res.savedPortfolio);
      setRemoteProjectIds(res.projectIds);
      try {
        window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(res.savedPortfolio));
      } catch {
        // Ignore quota error
      }
      if (toastMsg) {
        showToastMessage(toastMsg);
      }
    } catch (err) {
      showToastMessage(
        err instanceof Error ? err.message : 'Could not publish changes to Cloud Firestore.'
      );
      throw err;
    } finally {
      setSavingCloud(false);
    }
  };

  const commitPortfolioImmediately = (next: YellowCreativePortfolio, toastMsg?: string) => {
    if (!canEdit || !ownerUid) return;
    if (editorOpen) {
      setDraftPortfolio(next);
      return;
    }
    setSavedPortfolio(next);
    setDraftPortfolio(next);
    void persistToCloud(next, toastMsg).catch(() => {
      // Error toast already shown in persistToCloud
    });
  };

  const handleSaveChanges = async () => {
    if (!canEdit || !ownerUid) return;
    await persistToCloud(draftPortfolio, 'Portfolio published live to Cloud Firestore!');
  };

  const handleCancelChanges = () => {
    setDraftPortfolio(savedPortfolio);
    setEditorOpen(false);
  };

  const handleRestoreDefaults = async () => {
    if (!canEdit || !ownerUid) return;
    try {
      window.localStorage.removeItem(PORTFOLIO_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    await clearAllMediaAssets();
    await persistToCloud(DEFAULT_PORTFOLIO, 'Portfolio restored to defaults & published.');
  };

  const handleLogout = async () => {
    setEditorOpen(false);
    setSelectedProjectId(null);
    await signOutAdmin();
    navigateTo('/', { replace: true });
    showToastMessage('Signed out. Returned to public portfolio view.');
  };

  const handleQuickAddGraphicProject = () => {
    if (!canEdit) return;
    const id = `proj-${Date.now()}`;
    const newProj: PortfolioProject = {
      id,
      title: 'New Graphic Design Project',
      category: 'Graphic Design',
      contextLabel: 'Personal Project',
      shortDescription:
        'Customizable graphic design showcase with expandable and removable image slots.',
      toolsUsed: 'Add your design tools',
      overview: 'YOUR PROJECT HERE — Add or remove image slots freely using Manage Image Slots.',
      creativeObjective: 'Explore hierarchy, layout balance, and typography.',
      role: 'Graphic Designer',
      creativeProcess: 'Outline sketches, layout structure, and refinements.',
      coverMediaRef: '',
      additionalMediaRefs: [''],
      videoUrl: '',
      beforeMediaRef: '',
      afterMediaRef: '',
      processNotes: '',
      typographyDetails: 'Specify typography pairings.',
      colorPalette: [activeData.appearance.primaryYellow, '#202020', '#FFF9E8'],
      featured: false,
      isPlaceholder: true,
    };
    const next = {
      ...activeData,
      projects: [newProj, ...activeData.projects],
    };
    commitPortfolioImmediately(next, 'New graphic design project added & published.');
    setSelectedProjectId(id);
  };

  const handleUpdateSingleProject = (updated: PortfolioProject) => {
    if (!canEdit) return;
    const next = {
      ...activeData,
      projects: activeData.projects.map((p) => (p.id === updated.id ? updated : p)),
    };
    commitPortfolioImmediately(next, 'Project image slots updated & published.');
  };

  const handleQuickUploadNewVideos = (
    uploadedRefs: { name: string; ref: string }[],
    videoFormat: VideoFormat
  ) => {
    if (!canEdit) return;
    const isVertical = videoFormat === 'short-vertical';
    const newVideoProjects: PortfolioProject[] = uploadedRefs.map((item, idx) => {
      const cleanName = item.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
      return {
        id: `proj-vid-${Date.now()}-${idx}`,
        title: cleanName || (isVertical ? 'Uploaded Vertical Reel' : 'Uploaded Long-Form Video'),
        category: 'Video Editing',
        videoFormat,
        contextLabel: isVertical ? 'Cinematic Video' : 'Long-Form Edit',
        shortDescription: isVertical
          ? 'Uploaded vertical 9:16 reel ready for playback. Click Edit to switch between Cinematic or Simple Documentation.'
          : 'Uploaded horizontal 16:9 video edit ready for playback. Click Edit to customize notes and tools.',
        toolsUsed: 'Add your video editing software',
        overview: 'Uploaded video asset published in Video Editing Studio.',
        creativeObjective: 'Showcase rhythm, cuts, pacing, and visual storytelling.',
        role: 'Video Editor',
        creativeProcess: 'Edited timeline sequence, audio pacing, and transitions.',
        coverMediaRef: '',
        additionalMediaRefs: [],
        videoUrl: item.ref,
        beforeMediaRef: '',
        afterMediaRef: '',
        processNotes: '',
        typographyDetails: 'Clean title cards.',
        colorPalette: [activeData.appearance.primaryYellow, '#202020', '#FAFAF7'],
        featured: false,
        isPlaceholder: false,
      };
    });

    const next = {
      ...activeData,
      projects: [...newVideoProjects, ...activeData.projects],
    };
    commitPortfolioImmediately(
      next,
      `${uploadedRefs.length} ${isVertical ? 'vertical' : 'horizontal'} video${
        uploadedRefs.length > 1 ? 's' : ''
      } published to Video Studio.`
    );
  };

  const handleReplaceProjectVideo = (projectId: string, nextVideoUrl: string) => {
    if (!canEdit) return;
    const next = {
      ...activeData,
      projects: activeData.projects.map((p) =>
        p.id === projectId ? { ...p, videoUrl: nextVideoUrl, isPlaceholder: false } : p
      ),
    };
    commitPortfolioImmediately(next, 'Video updated & published.');
  };

  const handleAddEmptyVideoSlot = (videoFormat: VideoFormat) => {
    if (!canEdit) return;
    const isVertical = videoFormat === 'short-vertical';
    const id = `proj-vid-${Date.now()}`;
    const newVideo: PortfolioProject = {
      id,
      title: isVertical
        ? 'New Short-Form Reel Slot'
        : 'New Long-Form Horizontal Video Slot',
      category: 'Video Editing',
      videoFormat,
      contextLabel: isVertical ? 'Simple Documentation' : 'Long-Form Edit',
      shortDescription: isVertical
        ? 'Vertical 9:16 reel slot for cinematic edits or simple documentation. Upload MP4, MOV, or WebM.'
        : 'Horizontal 16:9 video slot for long-form edits. Upload MP4, MOV, or WebM.',
      toolsUsed: 'Add your video editing software',
      overview: isVertical
        ? 'YOUR PROJECT HERE — Upload a vertical 9:16 reel (Cinematic Video or Simple Documentation).'
        : 'YOUR PROJECT HERE — Upload a horizontal 16:9 long-form video or paste a YouTube/Vimeo link.',
      creativeObjective: 'Demonstrate pacing, transitions, and visual storytelling.',
      role: 'Video Editor',
      creativeProcess: 'Outline assembly cut, audio sync, and color pass.',
      coverMediaRef: '',
      additionalMediaRefs: [],
      videoUrl: '',
      beforeMediaRef: '',
      afterMediaRef: '',
      processNotes: '',
      typographyDetails: 'Clean title cards.',
      colorPalette: [activeData.appearance.primaryYellow, '#202020', '#FAFAF7'],
      featured: false,
      isPlaceholder: true,
    };
    const next = {
      ...activeData,
      projects: [newVideo, ...activeData.projects],
    };
    commitPortfolioImmediately(
      next,
      isVertical ? 'New Short Form (Vertical) slot added.' : 'New Long Form (Horizontal) slot added.'
    );
  };

  const handleDeleteProject = (projectId: string) => {
    if (!canEdit) return;
    const next = {
      ...activeData,
      projects: activeData.projects.filter((p) => p.id !== projectId),
    };
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null);
    }
    commitPortfolioImmediately(next, 'Project slot removed & published.');
  };

  // Loading gate while verifying auth/owner status on protected routes
  if (routeAccess.status === 'loading') {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center p-6 gap-3"
        style={{
          backgroundColor: activeData.appearance.backgroundColor,
          color: activeData.appearance.textColor,
        }}
      >
        <div
          className="w-9 h-9 rounded-full border-2 border-[#202020] border-t-transparent animate-spin"
          aria-hidden="true"
        />
        <p className="font-mono text-xs uppercase tracking-wider text-[#777777]">
          Verifying owner access...
        </p>
      </div>
    );
  }

  // Dedicated Administrator Login & Authorization Gate (/admin)
  if (routeAccess.effectiveRoute === 'admin-login') {
    return (
      <AdminLoginPage
        initials={activeData.personal.initials}
        fullName={activeData.personal.fullName}
        appearance={activeData.appearance}
        unauthorizedNotice={route === 'admin-dashboard'}
        onNavigateHome={() => navigateTo('/')}
        onNavigateDashboard={() => navigateTo('#/admin/dashboard')}
      />
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: activeData.appearance.backgroundColor,
        color: activeData.appearance.textColor,
      }}
    >
      {/* Verified Owner Studio Control Bar (Visible ONLY on /admin/dashboard to verified owner) */}
      {canEdit && (
        <div className="bg-[#202020] text-white border-b border-white/15 px-3 sm:px-6 lg:px-8 py-2">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[10px] font-bold text-[#202020] shrink-0"
                style={{ backgroundColor: activeData.appearance.primaryYellow }}
              >
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                <span>OWNER STUDIO</span>
              </span>
              <span className="text-white/80 truncate">{user?.email}</span>
              {savingCloud && (
                <span className="font-mono text-[10px] text-[#FFD43B] shrink-0">
                  Syncing...
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEditor('personal')}
                className="inline-flex items-center gap-1.5 px-2.5 min-h-[34px] py-1 rounded-md text-xs font-semibold text-[#202020] cursor-pointer"
                style={{ backgroundColor: activeData.appearance.primaryYellow }}
              >
                <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                <span>Open Editor</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditorOpen(false);
                  navigateTo('/');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 min-h-[34px] py-1 rounded-md text-xs font-medium text-white border border-white/20 hover:bg-white/10 cursor-pointer"
              >
                <Eye className="w-3 h-3" aria-hidden="true" />
                <span>Public Preview</span>
              </button>

              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 px-2.5 min-h-[34px] py-1 rounded-md text-xs font-medium text-white border border-white/20 hover:bg-rose-600/80 cursor-pointer"
              >
                <LogOut className="w-3 h-3" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <Navbar
        initials={activeData.personal.initials}
        profilePhoto={activeData.profilePhoto}
        activeSection={activeSection}
        onNavigateSection={scrollToSection}
        canEdit={canEdit}
        onOpenEditor={() => openEditor('personal')}
        onOpenPhotoEditor={() => openEditor('photo')}
        onLogout={canEdit ? () => void handleLogout() : undefined}
        primaryYellow={activeData.appearance.primaryYellow}
        textColor={activeData.appearance.textColor}
        backgroundColor={activeData.appearance.backgroundColor}
        hasUnsavedChanges={canEdit && editorOpen && hasUnsavedChanges}
      />

      {saveToast && !editorOpen && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-xl bg-[#202020] text-white text-xs font-medium shadow-lg flex items-center gap-2 max-w-[calc(100vw-2.5rem)]"
        >
          <Check className="w-4 h-4 text-[#FFD43B] shrink-0" aria-hidden="true" />
          <span className="break-words">{saveToast}</span>
        </div>
      )}

      <main className="flex-1">
        <HeroSection
          personal={activeData.personal}
          hero={activeData.hero}
          appearance={activeData.appearance}
          radiusPx={radiusPx}
          visualCount={visualProjects.length}
          videoCount={videoProjects.length}
          onExploreWork={() => scrollToSection('portfolio')}
          onExploreVideos={() => scrollToSection('video-portfolio')}
          onContactMe={() => scrollToSection('contact')}
        />

        <AboutSection
          personal={activeData.personal}
          profilePhoto={activeData.profilePhoto}
          appearance={activeData.appearance}
          radiusPx={radiusPx}
          canEdit={canEdit}
          onEditAbout={() => openEditor('personal')}
        />

        <PortfolioGallery
          projects={activeData.projects}
          appearance={activeData.appearance}
          radiusPx={radiusPx}
          canEdit={canEdit}
          onSelectProject={(proj) => setSelectedProjectId(proj.id)}
          onAddGraphicProject={handleQuickAddGraphicProject}
          onOpenProjectsManager={() =>
            openEditor('projects', visualProjects[0]?.id ?? activeData.projects[0]?.id ?? null)
          }
        />

        <VideoPortfolioSection
          videoProjects={videoProjects}
          appearance={activeData.appearance}
          radiusPx={radiusPx}
          canEdit={canEdit}
          ownerUid={ownerUid}
          onSelectProject={(proj) => setSelectedProjectId(proj.id)}
          onQuickUploadNewVideos={handleQuickUploadNewVideos}
          onReplaceProjectVideo={handleReplaceProjectVideo}
          onAddEmptyVideoSlot={handleAddEmptyVideoSlot}
          onDeleteVideoProject={handleDeleteProject}
          onEditVideoProject={(id) => openEditor('projects', id)}
        />

        <SkillsSection
          skillGroups={activeData.skillGroups}
          softwareTools={activeData.softwareTools}
          appearance={activeData.appearance}
          radiusPx={radiusPx}
          canEdit={canEdit}
          onEditSkills={() => openEditor('skills')}
        />

        <CreativeProcess
          steps={activeData.processSteps}
          appearance={activeData.appearance}
          radiusPx={radiusPx}
        />

        <ContactSection
          contact={activeData.contact}
          appearance={activeData.appearance}
          radiusPx={radiusPx}
          canEdit={canEdit}
          onEditContact={() => openEditor('process')}
        />
      </main>

      <footer className="border-t border-[#202020]/10 py-8 px-4 sm:px-6 lg:px-8 bg-white/60">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#777777] text-center sm:text-left">
          <p className="break-words">
            © {new Date().getFullYear()} {activeData.personal.fullName} · Yellow Creative Portfolio
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <button
              type="button"
              onClick={() => scrollToSection('home')}
              className="min-h-[40px] px-1 hover:text-[#202020] cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('portfolio')}
              className="min-h-[40px] px-1 hover:text-[#202020] cursor-pointer"
            >
              Design Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('video-portfolio')}
              className="min-h-[40px] px-1 hover:text-[#202020] cursor-pointer"
            >
              Video Studio
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => openEditor('backup')}
                className="min-h-[40px] px-1 hover:text-[#202020] underline underline-offset-4 cursor-pointer"
              >
                Backup &amp; Edit
              </button>
            )}
          </div>
        </div>
      </footer>

      <ProjectDetailModal
        project={selectedProject}
        primaryYellow={activeData.appearance.primaryYellow}
        radiusPx={radiusPx}
        canEdit={canEdit}
        ownerUid={ownerUid}
        onClose={() => setSelectedProjectId(null)}
        onEditProject={(proj) => openEditor('projects', proj.id)}
        onUpdateProject={handleUpdateSingleProject}
      />

      {canEdit && (
        <EditDashboard
          isOpen={editorOpen}
          initialTab={editorTab}
          initialProjectId={editorProjectId}
          draft={draftPortfolio}
          hasUnsavedChanges={hasUnsavedChanges}
          ownerUid={ownerUid}
          ownerEmail={user?.email}
          savingCloud={savingCloud}
          onUpdateDraft={setDraftPortfolio}
          onSaveChanges={handleSaveChanges}
          onCancelChanges={handleCancelChanges}
          onRestoreDefaults={handleRestoreDefaults}
          onLogout={handleLogout}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </div>
  );
}
