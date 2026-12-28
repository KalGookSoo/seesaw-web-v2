import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // 배포 서버에서 npm install 없이 실행할 수 있도록 필요한 파일만 모은 서버를 .next/standalone에 만든다.
  output: 'standalone'
  // /api 요청은 app/api/[...path]/route.ts가 인증 쿠키를 Bearer 토큰으로 변환하여 전달한다.
};

export default withNextIntl(nextConfig);
