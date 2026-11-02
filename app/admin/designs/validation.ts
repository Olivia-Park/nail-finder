// 디자인 등록·수정에서 공통으로 쓰는 서버 쪽 입력값 검사.
// 브라우저에서 오는 값은 조작될 수 있어서, 화면에서 검사했더라도 서버에서 반드시 다시 검사해요.
import { isDesignStatus, type DesignStatus } from "@/lib/design-status";

export type DesignFieldsInput = {
  title: string;
  description: string;
  feasibilityNote: string;
  sourceType: "admin" | "ai_generated";
  status: DesignStatus;
  credit: { site: string; url: string; author: string; license: string } | null;
  generationMeta: { tool: string; prompt: string } | null;
  tagIds: number[];
};

// DB 함수(create_design, update_design)에 그대로 넘길 수 있는 모양
export type DesignFieldsParams = {
  p_title: string;
  p_description: string | null;
  p_source_type: "admin" | "ai_generated";
  p_status: DesignStatus;
  p_credit: { site: string; url: string; author: string | null; license: string } | null;
  p_generation_meta: { tool: string | null; prompt: string | null } | null;
  p_feasibility_note: string | null;
  p_tag_ids: number[];
};

// 빈 문자열은 DB에 null로 넣어요. ("값 없음"을 한 가지로 통일)
const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

export function validateDesignFields(
  input: DesignFieldsInput,
): { ok: true; params: DesignFieldsParams } | { ok: false; error: string } {
  const title = input.title.trim();
  if (!title) return { ok: false, error: "제목을 입력해 주세요." };
  if (input.tagIds.length === 0) return { ok: false, error: "태그를 1개 이상 선택해 주세요." };
  if (!input.tagIds.every((id) => Number.isInteger(id))) return { ok: false, error: "태그 값이 올바르지 않아요." };
  if (input.sourceType !== "admin" && input.sourceType !== "ai_generated") {
    return { ok: false, error: "출처 구분이 올바르지 않아요." };
  }
  if (!isDesignStatus(input.status)) return { ok: false, error: "공개 상태가 올바르지 않아요." };

  let credit: DesignFieldsParams["p_credit"] = null;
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

  return {
    ok: true,
    params: {
      p_title: title,
      p_description: orNull(input.description),
      p_source_type: input.sourceType,
      p_status: input.status,
      p_credit: credit,
      p_generation_meta: generationMeta,
      p_feasibility_note: orNull(input.feasibilityNote),
      p_tag_ids: input.tagIds,
    },
  };
}
