-- =====================================================================
-- 0007: 공지사항 · 롤링 배너
-- SQL Editor에서 한 번 실행하세요.
--
-- 이미지 파일은 기존 Storage 버킷(design-images)에 폴더만 나눠서 저장해요.
--   notices/2026/11/랜덤ID.webp  ← 공지 본문 이미지
--   banners/2026/11/랜덤ID.webp  ← 배너 이미지(PC · 모바일)
-- 버킷 정책(0002)이 "관리자만 올리기·지우기"라서 따로 정책을 만들 필요가 없어요.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) 공지사항
-- ---------------------------------------------------------------------
create table public.notices (
  -- identity: 1, 2, 3… 자동으로 늘어나는 번호. 주소가 /notice?open=12 처럼 짧아져요.
  id           bigint generated always as identity primary key,
  title        text not null check (char_length(title) between 1 and 200),
  -- 본문: 간단한 서식 글자(## 소제목, **굵게**, [링크](주소), ![](이미지주소))
  -- HTML을 저장하지 않아서 스크립트 삽입(XSS) 걱정이 없어요. 화면에서 글자를 해석해 그려요.
  body         text not null default '' check (char_length(body) <= 20000),
  is_pinned    boolean not null default false,  -- 상단 고정
  is_published boolean not null default true,   -- 공개 여부
  published_at timestamptz not null default now(), -- 게시일 (미래로 정하면 그때부터 보여요 = 예약 게시)
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- 목록 정렬(고정 먼저 → 최신순)에 맞춘 인덱스
create index notices_list_idx on public.notices (is_pinned desc, published_at desc);

create trigger notices_updated_at before update on public.notices
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 2) 롤링 배너
-- ---------------------------------------------------------------------
create table public.banners (
  id                bigint generated always as identity primary key,
  -- 배너 문구: 관리자 목록에서 구분하는 이름이자, 이미지를 볼 수 없는 사용자(화면 낭독기)에게 읽어 주는 대체 텍스트
  title             text not null check (char_length(title) between 1 and 100),
  pc_image_path     text not null,  -- 2400×600 (4:1)
  mobile_image_path text not null,  -- 1080×360 (3:1)
  -- 누르면 이동할 주소. 사이트 안(/로 시작) 또는 https 주소만 허용해요. 비워 두면 눌러도 이동하지 않아요.
  link_url          text check (link_url is null or link_url ~ '^(/|https://)'),
  sort_order        int not null default 0,          -- 작은 숫자가 먼저
  is_active         boolean not null default true,   -- 노출 여부
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index banners_active_idx on public.banners (is_active, sort_order);

create trigger banners_updated_at before update on public.banners
  for each row execute function public.set_updated_at();

-- 노출 중인 배너는 최대 3장 (Figma 기획)
-- 화면에서도 막지만, DB에서도 한 번 더 막아서 실수로 4장이 노출되는 일을 원천 차단해요.
create or replace function public.check_banner_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_active and (
    select count(*) from public.banners
    where is_active and id is distinct from new.id
  ) >= 3 then
    raise exception '노출 중인 배너는 최대 3장이에요. 다른 배너를 먼저 숨겨 주세요.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger banners_limit before insert or update of is_active on public.banners
  for each row execute function public.check_banner_limit();

-- ---------------------------------------------------------------------
-- 3) 권한 (GRANT: 테이블에 손댈 수 있는지 / RLS: 어떤 행을 볼 수 있는지)
-- ---------------------------------------------------------------------
grant select on public.notices, public.banners to anon, authenticated;
grant insert, update, delete on public.notices, public.banners to authenticated;

alter table public.notices enable row level security;
alter table public.banners enable row level security;

-- 방문자: 공개 + 게시일이 지난 공지만 / 관리자: 전부
create policy "notices: 공개된 것 또는 관리자 조회" on public.notices
  for select to anon, authenticated
  using ((is_published and published_at <= now()) or (select public.is_admin()));

create policy "notices: 관리자 쓰기" on public.notices
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 방문자: 노출 중인 배너만 / 관리자: 전부
create policy "banners: 노출 중인 것 또는 관리자 조회" on public.banners
  for select to anon, authenticated
  using (is_active or (select public.is_admin()));

create policy "banners: 관리자 쓰기" on public.banners
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
