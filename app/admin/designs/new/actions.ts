"use server";
// 디자인 등록 서버 액션.
// 이미지 파일 자체는 브라우저가 Storage에 직접 올리고, 여기서는 "글자 데이터"만 받아 DB에 저장해요.
// (Server Action은 기본적으로 요청 크기가 1MB로 제한돼서, 큰 이미지를 여기로 보내지 않아요.)
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type NewDesignInput = {
  title: string;
  description: string;
  feasibilityNote: string;
  sourceType: "admin" | "ai_generated";
  status: "approved" | "pending";
  credit: { site: string; url: string; author: string; license: string } | null;
  generationMeta: { tool: string; prompt: string } | null;
  tagIds: number[];
  images: { path: string; width: number; height: number }[];
};

export type CreateDesignResult = { ok: true; id: string } | { ok: false; error: string };

// 빈 문자열은 DB에 null로 넣어요. ("값 없음"을 한 가지로 통일)
const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

export async function createDesign(input: NewDesignInput): Promise<CreateDesignResult> {
  // 화면에서 이미 막았더라도 서버에서 다시 확인해요.
  // 브라우저에서 오는 값은 개발자 도구로 얼마든지 조작할 수 있기 때문이에요.
  await requireAdmin();

  const title = input.title.trim();
  if (!title) return { ok: false, error: "제목을 입력해 주세요." };
  if (input.images.length === 0) return { ok: false, error: "이미지를 1장 이상 올려 주세요." };
  if (input.tagIds.length === 0) return { ok: false, error: "태그를 1개 이상 선택해 주세요." };
  if (!["admin", "ai_generated"].includes(input.sourceType)) return { ok: false, error: "출처 구분이 올바르지 않아요." };
  if (!["approved", "pending"].includes(input.status)) return { ok: false, error: "공개 상태가 올바르지 않아요." };
  if (!input.images.every((img) => /^designs\/\d{4}\/\d{2}\/[\w-]+\.(webp|jpg)$/.test(img.path))) {
    return { ok: false, error: "이미지 경로가 올바르지 않아요." };
  }

  let credit = null;
  if (input.sourceType === "admin") {
    const c = input.credit;
    if (!c || !c.site.trim() || !c.url.trim() || !c.license.trim()) {
      return { ok: false, error: "무료 이미지는 출처(사이트, URL, 라이선스)를 꼭 입력해 주세요." };
    }
    credit = { site: c.site.trim(), url: c.url.trim(), author: orNull(c.author), license: c.license.trim() };
  }

  const generationMeta =
    input.sourceType === "ai_generated" && input.generationMeta
      ? { tool: orNull(input.generationMeta.tool), prompt: orNull(input.generationMeta.prompt) }
      : null;

  const supabase = await createClient();
  // rpc(): DB 함수(0004_create_design_fn.sql)를 호출해요. 인자 이름이 함수 매개변수와 같아야 해요.
  const { data, error } = await supabase.rpc("create_design", {
    p_title: title,
    p_description: orNull(input.description),
    p_source_type: input.sourceType,
    p_status: input.status,
    p_credit: credit,
    p_generation_meta: generationMeta,
    p_feasibility_note: orNull(input.feasibilityNote),
    p_tag_ids: input.tagIds,
    p_images: input.images,
  });

  if (error) return { ok: false, error: `저장하지 못했어요: ${error.message}` };

  // 디자인 목록 캐시를 새로 고치라고 알려요. (사용자용 목록 화면을 만들면 이 태그를 써요)
  updateTag("designs");

  return { ok: true, id: data as string };
}
