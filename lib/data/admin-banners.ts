// 관리자용 배너 데이터. (서버 전용, 캐시하지 않음)
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "design-images";

export type AdminBanner = {
  id: number;
  title: string;
  imagePath: string;
  imageUrl: string;
  width: number;
  height: number;
  linkUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
};

type Row = {
  id: number;
  title: string;
  image_path: string;
  image_width: number;
  image_height: number;
  link_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
};

const COLUMNS = "id, title, image_path, image_width, image_height, link_url, sort_order, is_active, created_at";

async function load(filterId?: number): Promise<AdminBanner[]> {
  const supabase = await createClient();
  await requireAdmin(); // 관리자 화면은 데이터보다 틀을 먼저 보여 주므로, 데이터는 여기서 관리자인지 한 번 더 확인해요.
  // 노출 중인 배너 먼저(순서대로), 꺼진 배너는 맨 아래 (Figma ADMIN 08)
  let query = supabase.from("banners").select(COLUMNS).order("is_active", { ascending: false }).order("sort_order").order("id");
  if (filterId !== undefined) query = query.eq("id", filterId);
  const { data, error } = await query;
  if (error) throw new Error(`배너를 불러오지 못했어요: ${error.message}`);

  return (data as Row[]).map((row) => ({
    id: row.id,
    title: row.title,
    imagePath: row.image_path,
    imageUrl: supabase.storage.from(BUCKET).getPublicUrl(row.image_path).data.publicUrl,
    width: row.image_width,
    height: row.image_height,
    linkUrl: row.link_url,
    sortOrder: row.sort_order,
    isActive: row.is_active,
    createdAt: row.created_at,
  }));
}

export async function getAdminBanners(): Promise<AdminBanner[]> {
  return load();
}

export async function getAdminBanner(id: number): Promise<AdminBanner | null> {
  return (await load(id))[0] ?? null;
}
