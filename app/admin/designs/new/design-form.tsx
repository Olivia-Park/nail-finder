"use client";
// 디자인 등록 폼. 저장 버튼을 누르면 이 순서로 진행돼요.
//   1) 이미지를 WebP로 변환 (브라우저)
//   2) Supabase Storage에 업로드 (브라우저 → Storage 직접. 관리자만 가능하도록 정책이 걸려 있음)
//   3) 서버 액션 createDesign 호출 → DB 함수가 디자인·이미지·태그를 한 번에 저장
//   4) 3번이 실패하면 2번에서 올린 파일을 지워서 "주인 없는 파일"이 남지 않게 해요.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { TAG_CATEGORY_LABELS, type Tag, type TagCategory } from "@/lib/tag-types";
import { makeStoragePath, processImage } from "./image";
import { createDesign } from "./actions";

const BUCKET = "design-images";
const MAX_FILE_MB = 20; // 변환 전 원본 기준

type LocalImage = { id: string; file: File; previewUrl: string };
type SourceType = "admin" | "ai_generated";
type Status = "approved" | "pending";

const inputClass =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";

export function DesignForm({ tags }: { tags: Tag[] }) {
  const [images, setImages] = useState<LocalImage[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<Set<number>>(new Set());
  const [lastTagIds, setLastTagIds] = useState<number[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [feasibilityNote, setFeasibilityNote] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("admin");
  const [credit, setCredit] = useState({ site: "", url: "", author: "", license: "" });
  const [generationMeta, setGenerationMeta] = useState({ tool: "", prompt: "" });
  const [status, setStatus] = useState<Status>("approved");
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ id: string; title: string } | null>(null);

  // 미리보기용 임시 주소(blob:)는 다 쓰면 해제해야 메모리가 새지 않아요.
  // 페이지를 떠날 때 남아 있는 미리보기 주소를 모두 해제해요.
  const imagesRef = useRef<LocalImage[]>([]);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  useEffect(() => () => imagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl)), []);

  // 출처 사이트·라이선스는 연달아 같은 값을 쓰는 경우가 많아서, 저장 후에도 유지해요.
  function resetAfterSave() {
    images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    setImages([]);
    setSelectedTagIds(new Set());
    setTitle("");
    setDescription("");
    setFeasibilityNote("");
    setCredit((c) => ({ ...c, url: "", author: "" }));
    setGenerationMeta((g) => ({ ...g, prompt: "" }));
  }

  function addFiles(fileList: FileList | File[]) {
    setError(null);
    const accepted: LocalImage[] = [];
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        setError(`${file.name}: ${MAX_FILE_MB}MB보다 큰 파일은 올릴 수 없어요.`);
        continue;
      }
      accepted.push({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) });
    }
    setImages((prev) => [...prev, ...accepted]);
  }

  function removeImage(id: string) {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((img) => img.id !== id);
    });
  }

  function makeCover(id: string) {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id);
      return target ? [target, ...prev.filter((img) => img.id !== id)] : prev;
    });
  }

  function toggleTag(id: number) {
    setSelectedTagIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(null);

    // 화면에서 먼저 확인 (서버에서도 한 번 더 확인해요)
    if (images.length === 0) return setError("이미지를 1장 이상 올려 주세요.");
    if (selectedTagIds.size === 0) return setError("태그를 1개 이상 선택해 주세요.");
    if (!title.trim()) return setError("제목을 입력해 주세요.");
    if (sourceType === "admin" && (!credit.site.trim() || !credit.url.trim() || !credit.license.trim())) {
      return setError("무료 이미지는 출처(사이트, URL, 라이선스)를 꼭 입력해 주세요.");
    }

    const supabase = createClient();
    const uploadedPaths: string[] = [];

    try {
      const uploaded: { path: string; width: number; height: number }[] = [];
      for (const [index, img] of images.entries()) {
        setProgress(`이미지 처리 중 (${index + 1}/${images.length})`);
        const processed = await processImage(img.file);
        const path = makeStoragePath(processed.extension);

        setProgress(`업로드 중 (${index + 1}/${images.length})`);
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, processed.blob, {
          contentType: processed.blob.type,
          upsert: false,
        });
        if (uploadError) throw new Error(`업로드 실패: ${uploadError.message}`);

        uploadedPaths.push(path);
        uploaded.push({ path, width: processed.width, height: processed.height });
      }

      setProgress("저장 중");
      const tagIds = [...selectedTagIds];
      const result = await createDesign({
        title,
        description,
        feasibilityNote,
        sourceType,
        status,
        credit: sourceType === "admin" ? credit : null,
        generationMeta: sourceType === "ai_generated" ? generationMeta : null,
        tagIds,
        images: uploaded,
      });
      if (!result.ok) throw new Error(result.error);

      setSaved({ id: result.id, title: title.trim() });
      setLastTagIds(tagIds);
      resetAfterSave();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      // DB 저장이 실패했으면 이미 올린 파일을 지워요.
      if (uploadedPaths.length > 0) await supabase.storage.from(BUCKET).remove(uploadedPaths);
      setError(err instanceof Error ? err.message : "알 수 없는 오류가 발생했어요.");
    } finally {
      setProgress(null);
    }
  }

  const busy = progress !== null;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      {saved && (
        <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          <strong>「{saved.title}」</strong>을(를) 저장했어요. 다음 디자인을 이어서 등록하세요.
        </div>
      )}

      <Section title="1. 이미지" hint="첫 번째 이미지가 대표 이미지예요. 여러 장을 한 번에 끌어다 놓을 수 있어요.">
        <ImagePicker images={images} onAdd={addFiles} onRemove={removeImage} onCover={makeCover} disabled={busy} />
      </Section>

      <Section
        title="2. 태그"
        hint={`${selectedTagIds.size}개 선택됨`}
        action={
          lastTagIds.length > 0 ? (
            <button
              type="button"
              onClick={() => setSelectedTagIds(new Set(lastTagIds))}
              className="rounded-md border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700"
            >
              이전 태그 불러오기
            </button>
          ) : null
        }
      >
        <TagPicker tags={tags} selected={selectedTagIds} onToggle={toggleTag} />
      </Section>

      <Section title="3. 기본 정보">
        <div className="flex flex-col gap-3">
          <Field label="제목 *">
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="예: 버건디 하트 포인트" />
          </Field>
          <Field label="설명">
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className={inputClass} />
          </Field>
          <Field label="시술 메모 (관리자용)">
            <input
              value={feasibilityNote}
              onChange={(e) => setFeasibilityNote(e.target.value)}
              className={inputClass}
              placeholder="예: 자석젤 보유 샵에서 가능"
            />
          </Field>
        </div>
      </Section>

      <Section title="4. 출처">
        <div className="mb-3 flex gap-2">
          <Choice checked={sourceType === "admin"} onChange={() => setSourceType("admin")} label="무료 이미지" />
          <Choice checked={sourceType === "ai_generated"} onChange={() => setSourceType("ai_generated")} label="AI 생성" />
        </div>
        {sourceType === "admin" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="사이트 *">
              <input value={credit.site} onChange={(e) => setCredit({ ...credit, site: e.target.value })} className={inputClass} placeholder="예: Unsplash" />
            </Field>
            <Field label="라이선스 *">
              <input value={credit.license} onChange={(e) => setCredit({ ...credit, license: e.target.value })} className={inputClass} placeholder="예: Unsplash License" />
            </Field>
            <Field label="원본 URL *">
              <input type="url" value={credit.url} onChange={(e) => setCredit({ ...credit, url: e.target.value })} className={inputClass} placeholder="https://..." />
            </Field>
            <Field label="작가">
              <input value={credit.author} onChange={(e) => setCredit({ ...credit, author: e.target.value })} className={inputClass} />
            </Field>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <Field label="생성 도구/모델">
              <input value={generationMeta.tool} onChange={(e) => setGenerationMeta({ ...generationMeta, tool: e.target.value })} className={inputClass} placeholder="예: Midjourney v7" />
            </Field>
            <Field label="프롬프트">
              <textarea value={generationMeta.prompt} onChange={(e) => setGenerationMeta({ ...generationMeta, prompt: e.target.value })} rows={3} className={inputClass} />
            </Field>
          </div>
        )}
      </Section>

      <Section title="5. 공개 상태">
        <div className="flex gap-2">
          <Choice checked={status === "approved"} onChange={() => setStatus("approved")} label="바로 공개" />
          <Choice checked={status === "pending"} onChange={() => setStatus("pending")} label="검수 대기" />
        </div>
      </Section>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}

      <div className="sticky bottom-0 -mx-4 border-t border-zinc-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-black/80">
        <div className="flex items-center justify-between gap-3">
          <Link href="/admin" className="text-sm text-zinc-500">
            취소
          </Link>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {progress ?? "저장"}
          </button>
        </div>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------
