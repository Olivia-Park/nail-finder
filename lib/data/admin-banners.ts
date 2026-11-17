// 관리자용 배너 데이터. (서버 전용, 캐시하지 않음)
import { createClient } from "@/lib/supabase/server";

const BUCKET = "design-images";

export type AdminBanner = {
  id: number;
  title: string;
  pcImagePath: string;
  mobileImagePath: string;
  pcImageUrl: string;
  mobileImageUrl: string;
  linkUrl: string | null;
  sortOrder: number;
  isActive: boolean;
};

type Row = {
  id: number;
  title: string;
  pc_image_path: string;
  mobile_image_path: string;
  link_url: string | null;
  sort_order: number;
  is_active: boolean;
};

const COLUMNS = "id, title, pc_image_path, mobile_image_path, link_url, sort_order, is_active";

async function load(filterId?: number): Promise<AdminBanner[]> {
  const supabase = await createClient();
  let query = supabase.from("banners").select(COLUMNS).order("sort_order").order("id");
  if (filterId !== undefined) query = query.eq("id", filterId);
  const { data, error } = await query;
  if (error) throw new Error(`배너를 불러오지 못했어요: ${error.message}`);

  const url = (path: string) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  return (data as Row[]).map((row) => ({
    id: row.id,
    title: row.title,
    pcImagePath: row.pc_image_path,
    mobileImagePath: row.mobile_image_path,
    pcImageUrl: url(row.pc_image_path),
    mobileImageUrl: url(row.mobile_image_path),
    linkUrl: row.link_url,
    sortOrder: row.sort_order,
    isActive: row.is_active,
  }));
}

// 노출 순서대로 (작은 숫자 먼저)
export async function getAdminBanners(): Promise<AdminBanner[]> {
  return load();
}

export async function getAdminBanner(id: number): Promise<AdminBanner | null> {
  return (await load(id))[0] ?? null;
}
