import { cookies } from 'next/headers';

import { APPLICATION_API_BASE_URL } from '@/lib/application-constants';

const ACCESS_TOKEN_COOKIE_NAME = 'SEESAW_ACCESS_TOKEN';

/**
 * 서버 컴포넌트에서 API를 호출할 때 로그인 쿠키의 토큰을 Authorization 헤더로 전달한다.
 * 토큰이 없거나 무효하면 API가 공개 조회를 익명으로 처리한다.
 * 응답이 사용자마다 다르므로 호출부는 캐시를 공유하지 않아야 한다(no-store 또는 revalidate 0).
 */
export async function serverApiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE_NAME)?.value;
  const headers = new Headers(init.headers);
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return fetch(`${APPLICATION_API_BASE_URL}${path}`, { ...init, headers });
}
