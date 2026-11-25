-- =====================================================================
-- 0019: 디자인별 찜 수 (2026-11-25 · 가오픈 피드백)
-- SQL Editor에서 한 번 실행하세요.
--
-- 왜 필요한가요?
--   찜 기록(saves)은 "본인 것만" 볼 수 있어서, 방문자 권한으로는 디자인별 찜 수를 셀 수 없어요.
--   그래서 designs에 save_count(찜 수) 칸을 두고, 찜하거나 해제할 때마다 트리거가 +1 / -1 해요.
--   - 카드 · 상세 화면에 조회수(눈) · 찜 수(하트)를 보여줄 때
--   - 홈 "인기순" 정렬 기준 (조회수 → 찜 수로 변경)
-- =====================================================================

alter table public.designs add column save_count int not null default 0 check (save_count >= 0);
comment on column public.designs.save_count is '찜 수 (saves 트리거가 자동으로 맞춰요). 인기순 정렬 기준';

-- 지금까지의 찜 수로 채워요.
update public.designs d
   set save_count = s.n
  from (select design_id, count(*)::int as n from public.saves group by design_id) s
 where s.design_id = d.id;

-- 찜 / 찜 해제 → 찜 수 +1 / -1
-- security definer: 방문자는 designs를 고칠 권한이 없지만, 이 트리거는 "찜 수 맞추기" 하나만 해요.
create or replace function public.sync_design_save_count()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.designs set save_count = save_count + 1 where id = new.design_id;
  elsif tg_op = 'DELETE' then
    update public.designs set save_count = greatest(save_count - 1, 0) where id = old.design_id;
  end if;
  return null;
end;
$$;

drop trigger if exists saves_sync_count on public.saves;
create trigger saves_sync_count
  after insert or delete on public.saves
  for each row execute function public.sync_design_save_count();

revoke execute on function public.sync_design_save_count() from public, anon, authenticated;

-- 조회수 · 찜 수만 바뀐 경우에는 updated_at(관리자가 내용을 고친 시각)을 바꾸지 않아요. (0006 조건 확장)
drop trigger designs_updated_at on public.designs;
create trigger designs_updated_at
  before update on public.designs
  for each row
  when (old.view_count is not distinct from new.view_count
        and old.save_count is not distinct from new.save_count)
  execute function public.set_updated_at();

-- 인기순(찜 수) 조회를 빠르게
create index if not exists designs_popular_saves_idx on public.designs (status, save_count desc);
