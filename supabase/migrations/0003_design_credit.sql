-- =====================================================================
-- 0003: 디자인 이미지 출처(credit) 기록
-- 무료 이미지라도 "어디서, 누구의, 어떤 라이선스" 사진인지 남겨 둬요.
-- 형식 예: {"site": "Unsplash", "url": "https://...", "author": "작가", "license": "Unsplash License"}
-- =====================================================================
alter table public.designs
  add column credit jsonb;

comment on column public.designs.credit is
  '이미지 출처: {site, url, author, license}. AI 생성물은 null이고 generation_meta를 사용';
