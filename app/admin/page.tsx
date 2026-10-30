// 관리자 홈 (/admin). 다음 단계에서 디자인 등록·관리 메뉴가 여기에 연결돼요.
export default function AdminHome() {
  return (
    <section>
      <h1 className="text-xl font-bold">관리자 홈</h1>
      <p className="mt-2 text-sm text-zinc-500">로그인과 관리자 권한 확인이 정상적으로 됐어요. 🎉</p>
      <ul className="mt-6 flex flex-col gap-2 text-sm">
        <li className="rounded-lg border border-dashed border-zinc-300 px-4 py-3 text-zinc-400 dark:border-zinc-700">
          디자인 등록 (다음 단계에서 만들어요)
        </li>
        <li className="rounded-lg border border-dashed border-zinc-300 px-4 py-3 text-zinc-400 dark:border-zinc-700">
          디자인 관리·승인 (다음 단계에서 만들어요)
        </li>
      </ul>
    </section>
  );
}
