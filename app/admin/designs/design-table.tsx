"use client";
// 디자인 표 (Figma ADMIN 02 ④)
// 열: 디자인(썸네일 64) · 제목 · 등록일 · 수정일 · 조회 · 찜 · 공개 · 관리
// - 공개 스위치: 켜짐 = 공개, 꺼짐 = 숨김. 검수 대기 디자인을 켜면 바로 공개(검수 승인)돼요.
//   누르는 즉시 화면을 먼저 바꾸고(낙관적 업데이트), 서버가 실패하면 원래대로 돌려요.
// - 줄 아무 곳이나 누르면 수정 화면으로. 버튼 · 스위치는 줄 클릭과 겹치지 않게 처리했어요.
import Image from "next/image";
import { Eye, Heart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { useConfirm } from "@/components/admin/confirm";
import { Switch } from "@/components/admin/switch";
import { EmptyState, Table, Td, Th, Tr } from "@/components/admin/table";
import { notify } from "@/components/admin/toast";
import { Badge, Button, buttonClass } from "@/components/admin/ui";
import type { AdminDesignRow } from "@/lib/data/admin-designs";
import { STATUS_LABELS, STATUS_TONE, type DesignStatus } from "@/lib/design-status";
import { formatYmd } from "@/lib/format-date";
import { deleteDesign, setDesignStatus } from "./actions";

export function DesignTable({ rows, emptyText }: { rows: AdminDesignRow[]; emptyText: string }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [, startTransition] = useTransition();
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());

  // useOptimistic: 서버 응답을 기다리지 않고 화면에 먼저 반영해요. 작업이 끝나면 서버의 실제 값으로 돌아가요.
  const [optimisticRows, applyStatus] = useOptimistic(rows, (state, change: { id: string; status: DesignStatus }) =>
    state.map((row) => (row.id === change.id ? { ...row, status: change.status } : row)),
  );

  const markBusy = (id: string, busy: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });

  function toggle(row: AdminDesignRow, on: boolean) {
    const status: DesignStatus = on ? "approved" : "hidden";
    markBusy(row.id, true);
    startTransition(async () => {
      applyStatus({ id: row.id, status });
      const result = await setDesignStatus(row.id, status);
      markBusy(row.id, false);
      if (result.ok) notify.success(on ? (row.status === "pending" ? "검수 승인하고 공개했어요" : "공개로 바꿨어요") : "숨김 처리했어요");
      else notify.error(result.error);
    });
  }

  async function remove(row: AdminDesignRow) {
    await confirm({
      title: "정말 삭제하시겠습니까?",
      description: (
        <>
          「{row.title}」 디자인과 사진 파일이 함께 지워지고 되돌릴 수 없어요.
          <br />
          잠시 내리기만 하려면 공개 스위치를 끄세요.
        </>
      ),
      confirmLabel: "삭제",
      danger: true,
      action: async () => {
        const result = await deleteDesign(row.id);
        if (result.ok) notify.error("디자인을 삭제했어요"); // A0 규칙: 삭제 완료는 빨간 토스트
        else notify.error(result.error);
      },
    });
  }

  if (optimisticRows.length === 0) return <EmptyState>{emptyText}</EmptyState>;

  return (
    <>
      {/* 폰(768px 미만): 표 대신 카드 목록 — 썸네일 · 제목 · 날짜 · 공개 스위치 · 수정/삭제 */}
      <ul className="flex flex-col gap-3 md:hidden">
        {optimisticRows.map((row) => {
          const href = `/admin/designs/${row.id}`;
          return (
            <li key={row.id} className="rounded-xl border border-a-line bg-a-base p-4">
              <div className="flex gap-3">
                <Link href={href} className="size-20 shrink-0 overflow-hidden rounded-lg bg-a-muted">
                  {row.thumbnailUrl && (
                    <Image src={row.thumbnailUrl} alt="" width={80} height={80} sizes="80px" className="size-full object-cover" />
                  )}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  {(row.status === "pending" || row.status === "rejected") && (
                    <Badge tone={STATUS_TONE[row.status]} className="mb-1 w-fit">
                      {STATUS_LABELS[row.status]}
                    </Badge>
                  )}
                  <Link href={href} className="line-clamp-2 text-base leading-6 font-bold">
                    {row.title}
                  </Link>
                  <p className="mt-1 text-[13px] leading-5 text-a-fg-tertiary tabular-nums">
                    등록 {formatYmd(row.createdAt)} · 수정 {formatYmd(row.updatedAt)}
                  </p>
                  <Counts views={row.viewCount} saves={row.saveCount} className="mt-1" />
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 border-t border-a-line pt-3">
                <span className="text-sm text-a-fg-secondary">공개</span>
                <Switch
                  checked={row.status === "approved"}
                  disabled={busyIds.has(row.id)}
                  onChange={(on) => toggle(row, on)}
                  label={`${row.title} 공개`}
                />
                <div className="ml-auto flex gap-1.5">
                  <Link href={href} className={buttonClass("secondary", "s")}>
                    수정
                  </Link>
                  <Button variant="danger" size="s" onClick={() => remove(row)}>
                    삭제
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

    <Table className="hidden md:block">
      <thead>
        <tr>
          <Th className="w-[104px]">디자인</Th>
          <Th>제목</Th>
          <Th className="w-[140px]">등록일</Th>
          <Th className="w-[140px]">수정일</Th>
          <Th className="w-[120px]">조회 · 찜</Th>
          <Th className="w-[92px]">공개</Th>
          <Th className="w-[164px]">관리</Th>
        </tr>
      </thead>
      <tbody>
        {optimisticRows.map((row) => {
          const href = `/admin/designs/${row.id}`;
          return (
            <Tr key={row.id} onClick={() => router.push(href)} className="cursor-pointer transition-colors hover:bg-a-subtle">
              <Td>
                <div className="size-16 overflow-hidden rounded-lg bg-a-muted">
                  {row.thumbnailUrl && (
                    <Image src={row.thumbnailUrl} alt="" width={64} height={64} sizes="64px" className="size-full object-cover" />
                  )}
                </div>
              </Td>
              <Td className="max-w-0">
                <div className="flex items-center gap-2">
                  {/* 공개 · 숨김은 스위치로 보이니까, 검수 대기 · 반려만 배지로 표시해요. */}
                  {(row.status === "pending" || row.status === "rejected") && <Badge tone={STATUS_TONE[row.status]}>{STATUS_LABELS[row.status]}</Badge>}
                  <Link href={href} onClick={(e) => e.stopPropagation()} className="truncate font-bold hover:underline">
                    {row.title}
                  </Link>
                </div>
              </Td>
              <Td className="whitespace-nowrap text-a-fg-secondary tabular-nums">{formatYmd(row.createdAt)}</Td>
              <Td className="whitespace-nowrap text-a-fg-secondary tabular-nums">{formatYmd(row.updatedAt)}</Td>
              <Td>
                <Counts views={row.viewCount} saves={row.saveCount} />
              </Td>
              <Td>
                <Switch
                  checked={row.status === "approved"}
                  disabled={busyIds.has(row.id)}
                  onChange={(on) => toggle(row, on)}
                  label={`${row.title} 공개`}
                />
              </Td>
              <Td>
                <div className="flex gap-1.5">
                  <Link href={href} onClick={(e) => e.stopPropagation()} className={buttonClass("secondary", "s")}>
                    수정
                  </Link>
                  <Button
                    variant="danger"
                    size="s"
                    onClick={(e) => {
                      e.stopPropagation();
                      remove(row);
                    }}
                  >
                    삭제
                  </Button>
                </div>
              </Td>
            </Tr>
          );
        })}
      </tbody>
    </Table>
    </>
  );
}

// 조회수(눈) · 찜 수(하트)
function Counts({ views, saves, className = "" }: { views: number; saves: number; className?: string }) {
  return (
    <span className={`flex items-center gap-3 text-sm leading-5 whitespace-nowrap text-a-fg-secondary tabular-nums ${className}`}>
      <span className="flex items-center gap-1" title="조회수">
        <Eye size={15} strokeWidth={1.75} aria-hidden />
        <span className="sr-only">조회</span>
        {views.toLocaleString("ko-KR")}
      </span>
      <span className="flex items-center gap-1" title="찜 수">
        <Heart size={15} strokeWidth={1.75} aria-hidden />
        <span className="sr-only">찜</span>
        {saves.toLocaleString("ko-KR")}
      </span>
    </span>
  );
}
