-- =====================================================================
-- 0006: 조회수 (인기순 정렬용)
-- 디자인 상세 페이지를 열 때마다 view_count를 1씩 올려요.
-- 나중에 찜(저장) 기능이 생기면 "찜 수" 기준으로 바꿀 수 있어요.
-- =====================================================================

-- 1) 조회수 +1 함수
--    방문자(anon)는 designs 테이블을 직접 수정할 권한이 없어요. (RLS: 관리자만 쓰기)
--    그래서 "조회수 +1"만 할 수 있는 좁은 통로를 함수로 만들어 열어 줘요.
--    security definer = 함수를 만든 사람(관리자 권한)으로 실행 → RLS를 우회하지만,
--    함수 안에서 하는 일은 "공개된 디자인의 조회수 +1" 하나뿐이라 안전해요.
create or replace function public.increment_design_view(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.designs
  set view_count = view_count + 1
  where id = p_id and status = 'approved';
$$;

revoke execute on function public.increment_design_view(uuid) from public;
grant execute on function public.increment_design_view(uuid) to anon, authenticated;


-- 2) 조회수가 바뀔 때는 updated_at(마지막 수정 시각)을 바꾸지 않기
--    updated_at은 "관리자가 내용을 고친 시각"이라는 의미로 남겨 두고 싶어서,
--    view_count만 바뀐 경우에는 트리거가 동작하지 않게 조건(when)을 붙여요.
drop trigger designs_updated_at on public.designs;
create trigger designs_updated_at
  before update on public.designs
  for each row
  when (old.view_count is not distinct from new.view_count)
  execute function public.set_updated_at();


-- 3) 인기순 조회를 빠르게
create index designs_popular_idx on public.designs (status, view_count desc);
