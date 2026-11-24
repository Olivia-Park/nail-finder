// 관리자 홈 Today Report 데이터 (서버 전용, 캐시하지 않음)
// DB 함수 admin_today_stats() (0008_site_visits.sql)가 한국 시간 오늘 0시부터 지금까지를 세어 줘요.
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type TodayStats = {
  visits: number; // 방문 (같은 사람 여러 번 포함)
  saves: number; // 찜
  signups: number; // 신규 가입
  since: string; // 집계 시작 (오늘 0시, ISO)
  updatedAt: string; // 집계 시각 (ISO)
};

export async function getTodayStats(): Promise<TodayStats> {
  const supabase = await createClient();
  await requireAdmin(); // 관리자 화면은 데이터보다 틀을 먼저 보여 주므로, 데이터는 여기서 관리자인지 한 번 더 확인해요.
  const { data, error } = await supabase.rpc("admin_today_stats");
  if (error) throw new Error(`Today Report를 불러오지 못했어요: ${error.message}`);
  const row = data as TodayStats;
  return {
    visits: Number(row.visits),
    saves: Number(row.saves),
    signups: Number(row.signups),
    since: row.since,
    updatedAt: row.updatedAt,
  };
}

// ---------------------------------------------------------------------
// 통계 화면 (/admin/stats · Figma ADMIN 10)
// DB 함수 admin_stats_range(시작일, 종료일) (0017)가 한국 날짜 기준으로 묶어 줘요.
// 하루만 고르면 시간별(0~23시), 이틀 이상이면 날짜별이에요.
// ---------------------------------------------------------------------
export type StatTotals = { visits: number; visitors: number; signups: number; saves: number };
export type StatPoint = StatTotals & { label: string }; // label: YYYY-MM-DD 또는 00~23
export type TopDesign = { id: string; saves: number; title: string | null; thumbnailUrl: string | null };

export type AdminStats = {
  from: string; // YYYY-MM-DD
  to: string;
  unit: "day" | "hour";
  series: StatPoint[];
  totals: StatTotals;
  previous: StatTotals; // 바로 앞 같은 길이 기간
  top: TopDesign[];
};

const num = (v: unknown) => Number(v ?? 0);
const totalsOf = (t: Record<string, unknown>): StatTotals => ({
  visits: num(t.visits),
  visitors: num(t.visitors),
  signups: num(t.signups),
  saves: num(t.saves),
});

export async function getAdminStats(from: string, to: string): Promise<AdminStats> {
  const supabase = await createClient();
  await requireAdmin(); // 관리자 화면은 데이터보다 틀을 먼저 보여 주므로, 데이터는 여기서 관리자인지 한 번 더 확인해요.
  const { data, error } = await supabase.rpc("admin_stats_range", { p_from: from, p_to: to });
  if (error) throw new Error(`통계를 불러오지 못했어요: ${error.message}`);
  const raw = data as {
    from: string;
    to: string;
    unit: "day" | "hour";
    series: (Record<string, unknown> & { label: string })[];
    totals: Record<string, unknown>;
    previous: Record<string, unknown>;
    top: { design_id: string; saves: number }[];
  };

  // 많이 찜된 디자인의 제목 · 썸네일
  const ids = raw.top.map((t) => t.design_id);
  type Row = { id: string; title: string; design_images: { storage_path: string; sort_order: number }[] };
  const byId = new Map<string, Row>();
  if (ids.length > 0) {
    const { data: designs, error: designError } = await supabase
      .from("designs")
      .select("id, title, design_images(storage_path, sort_order)")
      .in("id", ids);
    if (designError) throw new Error(`디자인 정보를 불러오지 못했어요: ${designError.message}`);
    for (const d of (designs ?? []) as Row[]) byId.set(d.id, d);
  }

  return {
    from: raw.from,
    to: raw.to,
    unit: raw.unit,
    series: raw.series.map((d) => ({ label: d.label, ...totalsOf(d) })),
    totals: totalsOf(raw.totals),
    previous: totalsOf(raw.previous),
    top: raw.top.map((t) => {
      const d = byId.get(t.design_id);
      const cover = d ? [...d.design_images].sort((a, b) => a.sort_order - b.sort_order)[0] : undefined;
      return {
        id: t.design_id,
        saves: num(t.saves),
        title: d?.title ?? null,
        thumbnailUrl: cover ? supabase.storage.from("design-images").getPublicUrl(cover.storage_path).data.publicUrl : null,
      };
    }),
  };
}
