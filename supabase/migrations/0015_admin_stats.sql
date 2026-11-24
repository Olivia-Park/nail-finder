-- =====================================================================
-- 0015: 관리자 통계 메뉴 (Figma ADMIN 10)
-- SQL Editor에서 한 번 실행하세요.
--
-- admin_stats(p_days): 최근 N일(오늘 포함, 한국 날짜)의
--   - 날짜별 방문 · 순 방문자 · 신규 가입 · 찜
--   - 기간 합계와 바로 앞 같은 길이 기간의 합계(증감 비교용)
--   - 기간 안에 많이 찜된 디자인 10개
-- 관리자만 부를 수 있어요.
-- =====================================================================

create index if not exists saves_created_at_idx on public.saves (created_at);

create or replace function public.admin_stats(p_days int default 30)
returns jsonb
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  v_days  int  := least(greatest(coalesce(p_days, 30), 1), 366);
  v_today date := (now() at time zone 'Asia/Seoul')::date;
  v_from  date := v_today - (v_days - 1);   -- 이번 기간 첫날
  v_prev  date := v_from - v_days;          -- 앞 기간 첫날
  v_start timestamptz := v_from::timestamp at time zone 'Asia/Seoul';
  v_pstart timestamptz := v_prev::timestamp at time zone 'Asia/Seoul';
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception '관리자만 볼 수 있어요' using errcode = '42501';
  end if;

  with days as (
    select generate_series(v_from, v_today, interval '1 day')::date as day
  ),
  visits as (
    select (visited_at at time zone 'Asia/Seoul')::date as day, count(*) as visits, count(distinct visitor_id) as visitors
      from public.site_visits where visited_at >= v_start group by 1
  ),
  signups as (
    select (created_at at time zone 'Asia/Seoul')::date as day, count(*) as n
      from public.profiles where created_at >= v_start and role <> 'admin' group by 1
  ),
  saves as (
    select (created_at at time zone 'Asia/Seoul')::date as day, count(*) as n
      from public.saves where created_at >= v_start group by 1
  ),
  top as (
    select s.design_id, count(*) as n
      from public.saves s where s.created_at >= v_start
     group by s.design_id order by n desc, s.design_id limit 10
  )
  select jsonb_build_object(
    'from', v_from,
    'to', v_today,
    'daily', (
      select jsonb_agg(jsonb_build_object(
               'day', d.day,
               'visits', coalesce(v.visits, 0),
               'visitors', coalesce(v.visitors, 0),
               'signups', coalesce(su.n, 0),
               'saves', coalesce(sv.n, 0)) order by d.day)
        from days d
        left join visits v on v.day = d.day
        left join signups su on su.day = d.day
        left join saves sv on sv.day = d.day
    ),
    -- 순 방문자는 날짜별 값을 더하면 안 돼요(같은 사람이 여러 날 오면 중복). 기간 전체로 따로 세요.
    'totals', jsonb_build_object(
      'visits',   (select count(*) from public.site_visits where visited_at >= v_start),
      'visitors', (select count(distinct visitor_id) from public.site_visits where visited_at >= v_start),
      'signups',  (select count(*) from public.profiles where created_at >= v_start and role <> 'admin'),
      'saves',    (select count(*) from public.saves where created_at >= v_start)
    ),
    'previous', jsonb_build_object(
      'visits',   (select count(*) from public.site_visits where visited_at >= v_pstart and visited_at < v_start),
      'visitors', (select count(distinct visitor_id) from public.site_visits where visited_at >= v_pstart and visited_at < v_start),
      'signups',  (select count(*) from public.profiles where created_at >= v_pstart and created_at < v_start and role <> 'admin'),
      'saves',    (select count(*) from public.saves where created_at >= v_pstart and created_at < v_start)
    ),
    'members', (select count(*) from public.profiles where role <> 'admin'),
    'top', coalesce((select jsonb_agg(jsonb_build_object('design_id', design_id, 'saves', n) order by n desc, design_id) from top), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke execute on function public.admin_stats(int) from public, anon;
grant execute on function public.admin_stats(int) to authenticated;
