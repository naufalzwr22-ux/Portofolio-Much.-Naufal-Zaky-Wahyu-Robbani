import { useEffect, useState } from 'react';
import { getMediaAsset } from '../utils/mediaStorage';
import { resolveFirebaseMediaRef } from '../services/portfolioFirestore';

/**
 * Resolves `idb://...` (local IndexedDB), `fbmedia://...` (Firestore published image),
 * and standard HTTP/data URLs seamlessly into browser-playable image/video URLs.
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

    if (ref.startsWith('fbmedia://')) {
      let cancelled = false;
      setLoading(true);
      setError('');
      resolveFirebaseMediaRef(ref)
        .then((resolvedUrl) => {
          if (cancelled) return;
          if (!resolvedUrl) {
            setSrc('');
            setError('Published media asset not found.');
          } else {
            setSrc(resolvedUrl);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSrc('');
            setError('Could not load published media.');
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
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
