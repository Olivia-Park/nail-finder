-- =====================================================================
-- 0016: 관리자 알림 (종 아이콘 · Figma ADMIN 07)
-- SQL Editor에서 한 번 실행하세요.
--
-- 알림 종류
--   review  : 새 디자인이 검수 대기가 됐을 때 (짧은 시간에 여러 건이면 "외 N건"으로 묶음)
--   notice  : 예약해 둔 공지가 게시 시각이 되어 공개됐을 때
--   signups : 오늘 신규 가입이 기준(20명)을 넘었을 때 (하루 한 번)
-- 30일이 지난 알림은 자동으로 지워요.
--
-- 만드는 방법
--   - review는 디자인이 저장되는 순간 트리거가 만들어요.
--   - notice · signups는 "그 순간"을 알려 주는 이벤트가 없어서,
--     관리자 화면이 알림 수를 확인할 때(1분마다) 함께 점검해서 만들어요. (별도 예약 작업 불필요)
-- 읽음 여부는 관리자 모두가 함께 써요. (지금은 관리자가 한 명)
-- =====================================================================

create table public.admin_notifications (
  id         bigint generated always as identity primary key,
  type       text not null check (type in ('review', 'notice', 'signups')),
  title      text not null,
  body       text not null default '',
  link_url   text not null default '/admin',
  ref_key    text unique,             -- 같은 일로 알림이 두 번 생기지 않게 (예: notice:12, signups:2026-11-24)
  meta       jsonb not null default '{}'::jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index admin_notifications_recent_idx on public.admin_notifications (created_at desc);

-- 관리자만 읽고 고칠 수 있어요. (만들기는 아래 함수 · 트리거만)
alter table public.admin_notifications enable row level security;
grant select, update on public.admin_notifications to authenticated;
create policy "admin_notifications: 관리자 조회" on public.admin_notifications
  for select to authenticated using ((select public.is_admin()));
create policy "admin_notifications: 관리자 읽음 처리" on public.admin_notifications
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));


-- ---------------------------------------------------------------------
-- review: 디자인이 검수 대기가 되면
-- 24시간 안에 아직 안 읽은 검수 알림이 있으면 새로 만들지 않고 "외 N건"으로 고쳐요.
-- ---------------------------------------------------------------------
create or replace function public.notify_design_review()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  v_id    bigint;
  v_count int;
  v_first text;
begin
  if new.status <> 'pending' or (tg_op = 'UPDATE' and old.status = 'pending') then
    return new;
  end if;

  select id, coalesce((meta ->> 'count')::int, 1), meta ->> 'first_title'
    into v_id, v_count, v_first
    from public.admin_notifications
   where type = 'review' and read_at is null and created_at > now() - interval '24 hours'
   order by created_at desc
   limit 1;

  if v_id is null then
    insert into public.admin_notifications (type, title, body, link_url, meta)
    values ('review', '새 디자인이 검수를 기다려요', new.title, '/admin/designs?status=pending',
            jsonb_build_object('count', 1, 'first_title', new.title));
  else
    update public.admin_notifications
       set body = v_first || ' 외 ' || v_count || '건',
           meta = jsonb_build_object('count', v_count + 1, 'first_title', v_first),
           created_at = now()
     where id = v_id;
  end if;
  return new;
end;
$$;

create trigger designs_notify_review
  after insert or update of status on public.designs
  for each row execute function public.notify_design_review();

revoke execute on function public.notify_design_review() from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- notice · signups 점검 + 오래된 알림 정리 (아래 두 함수가 부를 때마다)
-- ---------------------------------------------------------------------
create or replace function public.admin_notifications_refresh()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_today  date := (now() at time zone 'Asia/Seoul')::date;
  v_signups int;
begin
  -- 예약 공지: 작성 시각보다 1분 넘게 뒤로 게시일을 잡은 공지가, 게시 시각을 지나 공개된 경우
  insert into public.admin_notifications (type, title, body, link_url, ref_key, created_at)
  select 'notice', '예약한 공지가 게시됐어요', n.title, '/admin/notices', 'notice:' || n.id, n.published_at
    from public.notices n
   where n.is_published
     and n.published_at <= now()
     and n.published_at > n.created_at + interval '1 minute'
     and n.published_at > now() - interval '30 days'
  on conflict (ref_key) do nothing;

  -- 오늘 신규 가입이 20명 이상 (하루 한 번)
  select count(*) into v_signups
    from public.profiles
   where role <> 'admin' and created_at >= (v_today::timestamp at time zone 'Asia/Seoul');
  if v_signups >= 20 then
    insert into public.admin_notifications (type, title, body, link_url, ref_key)
    values ('signups', '오늘 신규 가입이 20명을 넘었어요', '지금까지 ' || v_signups || '명이 가입했어요', '/admin/members', 'signups:' || v_today)
    on conflict (ref_key) do update set body = excluded.body;
  end if;

  delete from public.admin_notifications where created_at < now() - interval '30 days';
end;
$$;

revoke execute on function public.admin_notifications_refresh() from public, anon, authenticated;

-- 안 읽은 알림 수 (헤더 배지 · 1분마다)
create or replace function public.admin_notification_unread_count()
returns int
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 볼 수 있어요' using errcode = '42501';
  end if;
  perform public.admin_notifications_refresh();
  return (select count(*) from public.admin_notifications where read_at is null);
end;
$$;

-- 알림 목록 (패널을 열 때)
create or replace function public.admin_notification_list(p_unread_only boolean default false, p_limit int default 30)
returns jsonb
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 볼 수 있어요' using errcode = '42501';
  end if;
  perform public.admin_notifications_refresh();
  return jsonb_build_object(
    'unread', (select count(*) from public.admin_notifications where read_at is null),
    'items', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at desc)
        from (select id, type, title, body, link_url, read_at, created_at
                from public.admin_notifications
               where not p_unread_only or read_at is null
               order by created_at desc
               limit least(greatest(p_limit, 1), 100)) x
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.admin_notification_unread_count() from public, anon;
revoke execute on function public.admin_notification_list(boolean, int) from public, anon;
grant execute on function public.admin_notification_unread_count() to authenticated;
grant execute on function public.admin_notification_list(boolean, int) to authenticated;
