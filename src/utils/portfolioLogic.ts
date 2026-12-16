import type {
  AppearanceConfig,
  PortfolioProject,
  ProjectCategory,
  VideoFormat,
  YellowCreativePortfolio,
} from '../types/portfolio';

export const PORTFOLIO_STORAGE_KEY = 'yellow_creative_nz_portfolio_v2';

export type ParsedVideoSource =
  | { kind: 'empty' }
  | { kind: 'youtube'; embedUrl: string; id: string }
  | { kind: 'vimeo'; embedUrl: string; id: string }
  | { kind: 'direct'; src: string };

export function filterProjects(
  projects: PortfolioProject[],
  category: 'All Projects' | ProjectCategory,
  query = ''
): PortfolioProject[] {
  const q = query.trim().toLowerCase();
  return projects.filter((p) => {
    const matchesCat = category === 'All Projects' || p.category === category;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.shortDescription.toLowerCase().includes(q) ||
      p.toolsUsed.toLowerCase().includes(q) ||
      p.contextLabel.toLowerCase().includes(q)
    );
  });
}

export type VisualCategory = Exclude<ProjectCategory, 'Video Editing'>;

export function splitProjectsByMedium(projects: PortfolioProject[]): {
  visualProjects: PortfolioProject[];
  videoProjects: PortfolioProject[];
} {
  return {
    visualProjects: projects.filter((p) => p.category !== 'Video Editing'),
    videoProjects: projects.filter((p) => p.category === 'Video Editing'),
  };
}

export function getVideoFormat(project: PortfolioProject): VideoFormat {
  if (project.videoFormat === 'short-vertical' || project.videoFormat === 'long-horizontal') {
    return project.videoFormat;
  }
  const text = `${project.title} ${project.contextLabel} ${project.shortDescription}`.toLowerCase();
  if (
    text.includes('long') ||
    text.includes('horizontal') ||
    text.includes('widescreen') ||
    text.includes('youtube') ||
    text.includes('16:9')
  ) {
    return 'long-horizontal';
  }
  return 'short-vertical';
}

export function splitVideoProjectsByFormat(videoProjects: PortfolioProject[]): {
  shortFormVideos: PortfolioProject[];
  longFormVideos: PortfolioProject[];
} {
  const onlyVideos = videoProjects.filter((p) => p.category === 'Video Editing');
  return {
    shortFormVideos: onlyVideos.filter((p) => getVideoFormat(p) === 'short-vertical'),
    longFormVideos: onlyVideos.filter((p) => getVideoFormat(p) === 'long-horizontal'),
  };
}

export function filterVisualProjects(
  projects: PortfolioProject[],
  category: 'All Visuals' | VisualCategory,
  query = ''
): PortfolioProject[] {
  const { visualProjects } = splitProjectsByMedium(projects);
  const q = query.trim().toLowerCase();
  return visualProjects.filter((p) => {
    const matchesCat = category === 'All Visuals' || p.category === category;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.shortDescription.toLowerCase().includes(q) ||
      p.toolsUsed.toLowerCase().includes(q) ||
      p.contextLabel.toLowerCase().includes(q)
    );
  });
}

export function addImageSlot(
  project: PortfolioProject,
  initialRef = ''
): PortfolioProject {
  return {
    ...project,
    additionalMediaRefs: [...project.additionalMediaRefs, initialRef],
  };
}

export function removeImageSlot(
  project: PortfolioProject,
  index: number
): PortfolioProject {
  if (index < 0 || index >= project.additionalMediaRefs.length) return project;
  const next = [...project.additionalMediaRefs];
  next.splice(index, 1);
  return {
    ...project,
    additionalMediaRefs: next,
  };
}

export function updateImageSlot(
  project: PortfolioProject,
  index: number,
  nextRef: string
): PortfolioProject {
  if (index < 0 || index >= project.additionalMediaRefs.length) return project;
  const next = [...project.additionalMediaRefs];
  next[index] = nextRef;
  return {
    ...project,
    additionalMediaRefs: next,
  };
}

