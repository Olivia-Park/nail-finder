"use client";
// 배너 등록 · 수정 폼
// - 이미지 2장: PC용 2400×600(4:1) + 모바일용 1080×360(3:1) (Figma Foundation 규격)
// - 문구 · 로고는 이미지 가운데 80% 안(세이프 존)에 넣어 주세요. 화면 폭에 따라 가장자리가 조금 잘릴 수 있어요.
// - 저장 순서: 이미지 변환(WebP) → Storage 업로드 → 서버 액션 저장 → 실패하면 방금 올린 파일 삭제
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Choice, Field, Section, inputClass } from "../designs/_components/legacy-form-parts";
import { makeStoragePath, processImage } from "../designs/new/image";
import { createBanner, updateBanner } from "./actions";

const BUCKET = "design-images";

const SLOTS = {
  pc: { label: "PC 이미지", width: 2400, height: 600, ratio: "4 / 1" },
  mobile: { label: "모바일 이미지", width: 1080, height: 360, ratio: "3 / 1" },
} as const;
type Slot = keyof typeof SLOTS;

type Picked = { file: File; previewUrl: string; width: number; height: number };

export type BannerFormValues = {
  title: string;
  linkUrl: string | null;
  isActive: boolean;
  pcImageUrl: string;
  mobileImageUrl: string;
};

