"use client";
// 배너 표 (Figma ADMIN 08)
// - 순서: 노출 중인 배너에만 1 · 2 · 3, 꺼진 배너는 "—" + 흐리게 · 맨 아래
// - 왼쪽 손잡이(⋮⋮)를 끌어서 위아래로 이동 → 놓는 즉시 저장 + 초록 토스트 (키보드: 손잡이에서 Space → ↑↓ → Space)
// - 노출 스위치: 바로 저장. 이미 3개가 노출 중이면 켜지지 않고 노란 경고 토스트
// - 라이브러리 dnd-kit: 마우스 · 터치 · 키보드로 끌어서 순서 바꾸기를 지원해요.
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowUpRight, GripVertical, Info } from "lucide-react";
import { useConfirm } from "@/components/admin/confirm";
import { Switch } from "@/components/admin/switch";
import { EmptyState, Td, Th } from "@/components/admin/table";
import { notify } from "@/components/admin/toast";
import { Button, buttonClass } from "@/components/admin/ui";
import { MAX_ACTIVE_BANNERS } from "@/lib/banner-rules";
import type { AdminBanner } from "@/lib/data/admin-banners";
import { formatYmd } from "@/lib/format-date";
import { deleteBanner, reorderBanners, setBannerActive } from "./actions";

// 화면 순서 규칙: 노출 중 먼저(순서대로), 꺼진 배너는 아래
const arrange = (list: AdminBanner[]) => [...list.filter((b) => b.isActive), ...list.filter((b) => !b.isActive)];

export function BannerTable({ banners }: { banners: AdminBanner[] }) {
  const confirm = useConfirm();
  const [, startTransition] = useTransition();
  // 끌어서 바꾼 순서를 서버 응답 전에 바로 보여주려고 화면용 목록을 따로 들고 있어요.
  const [items, setItems] = useState(banners);
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());

  // 서버에서 새 목록이 오면(저장 후 새로고침) 화면 목록도 맞춰요.
  useEffect(() => {
    setItems(banners); // eslint-disable-line react-hooks/set-state-in-effect
  }, [banners]);

  const activeCount = items.filter((b) => b.isActive).length;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), // 4px 이상 움직여야 끌기 시작 (클릭과 구분)
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const markBusy = (id: number, busy: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const before = items;
    // 꺼진 배너는 항상 아래에 모이도록 정리한 순서로 저장해요.
    const moved = arrange(arrayMove(items, items.findIndex((b) => b.id === active.id), items.findIndex((b) => b.id === over.id)));
    setItems(moved); // 화면 먼저 바꾸기 (낙관적 업데이트)
    startTransition(async () => {
      const result = await reorderBanners(moved.map((b) => b.id));
      if (result.ok) notify.success("순서를 바꿨어요");
      else {
        setItems(before); // 실패하면 원래 순서로
        notify.error(result.error);
      }
    });
  }

  function toggle(banner: AdminBanner, on: boolean) {
    if (on && activeCount >= MAX_ACTIVE_BANNERS) {
      notify.warning(`노출할 수 있는 배너는 최대 ${MAX_ACTIVE_BANNERS}개예요. 다른 배너의 노출을 먼저 꺼 주세요`);
      return;
    }
    const before = items;
    setItems((prev) => arrange(prev.map((b) => (b.id === banner.id ? { ...b, isActive: on } : b))));
    markBusy(banner.id, true);
    startTransition(async () => {
      const result = await setBannerActive(banner.id, on);
      markBusy(banner.id, false);
      if (result.ok) notify.success(on ? "사이트에 노출했어요" : "노출을 껐어요");
      else {
        setItems(before);
        if (result.error.includes("최대")) notify.warning(result.error);
        else notify.error(result.error);
      }
    });
  }

  async function remove(banner: AdminBanner) {
    await confirm({
      title: "정말 삭제하시겠습니까?",
      description: `「${banner.title}」 배너가 사이트에서도 바로 사라지고, 되돌릴 수 없어요.`,
      confirmLabel: "삭제",
      danger: true,
      action: async () => {
        const result = await deleteBanner(banner.id);
        if (result.ok) notify.error("배너를 삭제했어요"); // A0 규칙: 삭제 완료는 빨간 토스트
        else notify.error(result.error);
      },
    });
  }

  return (
    <>
      {/* 안내 바 */}
      <div className="mb-4 flex items-center gap-3 rounded-xl border border-a-info-line bg-a-info-bg px-5 py-3.5 text-[15px] leading-[22px]">
        <Info size={20} strokeWidth={1.75} className="shrink-0 text-a-info" aria-hidden />
        <p className="flex-1">
          사이트 홈에는 노출을 켠 배너가 최대 {MAX_ACTIVE_BANNERS}개까지, 아래 순서대로 보여요. 왼쪽 손잡이를 끌어서 순서를 바꿀 수 있어요.
        </p>
        <p className="shrink-0 text-a-info">
          노출 중{" "}
          <strong className="font-bold tabular-nums">
            {activeCount} / {MAX_ACTIVE_BANNERS}
          </strong>
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState>배너가 없어요. [+ 등록]으로 사이트 홈에 보일 배너를 올려 보세요.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-a-line bg-a-base">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <table className="w-full border-collapse text-left text-base leading-6">
              <thead>
                <tr>
                  <Th className="w-14">
                    <span className="sr-only">순서 바꾸기</span>
                  </Th>
                  <Th className="w-[72px]">순서</Th>
                  <Th>배너</Th>
                  <Th className="w-[260px]">링크</Th>
                  <Th className="w-[92px]">노출</Th>
                  <Th className="w-[132px]">등록일</Th>
                  <Th className="w-[164px]">관리</Th>
                </tr>
              </thead>
              <SortableContext items={items.map((b) => b.id)} strategy={verticalListSortingStrategy}>
                <tbody>
                  {items.map((banner) => (
                    <BannerRow
                      key={banner.id}
                      banner={banner}
                      order={banner.isActive ? items.filter((b) => b.isActive).indexOf(banner) + 1 : null}
                      busy={busyIds.has(banner.id)}
                      onToggle={(on) => toggle(banner, on)}
                      onDelete={() => remove(banner)}
                    />
                  ))}
                </tbody>
              </SortableContext>
            </table>
          </DndContext>
        </div>
      )}
    </>
  );
}

