import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { auth } from './firebase';

export const SUPABASE_MEDIA_BUCKET = 'portfolio-media';

// Vite environment variables injected at build or runtime (via .env or GitHub Actions vars)
export const SUPABASE_URL: string =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
  (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_URL) ||
  '';

export const SUPABASE_PUBLISHABLE_KEY: string =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY) ||
  (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_PUBLISHABLE_KEY) ||
  '';

export const isSupabaseConfigured: boolean = Boolean(
  SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
);

/**
 * Centralized Supabase client configured for Vite and Firebase Authentication.
 * Passes the verified Firebase ID token as the Bearer token in the `accessToken` callback
 * so that Supabase Storage Row Level Security (RLS) policies can identify the authenticated owner.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      accessToken: async () => {
        if (typeof window === 'undefined') return null;
        const currentUser = auth.currentUser;
        if (currentUser) {
          try {
            return await currentUser.getIdToken();
          } catch (err) {
            console.warn('Could not retrieve Firebase ID token for Supabase Storage:', err);
          }
        }
        return null;
      },
    })
  : null;

/**
 * Uploads a file or Blob directly to the Supabase `portfolio-media` storage bucket
 * and returns the public CDN download URL for cross-device portfolio display.
 */
export async function uploadToSupabaseMedia(
  blobOrFile: Blob | File,
  objectPath: string
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  const cleanPath = objectPath.replace(/^\/+/, '');
  const contentType = blobOrFile.type || 'application/octet-stream';

  const { data, error } = await supabase.storage
    .from(SUPABASE_MEDIA_BUCKET)
    .upload(cleanPath, blobOrFile, {
      contentType,
      upsert: true,
    });

  if (error) {
    throw error;
  }

  const { data: urlData } = supabase.storage
    .from(SUPABASE_MEDIA_BUCKET)
    .getPublicUrl(data.path);

  return urlData.publicUrl;
}

/**
 * Verifies Supabase client initialization and bucket connectivity.
 */
export function checkSupabaseConnection(): { ok: boolean; url: string; bucket: string } {
  if (!supabase) {
    return {
      ok: false,
      url: SUPABASE_URL,
      bucket: SUPABASE_MEDIA_BUCKET,
    };
  }
  const { data } = supabase.storage.from(SUPABASE_MEDIA_BUCKET).getPublicUrl('probe.txt');
  return {
    ok: Boolean(data?.publicUrl?.startsWith(SUPABASE_URL)),
    url: SUPABASE_URL,
    bucket: SUPABASE_MEDIA_BUCKET,
  };
}
