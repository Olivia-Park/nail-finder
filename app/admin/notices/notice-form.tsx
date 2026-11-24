"use client";
// 공지 작성 · 수정 폼 (Figma ADMIN 05 · 05-1 · 05-2)
// ① 제목 ② 본문(보이는 그대로 편집하는 에디터) ③ 이미지 첨부(최대 3장 · 장당 2MB · JPG/PNG)
// ④ [예약 등록] → 날짜 · 시간 팝오버 → "2026.11.20(금) 오전 07:00에 게시돼요 ✕" 태그
// ⑤ [취소] [등록] → "정말 등록하시겠습니까?" 확인 → 저장 → 성공(초록) / 실패(빨강) 토스트
//
// 저장 순서: 새로 첨부한 이미지를 WebP로 줄여 Storage(notices/ 폴더)에 업로드 → 서버 액션 저장
//           → 실패하면 방금 올린 파일을 지워서 "주인 없는 파일"이 남지 않게 해요.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Clock, Plus, X } from "lucide-react";
import { useConfirm } from "@/components/admin/confirm";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { notify } from "@/components/admin/toast";
import { Button, Field, inputClass } from "@/components/admin/ui";
import type { AdminNotice } from "@/lib/data/admin-notices";
import { NOTICE_IMAGE_MAX, NOTICE_IMAGE_MAX_MB, NOTICE_TEXT_MAX, formatScheduleLabel, type NoticeImageRef } from "@/lib/notice-format";
import { createClient } from "@/lib/supabase/client";
import { makeStoragePath, processImage } from "../designs/new/image";
import { createNotice, updateNotice } from "./actions";
import { SchedulePicker } from "./schedule-picker";

const BUCKET = "design-images";
const ACCEPT = ["image/jpeg", "image/png"];

type Attachment =
  | ({ key: string; kind: "saved"; url: string } & NoticeImageRef) // 이미 저장된 이미지
  | { key: string; kind: "new"; file: File; previewUrl: string }; // 이번에 새로 고른 이미지

