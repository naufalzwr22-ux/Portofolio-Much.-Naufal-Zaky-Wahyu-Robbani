export type ProjectCategory =
  | 'Graphic Design'
  | 'Video Editing'
  | 'Photo Editing'
  | 'Photography'
  | 'Social Media Content';

export type SkillCategoryKey =
  | 'GRAPHIC DESIGN'
  | 'VIDEO EDITING'
  | 'PHOTO EDITING'
  | 'CONTENT CREATION';

export type TypographyPreset =
  | 'editorial-bricolage'
  | 'modern-manrope'
  | 'studio-jakarta';

export type RadiusPreset = 'sharp' | 'editorial' | 'soft';

export type HeroLayoutPreset = 'text-left' | 'photo-left';

export interface ProfilePhotoConfig {
  /** Either empty, a data URL, or an `idb://...` media reference */
  mediaRef: string;
  zoom: number;
  offsetX: number; // -50 to 50 percentage
  offsetY: number; // -50 to 50 percentage
  altText: string;
}

export interface PersonalInfo {
  initials: string;
  fullName: string;
  professionalTitle: string;
  professionalDescription: string;
  education: string;
  creativeInterests: string[];
  aboutTitle: string;
  aboutBody: string;
  showPhotoInAbout: boolean;
}

export interface HeroConfig {
  sectionLabel: string;
  headlineLines: string[];
  highlightedWords: string; // comma-separated words to highlight in yellow
  supportingDescription: string;
  exploreButtonLabel: string;
  contactButtonLabel: string;
  layout: HeroLayoutPreset;
}

export type VideoFormat = 'short-vertical' | 'long-horizontal';

export interface PortfolioProject {
  id: string;
  title: string;
  category: ProjectCategory;
  videoFormat?: VideoFormat;
  contextLabel: string; // e.g., "Personal Project", "Cinematic Video", "Simple Documentation"
  shortDescription: string;
  toolsUsed: string;
  overview: string;
  creativeObjective: string;
  role: string;
  creativeProcess: string;
  coverMediaRef: string; // empty shows "YOUR PROJECT HERE" placeholder, or URL / idb://
  additionalMediaRefs: string[];
  videoUrl: string; // YouTube, Vimeo, MP4 URL, or idb://
  beforeMediaRef: string;
  afterMediaRef: string;
  processNotes: string;
  typographyDetails: string;
  colorPalette: string[];
  featured: boolean;
  isPlaceholder: boolean;
}

export interface SkillItem {
  id: string;
  name: string;
  description: string;
  proficiencyLabel: string; // empty by default; user sets their own if desired
}

export interface SkillGroup {
  id: string;
  category: SkillCategoryKey;
  items: SkillItem[];
}

export interface SoftwareItem {
  id: string;
  domain: string;
  name: string;
  note: string;
  isPlaceholder: boolean;
}

export interface ProcessStep {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface ContactInfo {
  headline: string;
  supportingText: string;
  email: string;
  whatsapp: string;
  linkedin: string;
  instagram: string;
  behance: string;
  otherLink: string;
  ctaButtonLabel: string;
}

export interface AppearanceConfig {
  primaryYellow: string;
  secondaryYellow: string;
  backgroundColor: string;
  textColor: string;
  radius: RadiusPreset;
  typography: TypographyPreset;
}

export interface YellowCreativePortfolio {
  version: number;
  personal: PersonalInfo;
  hero: HeroConfig;
  profilePhoto: ProfilePhotoConfig;
  projects: PortfolioProject[];
  skillGroups: SkillGroup[];
  softwareTools: SoftwareItem[];
  processSteps: ProcessStep[];
  contact: ContactInfo;
  appearance: AppearanceConfig;
}