function BannerRow({
  banner,
  order,
  busy,
  onToggle,
  onDelete,
}: {
  banner: AdminBanner;
  order: number | null;
  busy: boolean;
  onToggle: (on: boolean) => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: banner.id });
  const href = `/admin/banners/${banner.id}`;
  const external = banner.linkUrl && !banner.linkUrl.startsWith("/");
  const dim = banner.isActive ? "" : "opacity-50"; // 꺼진 배너는 흐리게

  return (
    <tr
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      onClick={() => router.push(href)}
      className={`cursor-pointer border-b border-a-line bg-a-base transition-colors last:border-b-0 hover:bg-a-subtle ${
        isDragging ? "relative z-10 shadow-[0_8px_24px_rgba(0,0,0,0.12)]" : ""
      }`}
    >
      <Td onClick={(e) => e.stopPropagation()}>
        {/* 손잡이에만 끌기 기능을 붙여요. (줄 전체에 붙이면 클릭 · 스위치와 겹쳐요) */}
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`${banner.title} 순서 바꾸기 (Space로 집고 ↑↓로 이동)`}
          className="flex size-9 cursor-grab touch-none items-center justify-center rounded-md text-a-fg-tertiary hover:bg-a-muted hover:text-a-fg active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={20} strokeWidth={1.75} aria-hidden />
        </button>
      </Td>
      <Td className={`font-bold tabular-nums ${dim}`}>{order ?? "—"}</Td>
      <Td className={`max-w-0 ${dim}`}>
        <div className="flex items-center gap-4">
          <div className="h-9 w-36 shrink-0 overflow-hidden rounded-md bg-a-muted">
            <Image src={banner.imageUrl} alt="" width={144} height={36} sizes="144px" className="size-full object-cover" />
          </div>
          <div className="min-w-0">
            <Link href={href} onClick={(e) => e.stopPropagation()} className="block truncate font-bold hover:underline">
              {banner.title}
            </Link>
            <p className="text-[13px] leading-5 text-a-fg-tertiary tabular-nums">
              {banner.width}×{banner.height}
            </p>
          </div>
        </div>
      </Td>
      <Td className={`max-w-0 text-[15px] text-a-fg-secondary ${dim}`}>
        {banner.linkUrl ? (
          <span className="flex items-center gap-1">
            <span className="truncate">{banner.linkUrl}</span>
            {external && <ArrowUpRight size={16} strokeWidth={1.75} className="shrink-0" aria-label="바깥 링크" />}
          </span>
        ) : (
          <span className="text-a-fg-tertiary">링크 없음</span>
        )}
      </Td>
      <Td>
        <Switch checked={banner.isActive} disabled={busy} onChange={onToggle} label={`${banner.title} 노출`} />
      </Td>
      <Td className={`whitespace-nowrap text-a-fg-secondary tabular-nums ${dim}`}>{formatYmd(banner.createdAt)}</Td>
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
              onDelete();
            }}
          >
            삭제
          </Button>
        </div>
      </Td>
    </tr>
  );
}