export function NoticeForm({ notice }: { notice?: AdminNotice }) {
  const isEdit = Boolean(notice);
  const router = useRouter();
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(notice?.title ?? "");
  const [html, setHtml] = useState(notice?.contentHtml ?? "");
  const [textLength, setTextLength] = useState(notice ? 1 : 0); // 수정이면 본문이 있다고 보고 시작
  const [attachments, setAttachments] = useState<Attachment[]>(
    () => notice?.images.map((img) => ({ key: img.path, kind: "saved" as const, ...img })) ?? [],
  );
  // 예약: 새 공지이거나 아직 게시 전(예약 중)인 공지만 바꿀 수 있어요.
  const initialSchedule = notice?.isScheduled ? notice.publishedAt : null;
  const canSchedule = !isEdit || Boolean(notice?.isScheduled);
  const [scheduledAt, setScheduledAt] = useState<string | null>(initialSchedule);
  const [errors, setErrors] = useState<{ title?: string; body?: string }>({});
  const [dirty, setDirty] = useState(false);

  // 페이지를 떠날 때 미리보기 주소(blob:)를 해제해요.
  const attachmentsRef = useRef(attachments);
  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);
  useEffect(
    () => () => {
      attachmentsRef.current.forEach((a) => a.kind === "new" && URL.revokeObjectURL(a.previewUrl));
    },
    [],
  );

  function addFiles(files: FileList) {
    const list = Array.from(files);
    const room = NOTICE_IMAGE_MAX - attachments.length;
    if (list.length > room) notify.warning(`이미지는 최대 ${NOTICE_IMAGE_MAX}장까지 첨부할 수 있어요`);
    const accepted: Attachment[] = [];
    for (const file of list.slice(0, Math.max(0, room))) {
      if (!ACCEPT.includes(file.type)) {
        notify.warning("JPG · PNG 이미지만 올릴 수 있어요");
        continue;
      }
      if (file.size > NOTICE_IMAGE_MAX_MB * 1024 * 1024) {
        notify.warning(`${NOTICE_IMAGE_MAX_MB}MB 이하 이미지만 올릴 수 있어요`);
        continue;
      }
      accepted.push({ key: crypto.randomUUID(), kind: "new", file, previewUrl: URL.createObjectURL(file) });
    }
    if (accepted.length > 0) {
      setAttachments((prev) => [...prev, ...accepted]);
      setDirty(true);
    }
  }

  function removeAttachment(key: string) {
    setAttachments((prev) => {
      const target = prev.find((a) => a.key === key);
      if (target?.kind === "new") URL.revokeObjectURL(target.previewUrl);
      return prev.filter((a) => a.key !== key);
    });
    setDirty(true);
  }

  // 새 이미지 업로드 → 저장할 이미지 목록(첨부 순서 유지) 만들기
  async function uploadAll(uploaded: string[]): Promise<NoticeImageRef[]> {
    const supabase = createClient();
    const result: NoticeImageRef[] = [];
    for (const a of attachments) {
      if (a.kind === "saved") {
        result.push({ path: a.path, width: a.width, height: a.height });
        continue;
      }
      const processed = await processImage(a.file); // 긴 변 1600px · WebP
      const path = makeStoragePath(processed.extension, "notices");
      const { error } = await supabase.storage.from(BUCKET).upload(path, processed.blob, { contentType: processed.blob.type, cacheControl: "31536000" });
      if (error) throw new Error(`이미지 업로드 실패: ${error.message}`);
      uploaded.push(path);
      result.push({ path, width: processed.width, height: processed.height });
    }
    return result;
  }

  async function save() {
    const uploaded: string[] = [];
    try {
      const images = await uploadAll(uploaded);
      // 수정할 때 예약을 건드리지 않았으면 게시일은 그대로 둬요(undefined).
      const schedule = isEdit && scheduledAt === initialSchedule ? undefined : scheduledAt;
      const input = { title, contentHtml: html, images, scheduledAt: schedule };
      const result = notice ? await updateNotice(notice.id, input) : await createNotice(input);
      if (!result.ok) throw new Error(result.error);

      if (scheduledAt && schedule !== undefined) notify.success(`${formatScheduleLabel(scheduledAt)}에 게시될 예정이에요`);
      else notify.success(isEdit ? "공지사항이 저장되었어요" : "공지사항이 등록되었어요");
      router.push("/admin/notices");
    } catch (err) {
      if (uploaded.length > 0) await createClient().storage.from(BUCKET).remove(uploaded);
      notify.error(err instanceof Error && err.message ? err.message : "등록에 실패했어요. 다시 시도해 주세요");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!title.trim()) found.title = "제목을 입력해 주세요.";
    if (textLength === 0) found.body = "본문을 입력해 주세요.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    await confirm({
      title: isEdit ? "정말 저장하시겠습니까?" : "정말 등록하시겠습니까?",
      description: scheduledAt ? `${formatScheduleLabel(scheduledAt)}에 게시돼요.` : isEdit ? "저장하면 사이트에 바로 반영돼요." : "등록하면 사이트에 바로 게시돼요.",
      confirmLabel: isEdit ? "저장" : "등록",
      action: save, // 저장하는 동안 버튼에 로딩 표시 · 끝나면 팝업이 닫혀요.
    });
  }

  async function handleCancel() {
    if (dirty) {
      const ok = await confirm({ title: "작성 중인 내용이 사라져요", description: "저장하지 않고 목록으로 이동할까요?", confirmLabel: "이동" });
      if (!ok) return;
    }
    router.push("/admin/notices");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex max-w-[860px] flex-col gap-6">
      {/* ① 제목 */}
      <section className="rounded-xl border border-a-line bg-a-base p-8">
        <Field label="제목" required error={errors.title}>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
              if (errors.title) setErrors((x) => ({ ...x, title: undefined }));
            }}
            maxLength={200}
            aria-invalid={Boolean(errors.title) || undefined}
            className={inputClass}
            placeholder="예: Naily 서비스 오픈 안내 🎉"
          />
        </Field>
      </section>

      {/* ② 본문 */}
      <section className="rounded-xl border border-a-line bg-a-base p-8">
        <Field label="본문" required hint="버튼으로 바로 서식이 적용돼요. 보이는 그대로 사이트에 올라가요." error={errors.body}>
          <RichTextEditor
            initialHtml={notice?.contentHtml ?? ""}
            maxLength={NOTICE_TEXT_MAX}
            invalid={Boolean(errors.body)}
            placeholder="공지 내용을 입력해 주세요"
            onChange={(value, length) => {
              setHtml(value);
              setTextLength(length);
              setDirty(true);
              if (length > 0) setErrors((x) => (x.body ? { ...x, body: undefined } : x));
            }}
          />
        </Field>
      </section>

      {/* ③ 이미지 첨부 */}
      <section className="rounded-xl border border-a-line bg-a-base p-8">
        <div className="mb-4">
          <h2 className="text-base leading-6 font-bold">
            이미지 첨부 <span className="ml-1 font-normal text-a-fg-tertiary tabular-nums">{attachments.length} / {NOTICE_IMAGE_MAX}</span>
          </h2>
          <p className="mt-0.5 text-[13px] leading-5 text-a-fg-tertiary">
            최대 {NOTICE_IMAGE_MAX}장 · 장당 {NOTICE_IMAGE_MAX_MB}MB 이하 · JPG, JPEG, PNG · 본문 아래에 첨부한 순서대로 보여요
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {attachments.map((a, i) => (
            <div key={a.key} className="relative size-[120px] overflow-hidden rounded-lg border border-a-line bg-a-subtle">
              {/* 업로드 전 미리보기라 next/image 대신 일반 img를 써요. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.kind === "new" ? a.previewUrl : a.url} alt={`첨부 이미지 ${i + 1}`} className="size-full object-cover" />
              <button
                type="button"
                aria-label={`첨부 이미지 ${i + 1} 삭제`}
                onClick={() => removeAttachment(a.key)}
                className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-a-inverse/80 text-a-fg-inverse hover:bg-a-inverse"
              >
                <X size={14} strokeWidth={2.25} aria-hidden />
              </button>
            </div>
          ))}
          {attachments.length < NOTICE_IMAGE_MAX && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex size-[120px] flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-a-line-strong bg-a-subtle text-sm text-a-fg-secondary transition-colors hover:bg-a-muted"
            >
              <Plus size={22} strokeWidth={1.75} aria-hidden />
              추가
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT.join(",")}
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = ""; // 같은 파일을 다시 고를 수 있게
            }}
          />
        </div>
      </section>

      {/* ④ 예약 · ⑤ 취소 / 등록 — 긴 글에서도 항상 보이도록 화면 아래에 고정 */}
      <div className="sticky bottom-0 z-20 -mt-2 flex items-center gap-3 border-t border-a-line bg-a-subtle/95 py-4 backdrop-blur">
        {canSchedule && (
          <>
            <SchedulePicker
              value={scheduledAt}
              onApply={(iso) => {
                setScheduledAt(iso);
                setDirty(true);
              }}
            />
            {scheduledAt && (
              <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-a-info-line bg-a-info-bg pr-1.5 pl-3 text-sm font-medium text-a-info">
                <Clock size={16} strokeWidth={1.75} aria-hidden />
                {formatScheduleLabel(scheduledAt)}에 게시돼요
                <button
                  type="button"
                  aria-label="예약 취소 (바로 등록으로 바꾸기)"
                  onClick={() => {
                    setScheduledAt(null);
                    setDirty(true);
                  }}
                  className="flex size-6 items-center justify-center rounded-full hover:bg-a-info-line"
                >
                  <X size={14} strokeWidth={2.25} aria-hidden />
                </button>
              </span>
            )}
          </>
        )}
        <div className="ml-auto flex gap-2">
          <Button onClick={handleCancel}>취소</Button>
          <Button type="submit" variant="primary">
            {isEdit ? "저장" : "등록"}
          </Button>
        </div>
      </div>
    </form>
  );
}
