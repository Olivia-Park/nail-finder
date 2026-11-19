"use server";
// 디자인 등록 서버 액션.
// 이미지 파일 자체는 브라우저가 Storage에 직접 올리고, 여기서는 "글자 데이터"만 받아 DB에 저장해요.
// (Server Action은 기본적으로 요청 크기가 1MB로 제한돼서, 큰 이미지를 여기로 보내지 않아요.)
import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isNewSourceChoice, validateDesignFields, type DesignFieldsInput } from "../validation";

export type NewDesignInput = DesignFieldsInput & {
  images: { path: string; width: number; height: number }[];
};

export type CreateDesignResult = { ok: true; id: string } | { ok: false; error: string };

export async function createDesign(input: NewDesignInput): Promise<CreateDesignResult> {
  await requireAdmin();

  // 새 디자인은 기여자 · 네일리스트 · AI 생성 중에서만 고를 수 있어요.
  if (!isNewSourceChoice(input.sourceType)) return { ok: false, error: "출처를 선택해 주세요." };
  const checked = validateDesignFields(input);
  if (!checked.ok) return checked;

  // 디자인 1건 = 사진 1장 (핀터레스트 방식). DB는 여러 장을 담을 수 있지만 지금은 1장으로 제한해요.
  if (input.images.length !== 1) return { ok: false, error: "사진은 1장만 등록할 수 있어요." };
  if (!input.images.every((img) => /^designs\/\d{4}\/\d{2}\/[\w-]+\.(webp|jpg)$/.test(img.path))) {
    return { ok: false, error: "이미지 경로가 올바르지 않아요." };
  }

  const supabase = await createClient();
  // rpc(): DB 함수(0004_create_design_fn.sql)를 호출해요. 인자 이름이 함수 매개변수와 같아야 해요.
  const { data, error } = await supabase.rpc("create_design", {
    ...checked.params,
    p_images: input.images,
  });

  if (error) return { ok: false, error: `저장하지 못했어요: ${error.message}` };

  // 사용자용 디자인 목록 캐시를 즉시 새로 고쳐요.
  updateTag("designs");

  return { ok: true, id: data as string };
}
