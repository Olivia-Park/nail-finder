// robots.txt — 검색엔진 로봇에게 "어디를 수집해도 되는지" 알려 주는 파일 (/robots.txt)
// 출시 전에는 전부 막고, 출시 후(SEARCH_INDEXING=on)에는 관리자 · 개인 화면만 막고 사이트맵 위치를 알려줘요.
import type { MetadataRoute } from "next";
import { SEARCH_INDEXING } from "@/lib/indexing";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  if (!SEARCH_INDEXING) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/me", "/saved", "/login", "/auth"] },
    // 검색엔진에게 사이트맵(페이지 목록) 위치를 알려줘요. (app/sitemap.ts)
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
