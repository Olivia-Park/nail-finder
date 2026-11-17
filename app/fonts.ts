// 글꼴 설정. Figma 디자인과 같은 Noto Sans KR(구글 폰트, 무료)을 써요.
// next/font가 빌드할 때 폰트 파일을 내려받아 우리 사이트에서 직접 제공해요.
// (구글 서버에 매번 요청하지 않아서 빠르고, 개인정보 측면에서도 안전해요)
import { Noto_Sans_KR } from "next/font/google";

export const notoSansKr = Noto_Sans_KR({
  weight: ["400", "500", "700"],
  // 한국어 글자는 아주 많아서 미리 전부 받지 않고, 화면에 필요한 글자 묶음만 받아요.
  preload: false,
  display: "swap",
  variable: "--font-noto-sans-kr",
});