// 아래는 폼을 구성하는 작은 컴포넌트들이에요.
// ---------------------------------------------------------------------

function Section({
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-zinc-600 dark:text-zinc-400">{label}</span>
      {children}
    </label>
  );
}

function Choice({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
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

function ImagePicker({
  images,
  onAdd,
  onRemove,
  onCover,
  disabled,
}: {
  images: LocalImage[];
  onAdd: (files: FileList | File[]) => void;
  onRemove: (id: string) => void;
  onCover: (id: string) => void;
  disabled: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault(); // 이걸 안 하면 브라우저가 파일을 새 탭에서 열어버려요.
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) onAdd(e.dataTransfer.files);
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-10 text-sm ${
          dragging ? "border-zinc-900 bg-zinc-50 dark:border-zinc-100 dark:bg-zinc-900" : "border-zinc-300 dark:border-zinc-700"
        }`}
      >
        <p className="font-medium">이미지를 끌어다 놓거나 클릭해서 선택</p>
        <p className="mt-1 text-xs text-zinc-500">JPG, PNG, WebP · 업로드 시 WebP로 자동 변환돼요</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) onAdd(e.target.files);
            e.target.value = ""; // 같은 파일을 다시 선택할 수 있게 초기화
          }}
        />
      </div>

      {images.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {images.map((img, index) => (
            <li key={img.id} className="relative overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
              {/* 업로드 전 미리보기라 next/image 대신 일반 img를 써요. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.previewUrl} alt="" className="aspect-[3/4] w-full object-cover" />
              {index === 0 && (
                <span className="absolute top-1 left-1 rounded bg-zinc-900/80 px-1.5 py-0.5 text-[10px] text-white">대표</span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 px-1 py-1 text-[11px] text-white">
                {index !== 0 ? (
                  <button type="button" onClick={() => onCover(img.id)} disabled={disabled}>
                    대표로
                  </button>
                ) : (
                  <span />
                )}
                <button type="button" onClick={() => onRemove(img.id)} disabled={disabled}>
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TagPicker({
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
