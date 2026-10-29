-- =====================================================================
-- nail-finder 초기 스키마 (0001)
-- Supabase 대시보드 → SQL Editor에 붙여넣고 Run 하세요.
-- 한 번만 실행하는 파일이에요. 이후 변경은 0002, 0003... 새 파일로 추가해요.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 0. 공통 함수: updated_at 자동 갱신
--    행(row)이 수정될 때마다 updated_at을 현재 시각으로 바꿔줘요.
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- ---------------------------------------------------------------------
-- 1. profiles: 우리 서비스의 사용자 정보
--    로그인 정보(이메일, 비밀번호 등)는 Supabase가 auth.users에서 관리해요.
--    우리는 그 사용자와 1:1로 연결되는 profiles 테이블에 서비스용 정보만 둬요.
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nickname    text,
  role        text not null default 'user'
              check (role in ('user', 'nailist', 'admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 회원가입(auth.users에 행 추가) 시 profiles 행을 자동으로 만들어요.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, nickname)
  values (new.id, new.raw_user_meta_data ->> 'name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 현재 로그인한 사용자가 관리자인지 확인하는 함수 (보안 규칙에서 재사용)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;


-- ---------------------------------------------------------------------
-- 2. nailist_profiles: 네일리스트 정보 (2단계에서 본격 사용)
--    지금 만들어 두면 AI 시안과 실제 작업물을 같은 designs 테이블에서 다룰 수 있어요.
-- ---------------------------------------------------------------------
create table public.nailist_profiles (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  shop_name   text not null,
  region      text,
  instagram   text,
  bio         text,
  verified    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger nailist_profiles_updated_at
  before update on public.nailist_profiles
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- 3. tags: 필터에 쓰는 태그 (카테고리별로 분리)
-- ---------------------------------------------------------------------
create table public.tags (
  id          bigint generated always as identity primary key,
  category    text not null
              check (category in ('color', 'shape', 'length', 'technique', 'mood', 'season')),
  name        text not null,          -- 화면 표시용: '누드', '아몬드'
  slug        text not null unique,   -- URL용: 'nude', 'almond'
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now(),
  unique (category, name)
);


-- ---------------------------------------------------------------------
-- 4. designs: 네일 디자인 한 건
-- ---------------------------------------------------------------------
create table public.designs (
  id                uuid primary key default gen_random_uuid(),
  title             text not null,
  description       text,

  -- 출처: AI 생성 / 네일리스트 업로드 / 관리자 등록
  source_type       text not null default 'ai_generated'
                    check (source_type in ('ai_generated', 'nailist', 'admin')),
  generation_meta   jsonb,            -- AI 생성 정보: 모델명, 프롬프트, 시드 등
  feasibility_note  text,             -- 관리자 검수 메모: "자석젤로 구현 가능" 등

  uploader_id       uuid references public.profiles (id) on delete set null,
  nailist_id        uuid references public.nailist_profiles (user_id) on delete set null,

  -- 승인 흐름: pending(대기) → approved(공개) / rejected(반려)
  status            text not null default 'pending'
                    check (status in ('pending', 'approved', 'rejected')),
  approved_by       uuid references public.profiles (id) on delete set null,
  approved_at       timestamptz,

  view_count        int not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create trigger designs_updated_at
  before update on public.designs
  for each row execute function public.set_updated_at();

-- 목록 화면은 "승인된 것만, 최신순"으로 조회하니 그 조건에 맞는 인덱스를 둬요.
create index designs_status_created_idx on public.designs (status, created_at desc);


-- ---------------------------------------------------------------------
-- 5. design_images: 디자인 한 건에 이미지 여러 장
--    이미지 파일은 Supabase Storage에 두고, 여기엔 경로만 저장해요.
-- ---------------------------------------------------------------------
create table public.design_images (
  id            bigint generated always as identity primary key,
  design_id     uuid not null references public.designs (id) on delete cascade,
  storage_path  text not null,        -- 예: 'designs/2026/10/abc.webp'
  width         int,
  height        int,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now()
);

create index design_images_design_idx on public.design_images (design_id, sort_order);


-- ---------------------------------------------------------------------
-- 6. design_tags: 디자인 ↔ 태그 연결 (다대다)
-- ---------------------------------------------------------------------
create table public.design_tags (
  design_id  uuid   not null references public.designs (id) on delete cascade,
  tag_id     bigint not null references public.tags (id) on delete cascade,
  primary key (design_id, tag_id)
);

-- "이 태그가 붙은 디자인 찾기" 조회를 빠르게
create index design_tags_tag_idx on public.design_tags (tag_id);


-- ---------------------------------------------------------------------
-- 7. saves: 찜하기
-- ---------------------------------------------------------------------
create table public.saves (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  design_id   uuid not null references public.designs (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, design_id)
);

create index saves_design_idx on public.saves (design_id);


-- =====================================================================
-- 권한(GRANT): "어떤 역할이 어떤 테이블에 어떤 동작을 할 수 있나"
--   anon          = 로그인 안 한 방문자
--   authenticated = 로그인한 사용자
-- 이건 1차 관문이고, 실제로 "어떤 행"까지 허용할지는 아래 RLS가 정해요.
-- =====================================================================
grant select on public.tags, public.designs, public.design_images,
                public.design_tags, public.nailist_profiles
  to anon, authenticated;

-- 관리자도 authenticated 역할로 접속하니 쓰기 권한을 주되, RLS에서 관리자만 통과시켜요.
grant insert, update, delete on public.tags, public.designs, public.design_images,
                                public.design_tags, public.nailist_profiles
  to authenticated;

grant select, insert, delete on public.saves to authenticated;

-- profiles는 nickname 컬럼만 수정 가능. role을 스스로 admin으로 바꾸는 걸 막아요.
grant select on public.profiles to authenticated;
grant update (nickname) on public.profiles to authenticated;

grant usage, select on all sequences in schema public to authenticated;


-- =====================================================================
-- RLS(Row Level Security, 행 단위 보안)
-- 켜는 순간 "모든 접근 차단"이 기본값이 되고, 아래 정책(policy)으로 허용할 것만 열어요.
-- =====================================================================
alter table public.profiles         enable row level security;
alter table public.nailist_profiles enable row level security;
alter table public.tags             enable row level security;
alter table public.designs          enable row level security;
alter table public.design_images    enable row level security;
alter table public.design_tags      enable row level security;
alter table public.saves            enable row level security;

-- profiles: 내 것만 보고 수정. 관리자는 전체 조회.
create policy "profiles: 본인 또는 관리자 조회" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "profiles: 본인만 수정" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- nailist_profiles: 누구나 조회, 쓰기는 지금은 관리자만 (2단계에서 본인 등록 허용 예정)
create policy "nailist_profiles: 누구나 조회" on public.nailist_profiles
  for select to anon, authenticated
  using (true);

create policy "nailist_profiles: 관리자 쓰기" on public.nailist_profiles
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- tags: 누구나 조회, 관리자만 쓰기
create policy "tags: 누구나 조회" on public.tags
  for select to anon, authenticated
  using (true);

create policy "tags: 관리자 쓰기" on public.tags
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- designs: 승인된 것은 누구나, 대기/반려는 관리자와 올린 사람만 조회
create policy "designs: 승인된 것 또는 관리자/업로더 조회" on public.designs
  for select to anon, authenticated
  using (
    status = 'approved'
    or (select public.is_admin())
    or uploader_id = (select auth.uid())
  );

create policy "designs: 관리자 쓰기" on public.designs
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- design_images, design_tags: 부모 디자인을 볼 수 있으면 같이 조회 가능
-- (designs의 RLS가 exists 안에서도 적용되므로 같은 규칙을 따라가요.)
create policy "design_images: 디자인을 볼 수 있으면 조회" on public.design_images
  for select to anon, authenticated
  using (exists (select 1 from public.designs d where d.id = design_id));

create policy "design_images: 관리자 쓰기" on public.design_images
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "design_tags: 디자인을 볼 수 있으면 조회" on public.design_tags
  for select to anon, authenticated
  using (exists (select 1 from public.designs d where d.id = design_id));

create policy "design_tags: 관리자 쓰기" on public.design_tags
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- saves: 내 찜만 보고, 추가하고, 삭제
create policy "saves: 본인 조회" on public.saves
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "saves: 본인 추가" on public.saves
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "saves: 본인 삭제" on public.saves
  for delete to authenticated
  using (user_id = (select auth.uid()));
