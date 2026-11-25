"use client";
// 디자인 등록 · 수정 폼 (Figma ADMIN 03) — 등록(/admin/designs/new)과 수정(/admin/designs/ID)이 함께 써요.
//
// 등록 저장 순서
//   1) 화면에서 필수값 확인 (사진 · 제목 · 태그 · 기여자/네일리스트면 이름) → 빈 칸은 빨간 테두리 + 안내 문구
//   2) 사진을 WebP로 변환 → Storage에 업로드 (브라우저 → Storage 직접. 관리자만 가능하도록 정책이 걸려 있음)
//   3) 서버 액션 createDesign → DB 함수가 디자인 · 이미지 · 태그를 한 번에 저장
//   4) 성공: 초록 토스트 + 입력값만 비워서 바로 다음 디자인 등록 / 실패: 올린 파일 삭제 + 빨간 토스트, 입력값 유지
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useConfirm } from "@/components/admin/confirm";
import { notify } from "@/components/admin/toast";
import { Button, Field, inputClass, textareaClass } from "@/components/admin/ui";
import type { AdminDesignDetail } from "@/lib/data/admin-designs";
import { SOURCE_LABELS, isPersonCredit, isStockCredit, maskName, type SourceType } from "@/lib/design-source";
import { DESIGN_STATUSES, type DesignStatus } from "@/lib/design-status";
import { createClient } from "@/lib/supabase/client";
import type { Tag } from "@/lib/tag-types";
import { deleteDesign, updateDesign } from "../actions";
import { createDesign } from "../new/actions";
import { makeStoragePath, processImage } from "../new/image";
import type { DesignFieldsInput } from "../validation";
import { FormCard, PhotoDropzone, SourceSegment, StatusCards, TagPicker } from "./form-parts";

const BUCKET = "design-images";
const MAX_FILE_MB = 20; // 변환 전 원본 기준
const NEW_STATUSES = ["approved", "pending"] as const;

type Person = { name: string; shopName: string; nailistName: string };
type Errors = Partial<Record<"photo" | "tags" | "title" | "name", string>>;

// 폼의 "처음 값" (수정이면 저장된 값, 등록이면 빈 값)
function initialValues(design?: AdminDesignDetail) {
  const person = isPersonCredit(design?.credit) ? design.credit : null;
  return {
    tagIds: [...(design?.tagIds ?? [])].sort((a, b) => a - b),
    title: design?.title ?? "",
    description: design?.description ?? "",
    sourceType: (design?.sourceType ?? "contributor") as SourceType,
    person: { name: person?.name ?? "", shopName: person?.shopName ?? "", nailistName: person?.nailistName ?? "" },
    status: (design?.status ?? "approved") as DesignStatus,
  };
}

