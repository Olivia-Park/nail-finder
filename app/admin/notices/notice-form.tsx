"use client";
// 공지사항 작성 · 수정 폼
// - 본문은 간단한 서식 글자로 써요. 버튼을 누르면 서식이 자동으로 들어가요. (lib/notice-format.ts)
// - [이미지 넣기]: 사진을 WebP로 줄여서 Storage(notices/ 폴더)에 올리고, 커서 자리에 이미지 줄을 넣어요.
// - [미리보기]: 사용자 화면과 같은 컴포넌트로 그려서 실제 모습 그대로 확인할 수 있어요.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { NoticeBody } from "@/components/notice/notice-body";
import { createClient } from "@/lib/supabase/client";
import { Choice, Field, Section, inputClass } from "../designs/_components/legacy-form-parts";
import { makeStoragePath, processImage } from "../designs/new/image";
import { createNotice, updateNotice, type NoticeInput } from "./actions";

const BUCKET = "design-images";

export type NoticeFormValues = {
  title: string;
  body: string;
  isPinned: boolean;
  isPublished: boolean;
  publishedAt: string; // ISO
};

export function NoticeForm({ id, initial }: { id?: number; initial?: NoticeFormValues }) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [isPinned, setIsPinned] = useState(initial?.isPinned ?? false);
  const [isPublished, setIsPublished] = useState(initial?.isPublished ?? true);
  // 입력칸(datetime-local)은 "2026-11-18T09:00" 같은 한국 시간 글자로 다뤄요.
  // 새 공지는 비워 두면 "등록하는 순간"이 게시일이 돼요.
  const [publishedAt, setPublishedAt] = useState(initial ? toKstInput(initial.publishedAt) : "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 커서(선택 영역)에 글자를 넣거나 감싸는 도우미
  function edit(transform: (selected: string) => { text: string; cursor?: number }) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const { text, cursor } = transform(body.slice(start, end));
    const next = body.slice(0, start) + text + body.slice(end);
    setBody(next);
    // 글자가 바뀐 뒤 커서 위치를 옮겨요. (다음 화면 그리기 이후에 실행)
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + (cursor ?? text.length);
      el.setSelectionRange(pos, pos);
    });
  }

  // 지금 줄이 비어 있지 않으면 앞뒤로 줄바꿈을 넣어서 "한 줄 전체"로 들어가게 해요.
  function insertBlock(line: string) {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? body.length;
    const before = body.slice(0, start);
    const prefix = before === "" || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    edit(() => ({ text: `${prefix}${line}\n\n` }));
  }

  function addHeading() {
    edit((sel) => {
      const text = sel || "소제목";
      return { text: `\n## ${text}\n`, cursor: sel ? undefined : 4 + text.length };
    });
  }

  function addBold() {
    edit((sel) => {
      const text = sel || "굵게 쓸 글자";
      return { text: `**${text}**`, cursor: sel ? undefined : 2 + text.length };
    });
  }

  function addLink() {
    const url = window.prompt("연결할 주소를 입력하세요.\n사이트 안: /support · 바깥: https://...");
    if (!url) return;
    if (!/^(\/|https:\/\/)/.test(url.trim())) {
      setError("링크 주소는 / 또는 https:// 로 시작해야 해요.");
      return;
    }
    edit((sel) => ({ text: `[${sel || "링크 글자"}](${url.trim()})` }));
  }

  async function addImage(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) return;
    setBusy("이미지 올리는 중…");
    try {
      const processed = await processImage(file);
      const path = makeStoragePath(processed.extension, "notices");
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, processed.blob, {
        contentType: processed.blob.type,
        cacheControl: "31536000", // 1년: 파일 이름이 매번 달라서 오래 캐시해도 안전해요.
      });
      if (uploadError) throw new Error(uploadError.message);
      const url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      insertBlock(`![](${url})`);
    } catch (e) {
      setError(`이미지를 올리지 못했어요: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = ""; // 같은 파일을 다시 고를 수 있게
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("제목을 입력해 주세요.");
      return;
    }
    const input: NoticeInput = { title, body, isPinned, isPublished, publishedAt: fromKstInput(publishedAt) };
    setBusy("저장 중…");
    const result = id ? await updateNotice(id, input) : await createNotice(input);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/admin/notices");
  }

  const toolButton = "rounded-md border border-zinc-300 px-2.5 py-1 text-xs disabled:opacity-50 dark:border-zinc-700";

  return (
    <form onSubmit={submit} className="flex flex-col gap-8">
      <Section title="기본 정보">
        <div className="flex flex-col gap-3">
          <Field label="제목 *">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={inputClass} placeholder="예: Naily 서비스 오픈 안내 🎉" />
          </Field>
          <Field label="게시일 (한국 시간 · 비워 두면 저장하는 순간)">
            <input type="datetime-local" value={publishedAt} onChange={(e) => setPublishedAt(e.target.value)} className={inputClass} />
          </Field>
          <p className="-mt-1 text-xs text-zinc-500">게시일을 미래로 정하면 그 시간부터 사용자에게 보여요. (예약 게시)</p>
          <div className="flex flex-wrap gap-2">
            <Choice checked={isPublished} onChange={() => setIsPublished((v) => !v)} label={isPublished ? "공개" : "비공개"} />
            <Choice checked={isPinned} onChange={() => setIsPinned((v) => !v)} label={isPinned ? "상단 고정 켬" : "상단 고정 끔"} />
          </div>
        </div>
      </Section>

      <Section
        title="본문"
        hint="빈 줄로 문단을 나눠요. 버튼으로 소제목 · 굵게 · 링크 · 이미지를 넣을 수 있어요."
        action={
          <div className="flex rounded-lg border border-zinc-300 p-0.5 text-xs dark:border-zinc-700">
            {(["write", "preview"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-md px-2.5 py-1 ${tab === t ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "text-zinc-500"}`}
              >
                {t === "write" ? "작성" : "미리보기"}
              </button>
            ))}
          </div>
        }
      >
        {tab === "write" ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={addHeading} className={toolButton}>
                소제목
              </button>
              <button type="button" onClick={addBold} className={toolButton}>
                굵게
              </button>
              <button type="button" onClick={addLink} className={toolButton}>
                링크
              </button>
              <button type="button" disabled={busy !== null} onClick={() => fileRef.current?.click()} className={toolButton}>
                이미지 넣기
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) addImage(file);
                }}
              />
            </div>
            <textarea
              ref={textareaRef}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={16}
              maxLength={20000}
              className={`${inputClass} font-mono leading-6`}
              placeholder={"## Naily가 문을 열었어요\n\n네일을 좋아하는 모든 분들이…"}
            />
            <p className="text-right text-[11px] text-zinc-500">{body.length.toLocaleString()} / 20,000</p>
          </div>
        ) : (
          // 사용자 화면의 "펼친 본문"과 같은 배경 · 여백
          <div className="mx-auto w-full max-w-[390px] rounded-xl bg-surface px-4 pt-6 pb-8">
            {body.trim() ? <NoticeBody body={body} /> : <p className="text-sm text-fg-tertiary">본문이 비어 있어요.</p>}
          </div>
        )}
      </Section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={busy !== null}
          className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {id ? "수정 저장" : "등록"}
        </button>
        <Link href="/admin/notices" className="text-sm text-zinc-500 hover:underline">
          취소
        </Link>
        {busy && <span className="text-sm text-zinc-500">{busy}</span>}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

// ISO 시간 → 한국 시간 입력칸 값 "2026-11-18T09:00"
// sv-SE(스웨덴) 형식이 "2026-11-18 09:00" 모양이라 공백만 T로 바꿔요.
function toKstInput(iso: string): string {
  const text = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
  return text.replace(" ", "T");
}

// 입력칸 값(한국 시간) → ISO 시간. 한국은 서머타임이 없어서 항상 +09:00이에요. 빈 값은 그대로 ""(= 지금)
function fromKstInput(value: string): string {
  return value ? `${value}:00+09:00` : "";
}
