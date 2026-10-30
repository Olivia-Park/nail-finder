-- =====================================================================
-- 0004: 디자인 등록 함수
-- 디자인 1건을 저장하려면 designs, design_images, design_tags 세 테이블에 써야 해요.
-- 앱에서 세 번 따로 요청하면, 중간에 하나가 실패했을 때 "이미지 없는 디자인" 같은
-- 반쪽짜리 데이터가 남을 수 있어요.
-- DB 함수 안에서 처리하면 한 트랜잭션으로 묶여서, 전부 성공하거나 전부 취소돼요.
-- =====================================================================
create or replace function public.create_design(
  p_title            text,
  p_description      text,
  p_source_type      text,
  p_status           text,
  p_credit           jsonb,
  p_generation_meta  jsonb,
  p_feasibility_note text,
  p_tag_ids          bigint[],
  p_images           jsonb   -- [{"path": "designs/...", "width": 900, "height": 1200}, ...]
)
returns uuid
language plpgsql
-- security invoker: 호출한 사람의 권한으로 실행돼요. 그래서 RLS(관리자만 쓰기)가 그대로 적용돼요.
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception '관리자만 디자인을 등록할 수 있어요.' using errcode = '42501';
  end if;

  if p_images is null or jsonb_array_length(p_images) = 0 then
    raise exception '이미지가 최소 1장 필요해요.';
  end if;

  insert into public.designs (
    title, description, source_type, status, credit, generation_meta, feasibility_note,
    uploader_id, approved_by, approved_at
  )
  values (
    p_title, p_description, p_source_type, p_status, p_credit, p_generation_meta, p_feasibility_note,
    (select auth.uid()),
    case when p_status = 'approved' then (select auth.uid()) end,
    case when p_status = 'approved' then now() end
  )
  returning id into v_id;

  -- 배열 순서대로 sort_order를 매겨요. 첫 번째 이미지가 대표 이미지예요.
  insert into public.design_images (design_id, storage_path, width, height, sort_order)
  select v_id, img ->> 'path', (img ->> 'width')::int, (img ->> 'height')::int, (ord - 1)::int
  from jsonb_array_elements(p_images) with ordinality as t(img, ord);

  insert into public.design_tags (design_id, tag_id)
  select distinct v_id, tag_id
  from unnest(coalesce(p_tag_ids, '{}')) as tag_id;

  return v_id;
end;
$$;

-- PostgreSQL은 새 함수를 기본적으로 "모두(public)"가 실행할 수 있게 해요.
-- 로그인 안 한 방문자(anon)는 아예 호출조차 못 하게 막고, 로그인 사용자에게만 열어요.
-- (로그인 사용자라도 함수 안의 관리자 검사와 RLS에서 걸러져요.)
revoke execute on function public.create_design(text, text, text, text, jsonb, jsonb, text, bigint[], jsonb)
  from public, anon;
grant execute on function public.create_design(text, text, text, text, jsonb, jsonb, text, bigint[], jsonb)
  to authenticated;
