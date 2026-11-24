"use client";
// 공지 표 (Figma ADMIN 04)
// - 순서: 고정 공지 → 검정 [고정] · 예약 공지 → 파란 [예약] · 나머지 → 1, 2, 3… (저장하지 않고 화면에서 계산)
// - 등록일: 예약 공지는 게시 예정 시각(파란 글씨)
// - 공개 스위치: 바꾸는 즉시 저장. 예약 공지는 비활성(예약 시각이 되면 자동으로 켜짐)
// - 관리: ⋯ 메뉴 → 고정하기/고정 해제 · URL 복사 · 수정하기 · 삭제하기
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { useConfirm } from "@/components/admin/confirm";
import { MoreMenu } from "@/components/admin/more-menu";
import { Switch } from "@/components/admin/switch";
import { EmptyState, Table, Td, Th, Tr } from "@/components/admin/table";
import { notify } from "@/components/admin/toast";
import { Badge } from "@/components/admin/ui";
import type { AdminNoticeRow } from "@/lib/data/admin-notices";
import { formatNoticeDate, formatNoticeDateTime } from "@/lib/notice-format";
import { deleteNotice, setNoticePinned, setNoticePublished } from "./actions";

export function NoticeTable({ notices }: { notices: AdminNoticeRow[] }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [, startTransition] = useTransition();
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());

  // 화면 먼저 바꾸기(낙관적 업데이트). 서버 작업이 끝나면 실제 값으로 돌아가요.
  const [rows, applyChange] = useOptimistic(notices, (state, change: { id: number } & Partial<AdminNoticeRow>) =>
    state.map((row) => (row.id === change.id ? { ...row, ...change } : row)),
  );

  const markBusy = (id: number, busy: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });

  function run(id: number, change: Partial<AdminNoticeRow>, action: () => Promise<{ ok: true } | { ok: false; error: string }>, success: string) {
    markBusy(id, true);
    startTransition(async () => {
      applyChange({ id, ...change });
      const result = await action();
      markBusy(id, false);
      if (result.ok) notify.success(success);
      else notify.error(result.error);
    });
  }

  async function copyUrl(row: AdminNoticeRow) {
    const url = `${window.location.origin}/notice?open=${row.id}`;
    try {
      await navigator.clipboard.writeText(url);
      if (!row.isPublished || row.isScheduled) notify.info("링크를 복사했어요. 아직 사용자에게 보이지 않는 공지예요");
      else notify.success("링크를 복사했어요");
    } catch {
      notify.error("링크를 복사하지 못했어요. 브라우저의 클립보드 권한을 확인해 주세요");
    }
  }

  async function remove(row: AdminNoticeRow) {
    await confirm({
      title: "정말 삭제하시겠습니까?",
      description: `「${row.title}」 공지와 첨부 이미지가 함께 지워지고 되돌릴 수 없어요.`,
      confirmLabel: "삭제",
      danger: true,
      action: async () => {
        const result = await deleteNotice(row.id);
        if (result.ok) notify.error("공지사항을 삭제했어요"); // A0 규칙: 삭제 완료는 빨간 토스트
        else notify.error(result.error);
      },
    });
  }

  if (rows.length === 0) return <EmptyState>아직 공지사항이 없어요. [+ 작성]으로 첫 공지를 올려 보세요.</EmptyState>;

  // 순서 번호: 고정 · 예약을 뺀 공지에 최신순으로 1부터 (예약이 게시되면 자동으로 번호가 생겨요)
  let order = 0;
  const numbers = new Map(rows.filter((r) => !r.isPinned && !r.isScheduled).map((r) => [r.id, ++order]));

  return (
    <Table>
      <thead>
        <tr>
          <Th className="w-[92px]">순서</Th>
          <Th>제목</Th>
          <Th className="w-[200px]">등록일</Th>
          <Th className="w-[140px]">수정일</Th>
          <Th className="w-[92px]">공개</Th>
          <Th className="w-[84px]">관리</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const href = `/admin/notices/${row.id}`;
          return (
            <Tr key={row.id} onClick={() => router.push(href)} className="cursor-pointer transition-colors hover:bg-a-subtle">
              <Td>
                {row.isPinned ? <Badge tone="inverse">고정</Badge> : row.isScheduled ? <Badge tone="info">예약</Badge> : <span className="tabular-nums text-a-fg-secondary">{numbers.get(row.id)}</span>}
              </Td>
              <Td className="max-w-0">
                <Link href={href} onClick={(e) => e.stopPropagation()} className="block truncate font-bold hover:underline">
                  {row.title}
                </Link>
              </Td>
              <Td className={`whitespace-nowrap tabular-nums ${row.isScheduled ? "text-a-info" : "text-a-fg-secondary"}`}>
                {row.isScheduled ? `${formatNoticeDateTime(row.publishedAt)} 예정` : formatNoticeDate(row.publishedAt)}
              </Td>
              <Td className="whitespace-nowrap text-a-fg-secondary tabular-nums">{formatNoticeDate(row.updatedAt)}</Td>
              <Td>
                <Switch
                  checked={row.isPublished && !row.isScheduled}
                  disabled={row.isScheduled || busyIds.has(row.id)}
                  onChange={(on) => run(row.id, { isPublished: on }, () => setNoticePublished(row.id, on), on ? "공개로 바꿨어요" : "비공개로 바꿨어요")}
                  label={row.isScheduled ? `${row.title} 공개 (예약 시각에 자동 공개)` : `${row.title} 공개`}
                />
              </Td>
              <Td onClick={(e) => e.stopPropagation()}>
                <MoreMenu
                  label={`${row.title} 관리`}
                  items={[
                    {
                      label: row.isPinned ? "고정 해제" : "고정하기",
                      disabled: busyIds.has(row.id),
                      onSelect: () =>
                        run(row.id, { isPinned: !row.isPinned }, () => setNoticePinned(row.id, !row.isPinned), row.isPinned ? "고정을 해제했어요" : "상단에 고정했어요"),
                    },
                    { label: "URL 복사", onSelect: () => copyUrl(row) },
                    { label: "수정하기", onSelect: () => router.push(href) },
                    { label: "삭제하기", danger: true, onSelect: () => remove(row) },
                  ]}
                />
              </Td>
            </Tr>
          );
        })}
      </tbody>
    </Table>
  );
}
