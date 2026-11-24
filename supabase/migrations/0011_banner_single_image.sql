-- =====================================================================
-- 0011: 배너 이미지 1장으로 통합 (Figma ADMIN 06 · 08)
-- SQL Editor에서 한 번 실행하세요.
--
-- 예전: PC 2400×600 + 모바일 1080×360 두 장
-- 지금: 1080×360(3:1) 한 장을 PC · 모바일에 같이 써요. (PC에서도 최대 720px로 가운데 표시)
--
-- 이미 등록한 배너는 "모바일 이미지"가 새 규격과 같아서 그 이미지를 그대로 써요.
-- (PC 이미지 파일은 더 이상 쓰지 않아요. Storage의 banners 폴더에 남아 있어도 사이트에는 영향 없어요.)
-- =====================================================================

alter table public.banners add column image_path text;
alter table public.banners add column image_width int not null default 1080 check (image_width > 0);
alter table public.banners add column image_height int not null default 360 check (image_height > 0);

update public.banners set image_path = mobile_image_path;

alter table public.banners alter column image_path set not null;
alter table public.banners drop column pc_image_path;
alter table public.banners drop column mobile_image_path;

comment on column public.banners.image_path is '배너 이미지 (권장 1080×360 · 3:1). PC · 모바일 공통';
