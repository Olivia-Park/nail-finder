-- =====================================================================
-- 0018: 네일 모양(shape) 태그 정리 (2026-11-24)
-- 이미 실행됨 (Claude가 Supabase에 직접 적용). 새 DB를 만들 때만 다시 실행하면 돼요. 여러 번 실행해도 안전해요.
--
-- 최종 목록 · 순서: 라운드 · 오벌 · 스퀘어 · 아몬드 · 코핀 · 스틸레토
-- (스틸레토 추가. 잠깐 넣었던 스퀘벌은 지우고, "발레리나(코핀)"은 다시 "코핀"으로)
-- =====================================================================

delete from public.tags t
 where t.slug = 'squoval'
   and not exists (select 1 from public.design_tags dt where dt.tag_id = t.id);

update public.tags set name = '코핀', slug = 'coffin' where category = 'shape' and slug = 'ballerina';

insert into public.tags (category, name, slug, sort_order)
values ('shape', '스틸레토', 'stiletto', 6)
on conflict do nothing;

update public.tags set sort_order = case slug
    when 'round' then 1
    when 'oval' then 2
    when 'square' then 3
    when 'almond' then 4
    when 'coffin' then 5
    when 'stiletto' then 6
    else sort_order end
  where category = 'shape';
