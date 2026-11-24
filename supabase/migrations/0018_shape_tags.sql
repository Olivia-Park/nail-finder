-- =====================================================================
-- 0018: 네일 모양(shape) 태그 정리 (2026-11-24 · 레퍼런스: Oval · Squoval · Square · Ballerina · Stiletto · Almond)
-- 이미 실행됨 (Claude가 Supabase에 직접 적용). 새 DB를 만들 때만 다시 실행하면 돼요. 여러 번 실행해도 안전해요.
--
-- - 스퀘벌(squoval) · 스틸레토(stiletto) 추가
-- - 코핀은 발레리나와 같은 모양이라 이름을 "발레리나(코핀)"로 바꿔요. (검색에서 "코핀"으로도 찾을 수 있게)
-- - 순서: 라운드 · 오벌 · 스퀘벌 · 스퀘어 · 발레리나(코핀) · 스틸레토 · 아몬드
-- =====================================================================

update public.tags set name = '발레리나(코핀)', slug = 'ballerina' where category = 'shape' and slug = 'coffin';

insert into public.tags (category, name, slug, sort_order) values
  ('shape', '스퀘벌', 'squoval', 3),
  ('shape', '스틸레토', 'stiletto', 6)
on conflict do nothing;

update public.tags set sort_order = case slug
    when 'round' then 1
    when 'oval' then 2
    when 'squoval' then 3
    when 'square' then 4
    when 'ballerina' then 5
    when 'stiletto' then 6
    when 'almond' then 7
    else sort_order end
  where category = 'shape';
