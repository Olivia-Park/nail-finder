-- =====================================================================
-- 0012: 배너 권장 규격 변경 3:1(1080×360) → 4:1(1200×300)
-- SQL Editor에서 한 번 실행하세요. (0011을 이미 실행한 DB용)
--
-- 0011을 예전 규격(1080×360)으로 이미 실행했다면 컬럼은 이미 있어요.
-- 그래서 컬럼을 다시 만들지 않고 "기본값"과 "설명"만 바꿔요.
-- 이미 등록된 배너의 image_width · image_height는 실제 파일 크기라서 그대로 둬요.
-- =====================================================================

alter table public.banners alter column image_width set default 1200;
alter table public.banners alter column image_height set default 300;

comment on column public.banners.image_path is '배너 이미지 (권장 1200×300 · 4:1). PC · 모바일 공통';
