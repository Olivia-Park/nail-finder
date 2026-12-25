import type { NextConfig } from "next";

// ---------------------------------------------------------------------
// 보안 헤더 (2026-12-24)
// 브라우저에게 "이 사이트에서는 이렇게만 동작해"라고 알려 주는 규칙이에요. 모든 페이지 응답에 붙어요.
//
// CSP(Content-Security-Policy): 어디서 온 스크립트 · 이미지 · 연결만 허용할지 정해요.
//   - 연결(connect): 우리 사이트 + Supabase만. 혹시 나쁜 코드가 끼어들어도 다른 서버로 정보를 보내기 어려워요.
//   - 이미지: 우리 사이트 + Supabase 사진 저장소 + 카카오 프로필 사진 + 미리보기(data/blob)
//   - frame-ancestors 'none': 다른 사이트가 Naily를 자기 화면 안에 몰래 끼워 넣지 못하게 (클릭 유도 공격 방지)
//   - object-src · base-uri: 옛날 플러그인 · 기준 주소 바꿔치기 공격을 막아요.
//   - 'unsafe-inline' 스크립트는 허용해요. Next.js가 페이지에 직접 넣는 스크립트(화면 모드 설정 등)가 있는데,
//     이것까지 막으려면 요청마다 화면을 새로 그려야 해서(nonce 방식) 빠른 화면 표시(cacheComponents)를 포기해야 해요.
//   - 개발 모드(npm run dev)에서는 Next.js 개발 도구가 eval을 써서 'unsafe-eval'을 더해요. 배포된 사이트에는 없어요.
// ---------------------------------------------------------------------
const isDev = process.env.NODE_ENV !== "production";
const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";
const supabaseWs = supabaseOrigin.replace(/^https:/, "wss:");

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseOrigin} https://*.kakaocdn.net`,
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseOrigin} ${supabaseWs}`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // 옛 브라우저용 "끼워 넣기 금지" (frame-ancestors와 같은 뜻)
  { key: "X-Frame-Options", value: "DENY" },
  // 파일 형식을 브라우저가 멋대로 추측하지 않게 (이미지인 척한 스크립트 실행 방지)
  { key: "X-Content-Type-Options", value: "nosniff" },
  // 다른 사이트로 이동할 때 전체 주소 대신 도메인만 알려 줘요. (주소 속 정보 노출 방지)
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // 카메라 · 마이크 · 위치 · 결제 기능을 쓰지 않으니 전부 꺼 둬요.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
  // 항상 https로만 접속 (2년). Vercel도 기본으로 붙이지만 명시해 둬요.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // 응답에 "X-Powered-By: Next.js"를 붙이지 않아요. (어떤 프로그램으로 만들었는지 굳이 알려 주지 않기)
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
