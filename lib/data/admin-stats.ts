// 관리자 홈 Today Report 데이터 (서버 전용, 캐시하지 않음)
// DB 함수 admin_today_stats() (0008_site_visits.sql)가 한국 시간 오늘 0시부터 지금까지를 세어 줘요.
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
