import { useEffect, useState } from 'react';

export interface AsyncState<T> { data: T | null; error: Error | null; loading: boolean }

/** Runs `load` once per `deps` change; aborts on unmount so no state is set on a dead component. */
export function useAsync<T>(load: (signal: AbortSignal) => Promise<T>, deps: readonly unknown[] = []): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({ data: null, error: null, loading: true });
  useEffect(() => {
    const ctl = new AbortController();
    setState((prev) => ({ data: prev.data, error: null, loading: prev.data === null }));
    load(ctl.signal).then(
      (data) => setState({ data, error: null, loading: false }),
      (e: unknown) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        setState({ data: null, error: e instanceof Error ? e : new Error(String(e)), loading: false });
      },
    );
    return () => ctl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
