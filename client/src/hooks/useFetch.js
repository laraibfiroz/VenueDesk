import { useCallback, useEffect, useRef, useState } from 'react';

export function useFetch(asyncFn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const sequence = useRef(0);

  const run = useCallback(async () => {
    const current = ++sequence.current;
    setLoading(true);
    setError(null);
    try {
      const result = await asyncFn();
      if (sequence.current === current) setData(result);
    } catch (error) {
      if (sequence.current === current) setError(error);
    } finally {
      if (sequence.current === current) setLoading(false);
    }
  }, deps);

  useEffect(() => { run(); }, [run]);
  return { data, loading, error, refetch: run };
}
