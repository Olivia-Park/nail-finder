-- =====================================================================
-- 0005: 디자인 관리 (숨김 상태 + 수정 함수)
-- =====================================================================

-- 1) status에 'hidden'(숨김) 추가
--    check 제약은 수정이 안 돼서, 지우고 새로 만들어요.
--    (0001에서 컬럼 옆에 쓴 check 제약은 PostgreSQL이 'designs_status_check'라는 이름을 붙여요.)
alter table public.designs drop constraint designs_status_check;
alter table public.designs add constraint designs_status_check
  check (status in ('pending', 'approved', 'rejected', 'hidden'));

comment on column public.designs.status is
  'pending: 검수 대기 / approved: 공개 / hidden: 숨김(데이터 유지, 사용자에게 안 보임) / rejected: 반려';


-- 2) 디자인 수정 함수
--    본문 수정 + 태그 "통째로 교체"를 한 트랜잭션으로 처리해요.
--    (태그를 지운 뒤 새로 넣다가 실패하면 태그가 전부 사라질 수 있어서 함수로 묶어요.)
create or replace function public.update_design(
  p_id               uuid,
  p_title            text,
  p_description      text,
  p_source_type      text,
  p_status           text,
  p_credit           jsonb,
  p_generation_meta  jsonb,
  p_feasibility_note text,
  p_tag_ids          bigint[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old_status text;
begin
  if not public.is_admin() then
    raise exception '관리자만 디자인을 수정할 수 있어요.' using errcode = '42501';
  end if;

  select status into v_old_status from public.designs where id = p_id for update;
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
end;
$$;

revoke execute on function public.update_design(uuid, text, text, text, text, jsonb, jsonb, text, bigint[])
  from public, anon;
grant execute on function public.update_design(uuid, text, text, text, text, jsonb, jsonb, text, bigint[])
  to authenticated;
