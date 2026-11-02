"use client";
// 리스트의 각 행에 붙는 버튼들 (공개/숨김 전환, 수정, 삭제)
import Link from "next/link";
import { useState, useTransition } from "react";
import type { DesignStatus } from "@/lib/design-status";
import { deleteDesign, setDesignStatus } from "./actions";

export function RowActions({ id, title, status }: { id: string; title: string; status: DesignStatus }) {
  // useTransition: 서버 액션이 끝날 때까지 버튼을 "처리 중" 상태로 표시해요.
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
    const message = `「${title}」을(를) 완전히 삭제할까요?\n\n이미지 파일까지 지워지고 되돌릴 수 없어요.\n잠시 내리기만 하려면 "숨김"을 쓰세요.`;
    if (window.confirm(message)) run(() => deleteDesign(id));
  }

  const button = "rounded-md border border-zinc-300 px-2 py-1 text-xs disabled:opacity-50 dark:border-zinc-700";

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-1">
        {status === "approved" ? (
          <button type="button" disabled={pending} onClick={() => run(() => setDesignStatus(id, "hidden"))} className={button}>
            숨김
          </button>
        ) : (
          <button type="button" disabled={pending} onClick={() => run(() => setDesignStatus(id, "approved"))} className={button}>
            공개
          </button>
        )}
        <Link href={`/admin/designs/${id}`} className={button}>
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
