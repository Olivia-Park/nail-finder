"use client";
// 배너 등록 · 수정 폼 (Figma ADMIN 06)
// ① 배너 정보: 배너 문구*(목록 구분용 + 이미지 대체 텍스트) · 링크(선택) · 노출 스위치
// ② 이미지: 1200×300(4:1) 1장 · PC · 모바일 공통 · 560×140(PC 실제 크기) 미리보기 + 가운데 80% 안전 영역 점선 + [변경] [삭제]
// ③ 미리보기: 사이트 홈에서 PC(최대 560×140 · 가운데) · 모바일(화면 폭 − 좌우 16px)로 어떻게 보일지
// ④ [취소] [저장] → 성공/실패 토스트
//
// 저장 순서: 이미지 변환(WebP) → Storage 업로드 → 서버 액션 저장 → 실패하면 방금 올린 파일 삭제
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { useConfirm } from "@/components/admin/confirm";
import { Switch } from "@/components/admin/switch";
import { notify } from "@/components/admin/toast";
import { Button, Field, inputClass } from "@/components/admin/ui";
import { BANNER_HEIGHT, BANNER_RATIO_LABEL, BANNER_WIDTH } from "@/lib/banner-rules";
import type { AdminBanner } from "@/lib/data/admin-banners";
import { createClient } from "@/lib/supabase/client";
import { makeStoragePath, processImage } from "../designs/new/image";
import { createBanner, updateBanner } from "./actions";

const BUCKET = "design-images";
const MAX_FILE_MB = 10; // 변환 전 원본 기준
const RATIO = BANNER_WIDTH / BANNER_HEIGHT; // 4

type Picked = { file: File; previewUrl: string; width: number; height: number };

