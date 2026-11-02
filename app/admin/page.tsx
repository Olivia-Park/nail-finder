// 관리자 홈 (/admin): 지금은 디자인 목록으로 바로 보내요.
// 나중에 "오늘 등록 수, 검수 대기 수, 신규 회원" 같은 요약 대시보드를 여기에 만들 수 있어요.
import { redirect } from "next/navigation";

export default function AdminHome() {
  redirect("/admin/designs");
}
