import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 메인 첫 화면 사진은 60 (용량 줄이기), 나머지는 기본 75
  images: { qualities: [60, 75] },
  // /z-day 로 들어와도 public/z-day/index.html 게임을 보여줌
  // (/z-day/ 는 Next.js 기본 동작으로 /z-day 로 리다이렉트된 뒤 여기서 처리됨)
  async rewrites() {
    return [{ source: "/z-day", destination: "/z-day/index.html" }];
  },
};

export default nextConfig;
