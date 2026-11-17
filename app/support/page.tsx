// 후원하기 (Figma SCREEN 08) · /support
// 아이콘 → 인사말 → 카카오페이 후원 버튼을 화면 가운데에 세로로 배치한 단순한 구조예요.
// 문구는 자주 바뀌지 않아서 코드에 직접 적어 뒀어요. 바꾸고 싶으면 MESSAGE만 고치면 돼요.
import type { Metadata } from "next";
import Image from "next/image";
import { SiteHeader } from "@/components/site-header";
import { KakaoPaySupport } from "@/components/support/kakaopay-support";

export const metadata: Metadata = {
  title: "후원하기",
  description: "Naily를 응원해 주세요. 소중한 후원금은 개발과 운영에 쓰여요.",
};

// 문단마다 배열 하나, 그 안의 줄마다 문자열 하나 (모바일에서 어색하게 끊기지 않도록 의미 단위로 나눔)
const MESSAGE = [
  ["안녕하세요, 개발자 Olivia입니다.", "\"Naily\"는 네일을 사랑하는 모든 분들에게", "도움이 되고자 만들어졌습니다."],
  [
    "소중한 후원금은 개발 및 운영비에 쓰이며,",
    "혼자 개발하는 저에게 큰 힘이 됩니다.",
    "앞으로 더욱 더 친절하고 유용한 서비스가 되도록",
    "노력하겠습니다. 감사합니다!😊🍀",
  ],
];

export default function SupportPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex min-h-[calc(100dvh-56px)] flex-col items-center justify-center gap-6 px-6 pb-12 lg:min-h-[calc(100dvh-72px)]">
        {/* Naily 아이콘 80×80 · radius 20 · 검정 배경과 구분되도록 1px 테두리 */}
        <div className="size-20 overflow-hidden rounded-[20px] border border-line bg-elevated">
          <Image src="/icons/icon-192.png" alt="" width={192} height={192} className="size-full" />
        </div>
        <div className="flex max-w-[480px] flex-col gap-[26px] text-center text-base leading-[26px]">
          {MESSAGE.map((paragraph, i) => (
            <p key={i}>
              {paragraph.map((line, j) => (
                <span key={j} className="block">
                  {line}
                </span>
              ))}
            </p>
          ))}
        </div>
        <div className="w-full max-w-[342px] lg:max-w-none lg:w-auto">
          <KakaoPaySupport />
        </div>
      </main>
    </>
  );
}
