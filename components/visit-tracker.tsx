"use client";
// 방문 기록 (관리자 홈 Today Report의 "방문자" 숫자)
// 화면에는 아무것도 그리지 않아요.
// - 브라우저 탭에서 사이트에 처음 들어왔을 때 1번만 기록 (같은 탭에서 페이지를 옮겨도 다시 세지 않음)
// - 관리자 화면(/admin), 검색엔진 봇 · 자동화 도구는 세지 않아요.
// - visitor_id: 이 브라우저에 저장해 두는 무작위 번호. 개인정보가 아니고, 나중에 "순 방문자 수" 통계에 써요.
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const SESSION_KEY = "naily_visit_recorded";
const VISITOR_KEY = "naily_visitor_id";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|kakaotalk-scrap|preview|headless|lighthouse/i;

export function VisitTracker() {
  useEffect(() => {
    try {
      if (window.location.pathname.startsWith("/admin")) return;
      if (navigator.webdriver || BOT.test(navigator.userAgent)) return;
      if (sessionStorage.getItem(SESSION_KEY)) return;
      sessionStorage.setItem(SESSION_KEY, "1");

      let visitorId = localStorage.getItem(VISITOR_KEY);
      if (!visitorId || !UUID.test(visitorId)) {
        visitorId = crypto.randomUUID();
        localStorage.setItem(VISITOR_KEY, visitorId);
      }

      // DB 함수 record_visit (0008_site_visits.sql). 실패해도 화면에는 영향 없어요.
      createClient()
        .rpc("record_visit", { p_visitor: visitorId, p_path: window.location.pathname })
        .then(({ error }) => {
          if (error) console.warn("[VisitTracker] 방문 기록 실패:", error.message);
        });
    } catch {
      // 저장소를 쓸 수 없는 환경(일부 사생활 보호 모드)이면 세지 않아요.
    }
  }, []);

  return null;
}
