-- =====================================================================
-- 0013: 카카오 로그인 회원 · 찜 (Figma SCREEN 12~17)
-- SQL Editor에서 한 번 실행하세요.
--
-- 1) profiles에 프로필 사진(avatar_url) 추가
-- 2) 가입할 때 · 로그인할 때마다 카카오 닉네임 · 사진을 profiles에 맞춰요
-- 3) 찜은 "공개된(approved) 디자인"만 할 수 있게 규칙을 좁혀요
-- 4) 회원 탈퇴 함수: 로그인한 본인 계정만 지울 수 있어요 (관리자 계정은 지울 수 없음)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. 프로필 사진
-- ---------------------------------------------------------------------
alter table public.profiles add column avatar_url text;

comment on column public.profiles.nickname is '닉네임. 카카오 회원은 로그인할 때마다 카카오 닉네임으로 맞춰요';
comment on column public.profiles.avatar_url is '프로필 사진 주소 (카카오 프로필 사진, 없으면 null)';


-- ---------------------------------------------------------------------
-- 2. 카카오 정보 → profiles
--    Supabase는 카카오에서 받은 정보를 auth.users.raw_user_meta_data에 넣어 줘요.
--    이름 칸은 버전에 따라 name / full_name / nickname 등으로 올 수 있어서 차례로 찾아요.
-- ---------------------------------------------------------------------
create or replace function public.meta_nickname(meta jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(btrim(coalesce(meta ->> 'name', meta ->> 'full_name', meta ->> 'nickname',
                               meta ->> 'preferred_username', meta ->> 'user_name')), '');
$$;

create or replace function public.meta_avatar(meta jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  -- 카카오 사진 주소가 http://로 오는 경우가 있어서 https://로 바꿔요. (https 페이지에서 http 이미지는 막혀요)
  select regexp_replace(nullif(coalesce(meta ->> 'avatar_url', meta ->> 'picture'), ''), '^http://', 'https://');
$$;

-- 가입할 때 (0001의 함수를 새로 덮어써요)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, nickname, avatar_url)
  values (new.id, public.meta_nickname(new.raw_user_meta_data), public.meta_avatar(new.raw_user_meta_data));
  return new;
end;
$$;

-- 로그인할 때마다 (카카오에서 닉네임 · 사진을 바꿨을 수 있어요)
-- 값이 비어 오면 기존 값을 지키고, 관리자처럼 카카오 정보가 없는 계정은 그대로 둬요.
create or replace function public.handle_user_meta_update()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.profiles
     set nickname   = coalesce(public.meta_nickname(new.raw_user_meta_data), nickname),
         avatar_url = coalesce(public.meta_avatar(new.raw_user_meta_data), avatar_url)
   where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_meta_updated on auth.users;
create trigger on_auth_user_meta_updated
  after update of raw_user_meta_data on auth.users
  for each row
  when (old.raw_user_meta_data is distinct from new.raw_user_meta_data)
  execute function public.handle_user_meta_update();

-- 트리거 전용 함수라 아무도 직접 부를 수 없게 해요.
revoke execute on function public.handle_user_meta_update() from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- 3. 찜: 공개된 디자인만
--    숨김 · 검수 대기 디자인의 ID를 알아내도 찜할 수 없게 해요.
-- ---------------------------------------------------------------------
drop policy "saves: 본인 추가" on public.saves;
create policy "saves: 본인 추가 (공개 디자인만)" on public.saves
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.designs d where d.id = design_id and d.status = 'approved')
  );

-- 내 찜 목록을 "최근 찜한 순"으로 빨리 읽기 위한 색인
create index if not exists saves_user_recent_idx on public.saves (user_id, created_at desc);


-- ---------------------------------------------------------------------
-- 4. 회원 탈퇴
--    로그인한 본인(auth.uid())의 계정만 지워요. 비밀 키(service role) 없이도 안전하게 탈퇴할 수 있어요.
--    auth.users를 지우면 profiles → saves가 연결 규칙(on delete cascade)으로 함께 지워져요.
--    올렸던 디자인(uploader_id)은 지우지 않고 작성자만 비워요(on delete set null).
-- ---------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception '로그인이 필요해요' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and role = 'admin') then
    raise exception '관리자 계정은 탈퇴할 수 없어요' using errcode = '42501';
  end if;
  delete from auth.users where id = v_uid;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
