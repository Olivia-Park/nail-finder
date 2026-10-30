import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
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
    ],
  },
};

export default nextConfig;
