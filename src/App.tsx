import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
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
import { clearAllMediaAssets } from './utils/mediaStorage';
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
  const [savedPortfolio, setSavedPortfolio] = useState<YellowCreativePortfolio>(() => {
    if (typeof window === 'undefined') return DEFAULT_PORTFOLIO;
    try {
      const raw = window.localStorage.getItem(PORTFOLIO_STORAGE_KEY);
      return mergePortfolioStorage(raw, DEFAULT_PORTFOLIO);
    } catch {
      return DEFAULT_PORTFOLIO;
    }
  });

  // Live editable draft (updates preview immediately; persisted explicitly on Save Changes)
  const [draftPortfolio, setDraftPortfolio] = useState<YellowCreativePortfolio>(savedPortfolio);

  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorSectionTab>('personal');
  const [editorProjectId, setEditorProjectId] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState('');

  const activeData = editorOpen ? draftPortfolio : savedPortfolio;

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

  // Hydrate from published static GitHub Pages bundle (`public/portfolio-data/portfolio.json`) if present
  useEffect(() => {
    let cancelled = false;
    fetch('./portfolio-data/portfolio.json', { cache: 'no-cache' })
      .then((res) => (res.ok ? (res.json() as Promise<StaticPublishedBundle>) : null))
      .then((bundle) => {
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
      })
      .catch(() => {
        // Silent fallback to localStorage / defaults
      });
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
  }, []);

  const radiusPx = useMemo(() => {
    if (activeData.appearance.radius === 'sharp') return 6;
    if (activeData.appearance.radius === 'soft') return 24;
    return 16;
  }, [activeData.appearance.radius]);

  const showToastMessage = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(''), 3000);
  };

  const scrollToSection = (section: SectionId) => {
    setActiveSection(section);
    const el = document.getElementById(section);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openEditor = (tab: EditorSectionTab = 'personal', projectId: string | null = null) => {
    setDraftPortfolio(savedPortfolio);
    setEditorTab(tab);
    setEditorProjectId(projectId);
    setEditorOpen(true);
  };

  const commitPortfolioImmediately = (next: YellowCreativePortfolio, toastMsg?: string) => {
    if (editorOpen) {
      setDraftPortfolio(next);
      return;
    }
    setSavedPortfolio(next);
    setDraftPortfolio(next);
    try {
      window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota error
    }
    if (toastMsg) {
      showToastMessage(toastMsg);
    }
  };

  const handleSaveChanges = () => {
    setSavedPortfolio(draftPortfolio);
    try {
      window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(draftPortfolio));
    } catch {
      // Ignore quota error
    }
    showToastMessage('Portfolio changes saved locally.');
  };

  const handleCancelChanges = () => {
    setDraftPortfolio(savedPortfolio);
    setEditorOpen(false);
  };

  const handleRestoreDefaults = async () => {
    try {
      window.localStorage.removeItem(PORTFOLIO_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    await clearAllMediaAssets();
    setDraftPortfolio(DEFAULT_PORTFOLIO);
    setSavedPortfolio(DEFAULT_PORTFOLIO);
    showToastMessage('Portfolio restored to original defaults.');
  };

  const handleQuickAddGraphicProject = () => {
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
    commitPortfolioImmediately(next, 'New graphic design project added.');
    setSelectedProjectId(id);
  };

  const handleUpdateSingleProject = (updated: PortfolioProject) => {
    const next = {
      ...activeData,
      projects: activeData.projects.map((p) => (p.id === updated.id ? updated : p)),
    };
    commitPortfolioImmediately(next, 'Project image slots updated.');
  };

  const handleQuickUploadNewVideos = (
    uploadedRefs: { name: string; ref: string }[],
    videoFormat: VideoFormat
  ) => {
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
        overview: 'Uploaded local video file stored securely in your browser.',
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
      } added to Video Studio.`
    );
  };

  const handleReplaceProjectVideo = (projectId: string, nextVideoUrl: string) => {
    const next = {
      ...activeData,
      projects: activeData.projects.map((p) =>
        p.id === projectId ? { ...p, videoUrl: nextVideoUrl, isPlaceholder: false } : p
      ),
    };
    commitPortfolioImmediately(next, 'Video file saved to Video Editing Studio.');
  };

  const handleAddEmptyVideoSlot = (videoFormat: VideoFormat) => {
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
    const next = {
      ...activeData,
      projects: activeData.projects.filter((p) => p.id !== projectId),
    };
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null);
    }
    commitPortfolioImmediately(next, 'Project slot removed.');
  };

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: activeData.appearance.backgroundColor,
        color: activeData.appearance.textColor,
      }}
    >
      <Navbar
        initials={activeData.personal.initials}
        profilePhoto={activeData.profilePhoto}
        activeSection={activeSection}
        onNavigateSection={scrollToSection}
        onOpenEditor={() => openEditor('personal')}
        onOpenPhotoEditor={() => openEditor('photo')}
        primaryYellow={activeData.appearance.primaryYellow}
        textColor={activeData.appearance.textColor}
        backgroundColor={activeData.appearance.backgroundColor}
        hasUnsavedChanges={editorOpen && hasUnsavedChanges}
      />

      {saveToast && !editorOpen && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-xl bg-[#202020] text-white text-xs font-medium shadow-lg flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#FFD43B]" aria-hidden="true" />
          <span>{saveToast}</span>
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
          onEditAbout={() => openEditor('personal')}
        />

        <PortfolioGallery
          projects={activeData.projects}
          appearance={activeData.appearance}
          radiusPx={radiusPx}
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
          onEditContact={() => openEditor('process')}
        />
      </main>

      <footer className="border-t border-[#202020]/10 py-8 px-4 sm:px-6 lg:px-8 bg-white/60">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#777777]">
          <p>
            © {new Date().getFullYear()} {activeData.personal.fullName} · Yellow Creative Portfolio
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => scrollToSection('home')}
              className="hover:text-[#202020] cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('portfolio')}
              className="hover:text-[#202020] cursor-pointer"
            >
              Design Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('video-portfolio')}
              className="hover:text-[#202020] cursor-pointer"
            >
              Video Studio
            </button>
            <button
              type="button"
              onClick={() => openEditor('backup')}
              className="hover:text-[#202020] underline underline-offset-4 cursor-pointer"
            >
              Backup & Edit
            </button>
          </div>
        </div>
      </footer>

      <ProjectDetailModal
        project={selectedProject}
        primaryYellow={activeData.appearance.primaryYellow}
        radiusPx={radiusPx}
        onClose={() => setSelectedProjectId(null)}
        onEditProject={(proj) => openEditor('projects', proj.id)}
        onUpdateProject={handleUpdateSingleProject}
      />

      <EditDashboard
        isOpen={editorOpen}
        initialTab={editorTab}
        initialProjectId={editorProjectId}
        draft={draftPortfolio}
        hasUnsavedChanges={hasUnsavedChanges}
        onUpdateDraft={setDraftPortfolio}
        onSaveChanges={handleSaveChanges}
        onCancelChanges={handleCancelChanges}
        onRestoreDefaults={handleRestoreDefaults}
        onClose={() => setEditorOpen(false)}
      />
    </div>
  );
}
