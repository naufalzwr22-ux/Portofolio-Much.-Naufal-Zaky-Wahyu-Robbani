import type { PortfolioProject, YellowCreativePortfolio } from '../types/portfolio';

export type AppRoute = 'public' | 'admin-login' | 'admin-dashboard';

export interface RouteAccessResolution {
  effectiveRoute: AppRoute;
  redirectTo: string | null;
  status: 'loading' | 'public' | 'login' | 'unauthorized' | 'dashboard';
}

export const FIRESTORE_DOC_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidFirestoreDocId(id: string): boolean {
  return typeof id === 'string' && FIRESTORE_DOC_ID_REGEX.test(id);
}

export function sanitizeFirestoreDocId(rawId: string, fallbackPrefix = 'item'): string {
  const cleaned = (rawId || '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  if (isValidFirestoreDocId(cleaned)) return cleaned;
  return `${fallbackPrefix}-${Date.now()}`;
}

export function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val : fallback;
  return str.slice(0, maxLen);
}

export function clampNonEmptyString(val: unknown, maxLen: number, fallback: string): string {
  const str = typeof val === 'string' ? val.trim() : '';
  const chosen = str.length > 0 ? str : fallback;
  return chosen.slice(0, maxLen);
}

export function parseAppRoute(pathname: string, hash = ''): AppRoute {
  // 1. Prioritize hash-based routing (#/admin, #/admin/dashboard, #admin, etc.)
  const cleanHash = (hash || '')
    .trim()
    .replace(/^#\/?/, '/')
    .replace(/\/+$/, '');

  if (cleanHash === '/admin/dashboard' || cleanHash.endsWith('/admin/dashboard')) {
    return 'admin-dashboard';
  }
  if (cleanHash === '/admin' || cleanHash.endsWith('/admin')) {
    return 'admin-login';
  }

  // 2. Direct pathname fallback (e.g. during local development or before 404 rewrite)
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  if (cleanPath === '/admin/dashboard' || cleanPath.endsWith('/admin/dashboard')) {
    return 'admin-dashboard';
  }
  if (cleanPath === '/admin' || cleanPath.endsWith('/admin')) {
    return 'admin-login';
  }
  return 'public';
}

export function getAppBasePath(pathname: string): string {
  const stripped = (pathname || '/')
    .replace(/\/admin(\/dashboard)?\/?$/, '')
    .replace(/\/+$/, '');
  return stripped.length > 0 ? `${stripped}/` : '/';
}

export function formatRouteUrl(pathname: string, target: string): string {
  const base = getAppBasePath(pathname);
  if (target === '/' || target === '' || target === '#/' || target === '#') {
    return base;
  }
  let hashPart = target;
  if (!hashPart.startsWith('#')) {
    hashPart = `#/${hashPart.replace(/^\/+/, '')}`;
  } else if (!hashPart.startsWith('#/')) {
    hashPart = `#/${hashPart.replace(/^#\/?/, '')}`;
  }
  return `${base}${hashPart}`;
}

export function resolveRouteAccess(params: {
  route: AppRoute;
  authReady: boolean;
  isAuthenticated: boolean;
  isOwner: boolean;
}): RouteAccessResolution {
  const { route, authReady, isAuthenticated, isOwner } = params;

  if (route === 'public') {
    return {
      effectiveRoute: 'public',
      redirectTo: null,
      status: 'public',
    };
  }

  if (!authReady) {
    return {
      effectiveRoute: route,
      redirectTo: null,
      status: 'loading',
    };
  }

  const verifiedOwner = isAuthenticated && isOwner;

  if (route === 'admin-dashboard') {
    if (!isAuthenticated) {
      return {
        effectiveRoute: 'admin-login',
        redirectTo: '#/admin',
        status: 'login',
      };
    }
    if (!verifiedOwner) {
      return {
        effectiveRoute: 'admin-login',
        redirectTo: '#/admin',
        status: 'unauthorized',
      };
    }
    return {
      effectiveRoute: 'admin-dashboard',
      redirectTo: null,
      status: 'dashboard',
    };
  }

  // route === 'admin-login'
  if (verifiedOwner) {
    return {
      effectiveRoute: 'admin-dashboard',
      redirectTo: '#/admin/dashboard',
      status: 'dashboard',
    };
  }

  return {
    effectiveRoute: 'admin-login',
    redirectTo: null,
    status: isAuthenticated ? 'unauthorized' : 'login',
  };
}

export interface SanitizedProjectDoc {
  id: string;
  title: string;
  category: PortfolioProject['category'];
  videoFormat: '' | 'short-vertical' | 'long-horizontal';
  contextLabel: string;
  shortDescription: string;
  toolsUsed: string;
  overview: string;
  creativeObjective: string;
  role: string;
  creativeProcess: string;
  coverMediaRef: string;
  additionalMediaRefs: string[];
  videoUrl: string;
  beforeMediaRef: string;
  afterMediaRef: string;
  processNotes: string;
  typographyDetails: string;
  colorPalette: string[];
  featured: boolean;
  isPlaceholder: boolean;
  sortOrder: number;
  ownerUid: string;
}

const VALID_CATEGORIES = new Set<PortfolioProject['category']>([
  'Graphic Design',
  'Video Editing',
  'Photo Editing',
  'Photography',
  'Social Media Content',
]);

export function sanitizeProjectForFirestore(
  project: PortfolioProject,
  sortOrder: number,
  ownerUid: string
): SanitizedProjectDoc {
  const safeId = sanitizeFirestoreDocId(project.id, 'proj');
  const safeCategory = VALID_CATEGORIES.has(project.category)
    ? project.category
    : 'Graphic Design';
  const safeVideoFormat =
    project.videoFormat === 'short-vertical' || project.videoFormat === 'long-horizontal'
      ? project.videoFormat
      : '';

  return {
    id: safeId,
    title: clampNonEmptyString(project.title, 200, 'Untitled Project'),
    category: safeCategory,
    videoFormat: safeVideoFormat,
    contextLabel: clampString(project.contextLabel, 120),
    shortDescription: clampString(project.shortDescription, 1000),
    toolsUsed: clampString(project.toolsUsed, 400),
    overview: clampString(project.overview, 4000),
    creativeObjective: clampString(project.creativeObjective, 2000),
    role: clampString(project.role, 200),
    creativeProcess: clampString(project.creativeProcess, 4000),
    coverMediaRef: clampString(project.coverMediaRef, 2000),
    additionalMediaRefs: (Array.isArray(project.additionalMediaRefs)
      ? project.additionalMediaRefs
      : []
    )
      .slice(0, 30)
      .map((item) => clampString(item, 2000)),
    videoUrl: clampString(project.videoUrl, 2000),
    beforeMediaRef: clampString(project.beforeMediaRef, 2000),
    afterMediaRef: clampString(project.afterMediaRef, 2000),
    processNotes: clampString(project.processNotes, 2000),
    typographyDetails: clampString(project.typographyDetails, 600),
    colorPalette: (Array.isArray(project.colorPalette) ? project.colorPalette : [])
      .slice(0, 12)
      .map((hex) => clampString(hex, 24)),
    featured: Boolean(project.featured),
    isPlaceholder: Boolean(project.isPlaceholder),
    sortOrder: Math.max(0, Math.min(10000, Number(sortOrder) || 0)),
    ownerUid: clampNonEmptyString(ownerUid, 128, 'unknown'),
  };
}

export function sanitizePortfolioForFirestore(
  portfolio: YellowCreativePortfolio,
  ownerUid: string
) {
  const safeOwnerUid = clampNonEmptyString(ownerUid, 128, 'unknown');
  const safeRadius =
    portfolio.appearance.radius === 'sharp' ||
    portfolio.appearance.radius === 'soft' ||
    portfolio.appearance.radius === 'editorial'
      ? portfolio.appearance.radius
      : 'editorial';
  const safeTypography =
    portfolio.appearance.typography === 'modern-manrope' ||
    portfolio.appearance.typography === 'studio-jakarta' ||
    portfolio.appearance.typography === 'editorial-bricolage'
      ? portfolio.appearance.typography
      : 'editorial-bricolage';
  const safeHeroLayout = portfolio.hero.layout === 'photo-left' ? 'photo-left' : 'text-left';

  return {
    profileDoc: {
      personal: {
        initials: clampNonEmptyString(portfolio.personal.initials, 16, 'NZ'),
        fullName: clampNonEmptyString(portfolio.personal.fullName, 160, 'Creative Designer'),
        professionalTitle: clampString(portfolio.personal.professionalTitle, 200),
        professionalDescription: clampString(portfolio.personal.professionalDescription, 400),
        education: clampString(portfolio.personal.education, 200),
        creativeInterests: (Array.isArray(portfolio.personal.creativeInterests)
          ? portfolio.personal.creativeInterests
          : []
        )
          .slice(0, 30)
          .map((item) => clampString(item, 100)),
        aboutTitle: clampString(portfolio.personal.aboutTitle, 200),
        aboutBody: clampString(portfolio.personal.aboutBody, 6000),
        showPhotoInAbout: Boolean(portfolio.personal.showPhotoInAbout),
      },
      hero: {
        sectionLabel: clampString(portfolio.hero.sectionLabel, 120),
        headlineLines: (Array.isArray(portfolio.hero.headlineLines)
          ? portfolio.hero.headlineLines
          : []
        )
          .slice(0, 6)
          .map((line) => clampString(line, 120)),
        highlightedWords: clampString(portfolio.hero.highlightedWords, 200),
        supportingDescription: clampString(portfolio.hero.supportingDescription, 1000),
        exploreButtonLabel: clampString(portfolio.hero.exploreButtonLabel, 80),
        contactButtonLabel: clampString(portfolio.hero.contactButtonLabel, 80),
        layout: safeHeroLayout,
      },
      profilePhoto: {
        mediaRef: clampString(portfolio.profilePhoto.mediaRef, 2000),
        zoom: Math.max(0.5, Math.min(4, Number(portfolio.profilePhoto.zoom) || 1)),
        offsetX: Math.max(-100, Math.min(100, Number(portfolio.profilePhoto.offsetX) || 0)),
        offsetY: Math.max(-100, Math.min(100, Number(portfolio.profilePhoto.offsetY) || 0)),
        altText: clampString(portfolio.profilePhoto.altText, 240),
      },
      ownerUid: safeOwnerUid,
    },
    projectDocs: portfolio.projects.map((p, idx) =>
      sanitizeProjectForFirestore(p, idx, safeOwnerUid)
    ),
    skillsDoc: {
      skillGroups: (Array.isArray(portfolio.skillGroups) ? portfolio.skillGroups : []).slice(0, 20),
      softwareTools: (Array.isArray(portfolio.softwareTools) ? portfolio.softwareTools : []).slice(
        0,
        40
      ),
      processSteps: (Array.isArray(portfolio.processSteps) ? portfolio.processSteps : []).slice(
        0,
        12
      ),
      ownerUid: safeOwnerUid,
    },
    contactDoc: {
      contact: {
        headline: clampString(portfolio.contact.headline, 200),
        supportingText: clampString(portfolio.contact.supportingText, 600),
        email: clampString(portfolio.contact.email, 200),
        whatsapp: clampString(portfolio.contact.whatsapp, 60),
        linkedin: clampString(portfolio.contact.linkedin, 400),
        instagram: clampString(portfolio.contact.instagram, 400),
        behance: clampString(portfolio.contact.behance, 400),
        otherLink: clampString(portfolio.contact.otherLink, 400),
        ctaButtonLabel: clampString(portfolio.contact.ctaButtonLabel, 80),
      },
      ownerUid: safeOwnerUid,
    },
    settingsDoc: {
      appearance: {
        primaryYellow: clampNonEmptyString(portfolio.appearance.primaryYellow, 24, '#FFD43B'),
        secondaryYellow: clampNonEmptyString(portfolio.appearance.secondaryYellow, 24, '#FFF2BF'),
        backgroundColor: clampNonEmptyString(portfolio.appearance.backgroundColor, 24, '#FFF9E8'),
        textColor: clampNonEmptyString(portfolio.appearance.textColor, 24, '#202020'),
        radius: safeRadius,
        typography: safeTypography,
      },
      version: Math.max(1, Math.min(1000, Number(portfolio.version) || 1)),
      publishedAt: Date.now(),
      ownerUid: safeOwnerUid,
    },
  };
}

/**
 * Pure reference evaluator mirroring `firestore.rules` invariants for automated Dirty-Dozen unit testing.
 */
export interface SimulatedRuleAuth {
  uid: string;
  emailVerified: boolean;
  adminRole?: 'owner' | 'viewer' | null;
}

export function evaluateFirestoreRuleInvariant(params: {
  collection:
    | 'admins'
    | 'portfolio_profile'
    | 'portfolio_projects'
    | 'portfolio_skills'
    | 'portfolio_contact'
    | 'portfolio_settings'
    | 'portfolio_media'
    | 'unknown_collection';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  docId: string;
  auth: SimulatedRuleAuth | null;
  payload?: Record<string, unknown>;
  serverTimeToken?: symbol;
}): { allowed: boolean; reason: string } {
  const { collection, operation, docId, auth, payload, serverTimeToken } = params;

  if (collection === 'unknown_collection') {
    return { allowed: false, reason: 'PERMISSION_DENIED: Default-deny catch-all' };
  }

  if (operation !== 'list' && !isValidFirestoreDocId(docId)) {
    return { allowed: false, reason: 'PERMISSION_DENIED: Invalid document ID format' };
  }

  if (collection === 'admins') {
    if (operation === 'get') {
      if (auth && auth.emailVerified && auth.uid === docId) {
        return { allowed: true, reason: 'Self admin check allowed' };
      }
      return { allowed: false, reason: 'PERMISSION_DENIED: Admin record restricted to verified self' };
    }
    return { allowed: false, reason: 'PERMISSION_DENIED: Admins collection is read-self only' };
  }

  // Public reads on published portfolio sections
  if (operation === 'get') {
    if (
      (collection === 'portfolio_profile' ||
        collection === 'portfolio_skills' ||
        collection === 'portfolio_contact' ||
        collection === 'portfolio_settings') &&
      docId !== 'main'
    ) {
      return { allowed: false, reason: 'PERMISSION_DENIED: Singleton doc must be main' };
    }
    return { allowed: true, reason: 'Public portfolio read allowed' };
  }

  if (operation === 'list') {
    if (collection === 'portfolio_projects') {
      return { allowed: true, reason: 'Public project list allowed' };
    }
    return { allowed: false, reason: 'PERMISSION_DENIED: Collection listing disabled' };
  }

  // All writes require verified Google Auth + owner role in admins/{uid}
  if (!auth) {
    return { allowed: false, reason: 'PERMISSION_DENIED: Unauthenticated write rejected' };
  }
  if (!auth.emailVerified) {
    return { allowed: false, reason: 'PERMISSION_DENIED: Unverified email rejected' };
  }
  if (auth.adminRole !== 'owner') {
    return { allowed: false, reason: 'PERMISSION_DENIED: Caller is not verified owner' };
  }

  if (operation === 'delete') {
    if (collection === 'portfolio_projects' || collection === 'portfolio_media') {
      return { allowed: true, reason: 'Owner delete allowed' };
    }
    return { allowed: false, reason: 'PERMISSION_DENIED: Singleton document cannot be deleted' };
  }

  if (!payload) {
    return { allowed: false, reason: 'PERMISSION_DENIED: Missing payload' };
  }
  if (payload.ownerUid !== auth.uid) {
    return { allowed: false, reason: 'PERMISSION_DENIED: ownerUid spoofing rejected' };
  }
  if (!serverTimeToken || payload.updatedAt !== serverTimeToken) {
    return { allowed: false, reason: 'PERMISSION_DENIED: Forged updatedAt rejected' };
  }

  if (collection === 'portfolio_projects') {
    const allowedKeys = new Set([
      'id', 'title', 'category', 'videoFormat', 'contextLabel', 'shortDescription', 'toolsUsed',
      'overview', 'creativeObjective', 'role', 'creativeProcess', 'coverMediaRef',
      'additionalMediaRefs', 'videoUrl', 'beforeMediaRef', 'afterMediaRef', 'processNotes',
      'typographyDetails', 'colorPalette', 'featured', 'isPlaceholder', 'sortOrder',
      'ownerUid', 'updatedAt',
    ]);
    for (const k of Object.keys(payload)) {
      if (!allowedKeys.has(k)) {
        return { allowed: false, reason: `PERMISSION_DENIED: Ghost field "${k}" rejected` };
      }
    }
    if (typeof payload.title !== 'string' || payload.title.length < 1 || payload.title.length > 200) {
      return { allowed: false, reason: 'PERMISSION_DENIED: Invalid or oversized title' };
    }
    if (
      Array.isArray(payload.additionalMediaRefs) &&
      payload.additionalMediaRefs.length > 30
    ) {
      return { allowed: false, reason: 'PERMISSION_DENIED: Unbounded additionalMediaRefs rejected' };
    }
  }

  if (collection === 'portfolio_media') {
    if (
      typeof payload.dataUrl !== 'string' ||
      payload.dataUrl.length < 10 ||
      payload.dataUrl.length > 900000
    ) {
      return { allowed: false, reason: 'PERMISSION_DENIED: Media payload size out of bounds' };
    }
  }

  return { allowed: true, reason: 'Verified owner write allowed' };
}
