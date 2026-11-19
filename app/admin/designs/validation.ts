// 디자인 등록 · 수정에서 공통으로 쓰는 서버 쪽 입력값 검사.
// 브라우저에서 오는 값은 조작될 수 있어서, 화면에서 검사했더라도 서버에서 반드시 다시 검사해요.
import { SOURCE_CHOICES, maskName, type SourceType } from "@/lib/design-source";
import { isDesignStatus, type DesignStatus } from "@/lib/design-status";

export type PersonCreditInput = { name: string; shopName: string; nailistName: string };
export type StockCreditInput = { site: string; url: string; author: string; license: string };

export type DesignFieldsInput = {
  title: string;
  description: string;
  sourceType: SourceType;
  status: DesignStatus;
  // 기여자 · 네일리스트일 때만 사용
  person: PersonCreditInput | null;
  // 예전 방식(무료 이미지) 디자인을 수정할 때 기존 출처를 그대로 유지하려고 받아요.
  stock: StockCreditInput | null;
  // AI 생성 디자인의 기존 생성 정보(도구 · 프롬프트)를 그대로 유지하려고 받아요.
  generationMeta: { tool: string | null; prompt: string | null } | null;
  tagIds: number[];
};

// DB 함수(create_design, update_design)에 그대로 넘길 수 있는 모양
export type DesignFieldsParams = {
  p_title: string;
  p_description: string | null;
  p_source_type: SourceType;
  p_status: DesignStatus;
  p_credit: Record<string, string | null> | null; // 사이트에 보여줄 출처 (이름은 가린 값)
  p_private_credit: Record<string, string | null> | null; // 원본 출처 (관리자 전용 테이블에 저장)
  p_generation_meta: { tool: string | null; prompt: string | null } | null;
  p_feasibility_note: null; // 시술 메모는 Figma에서 삭제됐어요. (DB 컬럼은 남겨 둠)
  p_tag_ids: number[];
};

// 빈 문자열은 DB에 null로 넣어요. ("값 없음"을 한 가지로 통일)
const orNull = (v: string | null | undefined) => (v == null || v.trim() === "" ? null : v.trim());
const tooLong = (v: string | null, max: number) => v !== null && v.length > max;

export function validateDesignFields(
  input: DesignFieldsInput,
): { ok: true; params: DesignFieldsParams } | { ok: false; error: string } {
  const title = String(input.title ?? "").trim();
  if (!title) return { ok: false, error: "제목을 입력해 주세요." };
  if (title.length > 100) return { ok: false, error: "제목은 100자까지 쓸 수 있어요." };
  const description = orNull(input.description);
  if (tooLong(description, 1000)) return { ok: false, error: "설명은 1,000자까지 쓸 수 있어요." };

  if (!Array.isArray(input.tagIds) || input.tagIds.length === 0) return { ok: false, error: "태그를 1개 이상 선택해 주세요." };
  if (!input.tagIds.every((id) => Number.isInteger(id))) return { ok: false, error: "태그 값이 올바르지 않아요." };
  if (!isDesignStatus(input.status)) return { ok: false, error: "공개 상태가 올바르지 않아요." };

  const sourceType = input.sourceType;
  let credit: DesignFieldsParams["p_credit"] = null;
  let privateCredit: DesignFieldsParams["p_private_credit"] = null;
  let generationMeta: DesignFieldsParams["p_generation_meta"] = null;

  if (sourceType === "contributor" || sourceType === "nailist") {
    const name = orNull(input.person?.name);
    if (!name) return { ok: false, error: "이름(별명)을 입력해 주세요." };
    const shopName = orNull(input.person?.shopName);
    // 네일리스트가 직접 제공한 사진은 "시술한 네일리스트 = 본인"이라 따로 받지 않아요.
    const nailistName = sourceType === "contributor" ? orNull(input.person?.nailistName) : null;
    if ([name, shopName, nailistName].some((v) => tooLong(v, 40))) return { ok: false, error: "이름 · 샵 이름은 40자까지 쓸 수 있어요." };
    privateCredit = { name, shopName, nailistName };
    // 사람 이름(본인 · 네일리스트)은 가려서 공개 · 샵 이름은 가게 이름이라 그대로
    credit = { name: maskName(name), shopName, nailistName: nailistName ? maskName(nailistName) : null };
  } else if (sourceType === "ai_generated") {
    generationMeta = input.generationMeta ? { tool: orNull(input.generationMeta.tool), prompt: orNull(input.generationMeta.prompt) } : null;
  } else if (sourceType === "admin") {
    // 예전 방식은 새로 고를 수 없고, 이미 그렇게 등록된 디자인을 수정할 때만 기존 출처를 유지해요.
    const s = input.stock;
    if (!s || !orNull(s.site) || !orNull(s.url) || !orNull(s.license)) return { ok: false, error: "출처를 선택해 주세요." };
    credit = { site: s.site.trim(), url: s.url.trim(), author: orNull(s.author), license: s.license.trim() };
  } else {
    return { ok: false, error: "출처 구분이 올바르지 않아요." };
  }

  return {
    ok: true,
    params: {
      p_title: title,
      p_description: description,
      p_source_type: sourceType,
      p_status: input.status,
      p_credit: credit,
      p_private_credit: privateCredit,
      p_generation_meta: generationMeta,
      p_feasibility_note: null,
      p_tag_ids: input.tagIds,
    },
  };
}

// 새로 등록할 때 고를 수 있는 출처인지 (예전 방식 "admin"은 불가)
export function isNewSourceChoice(value: unknown): boolean {
  return typeof value === "string" && (SOURCE_CHOICES as readonly string[]).includes(value);
}
