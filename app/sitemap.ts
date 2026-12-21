// 사이트맵 (/sitemap.xml) — 검색엔진에게 "이 사이트에 이런 페이지들이 있어요"라고 알려 주는 목록
// 구글 Search Console · 네이버 서치어드바이저에 https://naily.kr/sitemap.xml 주소로 제출해요.
//
// 넣는 페이지: 홈, 공지사항, 후원하기, 약관, 개인정보처리방침, 공개된 디자인 상세 전부 (+ 대표 사진)
// 빼는 페이지: 관리자 · 내 정보 · 찜한 디자인 · 로그인 (robots.txt에서도 막아요),
//             검색 결과(검색어마다 주소가 끝없이 생겨서), "네일샵에서 보여주기" 화면(상세와 같은 내용이라)
// 디자인 목록은 홈과 같은 캐시를 써요. 관리자가 디자인을 등록·수정하면 몇 분 안에 함께 바뀌어요.
import type { MetadataRoute } from "next";
import { getApprovedDesigns } from "@/lib/data/designs";
import { SITE } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const designs = await getApprovedDesigns();
  // 가장 최근에 올라온 디자인 날짜 = 홈이 마지막으로 바뀐 날
  const latest = designs.reduce<string | undefined>((max, d) => (!max || d.createdAt > max ? d.createdAt : max), undefined);

  const pages: MetadataRoute.Sitemap = [
    { url: SITE.url, lastModified: latest, changeFrequency: "daily", priority: 1 },
    { url: `${SITE.url}/notice`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE.url}/support`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE.url}/terms`, changeFrequency: "yearly", priority: 0.1 },
    { url: `${SITE.url}/privacy`, changeFrequency: "yearly", priority: 0.1 },
  ];

  const designPages: MetadataRoute.Sitemap = designs.map((d) => ({
    url: `${SITE.url}/designs/${d.id}`,
    lastModified: d.createdAt,
    changeFrequency: "monthly",
    priority: 0.8,
    // 이미지 검색(구글 · 네이버 이미지)에 대표 사진이 잡히도록 함께 알려줘요.
    images: [d.image.url],
  }));

  return [...pages, ...designPages];
}
