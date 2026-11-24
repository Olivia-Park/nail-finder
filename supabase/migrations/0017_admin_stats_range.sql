-- =====================================================================
-- 0017: 통계 기간을 자유롭게 (Figma ADMIN 10 수정 · 2026-11-24)
-- SQL Editor에서 한 번 실행하세요. (0015 다음)
--
-- admin_stats_range(p_from, p_to): 시작일 ~ 종료일(한국 날짜, 둘 다 포함)
--   - 하루만 고르면(시작일 = 종료일) 0시 ~ 23시 "시간별"로, 이틀 이상이면 "날짜별"로 묶어요.
--   - 비교용 "앞 기간"은 바로 앞의 같은 길이 기간이에요. (하루면 전날)
--   - 최대 366일
-- 0015의 admin_stats(p_days)는 더 이상 쓰지 않아서 지워요.
-- =====================================================================

drop function if exists public.admin_stats(int);

create or replace function public.admin_stats_range(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  v_today  date := (now() at time zone 'Asia/Seoul')::date;
  v_from   date := least(coalesce(p_from, v_today), coalesce(p_to, v_today));
  v_to     date := greatest(coalesce(p_from, v_today), coalesce(p_to, v_today));
  v_days   int;
  v_hourly boolean;
  v_start  timestamptz;
  v_end    timestamptz;   -- 종료일 다음 날 0시 (미포함)
  v_pstart timestamptz;   -- 앞 기간 시작
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception '관리자만 볼 수 있어요' using errcode = '42501';
  end if;
  if v_to - v_from > 365 then
    v_from := v_to - 365;
  end if;

  v_days   := v_to - v_from + 1;
  v_hourly := v_days = 1;
  v_start  := v_from::timestamp at time zone 'Asia/Seoul';
  v_end    := (v_to + 1)::timestamp at time zone 'Asia/Seoul';
  v_pstart := (v_from - v_days)::timestamp at time zone 'Asia/Seoul';

  with buckets as (
    -- 하루: 0~23시 / 여러 날: 날짜마다. 값이 없는 칸도 0으로 채워요.
    select b as bucket_start
      from generate_series(v_start, v_end - interval '1 second',
                           case when v_hourly then interval '1 hour' else interval '1 day' end) b
  ),
  keyed as (
    select bucket_start,
           case when v_hourly then to_char(bucket_start at time zone 'Asia/Seoul', 'HH24')
                else to_char(bucket_start at time zone 'Asia/Seoul', 'YYYY-MM-DD') end as label
      from buckets
  ),
  visits as (
    select case when v_hourly then to_char(visited_at at time zone 'Asia/Seoul', 'HH24')
                else to_char(visited_at at time zone 'Asia/Seoul', 'YYYY-MM-DD') end as label,
           count(*) as visits, count(distinct visitor_id) as visitors
      from public.site_visits where visited_at >= v_start and visited_at < v_end group by 1
  ),
  signups as (
    select case when v_hourly then to_char(created_at at time zone 'Asia/Seoul', 'HH24')
                else to_char(created_at at time zone 'Asia/Seoul', 'YYYY-MM-DD') end as label, count(*) as n
      from public.profiles where created_at >= v_start and created_at < v_end and role <> 'admin' group by 1
  ),
  saves as (
    select case when v_hourly then to_char(created_at at time zone 'Asia/Seoul', 'HH24')
                else to_char(created_at at time zone 'Asia/Seoul', 'YYYY-MM-DD') end as label, count(*) as n
      from public.saves where created_at >= v_start and created_at < v_end group by 1
  ),
  top as (
    select s.design_id, count(*) as n
      from public.saves s where s.created_at >= v_start and s.created_at < v_end
     group by s.design_id order by n desc, s.design_id limit 10
  )
  select jsonb_build_object(
    'from', v_from,
    'to', v_to,
    'unit', case when v_hourly then 'hour' else 'day' end,
    'series', (
      select jsonb_agg(jsonb_build_object(
               'label', k.label,
               'visits', coalesce(v.visits, 0),
               'visitors', coalesce(v.visitors, 0),
               'signups', coalesce(su.n, 0),
               'saves', coalesce(sv.n, 0)) order by k.bucket_start)
        from keyed k
        left join visits v on v.label = k.label
        left join signups su on su.label = k.label
        left join saves sv on sv.label = k.label
    ),
    'totals', jsonb_build_object(
      'visits',   (select count(*) from public.site_visits where visited_at >= v_start and visited_at < v_end),
      'visitors', (select count(distinct visitor_id) from public.site_visits where visited_at >= v_start and visited_at < v_end),
      'signups',  (select count(*) from public.profiles where created_at >= v_start and created_at < v_end and role <> 'admin'),
      'saves',    (select count(*) from public.saves where created_at >= v_start and created_at < v_end)
    ),
    'previous', jsonb_build_object(
      'visits',   (select count(*) from public.site_visits where visited_at >= v_pstart and visited_at < v_start),
      'visitors', (select count(distinct visitor_id) from public.site_visits where visited_at >= v_pstart and visited_at < v_start),
      'signups',  (select count(*) from public.profiles where created_at >= v_pstart and created_at < v_start and role <> 'admin'),
      'saves',    (select count(*) from public.saves where created_at >= v_pstart and created_at < v_start)
    ),
    'top', coalesce((select jsonb_agg(jsonb_build_object('design_id', design_id, 'saves', n) order by n desc, design_id) from top), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke execute on function public.admin_stats_range(date, date) from public, anon;
grant execute on function public.admin_stats_range(date, date) to authenticated;
