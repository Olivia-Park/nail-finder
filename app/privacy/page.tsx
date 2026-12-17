// 개인정보처리방침 (/privacy) · Figma SCREEN 16
// 회원 정보를 받으면 누구나 볼 수 있게 공개해야 해요. (개인정보 보호법 제30조)
// ⚠️ 초안이에요. 운영 정보(lib/legal.ts)를 채우고, 오픈 전에 한 번 더 확인해 주세요.
import type { Metadata } from "next";
import { LegalDoc } from "@/components/legal-doc";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "개인정보처리방침" };

export default function PrivacyPage() {
  return (
    <LegalDoc
      title="개인정보처리방침"
      intro={
        <p>
          ‘네일리(Naily)’ 운영자 {LEGAL.operator}(이하 ‘운영자’)는 이용자의 개인정보를 소중히 다루며, 「개인정보 보호법」에 따라 아래와 같이
          처리합니다.
        </p>
      }
      sections={[
        {
          title: "1. 수집하는 개인정보",
          body: (
            <ul>
              <li>카카오 로그인 시 카카오로부터: 닉네임(필수), 프로필 사진 · 이메일(선택 — 동의한 경우에만)</li>
              <li>서비스 이용 중 생성: 찜한 디자인 기록, 로그인 · 접속 기록</li>
              <li>로그인하지 않은 방문자: 방문 통계를 위한 임의의 방문자 번호(브라우저 저장소에 보관, 개인을 알아볼 수 없음)</li>
            </ul>
          ),
        },
        {
          title: "2. 이용 목적",
          body: (
            <ul>
              <li>회원 식별과 로그인 유지</li>
              <li>찜한 디자인 저장 · 표시</li>
              <li>문의 응대, 공지 전달</li>
              <li>서비스 개선을 위한 통계(개인을 알아볼 수 없는 형태로만 사용)</li>
            </ul>
          ),
        },
        {
          title: "3. 보관 기간과 파기",
          body: (
            <>
              <p>회원 탈퇴 시 회원 정보와 찜 기록을 즉시 삭제합니다. 단, 법령에 따라 보관이 필요한 정보는 해당 기간 동안 보관합니다.</p>
              <p>전자 파일은 복구할 수 없는 방법으로 삭제합니다.</p>
            </>
          ),
        },
        {
          title: "4. 제3자 제공",
          body: <p>운영자는 이용자의 개인정보를 외부에 제공하지 않습니다. 법령에 따른 요청이 있는 경우는 예외로 합니다.</p>,
        },
        {
          title: "5. 처리 위탁 · 국외 이전",
          body: (
            <ul>
              <li>Supabase Inc. — 회원 · 찜 데이터 저장 (서버 위치: 해외)</li>
              <li>Vercel Inc. — 웹사이트 호스팅 (서버 위치: 해외)</li>
              <li>Kakao Corp. — 카카오 로그인(본인 확인)</li>
            </ul>
          ),
        },
        {
          title: "6. 이용자의 권리",
          body: (
            <p>
              이용자는 언제든지 내 정보 화면에서 회원 탈퇴로 개인정보 삭제를 요청할 수 있고(탈퇴하면 카카오 계정 연결도 함께 끊어요), 열람 · 정정 · 처리 정지는 아래 문의
              창구로 요청할 수 있습니다. 카카오 계정 연결은 카카오톡 &gt; 설정 &gt; 카카오계정 &gt; 연결된 서비스 관리에서도 끊을 수
              있습니다.
            </p>
          ),
        },
        {
          title: "7. 개인정보 보호책임자",
          body: (
            <p>
              보호책임자: {LEGAL.privacyOfficer}
              <br />
              문의: {LEGAL.contact}
            </p>
          ),
        },
        {
          title: "8. 변경 안내",
          body: <p>이 방침이 바뀌면 시행 7일 전부터 공지사항으로 알려 드립니다.</p>,
        },
      ]}
    />
  );
}
