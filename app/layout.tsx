import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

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
};

// 휴대폰 상단 상태 표시줄 색 등 화면 관련 설정 (항상 검정 테마)
export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // className의 "dark": 항상 다크 테마로 고정 (globals.css 참고)
    <html lang="ko" className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
