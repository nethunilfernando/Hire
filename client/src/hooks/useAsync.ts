import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';

interface Options {
  /** Re-run every N milliseconds (silently, without showing the loading state). */
  pollMs?: number;
}

/** Load data from an async function, with loading/error state and a reload() helper. */
export function useAsync<T>(fn: () => Promise<T>, deps: DependencyList, { pollMs }: Options = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      setData(await fnRef.current());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    void run();
    const timer = pollMs ? setInterval(() => !cancelled && void run(true), pollMs) : undefined;
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, setData, error, loading, reload: () => run(true) };
}