export function BannerForm({ id, initial }: { id?: number; initial?: BannerFormValues }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [linkUrl, setLinkUrl] = useState(initial?.linkUrl ?? "");
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [picked, setPicked] = useState<Partial<Record<Slot, Picked>>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 페이지를 떠날 때 미리보기 주소(blob:) 해제
  const pickedRef = useRef(picked);
  useEffect(() => {
    pickedRef.current = picked;
  }, [picked]);
  useEffect(() => () => Object.values(pickedRef.current).forEach((p) => p && URL.revokeObjectURL(p.previewUrl)), []);

  async function pick(slot: Slot, file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;
    const previewUrl = URL.createObjectURL(file);
    // 원본 크기를 알아야 비율 · 해상도 안내를 할 수 있어요.
    const size = await new Promise<{ width: number; height: number }>((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => resolve({ width: 0, height: 0 });
      img.src = previewUrl;
    });
    setPicked((prev) => {
      const old = prev[slot];
      if (old) URL.revokeObjectURL(old.previewUrl);
      return { ...prev, [slot]: { file, previewUrl, ...size } };
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError("배너 문구를 입력해 주세요.");
    if (!id && (!picked.pc || !picked.mobile)) return setError("PC 이미지와 모바일 이미지를 모두 골라 주세요.");

    const supabase = createClient();
    const uploaded: string[] = [];
    try {
      const paths: Partial<Record<Slot, string>> = {};
      for (const slot of ["pc", "mobile"] as const) {
        const item = picked[slot];
        if (!item) continue;
        setBusy(`${SLOTS[slot].label} 올리는 중…`);
        // 긴 변을 규격 너비(PC 2400 · 모바일 1080)까지 줄이고 WebP로 바꿔요.
        const processed = await processImage(item.file, SLOTS[slot].width);
        const path = makeStoragePath(processed.extension, "banners");
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, processed.blob, {
          contentType: processed.blob.type,
          cacheControl: "31536000",
        });
        if (uploadError) throw new Error(`업로드 실패: ${uploadError.message}`);
        uploaded.push(path);
        paths[slot] = path;
      }

      setBusy("저장 중…");
      const fields = { title, linkUrl, isActive };
      const result = id
        ? await updateBanner(id, { ...fields, pcImagePath: paths.pc, mobileImagePath: paths.mobile })
        : await createBanner({ ...fields, pcImagePath: paths.pc!, mobileImagePath: paths.mobile! });
      if (!result.ok) throw new Error(result.error);

      router.push("/admin/banners");
    } catch (err) {
      // 저장에 실패하면 방금 올린 파일을 지워서 "주인 없는 파일"이 남지 않게 해요.
      if (uploaded.length > 0) await supabase.storage.from(BUCKET).remove(uploaded);
      setError(err instanceof Error ? err.message : String(err));
      setBusy(null);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-8">
      <Section title="배너 정보">
        <div className="flex flex-col gap-3">
          <Field label="배너 문구 * (목록 구분용 이름 · 이미지를 못 보는 사용자에게 읽어 주는 글)">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} className={inputClass} placeholder="예: 겨울 시즌 네일 트렌드" />
          </Field>
          <Field label="링크 (비워 두면 눌러도 이동하지 않아요)">
            <input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} className={inputClass} placeholder="예: /?tags=winter  또는  https://instagram.com/naily_korea" />
          </Field>
          <p className="text-xs text-zinc-500">
            사이트 안 주소는 <code>/</code>로 시작해요. 홈에서 태그를 골라 둔 화면의 주소를 그대로 복사해 넣으면 돼요. 바깥 주소는 새 탭으로 열려요.
          </p>
          <div>
            <Choice checked={isActive} onChange={() => setIsActive((v) => !v)} label={isActive ? "노출" : "숨김"} />
          </div>
        </div>
      </Section>

      <Section title="이미지" hint="JPG · PNG · WebP. 저장할 때 자동으로 WebP로 줄여요. 문구 · 로고는 가운데 80% 안에 넣어 주세요.">
        <div className="flex flex-col gap-6">
          {(["pc", "mobile"] as const).map((slot) => (
            <ImagePicker
              key={slot}
              slot={slot}
              picked={picked[slot]}
              currentUrl={slot === "pc" ? initial?.pcImageUrl : initial?.mobileImageUrl}
              onPick={(file) => pick(slot, file)}
            />
          ))}
        </div>
      </Section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={busy !== null}
          className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {id ? "수정 저장" : "등록"}
        </button>
        <Link href="/admin/banners" className="text-sm text-zinc-500 hover:underline">
          취소
        </Link>
        {busy && <span className="text-sm text-zinc-500">{busy}</span>}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

function ImagePicker({
  slot,
  picked,
  currentUrl,
  onPick,
}: {
  slot: Slot;
  picked: Picked | undefined;
  currentUrl: string | undefined;
  onPick: (file: File | undefined) => void;
}) {
  const spec = SLOTS[slot];
  const src = picked?.previewUrl ?? currentUrl;

  // 비율이 3% 넘게 다르거나 규격보다 작으면 알려줘요. (저장은 막지 않아요)
  const warnings: string[] = [];
  if (picked && picked.width > 0) {
    const expected = spec.width / spec.height;
    const actual = picked.width / picked.height;
    if (Math.abs(actual - expected) / expected > 0.03) {
      warnings.push(`비율이 ${spec.ratio.replace(" / ", ":")}이 아니에요. 위아래나 양옆이 잘려 보일 수 있어요.`);
    }
    if (picked.width < spec.width) warnings.push(`너비가 ${spec.width}px보다 작아서 큰 화면에서 흐릿할 수 있어요.`);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">
          {spec.label} <span className="text-xs font-normal text-zinc-500">{spec.width}×{spec.height} ({spec.ratio.replace(" / ", ":")})</span>
        </span>
        <label className="cursor-pointer rounded-md border border-zinc-300 px-2.5 py-1 text-xs dark:border-zinc-700">
          {src ? "바꾸기" : "고르기"}
          <input type="file" accept="image/*" hidden onChange={(e) => onPick(e.target.files?.[0])} />
        </label>
      </div>
      {/* 실제 화면과 같은 비율 · 모서리로 미리 보여줘요. (object-cover: 비율이 다르면 잘린 모습 그대로) */}
      <div
        className={`overflow-hidden bg-zinc-100 dark:bg-zinc-900 ${slot === "pc" ? "rounded-[20px]" : "max-w-[358px] rounded-2xl"}`}
        style={{ aspectRatio: spec.ratio }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-xs text-zinc-500">이미지를 골라 주세요</div>
        )}
      </div>
      {picked && (
        <p className="text-xs text-zinc-500">
          {picked.file.name} · {picked.width}×{picked.height}
        </p>
      )}
      {warnings.map((w) => (
        <p key={w} className="text-xs text-amber-600">
          {w}
        </p>
      ))}
    </div>
  );
}
