import { useCallback, useEffect, useState } from 'react';

/** Compteur à passer dans les deps de useAsync : `bump()` recharge, et rechargement auto toutes les `ms`. */
export function useTick(ms = 5000): [number, () => void] {
  const [tick, setTick] = useState(0);
  const bump = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    if (!ms) return;
    const id = setInterval(bump, ms);
    return () => clearInterval(id);
  }, [ms, bump]);
  return [tick, bump];
}
