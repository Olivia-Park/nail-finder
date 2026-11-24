"use server";
// 관리자 알림 (Figma ADMIN 07) — 헤더 종 아이콘이 불러요.
// DB 함수(0016_admin_notifications.sql)가 관리자인지 확인하고, 예약 공지 · 신규 가입 알림도 함께 점검해 만들어요.
import { createClient } from "@/lib/supabase/server";

export type AdminNotification = {
  id: number;
  type: "review" | "notice" | "signups";
  title: string;
  body: string;
  linkUrl: string;
  readAt: string | null;
  createdAt: string;
};

export async function getUnreadCount(): Promise<number | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_notification_unread_count");
  if (error) {
    console.error("[notifications]", error.message);
    return null; // 실패하면 배지를 그대로 둬요.
  }
  return Number(data);
}

export async function getNotifications(unreadOnly: boolean): Promise<{ unread: number; items: AdminNotification[] } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_notification_list", { p_unread_only: unreadOnly === true, p_limit: 30 });
  if (error) {
    console.error("[notifications]", error.message);
    return null;
  }
  const raw = data as { unread: number; items: { id: number; type: AdminNotification["type"]; title: string; body: string; link_url: string; read_at: string | null; created_at: string }[] };
  return {
    unread: Number(raw.unread),
    items: raw.items.map((n) => ({
      id: Number(n.id),
      type: n.type,
      title: n.title,
      body: n.body,
      linkUrl: n.link_url,
      readAt: n.read_at,
      createdAt: n.created_at,
    })),
  };
}

// id가 있으면 그 알림만, 없으면 전부 읽음 처리 (RLS가 관리자만 허용해요)
export async function markNotificationsRead(id?: number): Promise<boolean> {
  if (id !== undefined && !Number.isInteger(id)) return false;
  const supabase = await createClient();
  let query = supabase.from("admin_notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (id !== undefined) query = query.eq("id", id);
  const { error } = await query;
  if (error) console.error("[notifications]", error.message);
  return !error;
}