export function duplicateProject(
  projects: PortfolioProject[],
  projectId: string
): PortfolioProject[] {
  const idx = projects.findIndex((p) => p.id === projectId);
  if (idx < 0) return projects;
  const source = projects[idx];
  const copy: PortfolioProject = {
    ...source,
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `${source.title} (Copy)`,
    additionalMediaRefs: [...source.additionalMediaRefs],
    colorPalette: [...source.colorPalette],
  };
  const next = [...projects];
  next.splice(idx + 1, 0, copy);
  return next;
}

export function reorderItem<T>(list: T[], index: number, direction: 'up' | 'down'): T[] {
  if (index < 0 || index >= list.length) return list;
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  return copy;
}

export function parseVideoEmbed(rawUrl: string): ParsedVideoSource {
  const url = (rawUrl || '').trim();
  if (!url) return { kind: 'empty' };

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch && ytMatch[1]) {
    return {
      kind: 'youtube',
      id: ytMatch[1],
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
    };
  }

  const vimeoMatch = url.match(/(?:player\.)?vimeo\.com\/(?:video\/)?(\d{5,})/);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      kind: 'vimeo',
      id: vimeoMatch[1],
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?title=0&byline=0&portrait=0`,
    };
  }

  return { kind: 'direct', src: url };
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  const clean = (hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const transform = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * transform(r) + 0.7152 * transform(g) + 0.0722 * transform(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const rgbA = parseHexToRgb(hexA);
  const rgbB = parseHexToRgb(hexB);
  if (!rgbA || !rgbB) return 1;
  const lumA = relativeLuminance(rgbA);
  const lumB = relativeLuminance(rgbB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function ensureAccessibleAppearance(
  candidate: AppearanceConfig,
  fallback: AppearanceConfig
): { appearance: AppearanceConfig; adjusted: boolean; reason?: string } {
  const ratio = getContrastRatio(candidate.backgroundColor, candidate.textColor);
  if (ratio < 4.5) {
    // Auto-pick crisp charcoal or white depending on background luminance
    const bgRgb = parseHexToRgb(candidate.backgroundColor);
    const bgLum = bgRgb ? relativeLuminance(bgRgb) : 1;
    const safeText = bgLum > 0.35 ? '#202020' : '#FAFAF7';
    if (getContrastRatio(candidate.backgroundColor, safeText) >= 4.5) {
      return {
        appearance: { ...candidate, textColor: safeText },
        adjusted: true,
        reason: 'Text color was adjusted automatically to keep WCAG AA contrast (4.5:1+).',
      };
    }
    return {
      appearance: fallback,
      adjusted: true,
      reason: 'Reverted to readable background and text colors to maintain accessibility.',
    };
  }
  return { appearance: candidate, adjusted: false };
}

export function collectMediaRefs(portfolio: YellowCreativePortfolio): string[] {
  const refs = new Set<string>();
  const addIfIdb = (val: string) => {
    if (val && val.startsWith('idb://')) {
      refs.add(val.replace('idb://', ''));
    }
  };
  addIfIdb(portfolio.profilePhoto.mediaRef);
  for (const p of portfolio.projects) {
    addIfIdb(p.coverMediaRef);
    addIfIdb(p.videoUrl);
    addIfIdb(p.beforeMediaRef);
    addIfIdb(p.afterMediaRef);
    for (const extra of p.additionalMediaRefs) {
      addIfIdb(extra);
    }
  }
  return Array.from(refs);
}

export function mergePortfolioStorage(
  rawSaved: string | null,
  defaults: YellowCreativePortfolio
): YellowCreativePortfolio {
  if (!rawSaved) return defaults;
  try {
    const parsed = JSON.parse(rawSaved) as Partial<YellowCreativePortfolio>;
    if (!parsed || typeof parsed !== 'object') return defaults;
    return {
      version: defaults.version,
      personal: { ...defaults.personal, ...(parsed.personal || {}) },
      hero: { ...defaults.hero, ...(parsed.hero || {}) },
      profilePhoto: { ...defaults.profilePhoto, ...(parsed.profilePhoto || {}) },
      projects: Array.isArray(parsed.projects) ? parsed.projects : defaults.projects,
      skillGroups: Array.isArray(parsed.skillGroups)
        ? parsed.skillGroups
        : defaults.skillGroups,
      softwareTools: Array.isArray(parsed.softwareTools)
        ? parsed.softwareTools
        : defaults.softwareTools,
      processSteps: Array.isArray(parsed.processSteps)
        ? parsed.processSteps
        : defaults.processSteps,
      contact: { ...defaults.contact, ...(parsed.contact || {}) },
      appearance: { ...defaults.appearance, ...(parsed.appearance || {}) },
    };
  } catch {
    return defaults;
  }
}

export function validatePortfolioImport(
  rawJson: string,
  defaults: YellowCreativePortfolio
): { ok: true; data: YellowCreativePortfolio } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<YellowCreativePortfolio>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.personal ||
      typeof parsed.personal.fullName !== 'string'
    ) {
      return {
        ok: false,
        error: 'Invalid backup JSON structure (missing personal.fullName).',
      };
    }
    return {
      ok: true,
      data: mergePortfolioStorage(rawJson, defaults),
    };
  } catch {
    return {
      ok: false,
      error: 'Could not parse JSON file. Please verify the file is valid JSON.',
    };
  }
}

export const PORTFOLIO_PUBLISHED_AT_KEY = 'yellow_creative_nz_published_at_v1';

export interface StaticPublishedBundle {
  published: boolean;
  publishedAt?: number;
  portfolio?: Partial<YellowCreativePortfolio>;
}

/**
 * Rewrites browser-local `idb://...` references to relative `./portfolio-data/media/<filename>`
 * paths so all uploaded images, designs, and videos load on GitHub Pages for every visitor.
 */
