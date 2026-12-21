-- =====================================================================
-- 태그 초기 데이터 (2026-12-21 기준 실제 서비스 태그 38개와 같아요)
--
-- 언제 쓰나요? 빈 새 DB를 만들 때만.
--   1) supabase/migrations/ 0001 ~ 0020을 번호 순서대로 실행 (0018은 건너뛰기)
--   2) 이 파일 실행
--   0018(모양 태그 정리)은 예전 태그를 고치는 파일이에요. 이 파일이 이미 최종 태그라서 필요 없어요.
--
-- 이미 운영 중인 DB에서 실행해도 있는 태그는 건드리지 않아요. (on conflict do nothing)
-- 태그 추가 · 수정은 관리자 화면에서 해요.
-- =====================================================================
insert into public.tags (category, name, slug, sort_order) values
  -- 색상
  ('color', '누드',      'nude',      1),
  ('color', '핑크',      'pink',      2),
  ('color', '레드',      'red',       3),
  ('color', '블랙',      'black',     4),
  ('color', '화이트',    'white',     5),
  ('color', '블루',      'blue',      6),
  ('color', '그린',      'green',     7),
  ('color', '퍼플',      'purple',    8),
  ('color', '골드/실버', 'metallic',  9),
  ('color', '옐로우',    'yellow',   10),

  -- 모양
  ('shape', '라운드',   'round',     1),
  ('shape', '오벌',     'oval',      2),
  ('shape', '스퀘어',   'square',    3),
  ('shape', '아몬드',   'almond',    4),
  ('shape', '코핀',     'coffin',    5),
  ('shape', '스틸레토', 'stiletto',  6),

  -- 길이
  ('length', '숏',      'short',     1),
  ('length', '미디엄',  'medium',    2),
  ('length', '롱',      'long',      3),

  -- 기법
  ('technique', '원컬러',     'solid',     1),
  ('technique', '그라데이션', 'gradient',  2),
  ('technique', '프렌치',     'french',    3),
  ('technique', '자석젤',     'magnetic',  4),
  ('technique', '시럽',       'syrup',     5),
  ('technique', '글리터',     'glitter',   6),
  ('technique', '파츠',       'parts',     7),
  ('technique', '마블',       'marble',    8),
  ('technique', '드로잉',     'drawing',   9),

  -- 분위기
  ('mood', '심플',    'simple',   1),
  ('mood', '화려',    'fancy',    2),
  ('mood', '러블리',  'lovely',   3),
  ('mood', '시크',    'chic',     4),
  ('mood', '웨딩',    'wedding',  5),
  ('mood', '오피스',  'office',   6),

  -- 계절
  ('season', '봄',    'spring',   1),
  ('season', '여름',  'summer',   2),
  ('season', '가을',  'autumn',   3),
  ('season', '겨울',  'winter',   4)
on conflict do nothing;
