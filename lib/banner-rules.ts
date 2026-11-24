// 배너 공통 규칙 (서버 · 브라우저 어디서나)
export const MAX_ACTIVE_BANNERS = 3; // 사이트에 동시에 노출할 수 있는 배너 수
// 권장 규격 1200×300 (4:1). 사이트에서 PC 최대 560×140 · 모바일 화면 폭(390 기준 358×90)으로 보여요.
// PC 크기의 2배라 고해상도 화면에서도 선명해요. (2026-11-19 상단 바 키우고 배너 줄이기로 변경 · 예전 1080×360)
export const BANNER_WIDTH = 1200;
export const BANNER_HEIGHT = 300;
export const BANNER_RATIO_LABEL = "4:1";
