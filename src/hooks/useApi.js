import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchPublic, onContentChanged, readCache } from '../api/cache';

/**
 * Fetch JSON from a public API path; re-fetches when the path changes.
 * Renders cached data instantly (stale-while-revalidate) and refetches whenever the admin saves a change.
 */
export function useApi(path, { skip = false } = {}) {
  const [state, setState] = useState(() => {
    const cached = !skip && path ? readCache(path) : undefined;
    return { data: cached === undefined ? null : cached, loading: !skip && cached === undefined, error: null };
  });
  const [nonce, setNonce] = useState(0);
  const pathRef = useRef(path);

  useEffect(() => {
    if (skip || !path) return undefined;
    const ctrl = new AbortController();
    const cached = readCache(path);
    if (pathRef.current !== path) {
      pathRef.current = path;
      setState({ data: cached === undefined ? null : cached, loading: cached === undefined, error: null });
    } else {
      setState((s) => (s.error || (s.data === null && !s.loading) ? { data: null, loading: true, error: null } : s));
    }
    fetchPublic(path, { signal: ctrl.signal })
      .then((data) => {
        if (!ctrl.signal.aborted) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (error.name === 'AbortError' || ctrl.signal.aborted) return;
        // keep showing cached content when a background refresh fails
        setState((s) => (s.data !== null ? { ...s, loading: false } : { data: null, loading: false, error }));
      });
    return () => ctrl.abort();
  }, [path, skip, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  useEffect(() => onContentChanged(reload), [reload]);
  return { ...state, reload };
}
