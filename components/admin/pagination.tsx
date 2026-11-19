// 페이지 번호 (목록 공통) — ‹ 1 2 3 4 5 ›
// 링크로 만들어서 새로고침 · 뒤로가기에도 페이지가 유지돼요.
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({ page, totalPages, hrefFor }: { page: number; totalPages: number; hrefFor: (page: number) => string }) {
  if (totalPages <= 1) return null;

  // 현재 페이지를 가운데에 두고 최대 5개 번호를 보여줘요.
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => start + i);

  const arrow = "flex size-10 items-center justify-center rounded-lg text-a-fg-secondary hover:bg-a-muted";
  const disabled = "flex size-10 items-center justify-center text-a-line-strong";

  return (
    <nav aria-label="페이지" className="mt-8 flex items-center justify-center gap-1">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} aria-label="이전 페이지" className={arrow}>
          <ChevronLeft size={20} strokeWidth={1.75} aria-hidden />
        </Link>
      ) : (
        <span className={disabled} aria-hidden>
          <ChevronLeft size={20} strokeWidth={1.75} />
        </span>
      )}
      {pages.map((p) => (
        <Link
          key={p}
          href={hrefFor(p)}
          aria-current={p === page ? "page" : undefined}
          className={`flex h-10 min-w-10 items-center justify-center rounded-lg px-2 text-base tabular-nums ${
            p === page ? "bg-a-inverse font-bold text-a-fg-inverse" : "text-a-fg-secondary hover:bg-a-muted"
          }`}
        >
          {p}
        </Link>
      ))}
      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} aria-label="다음 페이지" className={arrow}>
          <ChevronRight size={20} strokeWidth={1.75} aria-hidden />
        </Link>
      ) : (
        <span className={disabled} aria-hidden>
          <ChevronRight size={20} strokeWidth={1.75} />
        </span>
      )}
    </nav>
  );
}
