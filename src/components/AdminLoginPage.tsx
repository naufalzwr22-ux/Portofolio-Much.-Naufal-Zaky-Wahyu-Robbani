import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { AppearanceConfig } from '../types/portfolio';
import { useAuth } from '../contexts/AuthContext';

interface AdminLoginPageProps {
  initials: string;
  fullName: string;
  appearance: AppearanceConfig;
  unauthorizedNotice?: boolean;
  onNavigateHome: () => void;
  onNavigateDashboard: () => void;
}

export function AdminLoginPage({
  initials,
  fullName,
  appearance,
  unauthorizedNotice = false,
  onNavigateHome,
  onNavigateDashboard,
}: AdminLoginPageProps) {
  const {
    authReady,
    user,
    isOwner,
    checkingOwner,
    authBusy,
    authError,
    signInWithGoogle,
    signOutAdmin,
    recheckOwnerAccess,
  } = useAuth();

  const [copiedUid, setCopiedUid] = useState(false);
  const [rechecking, setRechecking] = useState(false);

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const handleRecheck = async () => {
    setRechecking(true);
    try {
      const ok = await recheckOwnerAccess();
      if (ok) {
        onNavigateDashboard();
      }
    } finally {
      setRechecking(false);
    }
  };

  const showUnauthorized = Boolean(user && !checkingOwner && !isOwner);

  return (
    <div
      className="min-h-screen flex flex-col justify-between p-4 sm:p-8"
      style={{ backgroundColor: appearance.backgroundColor, color: appearance.textColor }}
    >
      {/* Top Minimal Brand Header */}
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-lg border border-[#202020]/15 bg-white hover:bg-[#FAFAF7] text-xs sm:text-sm font-semibold text-[#202020] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Back to Portfolio</span>
        </button>

        <div className="flex items-center gap-2">
          <span
            className="w-9 h-9 rounded-lg border border-[#202020]/20 flex items-center justify-center font-display font-extrabold text-sm text-[#202020]"
            style={{ backgroundColor: appearance.primaryYellow }}
          >
            {initials || 'NZ'}
          </span>
          <span className="font-mono text-xs uppercase tracking-wider text-[#777777] hidden sm:inline">
            Owner Studio
          </span>
        </div>
      </header>

      {/* Center Card */}
      <main className="max-w-lg w-full mx-auto my-8">
        <div className="bg-white border border-[#202020]/15 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFF2BF] border border-[#202020]/10 font-mono text-[11px] font-semibold text-[#202020]">
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              <span>OWNER-ONLY PORTFOLIO ACCESS</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#202020]">
              Administrator Sign In
            </h1>
            <p className="text-sm text-[#202020]/75 leading-relaxed">
              Sign in with the authorized Google account for <strong>{fullName}</strong> to manage
              portfolio projects, media uploads, biography, and theme settings.
            </p>
          </div>

          {unauthorizedNotice && !user && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-amber-300 bg-amber-50 text-xs text-[#202020] leading-relaxed flex items-start gap-2.5"
            >
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Authentication required. Please sign in with your authorized owner Google account
                to access <code>#/admin/dashboard</code>.
              </span>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-800 leading-relaxed break-words"
            >
              {authError}
            </div>
          )}

          {!authReady || checkingOwner ? (
            <div className="py-8 text-center space-y-2">
              <div
                className="w-8 h-8 rounded-full border-2 border-[#202020] border-t-transparent animate-spin mx-auto"
                aria-hidden="true"
              />
              <p className="text-xs font-mono text-[#777777]">
                Verifying owner authorization...
              </p>
            </div>
          ) : showUnauthorized && user ? (
            <div className="space-y-4">
              <div
                role="alert"
                className="p-4 rounded-xl border border-rose-300 bg-rose-50 space-y-2"
              >
                <div className="flex items-center gap-2 text-rose-800 font-display font-bold text-sm">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Unauthorized Access — Access Denied</span>
                </div>
                <p className="text-xs text-rose-900/90 leading-relaxed break-words">
                  Signed in as <strong>{user.email}</strong>, but this Firebase UID does not have an
                  authorized <code>role: &quot;owner&quot;</code> record in the Cloud Firestore{' '}
                  <code>admins</code> collection.
                </p>
              </div>

              {/* Owner Firestore Setup Helper */}
              <div className="p-4 rounded-xl border border-[#202020]/15 bg-[#FAFAF7] space-y-3">
                <p className="text-xs font-semibold text-[#202020]">
                  Are you the portfolio owner setting up your account?
                </p>
                <p className="text-xs text-[#202020]/75 leading-relaxed">
                  In Firebase Console &rarr; Firestore Database, create this exact allowlist document:
                </p>
                <div className="space-y-1.5 text-[11px] font-mono bg-white border border-[#202020]/10 rounded-lg p-3">
                  <p>
                    <span className="text-[#777777]">Collection:</span> <strong>admins</strong>
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="break-all">
                      <span className="text-[#777777]">Document ID:</span>{' '}
                      <strong data-testid="signed-in-uid">{user.uid}</strong>
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyUid}
                      aria-label="Copy UID"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#202020]/15 bg-[#FAFAF7] hover:bg-[#FFF2BF] text-[11px] font-sans font-semibold shrink-0 cursor-pointer"
                    >
                      {copiedUid ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy UID</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p>
                    <span className="text-[#777777]">Field:</span>{' '}
                    <strong>role = &quot;owner&quot;</strong> (string)
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRecheck}
                    disabled={rechecking}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold text-[#202020] border border-[#202020]/15 cursor-pointer"
                    style={{ backgroundColor: appearance.primaryYellow }}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${rechecking ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{rechecking ? 'Checking...' : 'Re-check Owner Access'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={signOutAdmin}
                    disabled={authBusy}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg border border-[#202020]/20 bg-white hover:bg-[#FAFAF7] text-xs font-semibold text-[#202020] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          ) : isOwner && user ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-900">Verified Owner</p>
                  <p className="text-xs text-emerald-800 truncate">{user.email}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onNavigateDashboard}
                className="w-full min-h-[44px] px-5 py-3 rounded-xl text-sm font-semibold text-[#202020] border border-[#202020]/15 cursor-pointer"
                style={{ backgroundColor: appearance.primaryYellow }}
              >
                Open Admin Dashboard
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={authBusy}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold text-[#202020] border border-[#202020]/20 shadow-xs hover:opacity-95 transition-opacity flex items-center justify-center gap-3 cursor-pointer"
                style={{ backgroundColor: appearance.primaryYellow }}
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#202020"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                  />
                </svg>
                <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>

              <p className="text-[11px] text-[#777777] text-center leading-relaxed">
                Public registration is disabled. Only the Firebase UID registered in{' '}
                <code>admins</code> with <code>role: &quot;owner&quot;</code> can unlock editing.
              </p>
            </div>
          )}
        </div>
      </main>

      <footer className="max-w-3xl w-full mx-auto text-center text-[11px] font-mono text-[#777777]">
        Protected by Firebase Authentication &amp; Cloud Firestore Security Rules
      </footer>
    </div>
  );
}
