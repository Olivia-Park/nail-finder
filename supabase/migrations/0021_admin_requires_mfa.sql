-- =====================================================================
-- 0021: 관리자 권한은 "2단계 인증(OTP)까지 통과한 로그인"에만 (2026-12-24)
--
-- 왜?
--   관리자 화면(코드)에서는 2단계 인증을 확인하지만, 비밀번호만 알아낸 사람이
--   화면을 거치지 않고 DB에 직접 요청을 보내면 코드 검사를 건너뛸 수 있어요.
--   그래서 DB의 관리자 확인 함수 is_admin()도 로그인 토큰의 aal 값을 확인해요.
--     aal1 = 비밀번호만 통과 / aal2 = 2단계 인증까지 통과
--   is_admin()은 디자인 · 공지 · 배너 · 사진 저장소 · 관리자 통계 함수 등
--   모든 관리자 규칙이 함께 쓰고 있어서, 이 함수 하나만 바꾸면 전부 적용돼요.
--
-- ⚠️ 실행 순서 (중요)
--   1) 2단계 인증 코드가 배포된 뒤
--   2) 관리자 계정으로 로그인해서 인증 앱 등록을 마친 뒤에 실행하세요.
--   먼저 실행해도 데이터가 사라지지는 않지만, 등록 전까지 관리자 화면의 저장 · 수정이 막혀요.
--
-- 등록 봇은 서버 전용 키(service_role)로 저장해서 이 규칙과 관계없어요.
--
-- 휴대폰을 잃어버려 2단계 인증을 못 할 때 (Supabase SQL Editor에서 운영자가 실행)
--   delete from auth.mfa_factors
--   where user_id = (select id from auth.users where email = '관리자 이메일');
--   → 다음 로그인 때 인증 앱을 다시 등록하는 화면이 나와요.
-- =====================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
     and exists (
       select 1 from public.profiles
       where id = (select auth.uid()) and role = 'admin'
     );
$$;

-- create or replace는 기존 실행 권한을 그대로 유지해요. (0020에서 정리한 권한 변화 없음)
