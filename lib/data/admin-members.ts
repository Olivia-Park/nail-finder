// 관리자 회원 데이터 (서버 전용, 캐시하지 않음) · Figma ADMIN 09
// 이메일 · 마지막 로그인은 auth.users에만 있어서, 관리자 전용 DB 함수(0014_admin_members.sql)로 읽어요.
import "server-only";
import { MEMBER_PAGE_SIZE, type MemberListQuery } from "@/lib/admin-member-query";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "design-images";

export type MemberRole = "user" | "nailist" | "admin";

export type AdminMemberRow = {
  id: string;
  nickname: string | null;
  avatarUrl: string | null;
  role: MemberRole;
  email: string | null; // 목록에서는 화면에 보여줄 때 가려요
  createdAt: string;
  lastSignInAt: string | null;
  saves: number;
};

export type AdminMemberList = {
  rows: AdminMemberRow[];
  total: number;
  counts: { all: number; user: number; admin: number };
};

type RawMember = {
  id: string;
  nickname: string | null;
  avatar_url: string | null;
  role: MemberRole;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  saves?: number;
};

const toRow = (r: RawMember): AdminMemberRow => ({
  id: r.id,
  nickname: r.nickname,
  avatarUrl: r.avatar_url,
  role: r.role,
  email: r.email,
  createdAt: r.created_at,
  lastSignInAt: r.last_sign_in_at,
  saves: Number(r.saves ?? 0),
});

export async function getAdminMemberList(query: MemberListQuery): Promise<AdminMemberList> {
  const supabase = await createClient();
  await requireAdmin(); // 관리자 화면은 데이터보다 틀을 먼저 보여 주므로, 데이터는 여기서 관리자인지 한 번 더 확인해요.
  const { data, error } = await supabase.rpc("admin_member_list", {
    p_role: query.tab,
    p_field: query.field,
    p_q: query.q,
    p_from: query.from,
    p_to: query.to,
    p_limit: MEMBER_PAGE_SIZE,
    p_offset: (query.page - 1) * MEMBER_PAGE_SIZE,
  });
  if (error) throw new Error(`회원 목록을 불러오지 못했어요: ${error.message}`);
  const result = data as { rows: RawMember[]; total: number; counts: AdminMemberList["counts"] };
  return {
    rows: result.rows.map(toRow),
    total: Number(result.total),
    counts: { all: Number(result.counts.all), user: Number(result.counts.user), admin: Number(result.counts.admin) },
  };
}

export type AdminMemberDetail = Omit<AdminMemberRow, "saves"> & {
  provider: string; // 'kakao' | 'email'
  saved: { designId: string; savedAt: string; title: string | null; thumbnailUrl: string | null; status: string | null }[];
};

export async function getAdminMember(id: string): Promise<AdminMemberDetail | null> {
  const supabase = await createClient();
  await requireAdmin(); // 관리자 화면은 데이터보다 틀을 먼저 보여 주므로, 데이터는 여기서 관리자인지 한 번 더 확인해요.
  const { data, error } = await supabase.rpc("admin_member_detail", { p_id: id });
  if (error) throw new Error(`회원 정보를 불러오지 못했어요: ${error.message}`);
  if (!data) return null;

  const raw = data as RawMember & { provider: string; saves: { design_id: string; saved_at: string }[] };
  const ids = raw.saves.map((s) => s.design_id);

  // 찜한 디자인의 제목 · 썸네일 (관리자는 숨김 디자인도 볼 수 있어요)
  type DesignRow = { id: string; title: string; status: string; design_images: { storage_path: string; sort_order: number }[] };
  const byId = new Map<string, DesignRow>();
  if (ids.length > 0) {
    const { data: designs, error: designError } = await supabase
      .from("designs")
      .select("id, title, status, design_images(storage_path, sort_order)")
      .in("id", ids);
    if (designError) throw new Error(`찜한 디자인을 불러오지 못했어요: ${designError.message}`);
    for (const d of (designs ?? []) as DesignRow[]) byId.set(d.id, d);
  }

  return {
    ...toRow(raw),
    provider: raw.provider,
    saved: raw.saves.map((s) => {
      const d = byId.get(s.design_id);
      const cover = d ? [...d.design_images].sort((a, b) => a.sort_order - b.sort_order)[0] : undefined;
      return {
        designId: s.design_id,
        savedAt: s.saved_at,
        title: d?.title ?? null,
        status: d?.status ?? null,
        thumbnailUrl: cover ? supabase.storage.from(BUCKET).getPublicUrl(cover.storage_path).data.publicUrl : null,
      };
    }),
  };
}
