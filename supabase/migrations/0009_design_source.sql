-- =====================================================================
-- 0009: 디자인 출처 종류 변경 (Figma ADMIN 03 ③)
-- SQL Editor에서 한 번 실행하세요.
--
-- 출처(source_type)
--   contributor  : 기여자 (시술 받은 사람이 사진 제공)
--   nailist      : 네일리스트 (시술한 사람이 사진 제공)
--   ai_generated : AI 생성
--   admin        : 예전 방식 "무료 이미지(Unsplash 등)" — 이미 등록된 디자인을 위해 남겨 둬요. 새로 고를 수는 없어요.
--
-- 출처 정보(credit jsonb)
--   기여자 · 네일리스트 : {"name": "박지원", "shopName": "네일리 강남점", "nailistName": "김네일"}
--                         원본 이름을 저장하고, 사이트에 보여줄 때만 가운데 글자를 가려요(박*원).
--   예전 무료 이미지    : {"site", "url", "author", "license"}
--   AI 생성             : null (생성 정보는 generation_meta)
-- =====================================================================

-- 0001에서 컬럼 옆에 쓴 check 제약은 PostgreSQL이 "designs_source_type_check"라는 이름을 붙여요.
alter table public.designs drop constraint designs_source_type_check;
alter table public.designs add constraint designs_source_type_check
  check (source_type in ('contributor', 'nailist', 'ai_generated', 'admin'));

alter table public.designs alter column source_type set default 'contributor';

comment on column public.designs.source_type is
  '출처: contributor(기여자) · nailist(네일리스트) · ai_generated(AI 생성) · admin(예전 무료 이미지)';
comment on column public.designs.credit is
  '출처 정보. 기여자·네일리스트: {name, shopName, nailistName} / 예전 무료 이미지: {site, url, author, license} / AI: null';

-- 관리자 목록의 "수정일" 정렬 · 표시용 (조회수 증가는 updated_at을 바꾸지 않아요 — 0006 참고)
create index if not exists designs_updated_idx on public.designs (updated_at desc);

-- ---------------------------------------------------------------------
-- 기여자 · 네일리스트의 "원본 이름"은 관리자만 볼 수 있는 테이블에 따로 저장해요.
--
-- 왜 따로 저장하나요?
-- designs 테이블은 사이트 방문자도 읽을 수 있어요. (공개 디자인을 보여줘야 하니까)
-- 여기에 원본 이름을 넣으면, 화면에서는 가려 보여도 누군가 Supabase API로 직접 조회하면 원본이 보여요.
-- 그래서 designs.credit에는 가린 이름(박*원)만 넣고, 원본은 관리자 전용 테이블에 둬요.
-- ---------------------------------------------------------------------
create table public.design_credit_private (
  design_id  uuid primary key references public.designs (id) on delete cascade,
  credit     jsonb not null, -- {"name": "박지원", "shopName": "...", "nailistName": "김네일"}
  updated_at timestamptz not null default now()
);

alter table public.design_credit_private enable row level security;
grant select, insert, update, delete on public.design_credit_private to authenticated;

create policy "design_credit_private: 관리자만" on public.design_credit_private
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- 등록 · 수정 함수에 "원본 출처(p_private_credit)"를 추가해요.
-- 디자인 저장과 원본 이름 저장이 한 트랜잭션으로 묶여서, 둘 중 하나만 저장되는 일이 없어요.
-- 매개변수가 바뀌면 다른 함수로 취급돼서, 예전 함수는 지우고 새로 만들어요.
-- ---------------------------------------------------------------------
drop function public.create_design(text, text, text, text, jsonb, jsonb, text, bigint[], jsonb);
drop function public.update_design(uuid, text, text, text, text, jsonb, jsonb, text, bigint[]);

create function public.create_design(
  p_title            text,
  p_description      text,
  p_source_type      text,
  p_status           text,
  p_credit           jsonb,  -- 사이트에 보여줄 출처 (이름은 가린 값)
  p_private_credit   jsonb,  -- 원본 출처 (관리자 전용). 없으면 null
  p_generation_meta  jsonb,
  p_feasibility_note text,
  p_tag_ids          bigint[],
  p_images           jsonb   -- [{"path": "designs/...", "width": 900, "height": 1200}, ...]
)
returns uuid
language plpgsql
security invoker -- 호출한 관리자의 권한으로 실행 → RLS(관리자만 쓰기)가 그대로 적용돼요.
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

  insert into public.design_images (design_id, storage_path, width, height, sort_order)
  select v_id, img ->> 'path', (img ->> 'width')::int, (img ->> 'height')::int, (ord - 1)::int
  from jsonb_array_elements(p_images) with ordinality as t(img, ord);

  insert into public.design_tags (design_id, tag_id)
  select distinct v_id, tag_id
  from unnest(coalesce(p_tag_ids, '{}')) as tag_id;

  if p_private_credit is not null then
    insert into public.design_credit_private (design_id, credit) values (v_id, p_private_credit);
  end if;

  return v_id;
end;
$$;

create function public.update_design(
  p_id               uuid,
  p_title            text,
  p_description      text,
  p_source_type      text,
  p_status           text,
  p_credit           jsonb,
  p_private_credit   jsonb,
  p_generation_meta  jsonb,
  p_feasibility_note text,
  p_tag_ids          bigint[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 디자인을 수정할 수 있어요.' using errcode = '42501';
  end if;

  perform 1 from public.designs where id = p_id for update;
  if not found then
    raise exception '디자인을 찾을 수 없어요.';
  end if;

  update public.designs set
    title            = p_title,
    description      = p_description,
    source_type      = p_source_type,
    status           = p_status,
    credit           = p_credit,
    generation_meta  = p_generation_meta,
    feasibility_note = p_feasibility_note,
    -- 처음 공개될 때만 승인 정보를 기록해요. (숨김 → 공개처럼 다시 공개할 땐 최초 승인 기록 유지)
    approved_by = case when p_status = 'approved' and approved_at is null then (select auth.uid()) else approved_by end,
    approved_at = case when p_status = 'approved' and approved_at is null then now() else approved_at end
  where id = p_id;

  delete from public.design_tags where design_id = p_id;
  insert into public.design_tags (design_id, tag_id)
  select distinct p_id, tag_id from unnest(coalesce(p_tag_ids, '{}')) as tag_id;

  -- 원본 출처: 있으면 저장(있던 행은 덮어쓰기), 없으면(AI · 예전 방식) 지워요.
  if p_private_credit is null then
    delete from public.design_credit_private where design_id = p_id;
  else
    insert into public.design_credit_private (design_id, credit, updated_at)
    values (p_id, p_private_credit, now())
    on conflict (design_id) do update set credit = excluded.credit, updated_at = now();
  end if;
end;
$$;

revoke execute on function public.create_design(text, text, text, text, jsonb, jsonb, jsonb, text, bigint[], jsonb) from public, anon;
grant execute on function public.create_design(text, text, text, text, jsonb, jsonb, jsonb, text, bigint[], jsonb) to authenticated;
revoke execute on function public.update_design(uuid, text, text, text, text, jsonb, jsonb, jsonb, text, bigint[]) from public, anon;
grant execute on function public.update_design(uuid, text, text, text, text, jsonb, jsonb, jsonb, text, bigint[]) to authenticated;
