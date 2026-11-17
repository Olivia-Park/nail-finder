"use client";
// 배너 목록의 행 버튼 (순서 ↑↓, 노출/숨김, 수정, 삭제)
import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteBanner, moveBanner, setBannerActive } from "./actions";

type Props = { id: number; title: string; isActive: boolean; isFirst: boolean; isLast: boolean };

export function BannerRowActions({ id, title, isActive, isFirst, isLast }: Props) {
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
    if (window.confirm(`「${title}」 배너를 삭제할까요?\n\n이미지 파일까지 지워지고 되돌릴 수 없어요.`)) run(() => deleteBanner(id));
  }

  const button = "rounded-md border border-zinc-300 px-2 py-1 text-xs disabled:opacity-40 dark:border-zinc-700";

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-1">
        <button type="button" aria-label="위로" disabled={pending || isFirst} onClick={() => run(() => moveBanner(id, -1))} className={button}>
          ↑
        </button>
        <button type="button" aria-label="아래로" disabled={pending || isLast} onClick={() => run(() => moveBanner(id, 1))} className={button}>
          ↓
        </button>
        <button type="button" disabled={pending} onClick={() => run(() => setBannerActive(id, !isActive))} className={button}>
          {isActive ? "숨김" : "노출"}
        </button>
        <Link href={`/admin/banners/${id}`} className={button}>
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
      {error && <span className="max-w-60 text-right text-[11px] text-red-600">{error}</span>}
    </div>
  );
}
