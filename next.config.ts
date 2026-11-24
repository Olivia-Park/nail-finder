import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // 개발 중(npm run dev)에만 보이는 Next.js 개발 도구 버튼("N", "1 Issue")의 위치.
  // 기본값(왼쪽 아래)은 관리자 사이드바의 로그아웃 버튼을 가려서 오른쪽 아래로 옮겨요. 배포된 사이트에는 안 보여요.
  devIndicators: { position: "bottom-right" },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // next/image가 외부 이미지를 최적화할 수 있도록 허용할 주소.
  // 아무 사이트나 허용하면 남의 이미지를 우리 서버로 변환해 주는 통로가 될 수 있어서,
  // Supabase Storage의 공개 이미지 경로만 열어요.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      // 카카오 프로필 사진 (k.kakaocdn.net, img1.kakaocdn.net 등)
      { protocol: "https", hostname: "**.kakaocdn.net" },
    ],
  },
};

export default nextConfig;
