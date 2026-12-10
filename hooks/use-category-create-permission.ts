'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { authorizedFetch } from '@/lib/api-fetch';

export function useCategoryCreatePermission(categoryId: string) {
  const { isAuthenticated, user } = useAuth();
  const [result, setResult] = useState<{ key: string; allowed: boolean } | null>(null);
  const key = `${categoryId}:${isAuthenticated}:${user?.username ?? ''}:${user?.authorities?.join(',') ?? ''}`;

  useEffect(() => {
    if (!isAuthenticated || !user || !categoryId) return;
    const controller = new AbortController();
    async function check() {
      try {
        const response = await authorizedFetch(`/api/categories/${encodeURIComponent(categoryId)}/capabilities`, { signal: controller.signal });
        if (!response.ok) throw new Error('권한 조회 실패');
        const { canCreate } = await response.json() as { canCreate: boolean };
        if (!controller.signal.aborted) setResult({ key, allowed: canCreate === true });
      } catch {
        if (!controller.signal.aborted) setResult({ key, allowed: false });
      }
    }
    void check();
    return () => controller.abort();
  }, [categoryId, isAuthenticated, user, key]);

  return { canCreate: Boolean(isAuthenticated && result?.key === key && result.allowed), loading: Boolean(isAuthenticated && user && result?.key !== key) };
}
