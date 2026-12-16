import { useState } from 'react';
import { Camera, Menu, SlidersHorizontal, X } from 'lucide-react';
import type { ProfilePhotoConfig } from '../types/portfolio';
import { useResolvedMedia } from '../hooks/useResolvedMedia';

export type SectionId =
  | 'home'
  | 'about'
  | 'portfolio'
  | 'video-portfolio'
  | 'skills'
  | 'process'
  | 'contact';

interface NavbarProps {
  initials: string;
  profilePhoto: ProfilePhotoConfig;
  activeSection: SectionId;
  onNavigateSection: (section: SectionId) => void;
  onOpenEditor: () => void;
  onOpenPhotoEditor: () => void;
  primaryYellow: string;
  textColor: string;
  backgroundColor: string;
  hasUnsavedChanges?: boolean;
}

const NAV_LINKS: { id: SectionId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'portfolio', label: 'Designs' },
  { id: 'video-portfolio', label: 'Videos' },
  { id: 'skills', label: 'Skills' },
  { id: 'process', label: 'Process' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar({
  initials,
  profilePhoto,
  activeSection,
  onNavigateSection,
  onOpenEditor,
  onOpenPhotoEditor,
  primaryYellow,
  textColor,
  backgroundColor,
  hasUnsavedChanges = false,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { src: avatarSrc } = useResolvedMedia(profilePhoto.mediaRef);

  const handleClick = (id: SectionId) => {
    setMobileOpen(false);
    onNavigateSection(id);
  };

  return (
    <header
      className="sticky top-0 z-40 border-b border-[#202020]/10 backdrop-blur-md transition-colors duration-200"
      style={{ backgroundColor: `${backgroundColor}E8`, color: textColor }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Compact Square Profile Photo on the Left of Brand Initials */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPhotoEditor}
            aria-label={avatarSrc ? 'Edit profile photo' : 'Upload profile photo'}
            title={avatarSrc ? 'Edit profile photo' : 'Upload profile photo'}
            className="relative w-9 h-9 rounded-lg overflow-hidden border border-[#202020]/20 bg-[#FFF2BF] flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]"
            style={!avatarSrc ? { backgroundColor: primaryYellow } : undefined}
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={profilePhoto.altText || 'Profile avatar'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover select-none"
                style={{
                  transform: `translate(${profilePhoto.offsetX}%, ${profilePhoto.offsetY}%) scale(${profilePhoto.zoom})`,
                  transformOrigin: 'center center',
                }}
              />
            ) : (
              <Camera className="w-4 h-4 text-[#202020]" aria-hidden="true" />
            )}
          </button>

          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleClick('home');
            }}
            className="font-display text-xl font-extrabold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020] rounded-sm"
            style={{ color: textColor }}
          >
            {initials || 'NZ'}
          </a>
        </div>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-4 lg:gap-6"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleClick(item.id);
                }}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020] rounded-sm ${
                  isActive ? 'opacity-100 font-semibold' : 'opacity-70 hover:opacity-100'
                }`}
                style={{ color: textColor }}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-0.5 h-[3px] rounded-full"
                    style={{ backgroundColor: primaryYellow }}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action — Edit Portfolio */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#202020] rounded-lg border border-[#202020]/15 shadow-xs transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]"
            style={{ backgroundColor: primaryYellow }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{hasUnsavedChanges ? 'Edit Portfolio (Unsaved)' : 'Edit Portfolio'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#202020]/15 hover:bg-[#202020]/5 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#202020]/10 px-4 py-3 flex flex-col gap-1"
          style={{ backgroundColor }}
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleClick(item.id);
                }}
                className={`px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? 'font-semibold' : 'opacity-75'
                }`}
                style={{
                  backgroundColor: isActive ? '#FFF2BF' : 'transparent',
                  color: '#202020',
                }}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
