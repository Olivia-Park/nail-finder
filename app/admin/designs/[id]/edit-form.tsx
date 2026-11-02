"use client";
// 디자인 수정 폼. 이미지는 지금은 보기만 하고, 글자 정보·태그·출처·상태를 고칠 수 있어요.
// (이미지 추가·삭제·순서 변경은 다음 버전에서 추가할 예정)
import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { AdminDesignDetail } from "@/lib/data/admin-designs";
import { DESIGN_STATUSES, STATUS_LABELS, type DesignStatus } from "@/lib/design-status";
import type { Tag } from "@/lib/tag-types";
import {
  Choice,
  Field,
  Section,
  SourceFields,
  TagPicker,
  inputClass,
  type CreditInput,
  type GenerationInput,
  type SourceType,
} from "../_components/form-parts";
import { deleteDesign, updateDesign } from "../actions";

export function EditForm({ design, tags }: { design: AdminDesignDetail; tags: Tag[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [title, setTitle] = useState(design.title);
  const [description, setDescription] = useState(design.description ?? "");
  const [feasibilityNote, setFeasibilityNote] = useState(design.feasibilityNote ?? "");
  const [selectedTagIds, setSelectedTagIds] = useState(new Set(design.tagIds));
  // 네일리스트가 올린 디자인(2단계)은 출처 구분을 그대로 두고, 여기선 무료/AI만 다뤄요.
  const [sourceType, setSourceType] = useState<SourceType>(design.sourceType === "ai_generated" ? "ai_generated" : "admin");
  const [credit, setCredit] = useState<CreditInput>({
    site: design.credit?.site ?? "",
    url: design.credit?.url ?? "",
    author: design.credit?.author ?? "",
    license: design.credit?.license ?? "",
  });
  const [generationMeta, setGenerationMeta] = useState<GenerationInput>({
    tool: design.generationMeta?.tool ?? "",
    prompt: design.generationMeta?.prompt ?? "",
  });
  const [status, setStatus] = useState<DesignStatus>(design.status);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  function toggleTag(id: number) {
    setSelectedTagIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const result = await updateDesign(design.id, {
        title,
        description,
        feasibilityNote,
        sourceType,
        status,
        credit: sourceType === "admin" ? credit : null,
        generationMeta: sourceType === "ai_generated" ? generationMeta : null,
        tagIds: [...selectedTagIds],
      });
      setMessage(result.ok ? { type: "ok", text: "저장했어요." } : { type: "error", text: result.error });
    });
  }

  function handleDelete() {
    const text = `「${design.title}」을(를) 완전히 삭제할까요?\n\n이미지 파일까지 지워지고 되돌릴 수 없어요.\n잠시 내리기만 하려면 상태를 "숨김"으로 바꾸세요.`;
    if (!window.confirm(text)) return;
    startTransition(async () => {
      const result = await deleteDesign(design.id);
      if (result.ok) router.push("/admin/designs");
      else setMessage({ type: "error", text: result.error });
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <Section title="이미지" hint="이미지 교체·추가는 다음 버전에서 지원해요.">
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {design.images.map((img, index) => (
            <li key={img.path} className="relative overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
              <Image
                src={img.url}
                alt=""
                width={img.width ?? 900}
                height={img.height ?? 1200}
                sizes="160px"
                className="aspect-[3/4] w-full object-cover"
              />
              {index === 0 && (
                <span className="absolute top-1 left-1 rounded bg-zinc-900/80 px-1.5 py-0.5 text-[10px] text-white">대표</span>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="공개 상태">
        <div className="flex flex-wrap gap-2">
          {DESIGN_STATUSES.map((s) => (
            <Choice key={s} checked={status === s} onChange={() => setStatus(s)} label={STATUS_LABELS[s]} />
          ))}
        </div>
      </Section>

      <Section title="태그" hint={`${selectedTagIds.size}개 선택됨`}>
        <TagPicker tags={tags} selected={selectedTagIds} onToggle={toggleTag} />
      </Section>

      <Section title="기본 정보">
        <div className="flex flex-col gap-3">
          <Field label="제목 *">
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </Field>
          <Field label="설명">
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className={inputClass} />
          </Field>
          <Field label="시술 메모 (관리자용)">
            <input value={feasibilityNote} onChange={(e) => setFeasibilityNote(e.target.value)} className={inputClass} />
          </Field>
        </div>
      </Section>

      <Section title="출처">
        <SourceFields
          sourceType={sourceType}
          onSourceType={setSourceType}
          credit={credit}
          onCredit={setCredit}
          generationMeta={generationMeta}
          onGenerationMeta={setGenerationMeta}
        />
      </Section>

      {message && (
        <p
          className={`rounded-lg px-4 py-3 text-sm ${
            message.type === "ok"
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
              : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 border-t border-zinc-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-black/80">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={handleDelete} disabled={pending} className="text-sm text-red-600 disabled:opacity-50">
            삭제
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {pending ? "처리 중…" : "저장"}
          </button>
        </div>
      </div>
    </form>
  );
}