export function buildStaticPublishBundle(
  portfolio: YellowCreativePortfolio,
  mediaFilenameMap: Record<string, string>,
  publishedAt = Date.now()
): {
  published: true;
  publishedAt: number;
  portfolio: YellowCreativePortfolio;
} {
  const rewriteRef = (ref: string): string => {
    if (!ref || !ref.startsWith('idb://')) return ref;
    const id = ref.slice('idb://'.length);
    const filename = mediaFilenameMap[id];
    return filename ? `./portfolio-data/media/${filename}` : '';
  };

  return {
    published: true,
    publishedAt,
    portfolio: {
      ...portfolio,
      profilePhoto: {
        ...portfolio.profilePhoto,
        mediaRef: rewriteRef(portfolio.profilePhoto.mediaRef),
      },
      projects: portfolio.projects.map((project) => ({
        ...project,
        coverMediaRef: rewriteRef(project.coverMediaRef),
        additionalMediaRefs: project.additionalMediaRefs.map(rewriteRef),
        videoUrl: rewriteRef(project.videoUrl),
        beforeMediaRef: rewriteRef(project.beforeMediaRef),
        afterMediaRef: rewriteRef(project.afterMediaRef),
      })),
    },
  };
}

/**
 * Resolves whether a published static `./portfolio-data/portfolio.json` bundle
 * should hydrate the app (for fresh visitors or when a newer static publish is deployed).
 */
export function resolvePublishedPortfolio(
  localSavedRaw: string | null,
  lastSeenPublishedAt: number,
  bundle: StaticPublishedBundle | null,
  defaults: YellowCreativePortfolio
): { shouldApply: boolean; data: YellowCreativePortfolio; publishedAt: number } {
  if (!bundle || bundle.published !== true || !bundle.portfolio) {
    return {
      shouldApply: false,
      data: mergePortfolioStorage(localSavedRaw, defaults),
      publishedAt: lastSeenPublishedAt,
    };
  }

  const incomingTs = typeof bundle.publishedAt === 'number' ? bundle.publishedAt : 0;
  const hasLocalEdits = Boolean(localSavedRaw && localSavedRaw.trim().length > 0);

  if (!hasLocalEdits || incomingTs > lastSeenPublishedAt) {
    return {
      shouldApply: true,
      data: mergePortfolioStorage(JSON.stringify(bundle.portfolio), defaults),
      publishedAt: incomingTs || Date.now(),
    };
  }

  return {
    shouldApply: false,
    data: mergePortfolioStorage(localSavedRaw, defaults),
    publishedAt: lastSeenPublishedAt,
  };
}

