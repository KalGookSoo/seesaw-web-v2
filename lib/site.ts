import { cache } from 'react';

import type { SiteResponse } from '@/types/site';
import { APPLICATION_API_BASE_URL } from '@/lib/application-constants';

export const getCurrentSite = cache(async (domainName: string): Promise<SiteResponse> => {
  const response = await fetch(`${APPLICATION_API_BASE_URL}/sites/by-domain/${encodeURIComponent(domainName)}`, {
    headers: {
      Accept: 'application/json'
    },
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`사이트 컨텍스트를 조회할 수 없습니다. status=${response.status}, domainName=${domainName}`);
  }

  return response.json();
});

export const getSiteContext = cache(async (domainName: string): Promise<SiteResponse> => {
  const response = await fetch(`${APPLICATION_API_BASE_URL}/sites/by-domain/${encodeURIComponent(domainName)}/context`, {
    headers: {
      Accept: 'application/json'
    },
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`사이트 컨텍스트를 조회할 수 없습니다. status=${response.status}, domainName=${domainName}`);
  }

  return response.json();
});