export function DesignForm({ tags, design }: { tags: Tag[]; design?: AdminDesignDetail }) {
  const isEdit = Boolean(design);
  const router = useRouter();
  const confirm = useConfirm();
  const formRef = useRef<HTMLFormElement>(null);

  const [baseline, setBaseline] = useState(() => initialValues(design));
  const [photo, setPhoto] = useState<{ file: File; previewUrl: string } | null>(null);
  const [tagIds, setTagIds] = useState<Set<number>>(() => new Set(baseline.tagIds));
  const [lastTagIds, setLastTagIds] = useState<number[]>([]);
  const [title, setTitle] = useState(baseline.title);
  const [description, setDescription] = useState(baseline.description);
  const [sourceType, setSourceType] = useState<SourceType>(baseline.sourceType);
  const [person, setPerson] = useState<Person>(baseline.person);
  const [status, setStatus] = useState<DesignStatus>(baseline.status);
  const [errors, setErrors] = useState<Errors>({});
  const [progress, setProgress] = useState<string | null>(null);
  const busy = progress !== null;

  // 입력한 내용이 있는지 (취소할 때 확인 팝업을 띄울지 결정)
  const current = { tagIds: [...tagIds].sort((a, b) => a - b), title, description, sourceType, person, status };
  const isDirty = Boolean(photo) || JSON.stringify(current) !== JSON.stringify(baseline);

  // 페이지를 떠날 때 미리보기 주소(blob:)를 해제해요. (메모리 누수 방지)
  const photoRef = useRef(photo);
  useEffect(() => {
    photoRef.current = photo;
  }, [photo]);
  useEffect(
    () => () => {
      if (photoRef.current) URL.revokeObjectURL(photoRef.current.previewUrl);
    },
    [],
  );

  const tagCount = tagIds.size;
  const masked = useMemo(() => (person.name.trim() ? maskName(person.name) : ""), [person.name]);

  function pickPhoto(file: File) {
    if (!file.type.startsWith("image/")) return notify.warning("이미지 파일만 올릴 수 있어요");
    if (file.size > MAX_FILE_MB * 1024 * 1024) return notify.warning(`${MAX_FILE_MB}MB 이하 사진만 올릴 수 있어요`);
    setPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return { file, previewUrl: URL.createObjectURL(file) };
    });
    setErrors((e) => ({ ...e, photo: undefined }));
  }

  function removePhoto() {
    setPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
  }

  function toggleTag(id: number) {
    setTagIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setErrors((e) => ({ ...e, tags: undefined }));
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!isEdit && !photo) next.photo = "사진을 올려 주세요.";
    if (tagIds.size === 0) next.tags = "태그를 1개 이상 선택해 주세요.";
    if (!title.trim()) next.title = "제목을 입력해 주세요.";
    if ((sourceType === "contributor" || sourceType === "nailist") && !person.name.trim()) next.name = "이름(별명)을 입력해 주세요.";
    return next;
  }

  function fieldsInput(): DesignFieldsInput {
    const stock = isStockCredit(design?.credit) ? design.credit : null;
    return {
      title,
      description,
      sourceType,
      status,
      person: sourceType === "contributor" || sourceType === "nailist" ? person : null,
      stock: sourceType === "admin" && stock ? { ...stock, author: stock.author ?? "" } : null,
      generationMeta: sourceType === "ai_generated" ? (design?.generationMeta ?? null) : null,
      tagIds: [...tagIds],
    };
  }

  function resetForNext() {
    removePhoto();
    setTagIds(new Set());
    setTitle("");
    setDescription("");
    setPerson({ name: "", shopName: "", nailistName: "" });
    setErrors({});
    // 출처 종류 · 공개 상태는 연달아 같은 값으로 등록하는 경우가 많아서 그대로 둬요.
    setBaseline((b) => ({ ...b, sourceType, status }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // 첫 번째 빈 칸이 있는 카드로 스크롤
      requestAnimationFrame(() => formRef.current?.querySelector("[data-invalid]")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      return;
    }

    if (isEdit && design) {
      setProgress("저장 중");
      const result = await updateDesign(design.id, fieldsInput());
      setProgress(null);
      if (!result.ok) return notify.error(result.error);
      notify.success("디자인이 저장되었어요");
      setBaseline(current); // 지금 값이 새 "처음 값"
      router.refresh();
      return;
    }

    const supabase = createClient();
    let uploadedPath: string | null = null;
    try {
      setProgress("사진 처리 중");
      const processed = await processImage(photo!.file);
      const path = makeStoragePath(processed.extension);
      setProgress("업로드 중");
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, processed.blob, {
        contentType: processed.blob.type,
        upsert: false,
      });
      if (uploadError) throw new Error(`업로드 실패: ${uploadError.message}`);
      uploadedPath = path;

      setProgress("저장 중");
      const result = await createDesign({ ...fieldsInput(), images: [{ path, width: processed.width, height: processed.height }] });
      if (!result.ok) throw new Error(result.error);

      notify.success("디자인이 저장되었어요");
      setLastTagIds([...tagIds]);
      resetForNext();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      // DB 저장이 실패했으면 이미 올린 파일을 지워요. (주인 없는 파일 방지)
      if (uploadedPath) await supabase.storage.from(BUCKET).remove([uploadedPath]);
      notify.error(err instanceof Error ? err.message : "저장에 실패했어요. 다시 시도해 주세요");
    } finally {
      setProgress(null);
    }
  }

  async function handleCancel() {
    if (isDirty) {
      const ok = await confirm({ title: "작성 중인 내용이 사라져요", description: "저장하지 않고 목록으로 이동할까요?", confirmLabel: "이동" });
      if (!ok) return;
    }
    router.push("/admin/designs");
  }

  async function handleDelete() {
    if (!design) return;
    await confirm({
      title: "정말 삭제하시겠습니까?",
      description: "디자인과 사진 파일이 함께 지워지고 되돌릴 수 없어요.",
      confirmLabel: "삭제",
      danger: true,
      action: async () => {
        const result = await deleteDesign(design.id);
        if (!result.ok) return notify.error(result.error);
        notify.error("디자인을 삭제했어요");
        router.push("/admin/designs");
      },
    });
  }

  const stock = isStockCredit(design?.credit) ? design.credit : null;

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex max-w-[860px] flex-col gap-6">
      {/* 1. 사진 */}
      <FormCard
        title="1. 사진"
        hint={isEdit ? "사진을 바꾸려면 삭제 후 새로 등록해 주세요." : "디자인 1건에 사진 1장이에요. 다른 사진을 고르면 바뀌어요."}
        invalid={Boolean(errors.photo)}
      >
        {isEdit && design?.images[0] ? (
          // 수정 화면: 등록된 사진을 순서대로 모두 보여줘요. (첫 장 = 대표 사진, 사이트 목록 · 카드에 쓰여요)
          <div className="rounded-xl bg-a-subtle p-4">
            <ol className="grid grid-cols-3 gap-3 sm:max-w-[480px]">
              {design.images.map((image, i) => (
                <li key={image.path} className="relative overflow-hidden rounded-lg bg-a-muted">
                  <div className="relative aspect-[3/4]">
                    <Image src={image.url} alt={`${design.title} ${i + 1}번째 사진`} fill sizes="160px" className="object-cover" />
                  </div>
                  <span
                    className={`absolute top-1.5 left-1.5 rounded-md px-1.5 py-0.5 text-xs leading-4 font-bold ${
                      i === 0 ? "bg-a-inverse text-a-fg-inverse" : "bg-a-base/90 text-a-fg"
                    }`}
                  >
                    {i === 0 ? "대표" : i + 1}
                  </span>
                </li>
              ))}
            </ol>
            {design.images.length > 1 && (
              <p className="mt-3 text-[13px] leading-5 text-a-fg-tertiary">
                사진 {design.images.length}장 · 상세 화면에서 이 순서대로 넘겨 볼 수 있어요.
              </p>
            )}
          </div>
        ) : (
          <>
            <PhotoDropzone previewUrl={photo?.previewUrl ?? null} onPick={pickPhoto} onRemove={removePhoto} disabled={busy} invalid={Boolean(errors.photo)} />
            {errors.photo && <p className="mt-2 text-[13px] leading-5 text-a-danger">{errors.photo}</p>}
          </>
        )}
      </FormCard>

      {/* 2. 태그 */}
      <FormCard
        title="2. 태그"
        hint={`${tagCount}개 선택됨`}
        invalid={Boolean(errors.tags)}
        action={
          lastTagIds.length > 0 ? (
            <Button size="s" onClick={() => setTagIds(new Set(lastTagIds))}>
              이전 태그 불러오기
            </Button>
          ) : null
        }
      >
        <TagPicker tags={tags} selected={tagIds} onToggle={toggleTag} />
        {errors.tags && <p className="mt-3 text-[13px] leading-5 text-a-danger">{errors.tags}</p>}
      </FormCard>

      {/* 3. 기본 정보 */}
      <FormCard title="3. 기본 정보" invalid={Boolean(errors.title)}>
        <div className="flex flex-col gap-5">
          <Field label="제목" required error={errors.title}>
            <input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((x) => ({ ...x, title: undefined }));
              }}
              maxLength={100}
              aria-invalid={Boolean(errors.title) || undefined}
              className={inputClass}
              placeholder="예: 버건디 하트 포인트"
            />
          </Field>
          <Field label="설명">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              rows={3}
              className={textareaClass}
              placeholder="사진에 대한 설명을 적어 주세요 (선택)"
            />
          </Field>
        </div>
      </FormCard>

      {/* 4. 출처 */}
      <FormCard title="4. 출처" hint="이 사진을 누가 제공했는지 골라 주세요." invalid={Boolean(errors.name)}>
        <SourceSegment value={sourceType === "admin" ? null : sourceType} onChange={(v) => setSourceType(v)} />

        {sourceType === "admin" && (
          // 예전 방식(무료 이미지)으로 등록된 디자인: 기존 출처를 그대로 보여주고 유지해요.
          <p className="mt-4 rounded-lg border border-a-info-line bg-a-info-bg px-4 py-3 text-sm leading-[22px]">
            {SOURCE_LABELS.admin}으로 등록된 디자인이에요: {stock ? `${stock.site}${stock.author ? ` · ${stock.author}` : ""} (${stock.license})` : "출처 정보 없음"}
            <br />
            그대로 저장하면 기존 출처가 유지되고, 위에서 다른 출처를 고르면 바뀌어요.
          </p>
        )}

        {(sourceType === "contributor" || sourceType === "nailist") && (
          <div className="mt-5">
            <div className={`grid gap-4 ${sourceType === "contributor" ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
              <Field label="이름(별명)" required error={errors.name}>
                <input
                  value={person.name}
                  onChange={(e) => {
                    setPerson((p) => ({ ...p, name: e.target.value }));
                    if (errors.name) setErrors((x) => ({ ...x, name: undefined }));
                  }}
                  maxLength={40}
                  aria-invalid={Boolean(errors.name) || undefined}
                  className={inputClass}
                  placeholder={sourceType === "contributor" ? "예: 지원" : "예: 김네일"}
                />
              </Field>
              <Field label={sourceType === "contributor" ? "시술한 샵 이름" : "샵 이름"}>
                <input value={person.shopName} onChange={(e) => setPerson((p) => ({ ...p, shopName: e.target.value }))} maxLength={40} className={inputClass} placeholder="예: 네일리 강남점" />
              </Field>
              {sourceType === "contributor" && (
                <Field label="시술한 네일리스트 이름">
                  <input value={person.nailistName} onChange={(e) => setPerson((p) => ({ ...p, nailistName: e.target.value }))} maxLength={40} className={inputClass} placeholder="예: 김네일" />
                </Field>
              )}
            </div>
            <p className="mt-3 text-[13px] leading-5 text-a-fg-tertiary">
              사이트에는 이름의 첫 글자와 마지막 글자만 보여요 (예: 박지원 → 박*원)
              {masked && (
                <>
                  {" · "}
                  <span className="text-a-fg-secondary">
                    지금 입력한 이름: <strong className="font-bold text-a-fg">{masked}</strong>
                  </span>
                </>
              )}
            </p>
          </div>
        )}

        {sourceType === "ai_generated" && (
          <p className="mt-4 rounded-lg border border-a-info-line bg-a-info-bg px-4 py-3 text-sm leading-[22px]">사이트에 AI 생성으로 표시돼요.</p>
        )}
      </FormCard>

      {/* 5. 공개 상태 */}
      <FormCard title="5. 공개 상태">
        <StatusCards options={isEdit ? DESIGN_STATUSES : NEW_STATUSES} value={status} onChange={setStatus} approvedLabel={isEdit ? "공개" : "바로 공개"} />
      </FormCard>

      {/* 하단 버튼: 긴 폼에서도 항상 보이도록 화면 아래에 고정 */}
      <div className="sticky bottom-0 z-10 -mt-2 flex items-center gap-2 border-t border-a-line bg-a-subtle/95 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur">
        {isEdit && (
          <Button variant="danger" onClick={handleDelete} disabled={busy}>
            삭제
          </Button>
        )}
        <div className="ml-auto flex items-center gap-2">
          {progress && <span className="mr-2 text-sm text-a-fg-tertiary">{progress}…</span>}
          <Button onClick={handleCancel} disabled={busy}>
            취소
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            저장
          </Button>
        </div>
      </div>
    </form>
  );
}
