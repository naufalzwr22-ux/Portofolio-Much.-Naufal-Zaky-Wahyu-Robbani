import { useEffect, useState } from 'react';
import { getMediaAsset } from '../utils/mediaStorage';

/**
 * Resolves `idb://...` media references stored in IndexedDB into browser ObjectURLs,
 * or returns normal HTTP/data URLs as-is.
 */
export function useResolvedMedia(mediaRef: string | undefined): {
  src: string;
  loading: boolean;
  error: string;
} {
  const [src, setSrc] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const ref = (mediaRef || '').trim();
    if (!ref) {
      setSrc('');
      setLoading(false);
      setError('');
      return;
    }

    if (!ref.startsWith('idb://')) {
      setSrc(ref);
      setLoading(false);
      setError('');
      return;
    }

    let cancelled = false;
    let objectUrl = '';
    setLoading(true);
    setError('');

    getMediaAsset(ref)
      .then((asset) => {
        if (cancelled) return;
        if (!asset) {
          setSrc('');
          setError('Media asset not found in browser storage.');
        } else {
          objectUrl = URL.createObjectURL(asset.blob);
          setSrc(objectUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSrc('');
          setError('Could not load media from browser storage.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [mediaRef]);

  return { src, loading, error };
}
