// 검색엔진 노출 스위치 (출시 전 비공개 운영)
// Vercel 환경변수 SEARCH_INDEXING=on 을 넣고 다시 배포하면 구글 · 네이버 검색에 노출돼요.
// 값이 없으면(지금) 모든 페이지에 "검색 결과에 넣지 마세요(noindex)" 표시를 달고, robots.txt로도 막아요.
// 주소를 아는 사람은 평소처럼 들어올 수 있어요. (비밀번호 잠금이 아니에요)
export const SEARCH_INDEXING = process.env.SEARCH_INDEXING === "on";
