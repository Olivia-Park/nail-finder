"use client";
// 디자인 등록 · 수정 화면이 함께 쓰는 폼 부품들이에요. (Figma ADMIN 03)
// 폴더 이름 앞의 밑줄(_components)은 "주소(페이지)가 아니라 부품 보관용 폴더"라는 Next.js 규칙이에요.
import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/admin/ui";
import { SOURCE_CHOICES, SOURCE_LABELS, type SourceChoice } from "@/lib/design-source";
import { STATUS_LABELS, type DesignStatus } from "@/lib/design-status";
import { TAG_CATEGORY_LABELS, type Tag, type TagCategory } from "@/lib/tag-types";

// 카드 한 장 = 폼의 한 구역 (제목 + 설명 + 오른쪽 버튼 자리)
export function FormCard({ title, hint, action, children, invalid }: { title: string; hint?: string; action?: React.ReactNode; children: React.ReactNode; invalid?: boolean }) {
  return (
    <section data-invalid={invalid || undefined} className="scroll-mt-24 rounded-xl border border-a-line bg-a-base p-8">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl leading-7 font-bold">{title}</h2>
          {hint && <p className="mt-1 text-sm leading-5 text-a-fg-tertiary">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------
// 1. 사진: 끌어다 놓기 또는 클릭 → 영역 안에 미리보기 + [변경] [삭제]
// ---------------------------------------------------------------------
export function PhotoDropzone({
  previewUrl,
  onPick,
  onRemove,
  disabled,
  invalid,
}: {
  previewUrl: string | null;
  onPick: (file: File) => void;
  onRemove: () => void;
  disabled: boolean;
  invalid: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const open = () => !disabled && inputRef.current?.click();

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label={previewUrl ? "사진 변경" : "사진 올리기"}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault(); // 이걸 안 하면 브라우저가 파일을 새 탭에서 열어버려요.
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith("image/"));
          if (file && !disabled) onPick(file);
        }}
        className={`flex min-h-[180px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-a-inverse ${
          dragging ? "border-a-inverse bg-a-muted" : invalid ? "border-a-danger bg-a-danger-bg" : "border-a-line-strong bg-a-subtle hover:bg-a-muted"
        }`}
      >
        {previewUrl ? (
          // 업로드 전 미리보기라 next/image 대신 일반 img를 써요. 원래 비율 그대로 보여줘요.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt="올릴 사진 미리보기" className="max-h-[360px] w-auto rounded-lg" />
        ) : (
          <>
            <Upload size={24} strokeWidth={1.75} className="text-a-fg-secondary" aria-hidden />
            <p className="mt-3 text-base leading-6 font-bold">
              <span className="md:hidden">눌러서 사진 선택</span>
              <span className="hidden md:inline">사진을 끌어다 놓거나 클릭해서 선택</span>
            </p>
            <p className="mt-1 text-sm leading-5 text-a-fg-tertiary">JPG · PNG · WebP · 업로드하면 WebP로 자동 변환돼요</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onPick(file);
            e.target.value = ""; // 같은 파일을 다시 선택할 수 있게 초기화
          }}
        />
      </div>
      {previewUrl && (
        <div className="mt-3 flex justify-end gap-2">
          <Button size="s" onClick={open} disabled={disabled}>
            변경
          </Button>
          <Button size="s" variant="danger" onClick={onRemove} disabled={disabled}>
            삭제
          </Button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------
// 2. 태그: 그룹별 칩, 여러 개 선택 (선택 = 검정 배경 + 흰 글씨)
// ---------------------------------------------------------------------
export function TagPicker({ tags, selected, onToggle }: { tags: Tag[]; selected: Set<number>; onToggle: (id: number) => void }) {
  const categories = Object.keys(TAG_CATEGORY_LABELS) as TagCategory[];
  return (
    <div className="flex flex-col gap-5">
      {categories.map((category) => {
        const items = tags.filter((tag) => tag.category === category);
        if (items.length === 0) return null;
        return (
          <fieldset key={category}>
            <legend className="mb-2 text-sm leading-5 text-a-fg-tertiary">{TAG_CATEGORY_LABELS[category]}</legend>
            <div className="flex flex-wrap gap-2">
              {items.map((tag) => {
                const on = selected.has(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => onToggle(tag.id)}
                    aria-pressed={on}
                    className={`h-10 rounded-full border px-4 text-[15px] leading-[22px] transition-colors ${
                      on ? "border-a-inverse bg-a-inverse font-bold text-a-fg-inverse" : "border-a-line-strong bg-a-base text-a-fg hover:bg-a-subtle"
                    }`}
                  >
                    {tag.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------
// 4. 출처: 기여자 / 네일리스트 / AI 생성 — 세그먼트 버튼
// ---------------------------------------------------------------------
export function SourceSegment({ value, onChange }: { value: SourceChoice | null; onChange: (v: SourceChoice) => void }) {
  return (
    <div role="radiogroup" aria-label="출처" className="flex w-full rounded-lg bg-a-muted p-1 sm:inline-flex sm:w-auto">
      {SOURCE_CHOICES.map((choice) => {
        const on = value === choice;
        return (
          <button
            key={choice}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(choice)}
            className={`h-10 flex-1 rounded-md px-2 text-[15px] whitespace-nowrap sm:min-w-[120px] sm:flex-none sm:px-4 leading-[22px] transition-colors ${
              on ? "bg-a-base font-bold text-a-fg shadow-[0_1px_3px_rgba(0,0,0,0.12)]" : "text-a-fg-secondary hover:text-a-fg"
            }`}
          >
            {SOURCE_LABELS[choice]}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------
// 5. 공개 상태: 설명이 함께 있는 라디오 카드
// ---------------------------------------------------------------------
const STATUS_DESCRIPTIONS: Record<DesignStatus, string> = {
  approved: "저장하면 사이트에 보여요",
  pending: "검수 후 공개로 바꿀 수 있어요",
  hidden: "사이트에 보이지 않아요",
  rejected: "검수에서 반려된 디자인이에요",
};

export function StatusCards({
  options,
  value,
  onChange,
  approvedLabel = "바로 공개",
}: {
  options: readonly DesignStatus[];
  value: DesignStatus;
  onChange: (v: DesignStatus) => void;
  approvedLabel?: string; // 새로 등록할 땐 "바로 공개", 수정할 땐 "공개"
}) {
  return (
    <div role="radiogroup" aria-label="공개 상태" className="grid grid-cols-2 gap-3">
      {options.map((status) => {
        const on = value === status;
        return (
          <label
            key={status}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
              on ? "border-a-inverse ring-1 ring-a-inverse" : "border-a-line-strong hover:bg-a-subtle"
            }`}
          >
            <input type="radio" name="design-status" checked={on} onChange={() => onChange(status)} className="mt-0.5 size-[18px] shrink-0 accent-a-inverse" />
            <span>
              <span className="block text-base leading-6 font-bold">{status === "approved" ? approvedLabel : STATUS_LABELS[status]}</span>
              <span className="mt-0.5 block text-sm leading-5 text-a-fg-tertiary">{STATUS_DESCRIPTIONS[status]}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
