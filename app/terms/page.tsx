// 이용약관 (/terms) · Figma SCREEN 16
// ⚠️ 초안이에요. 운영 정보(lib/legal.ts)를 채우고, 오픈 전에 한 번 더 확인해 주세요.
import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc } from "@/components/legal-doc";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "이용약관" };

export default function TermsPage() {
  return (
    <LegalDoc
      title="이용약관"
      intro={<p>이 약관은 운영자 {LEGAL.operator}(이하 ‘운영자’)가 제공하는 네일 디자인 참고 서비스 ‘네일리(Naily)’의 이용 조건을 정합니다.</p>}
      sections={[
        {
          title: "1. 서비스 내용",
          body: <p>네일 디자인 사진을 찾아보고, 마음에 드는 디자인을 찜해 두었다가 네일샵에서 보여줄 수 있는 서비스를 무료로 제공합니다.</p>,
        },
        {
          title: "2. 회원가입과 탈퇴",
          body: (
            <ul>
              <li>카카오 계정으로 처음 로그인하면 회원으로 가입됩니다.</li>
              <li>회원은 언제든지 내 정보 화면에서 탈퇴할 수 있으며, 탈퇴하면 찜 기록이 즉시 삭제됩니다.</li>
            </ul>
          ),
        },
        {
          title: "3. 이용자의 의무",
          body: (
            <ul>
              <li>다른 사람의 계정을 사용하거나, 서비스 운영을 방해하는 행위를 해서는 안 됩니다.</li>
              <li>
                서비스의 사진을 사진 제공자의 허락 없이 저장 · 복제하거나, 다른 곳에 다시 게시 · 배포해서는 안 됩니다. 사진의
                저작권은 각 사진 제공자에게 있습니다.
              </li>
            </ul>
          ),
        },
        {
          title: "4. 게시물과 저작권",
          body: (
            <p>
              서비스에 실린 디자인 사진은 제공자의 동의를 받아 게시하며, 출처를 함께 표시합니다. 사진의 저작권은 제공자에게 있으며,
              서비스는 사진을 보호하기 위해 사진 저장 기능을 제한합니다. 사진은 찜하기와 네일샵에서 보여주기 기능으로 이용해
              주세요. 권리 침해가 의심되는 사진은 문의 창구로 알려 주시면 확인 후 바로 내리겠습니다.
            </p>
          ),
        },
        {
          title: "5. 서비스 변경 · 중단",
          body: <p>서비스 내용은 운영 사정에 따라 바뀌거나 중단될 수 있으며, 중요한 변경은 공지사항으로 미리 알려 드립니다.</p>,
        },
        {
          title: "6. 책임의 한계",
          body: <p>운영자는 디자인 참고용 정보를 제공하며, 실제 시술 결과나 네일샵과의 거래에 대해서는 책임지지 않습니다.</p>,
        },
        {
          title: "7. 문의",
          body: (
            <p>
              {LEGAL.contact} · 개인정보 처리에 관한 내용은{" "}
              <Link href="/privacy" className="text-fg underline underline-offset-2">
                개인정보처리방침
              </Link>
              을 확인해 주세요.
            </p>
          ),
        },
      ]}
    />
  );
}
