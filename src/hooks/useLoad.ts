import {useFocusEffect} from '@react-navigation/native';
import {useCallback, useRef, useState} from 'react';

/**
 * Loads data when the screen comes into view, and again every time it comes
 * back, so lists are fresh after a split or a payment. Keeps showing the last
 * data while it reloads.
 */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);

  const reload = useCallback(
    async (pull = false) => {
      const call = ++latest.current;
      if (pull) {setRefreshing(true);}
      try {
        const next = await run();
        if (call === latest.current) {
          setData(next);
          setError(null);
        }
      } catch (e: any) {
        if (call === latest.current) {
          setError(
            e?.response?.data?.message ?? 'Could not load. Pull to try again.',
          );
        }
      } finally {
        if (call === latest.current) {setRefreshing(false);}
      }
    },
    [run],
  );

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return {data, error, refreshing, reload, setData};
}

/** The server's message for a failed request, or a plain fallback. */
export const errorText = (e: any, fallback = 'Something went wrong') =>
  e?.response?.data?.message ?? fallback;
