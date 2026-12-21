-- =====================================================================
-- 0020: 권한 정리 (2026-12-21 · GitHub 공개 전 보안 점검)
-- 서울 DB에 이미 적용됨 (Claude가 직접 실행). 새 DB를 만들 때만 다시 실행하면 돼요. 여러 번 실행해도 안전해요.
--
-- 1) 방문자(anon) · 로그인 사용자(authenticated)에게 쓸 일 없는 표 권한을 회수해요.
--    TRUNCATE(표 전체 비우기) · TRIGGER · REFERENCES · MAINTAIN
--    → 사이트 API로는 원래 쓸 수 없는 권한이지만, 필요 없는 권한은 아예 없는 게 안전해요.
--    앞으로 만드는 표에도 붙지 않게 기본값도 바꿔요.
-- 2) 트리거 전용 함수는 아무도 직접 부를 수 없게 해요. (트리거로는 계속 정상 동작해요)
-- 3) set_updated_at 함수의 검색 경로를 고정해요. (Supabase 보안 점검 권고)
-- =====================================================================

-- 1. 표 권한 회수 (지금 있는 표 전부 + 앞으로 만들 표)
revoke truncate, trigger, references, maintain on all tables in schema public from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke truncate, trigger, references, maintain on tables from anon, authenticated;

-- 2. 트리거 전용 함수: 직접 호출 막기
revoke execute on function public.handle_new_user() from public, anon, authenticated;
do $$
begin
  -- 새 표에 보안 규칙(RLS)을 자동으로 켜 주는 Supabase 기능의 함수 (프로젝트 만들 때 옵션을 켠 경우에만 있어요)
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'rls_auto_enable') then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

-- 3. 검색 경로 고정
alter function public.set_updated_at() set search_path = '';
