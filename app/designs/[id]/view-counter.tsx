"use client";
// 상세 페이지를 열면 조회수를 1 올려요. (인기순 정렬에 쓰여요)
// 화면에는 아무것도 그리지 않는 컴포넌트예요.
// 같은 사람이 새로고침을 반복해서 숫자가 부풀지 않도록, 같은 디자인은 브라우저 탭을 닫기 전까지 한 번만 세요.
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export function ViewCounter({ designId }: { designId: string }) {
  useEffect(() => {
    const key = `naily_viewed_${designId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // 저장소를 쓸 수 없는 환경이면 그냥 셉니다.
    }
    // DB 함수 increment_design_view (0006_design_views.sql). 실패해도 화면에는 영향 없어요.
    createClient()
      .rpc("increment_design_view", { p_id: designId })
      .then(({ error }) => {
        if (error) console.warn("[ViewCounter] 조회수 기록 실패:", error.message);
      });
  }, [designId]);

  return null;
}
