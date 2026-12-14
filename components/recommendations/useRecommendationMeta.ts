import { useState, useEffect, useCallback } from 'react';
import { useActiveAccount } from '@/lib/useActiveAccount';
import { getRecommendationMeta } from '@/lib/recommendations-api';
import { DEFAULT_RECOMMENDATION_META } from './defaultMeta';
import type { Meta } from '@/lib/types/recommendation';

export function useRecommendationMeta() {
  const { account, loading: accountLoading } = useActiveAccount();
  const [meta, setMeta] = useState<Meta | null>(DEFAULT_RECOMMENDATION_META);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMeta = useCallback(async () => {
    if (accountLoading) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getRecommendationMeta(account?.id ?? null);
      setMeta(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load recommendation metadata';
      setError(msg);
      setMeta((prev) => prev ?? DEFAULT_RECOMMENDATION_META);
    } finally {
      setLoading(false);
    }
  }, [account, accountLoading]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchMeta();
    });
    return () => {
      active = false;
    };
  }, [fetchMeta]);

  return {
    meta,
    loading,
    error,
    refreshMeta: fetchMeta,
    currencySymbol: meta?.currency?.symbol || '₹',
  };
}
