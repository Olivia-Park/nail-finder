// 웹 앱 매니페스트: 휴대폰에서 "홈 화면에 추가"를 했을 때 앱처럼 보이게 하는 정보예요.
// (앱 이름, 아이콘, 테마 색, 주소창 없이 열기 등)
import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name} ${SITE.nameKo}`,
    short_name: SITE.name,
    description: SITE.tagline,
    start_url: "/",
    display: "standalone", // 주소창 없이 앱처럼 열려요.
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
