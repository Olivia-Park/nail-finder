"use client";
// 디자인 등록·수정 화면이 함께 쓰는 폼 부품들이에요.
// 폴더 이름 앞의 밑줄(_components)은 "주소(페이지)가 아니라 부품 보관용 폴더"라는 Next.js 규칙이에요.
import { TAG_CATEGORY_LABELS, type Tag, type TagCategory } from "@/lib/tag-types";

export const inputClass =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";

export function Section({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {hint && <p className="text-xs text-zinc-500">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-zinc-600 dark:text-zinc-400">{label}</span>
      {children}
    </label>
  );
}

export function Choice({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-pressed={checked}
      className={`rounded-full border px-4 py-1.5 text-sm ${
        checked
          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
          : "border-zinc-300 dark:border-zinc-700"
      }`}
    >
      {label}
    </button>
  );
}

export function TagPicker({
  tags,
  selected,
  onToggle,
}: {
  tags: Tag[];
  selected: Set<number>;
  onToggle: (id: number) => void;
}) {
  const categories = Object.keys(TAG_CATEGORY_LABELS) as TagCategory[];
  return (
    <div className="flex flex-col gap-4">
      {categories.map((category) => (
        <div key={category}>
          <p className="mb-1.5 text-xs font-medium text-zinc-500">{TAG_CATEGORY_LABELS[category]}</p>
          <div className="flex flex-wrap gap-1.5">
            {tags
              .filter((tag) => tag.category === category)
              .map((tag) => {
                const on = selected.has(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => onToggle(tag.id)}
                    aria-pressed={on}
                    className={`rounded-full border px-3 py-1 text-sm ${
                      on
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                        : "border-zinc-300 dark:border-zinc-700"
                    }`}
                  >
                    {tag.name}
                  </button>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
}

// 출처 입력칸 (무료 이미지 / AI 생성)
export type SourceType = "admin" | "ai_generated";
export type CreditInput = { site: string; url: string; author: string; license: string };
export type GenerationInput = { tool: string; prompt: string };

export function SourceFields({
  sourceType,
  onSourceType,
  credit,
  onCredit,
  generationMeta,
  onGenerationMeta,
}: {
  sourceType: SourceType;
  onSourceType: (v: SourceType) => void;
  credit: CreditInput;
  onCredit: (v: CreditInput) => void;
  generationMeta: GenerationInput;
  onGenerationMeta: (v: GenerationInput) => void;
}) {
  return (
    <>
      <div className="mb-3 flex gap-2">
        <Choice checked={sourceType === "admin"} onChange={() => onSourceType("admin")} label="무료 이미지" />
        <Choice checked={sourceType === "ai_generated"} onChange={() => onSourceType("ai_generated")} label="AI 생성" />
      </div>
      {sourceType === "admin" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="사이트 *">
            <input value={credit.site} onChange={(e) => onCredit({ ...credit, site: e.target.value })} className={inputClass} placeholder="예: Unsplash" />
          </Field>
          <Field label="라이선스 *">
            <input value={credit.license} onChange={(e) => onCredit({ ...credit, license: e.target.value })} className={inputClass} placeholder="예: Unsplash License" />
          </Field>
          <Field label="원본 URL *">
            <input type="url" value={credit.url} onChange={(e) => onCredit({ ...credit, url: e.target.value })} className={inputClass} placeholder="https://..." />
          </Field>
          <Field label="작가">
            <input value={credit.author} onChange={(e) => onCredit({ ...credit, author: e.target.value })} className={inputClass} />
          </Field>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Field label="생성 도구/모델">
            <input value={generationMeta.tool} onChange={(e) => onGenerationMeta({ ...generationMeta, tool: e.target.value })} className={inputClass} placeholder="예: Midjourney v7" />
          </Field>
          <Field label="프롬프트">
            <textarea value={generationMeta.prompt} onChange={(e) => onGenerationMeta({ ...generationMeta, prompt: e.target.value })} rows={3} className={inputClass} />
          </Field>
        </div>
      )}
    </>
  );
}
