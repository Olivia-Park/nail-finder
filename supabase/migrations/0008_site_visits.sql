-- =====================================================================
-- 0008: 방문 기록 + 관리자 홈 Today Report
-- SQL Editor에서 한 번 실행하세요.
--
-- "방문 1번" = 브라우저 탭에서 사이트에 처음 들어온 순간 (같은 탭에서 페이지를 옮겨 다니는 건 다시 세지 않아요)
-- 같은 사람이 하루에 여러 번 와도 모두 세요. (Today Report의 "방문자")
-- visitor_id는 브라우저마다 만든 무작위 번호예요. 이름 · 연락처 같은 개인정보는 저장하지 않아요.
-- → 나중에 통계 메뉴에서 count(distinct visitor_id)로 "순 방문자 수"를 계산할 수 있어요.
-- =====================================================================

create table public.site_visits (
  id           bigint generated always as identity primary key,
  visitor_id   uuid not null,
  landing_path text not null default '/' check (char_length(landing_path) <= 300), -- 처음 들어온 페이지
  visited_at   timestamptz not null default now()
);

create index site_visits_visited_at_idx on public.site_visits (visited_at);
create index site_visits_visitor_idx on public.site_visits (visitor_id, visited_at desc);

alter table public.site_visits enable row level security;

-- 방문자는 테이블에 직접 쓰지 못하고 아래 record_visit 함수로만 기록해요.
-- 관리자만 조회할 수 있어요. (통계 화면용)
grant select on public.site_visits to authenticated;
create policy "site_visits: 관리자 조회" on public.site_visits
  for select to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- 방문 기록 함수 (사이트의 모든 방문자가 호출)
-- security definer: 방문자에게 테이블 쓰기 권한을 주지 않고, 이 함수를 통해서만 1줄 추가하게 해요.
-- ---------------------------------------------------------------------
create or replace function public.record_visit(p_visitor uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_visitor is null then
    return;
  end if;
  -- 같은 방문자가 1분 안에 또 기록하면 무시해요. (새로고침 연타 · 오작동으로 숫자가 부풀지 않게)
  if exists (
    select 1 from public.site_visits
    where visitor_id = p_visitor and visited_at > now() - interval '1 minute'
  ) then
    return;
  end if;
  insert into public.site_visits (visitor_id, landing_path)
  values (p_visitor, left(coalesce(nullif(p_path, ''), '/'), 300));
end;
$$;

revoke execute on function public.record_visit(uuid, text) from public;
grant execute on function public.record_visit(uuid, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Today Report: 한국 시간 오늘 0시 ~ 지금
--   visits  : 방문 수 (같은 사람 여러 번 포함)
--   saves   : 찜 수 (찜 기능을 만들면 자동으로 숫자가 생겨요)
--   signups : 신규 가입 (관리자 계정 제외)
-- 관리자가 아니면 오류를 내요.
-- ---------------------------------------------------------------------
create or replace function public.admin_today_stats()
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- 한국 시간 기준 오늘 0시 (서버 시간대와 상관없이)
  v_start timestamptz := date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
begin
  if not public.is_admin() then
    raise exception '관리자만 볼 수 있어요.' using errcode = '42501';
  end if;

  return json_build_object(
    'visits',    (select count(*) from public.site_visits where visited_at >= v_start),
    'saves',     (select count(*) from public.saves where created_at >= v_start),
    'signups',   (select count(*) from public.profiles where created_at >= v_start and role <> 'admin'),
    'since',     v_start,
    'updatedAt', now()
  );
end;
$$;

revoke execute on function public.admin_today_stats() from public;
grant execute on function public.admin_today_stats() to authenticated;
