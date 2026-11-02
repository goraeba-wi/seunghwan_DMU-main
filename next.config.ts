import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // /z-day 로 들어와도 public/z-day/index.html 게임을 보여줌
  // (/z-day/ 는 Next.js 기본 동작으로 /z-day 로 리다이렉트된 뒤 여기서 처리됨)
  async rewrites() {
    return [{ source: "/z-day", destination: "/z-day/index.html" }];
  },
};

export default nextConfig;
