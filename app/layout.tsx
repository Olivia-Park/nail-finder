import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { LoginSheet } from "@/components/session/login-sheet";
import { SessionBootstrap } from "@/components/session/session-bootstrap";
import { SEARCH_INDEXING } from "@/lib/indexing";
import { SiteToaster } from "@/components/site-toast";
import { ImageProtection } from "@/components/image-protection";
import { THEME_SCRIPT, ThemeSync } from "@/components/theme";
import { VisitTracker } from "@/components/visit-tracker";
import { SITE, SITE_VERIFICATION } from "@/lib/site";
import { notoSansKr } from "./fonts";
import "./globals.css";

// 공유 미리보기 이미지 등 "상대 주소"를 완전한 주소로 바꿀 때 기준이 되는 사이트 주소.
// Vercel이 배포할 때 실제 도메인을 환경변수로 알려줘요. 내 컴퓨터에서는 localhost를 써요.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // template: 각 페이지 제목 뒤에 " | Naily"가 자동으로 붙어요. 예) "버건디 하트 | Naily"
  title: {
    default: `${SITE.name} ${SITE.nameKo} · 네일 디자인 찾기`,
    template: `%s | ${SITE.name}`,
  },
  description: `${SITE.tagline}. 색상, 모양, 기법으로 원하는 네일 디자인을 쉽게 찾아요.`,
  openGraph: {
    siteName: `${SITE.name} ${SITE.nameKo}`,
    locale: "ko_KR",
    type: "website",
  },
  // 구글 · 네이버 사이트 주인 확인 태그 (lib/site.ts의 SITE_VERIFICATION에 코드를 넣으면 붙어요)
  verification: {
    ...(SITE_VERIFICATION.google ? { google: SITE_VERIFICATION.google } : {}),
    ...(SITE_VERIFICATION.naver ? { other: { "naver-site-verification": SITE_VERIFICATION.naver } } : {}),
  },
  // 출시 전에는 검색 결과에 나오지 않게 해요. (lib/indexing.ts)
  ...(SEARCH_INDEXING ? {} : { robots: { index: false, follow: false } }),
};

// 휴대폰 상단 상태 표시줄 색 등 화면 관련 설정
// themeColor: 시스템 설정에 맞춰 흰색/검정. 사용자가 메뉴에서 직접 고르면 테마 스크립트가 바꿔요. (components/theme.tsx)
// viewportFit: "cover" → 아이폰 하단 홈바 영역까지 화면을 쓰고, 여백은 env(safe-area-inset-*)로 직접 줘요.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  colorScheme: "light dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // 라이트 · 다크 모드: <head>의 테마 스크립트가 그리기 전에 <html>에 dark 클래스를 붙이거나 떼요.
    // 스크립트가 class를 바꾸기 때문에, 서버가 만든 HTML과 달라도 경고하지 않게 suppressHydrationWarning을 붙여요.
    // (관리자 화면은 모드와 상관없이 항상 흰색 테마 · globals.css 참고)
    <html lang="ko" className={`${notoSansKr.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-canvas text-fg">
        {children}
        <VisitTracker />
        {/* 로그인 상태 · 찜 목록: 본문을 기다리게 하지 않도록 따로 받아서 채워요. (components/session) */}
        <Suspense>
          <SessionBootstrap />
        </Suspense>
        <LoginSheet />
        <SiteToaster />
        <ThemeSync />
        <ImageProtection />
      </body>
    </html>
  );
}