export function BannerForm({ banner }: { banner?: AdminBanner }) {
  const isEdit = Boolean(banner);
  const router = useRouter();
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(banner?.title ?? "");
  const [linkUrl, setLinkUrl] = useState(banner?.linkUrl ?? "");
  const [isActive, setIsActive] = useState(banner?.isActive ?? true);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [removedSaved, setRemovedSaved] = useState(false); // 수정 화면에서 기존 이미지를 [삭제]했는지
  const [errors, setErrors] = useState<{ title?: string; link?: string; image?: string }>({});
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  // 페이지를 떠날 때 미리보기 주소(blob:) 해제
  const pickedRef = useRef(picked);
  useEffect(() => {
    pickedRef.current = picked;
  }, [picked]);
  useEffect(
    () => () => {
      if (pickedRef.current) URL.revokeObjectURL(pickedRef.current.previewUrl);
    },
    [],
  );

  // 지금 보여줄 이미지: 새로 고른 것 → 없으면 저장된 것
  const imageUrl = picked?.previewUrl ?? (removedSaved ? null : (banner?.imageUrl ?? null));
  const fileLabel = picked?.file.name ?? "";
  const sizeLabel = picked ? `${picked.width}×${picked.height} · ${Math.round(picked.file.size / 1024)}KB` : banner && !removedSaved ? `${banner.width}×${banner.height}` : "";

  async function pick(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return notify.warning("이미지 파일만 올릴 수 있어요");
    if (file.size > MAX_FILE_MB * 1024 * 1024) return notify.warning(`${MAX_FILE_MB}MB 이하 이미지만 올릴 수 있어요`);
    const previewUrl = URL.createObjectURL(file);
    // 원본 크기를 알아야 비율 안내를 할 수 있어요.
    const size = await new Promise<{ width: number; height: number }>((resolve) => {
      const img = new window.Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => resolve({ width: 0, height: 0 });
      img.src = previewUrl;
    });
    // 비율이 4:1에서 5% 넘게 벗어나면 안내 (업로드는 허용 · 가운데 기준으로 잘려 보여요)
    if (size.width > 0 && Math.abs(size.width / size.height - RATIO) / RATIO > 0.05) {
      notify.warning(`${BANNER_WIDTH}×${BANNER_HEIGHT}(${BANNER_RATIO_LABEL}) 이미지를 권장해요. 지금 이미지는 가운데 기준으로 잘려 보여요`);
    }
    setPicked((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return { file, previewUrl, ...size };
    });
    setErrors((e) => ({ ...e, image: undefined }));
    setDirty(true);
  }

  function removeImage() {
    setPicked((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    if (banner) setRemovedSaved(true);
    setDirty(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!title.trim()) found.title = "배너 문구를 입력해 주세요.";
    if (linkUrl.trim() && !/^(\/|https:\/\/)\S+$/.test(linkUrl.trim())) found.link = "/ 또는 https:// 로 시작하는 주소만 쓸 수 있어요.";
    if (!imageUrl) found.image = "배너 이미지를 올려 주세요.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    const supabase = createClient();
    let uploadedPath: string | null = null;
    try {
      let image: { path: string; width: number; height: number } | undefined;
      if (picked) {
        // 긴 변 최대 1200px(PC 표시 크기의 2배 · 고해상도 화면용)까지 줄이고 WebP로 바꿔요.
        const processed = await processImage(picked.file, BANNER_WIDTH);
        const path = makeStoragePath(processed.extension, "banners");
        const { error } = await supabase.storage.from(BUCKET).upload(path, processed.blob, { contentType: processed.blob.type, cacheControl: "31536000" });
        if (error) throw new Error(`이미지 업로드 실패: ${error.message}`);
        uploadedPath = path;
        image = { path, width: processed.width, height: processed.height };
      }

      const fields = { title, linkUrl, isActive };
      const result = banner ? await updateBanner(banner.id, { ...fields, image }) : await createBanner({ ...fields, image: image! });
      if (!result.ok) throw new Error(result.error);

      notify.success(isEdit ? "배너가 저장되었어요" : "배너가 등록되었어요");
      if (result.notice) notify.warning(result.notice);
      router.push("/admin/banners");
    } catch (err) {
      // 저장에 실패하면 방금 올린 파일을 지워서 "주인 없는 파일"이 남지 않게 해요.
      if (uploadedPath) await supabase.storage.from(BUCKET).remove([uploadedPath]);
      const message = err instanceof Error ? err.message : "저장에 실패했어요. 다시 시도해 주세요";
      if (message.includes("최대")) notify.warning(message);
      else notify.error(message);
      setBusy(false);
    }
  }

  async function handleCancel() {
    if (dirty) {
      const ok = await confirm({ title: "작성 중인 내용이 사라져요", description: "저장하지 않고 목록으로 이동할까요?", confirmLabel: "이동" });
      if (!ok) return;
    }
    router.push("/admin/banners");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex max-w-[860px] flex-col gap-6">
      {/* ① 배너 정보 */}
      <section className="rounded-xl border border-a-line bg-a-base p-8">
        <h2 className="mb-5 text-xl leading-7 font-bold">배너 정보</h2>
        <div className="flex flex-col gap-5">
          <Field label="배너 문구" required hint="목록에서 배너를 구분하는 이름이자, 이미지를 볼 수 없는 사용자에게 읽어 주는 글이에요." error={errors.title}>
            <input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
                if (errors.title) setErrors((x) => ({ ...x, title: undefined }));
              }}
              maxLength={100}
              aria-invalid={Boolean(errors.title) || undefined}
              className={inputClass}
              placeholder="예: 겨울 시즌 네일 트렌드"
            />
          </Field>
          <Field label="링크" hint="사이트 안 주소는 /로 시작해요. 비워 두면 눌러도 이동하지 않아요. 바깥 주소는 새 탭으로 열려요." error={errors.link}>
            <input
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                setDirty(true);
                if (errors.link) setErrors((x) => ({ ...x, link: undefined }));
              }}
              maxLength={500}
              aria-invalid={Boolean(errors.link) || undefined}
              className={inputClass}
              placeholder="예: /?tags=winter  또는  https://instagram.com/naily_korea"
            />
          </Field>
          <div className="flex items-center gap-3">
            <Switch
              checked={isActive}
              onChange={(v) => {
                setIsActive(v);
                setDirty(true);
              }}
              label="노출"
            />
            <div>
              <p className="text-base leading-6 font-bold">노출</p>
              <p className="text-[13px] leading-5 text-a-fg-tertiary">켜 두면 사이트 홈의 롤링 배너에 보여요</p>
            </div>
          </div>
        </div>
      </section>

      {/* ② 이미지 + ③ 미리보기 */}
      <section className="rounded-xl border border-a-line bg-a-base p-8">
        <h2 className="text-xl leading-7 font-bold">이미지</h2>
        <p className="mt-1 mb-5 text-sm leading-5 text-a-fg-tertiary">
          {BANNER_WIDTH} × {BANNER_HEIGHT}px ({BANNER_RATIO_LABEL}) 이미지 1장 · PC와 모바일에 같은 이미지가 쓰여요 · JPG · PNG · WebP (저장 시 WebP로 변환)
        </p>

        <div className="flex items-end gap-5">
          {/* 560×140(PC에서 실제로 보이는 크기) 미리보기 + 가운데 80% 안전 영역 */}
          <div
            role={imageUrl ? undefined : "button"}
            tabIndex={imageUrl ? undefined : 0}
            onClick={() => !imageUrl && fileRef.current?.click()}
            onKeyDown={(e) => {
              if (!imageUrl && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                fileRef.current?.click();
              }
            }}
            className={`relative aspect-[4/1] w-[560px] shrink-0 overflow-hidden rounded-2xl ${
              imageUrl ? "bg-a-muted" : `cursor-pointer border-2 border-dashed ${errors.image ? "border-a-danger bg-a-danger-bg" : "border-a-line-strong bg-a-subtle hover:bg-a-muted"}`
            }`}
          >
            {imageUrl ? (
              <>
                {/* 업로드 전 미리보기라 일반 img를 써요. 사이트와 같이 가운데 기준으로 잘라서(object-cover) 보여줘요. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="배너 미리보기" className="size-full object-cover" />
                <div className="pointer-events-none absolute inset-y-[10%] inset-x-[10%] rounded-md border border-dashed border-white/80">
                  <span className="absolute bottom-1.5 left-2 text-[11px] text-white/90 drop-shadow">문구 · 로고 안전 영역(가운데 80%)</span>
                </div>
              </>
            ) : (
              <div className="flex size-full flex-col items-center justify-center text-center">
                <Upload size={24} strokeWidth={1.75} className="text-a-fg-secondary" aria-hidden />
                <p className="mt-2 text-base font-bold">이미지를 클릭해서 선택</p>
                <p className="mt-0.5 text-[13px] text-a-fg-tertiary">권장 {BANNER_WIDTH}×{BANNER_HEIGHT}</p>
              </div>
            )}
          </div>
          {imageUrl && (
            <div className="flex min-w-0 flex-col gap-2 pb-1">
              <div className="text-[13px] leading-5 text-a-fg-secondary">
                {fileLabel && <p className="truncate">{fileLabel}</p>}
                {sizeLabel && <p className="tabular-nums">{sizeLabel}</p>}
              </div>
              <div className="flex gap-2">
                <Button size="s" onClick={() => fileRef.current?.click()} disabled={busy}>
                  변경
                </Button>
                <Button size="s" variant="danger" onClick={removeImage} disabled={busy}>
                  삭제
                </Button>
              </div>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
        {errors.image && <p className="mt-2 text-[13px] leading-5 text-a-danger">{errors.image}</p>}

        {/* ③ 미리보기: 사이트 홈(검정 배경)에서 보이는 모습 */}
        <p className="mt-8 mb-3 text-base leading-6 font-bold">미리보기</p>
        <div className="flex items-start gap-6">
          <figure>
            <div className="flex h-[260px] w-[440px] flex-col gap-2 overflow-hidden rounded-xl bg-black p-3">
              <div className="h-2.5 w-full rounded-sm bg-white/15" aria-hidden />
              {/* PC: 최대 560×140 · 가운데 정렬 (미리보기에선 축소해서 보여줘요) */}
              <div className="mx-auto aspect-[4/1] w-[47%] overflow-hidden rounded-md bg-white/10">
                {imageUrl && <PreviewImage src={imageUrl} />}
              </div>
              <div className="grid flex-1 grid-cols-5 gap-1.5" aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="rounded-sm bg-white/10" />
                ))}
              </div>
            </div>
            <figcaption className="mt-2 text-center text-[13px] text-a-fg-tertiary">PC · 최대 560×140 · 가운데 정렬</figcaption>
          </figure>
          <figure>
            <div className="flex h-[260px] w-[130px] flex-col gap-1.5 overflow-hidden rounded-xl bg-black p-1.5">
              <div className="h-2 w-full rounded-sm bg-white/15" aria-hidden />
              {/* 모바일: 화면 폭 − 좌우 16px (390 기준 358×119) */}
              <div className="aspect-[4/1] w-full overflow-hidden rounded bg-white/10">{imageUrl && <PreviewImage src={imageUrl} />}</div>
              <div className="grid flex-1 grid-cols-2 gap-1" aria-hidden>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="rounded-sm bg-white/10" />
                ))}
              </div>
            </div>
            <figcaption className="mt-2 text-center text-[13px] text-a-fg-tertiary">모바일 · 화면 폭 − 좌우 16px</figcaption>
          </figure>
        </div>
      </section>

      {/* ④ 취소 · 저장 */}
      <div className="sticky bottom-0 z-20 -mt-2 flex items-center justify-end gap-2 border-t border-a-line bg-a-subtle/95 py-4 backdrop-blur">
        <Button onClick={handleCancel} disabled={busy}>
          취소
        </Button>
        <Button type="submit" variant="primary" loading={busy}>
          저장
        </Button>
      </div>
    </form>
  );
}

// 저장된 이미지(Supabase 주소)는 next/image로, 방금 고른 이미지(blob:)는 일반 img로
function PreviewImage({ src }: { src: string }) {
  if (src.startsWith("blob:")) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className="size-full object-cover" />;
  }
  return <Image src={src} alt="" width={BANNER_WIDTH / 2} height={BANNER_HEIGHT / 2} sizes="300px" className="size-full object-cover" />;
}
