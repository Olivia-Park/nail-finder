"use client";
// 공지 목록의 행 버튼 (공개/비공개 전환, 수정, 삭제)
import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteNotice, setNoticePublished } from "./actions";

export function NoticeRowActions({ id, title, isPublished }: { id: number; title: string; isPublished: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  }

  function handleDelete() {
    const message = `「${title}」 공지를 삭제할까요?\n\n본문 이미지까지 지워지고 되돌릴 수 없어요.\n잠시 내리기만 하려면 "비공개"를 쓰세요.`;
    if (window.confirm(message)) run(() => deleteNotice(id));
  }

  const button = "rounded-md border border-zinc-300 px-2 py-1 text-xs disabled:opacity-50 dark:border-zinc-700";

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-1">
        <button type="button" disabled={pending} onClick={() => run(() => setNoticePublished(id, !isPublished))} className={button}>
          {isPublished ? "비공개" : "공개"}
        </button>
        <Link href={`/admin/notices/${id}`} className={button}>
          수정
        </Link>
        <button
          type="button"
          disabled={pending}
          onClick={handleDelete}
          className={`${button} border-red-300 text-red-700 dark:border-red-900 dark:text-red-300`}
        >
          삭제
        </button>
      </div>
      {pending && <span className="text-[11px] text-zinc-500">처리 중…</span>}
      {error && <span className="text-[11px] text-red-600">{error}</span>}
    </div>
  );
}
