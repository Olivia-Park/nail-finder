-- =====================================================================
-- 0014: 관리자 회원 메뉴 (Figma ADMIN 09)
-- SQL Editor에서 한 번 실행하세요.
--
-- 회원의 이메일 · 마지막 로그인은 Supabase가 관리하는 auth.users에만 있어서
-- 브라우저용 API로는 읽을 수 없어요. 그래서 "관리자만 부를 수 있는" DB 함수 두 개를 만들어요.
--   admin_member_list(...)   : 회원 목록 + 탭별 인원 + 찜 수
--   admin_member_detail(id)  : 회원 한 명 + 찜한 디자인 목록
-- 두 함수 모두 첫 줄에서 관리자인지 확인하고, 아니면 거부해요.
-- =====================================================================

create or replace function public.admin_member_list(
  p_role   text default null,        -- null: 전체 / 'user': 회원 / 'admin': 관리자
  p_field  text default 'nickname',  -- 'nickname' | 'email'
  p_q      text default '',
  p_from   date default null,        -- 가입일 (한국 날짜)
  p_to     date default null,
  p_limit  int  default 20,
  p_offset int  default 0
)
returns jsonb
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  v_pattern text;
  v_result  jsonb;
begin
  if not public.is_admin() then
    raise exception '관리자만 볼 수 있어요' using errcode = '42501';
  end if;

  -- 검색어 안의 % _ \ 는 "아무 글자" 같은 특수 기호가 아니라 글자 그대로 찾도록 바꿔요.
  v_pattern := '%' || replace(replace(replace(coalesce(p_q, ''), '\', '\\'), '%', '\%'), '_', '\_') || '%';

  with base as (
    select p.id, p.nickname, p.avatar_url, p.role, p.created_at, u.email, u.last_sign_in_at
      from public.profiles p
      join auth.users u on u.id = p.id
     where (p_from is null or p.created_at >= (p_from::timestamp at time zone 'Asia/Seoul'))
       and (p_to   is null or p.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Seoul'))
       and (coalesce(p_q, '') = ''
            or (case when p_field = 'email' then coalesce(u.email, '') else coalesce(p.nickname, '') end) ilike v_pattern)
  ),
  filtered as (
    select * from base
     where p_role is null
        or (p_role = 'admin' and role = 'admin')
        or (p_role = 'user'  and role <> 'admin')
  ),
  page as (
    select f.*, (select count(*) from public.saves s where s.user_id = f.id) as saves
      from filtered f
     order by f.created_at desc
     limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
  )
  select jsonb_build_object(
    'total',  (select count(*) from filtered),
    'counts', jsonb_build_object(
                'all',   (select count(*) from base),
                'user',  (select count(*) from base where role <> 'admin'),
                'admin', (select count(*) from base where role = 'admin')),
    'rows',   coalesce((select jsonb_agg(to_jsonb(page) order by page.created_at desc) from page), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.admin_member_detail(p_id uuid)
returns jsonb
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception '관리자만 볼 수 있어요' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'id', p.id,
    'nickname', p.nickname,
    'avatar_url', p.avatar_url,
    'role', p.role,
    'created_at', p.created_at,
    'email', u.email,
    'last_sign_in_at', u.last_sign_in_at,
    'provider', coalesce(u.raw_app_meta_data ->> 'provider', 'email'),
    -- 찜한 디자인 (최근 찜한 순)
    'saves', coalesce((
      select jsonb_agg(jsonb_build_object('design_id', s.design_id, 'saved_at', s.created_at) order by s.created_at desc)
        from public.saves s where s.user_id = p.id
    ), '[]'::jsonb)
  )
    into v_result
    from public.profiles p
    join auth.users u on u.id = p.id
   where p.id = p_id;

  return v_result; -- 없는 회원이면 null
end;
$$;

revoke execute on function public.admin_member_list(text, text, text, date, date, int, int) from public, anon;
revoke execute on function public.admin_member_detail(uuid) from public, anon;
grant execute on function public.admin_member_list(text, text, text, date, date, int, int) to authenticated;
grant execute on function public.admin_member_detail(uuid) to authenticated;
