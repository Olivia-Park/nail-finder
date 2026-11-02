"use client";
// 디자인 등록 폼. 저장 버튼을 누르면 이 순서로 진행돼요.
//   1) 이미지를 WebP로 변환 (브라우저)
//   2) Supabase Storage에 업로드 (브라우저 → Storage 직접. 관리자만 가능하도록 정책이 걸려 있음)
//   3) 서버 액션 createDesign 호출 → DB 함수가 디자인·이미지·태그를 한 번에 저장
//   4) 3번이 실패하면 2번에서 올린 파일을 지워서 "주인 없는 파일"이 남지 않게 해요.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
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
import { makeStoragePath, processImage } from "./image";
import { createDesign } from "./actions";

const BUCKET = "design-images";
const MAX_FILE_MB = 20; // 변환 전 원본 기준

type LocalImage = { id: string; file: File; previewUrl: string };
type NewStatus = "approved" | "pending";

export function DesignForm({ tags }: { tags: Tag[] }) {
  const [images, setImages] = useState<LocalImage[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<Set<number>>(new Set());
  const [lastTagIds, setLastTagIds] = useState<number[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [feasibilityNote, setFeasibilityNote] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("admin");
  const [credit, setCredit] = useState<CreditInput>({ site: "", url: "", author: "", license: "" });
  const [generationMeta, setGenerationMeta] = useState<GenerationInput>({ tool: "", prompt: "" });
  const [status, setStatus] = useState<NewStatus>("approved");
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ id: string; title: string } | null>(null);

  // 페이지를 떠날 때 남아 있는 미리보기 주소(blob:)를 모두 해제해요. (메모리 누수 방지)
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

  // 디자인 1건 = 사진 1장. 새 사진을 고르면 기존 사진을 대신해요.
  function addFiles(fileList: FileList | File[]) {
    setError(null);
    const file = Array.from(fileList).find((f) => f.type.startsWith("image/"));
    if (!file) return;
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`${file.name}: ${MAX_FILE_MB}MB보다 큰 파일은 올릴 수 없어요.`);
      return;
    }
    setImages((prev) => {
      prev.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      return [{ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) }];
    });
  }

  function removeImage(id: string) {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((img) => img.id !== id);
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
    if (images.length === 0) return setError("사진을 올려 주세요.");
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
        setProgress(images.length > 1 ? `사진 처리 중 (${index + 1}/${images.length})` : "사진 처리 중");
        const processed = await processImage(img.file);
        const path = makeStoragePath(processed.extension);

        setProgress(images.length > 1 ? `업로드 중 (${index + 1}/${images.length})` : "업로드 중");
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
          <strong>「{saved.title}」</strong>을(를) 저장했어요. 다음 디자인을 이어서 등록하세요.{" "}
          <Link href={`/admin/designs/${saved.id}`} className="underline">
            방금 저장한 디자인 보기
          </Link>
        </div>
      )}

      <Section title="1. 사진" hint="디자인 1건에 사진 1장이에요. 다른 사진을 고르면 바뀌어요.">
        <ImagePicker images={images} onAdd={addFiles} onRemove={removeImage} disabled={busy} />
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
        <SourceFields
          sourceType={sourceType}
          onSourceType={setSourceType}
          credit={credit}
          onCredit={setCredit}
          generationMeta={generationMeta}
          onGenerationMeta={setGenerationMeta}
        />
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
          <Link href="/admin/designs" className="text-sm text-zinc-500">
            목록으로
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

function ImagePicker({
  images,
  onAdd,
  onRemove,
  disabled,
}: {
  images: LocalImage[];
  onAdd: (files: FileList | File[]) => void;
  onRemove: (id: string) => void;
  disabled: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const image = images[0];

  return (
    <div className="flex flex-col gap-3">
      {image && (
        <div className="relative w-48 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
          {/* 업로드 전 미리보기라 next/image 대신 일반 img를 써요. 원래 비율 그대로 보여줘요. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image.previewUrl} alt="" className="h-auto w-full" />
          <button
            type="button"
            onClick={() => onRemove(image.id)}
            disabled={disabled}
            className="absolute top-1.5 right-1.5 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white"
          >
            삭제
          </button>
        </div>
      )}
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
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 text-sm ${image ? "py-4" : "py-10"} ${
          dragging ? "border-zinc-900 bg-zinc-50 dark:border-zinc-100 dark:bg-zinc-900" : "border-zinc-300 dark:border-zinc-700"
        }`}
      >
        <p className="font-medium">{image ? "다른 사진으로 바꾸기" : "사진을 끌어다 놓거나 클릭해서 선택"}</p>
        <p className="mt-1 text-xs text-zinc-500">JPG, PNG, WebP · 업로드 시 WebP로 자동 변환돼요</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            if (e.target.files) onAdd(e.target.files);
            e.target.value = ""; // 같은 파일을 다시 선택할 수 있게 초기화
          }}
        />
      </div>
    </div>
  );
}
