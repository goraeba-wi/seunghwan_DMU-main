import type { MetadataRoute } from "next";
import { siteDescription } from "./site";

// /manifest.webmanifest 로 제공됨 (안드로이드 홈 화면 추가 시 이름·아이콘)
// 아이콘 원본: tools/logo/ (python tools/logo/build_icons.py 로 다시 생성)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Z-DAY",
    short_name: "Z-DAY",
    description: siteDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#0b0708",
    theme_color: "#0b0708",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
