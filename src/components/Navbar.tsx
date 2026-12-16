import { useEffect, useState } from 'react';
import { Camera, LogOut, Menu, SlidersHorizontal, X } from 'lucide-react';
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
  canEdit?: boolean;
  onOpenEditor: () => void;
  onOpenPhotoEditor: () => void;
  onLogout?: () => void;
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
  canEdit = false,
  onOpenEditor,
  onOpenPhotoEditor,
  onLogout,
  primaryYellow,
  textColor,
  backgroundColor,
  hasUnsavedChanges = false,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { src: avatarSrc } = useResolvedMedia(profilePhoto.mediaRef);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleClick = (id: SectionId) => {
    setMobileOpen(false);
    onNavigateSection(id);
  };

  return (
    <header
      className="sticky top-0 z-40 border-b border-[#202020]/10 backdrop-blur-md transition-colors duration-200"
      style={{ backgroundColor: `${backgroundColor}E8`, color: textColor }}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Zone 1: Compact Square Profile Photo on the Left of Brand Initials */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
          {canEdit ? (
            <button
              type="button"
              onClick={onOpenPhotoEditor}
              aria-label={avatarSrc ? 'Edit profile photo' : 'Upload profile photo'}
              title={avatarSrc ? 'Edit profile photo' : 'Upload profile photo'}
              className="relative w-10 h-10 rounded-lg overflow-hidden border border-[#202020]/20 bg-[#FFF2BF] flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]"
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
          ) : (
            <div
              className="relative w-10 h-10 rounded-lg overflow-hidden border border-[#202020]/20 bg-[#FFF2BF] flex items-center justify-center shrink-0"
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
                <span className="font-display text-xs font-extrabold text-[#202020]">
                  {(initials || 'NZ').slice(0, 2)}
                </span>
              )}
            </div>
          )}

          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleClick('home');
            }}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight whitespace-nowrap shrink-0 py-1 px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020] rounded-sm"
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
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020] rounded-sm ${
                  isActive ? 'opacity-100 font-semibold' : 'opacity-70 hover:opacity-100'
                }`}
                style={{ color: textColor }}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 bottom-0.5 h-[3px] rounded-full"
                    style={{ backgroundColor: primaryYellow }}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Owner Actions (Admin Mode only) + Mobile Menu Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {canEdit && (
            <>
              <button
                type="button"
                onClick={onOpenEditor}
                aria-label={hasUnsavedChanges ? 'Edit Portfolio (Unsaved changes)' : 'Edit Portfolio'}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 min-h-[42px] sm:min-h-[44px] text-xs sm:text-sm font-semibold text-[#202020] rounded-lg border border-[#202020]/15 shadow-xs transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]"
                style={{ backgroundColor: primaryYellow }}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Edit Portfolio</span>
                {hasUnsavedChanges && (
                  <>
                    <span className="hidden sm:inline">(Unsaved)</span>
                    <span
                      className="sm:hidden w-2 h-2 rounded-full bg-[#202020] shrink-0"
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Logout"
                  title="Sign out from Owner Studio"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[42px] sm:min-h-[44px] text-xs font-semibold text-[#202020] bg-white hover:bg-[#FAFAF7] rounded-lg border border-[#202020]/20 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#202020]/15 bg-white/70 hover:bg-[#202020]/5 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#202020]/10 px-4 py-3 flex flex-col gap-1 max-h-[calc(100dvh-4rem)] overflow-y-auto shadow-lg"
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
                className={`min-h-[44px] px-3.5 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202020] ${
                  isActive ? 'font-semibold' : 'opacity-80 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: isActive ? '#FFF2BF' : 'transparent',
                  color: '#202020',
                }}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: primaryYellow }}
                    aria-hidden="true"
                  />
                )}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
