-- =====================================================================
-- 0002: 디자인 이미지 저장소(Storage 버킷)
-- SQL Editor에서 한 번 실행하세요.
-- =====================================================================

-- 버킷 = 파일을 담는 최상위 폴더예요.
-- public = true: 이미지 주소만 알면 누구나 볼 수 있어요. (로그인 없이 보는 서비스라서)
-- 용량은 장당 5MB까지, 이미지 형식만 허용해요.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'design-images',
  'design-images',
  true,
  5242880,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

-- 공개 버킷이라도 "올리기 / 바꾸기 / 지우기"는 정책으로 막아야 해요.
-- 관리자만 허용합니다. (대시보드에서 직접 올리는 건 관리자 권한이라 이 규칙과 무관해요.)
create policy "design-images: 관리자 업로드" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'design-images' and (select public.is_admin()));

create policy "design-images: 관리자 수정" on storage.objects
  for update to authenticated
  using (bucket_id = 'design-images' and (select public.is_admin()))
  with check (bucket_id = 'design-images' and (select public.is_admin()));

create policy "design-images: 관리자 삭제" on storage.objects
  for delete to authenticated
  using (bucket_id = 'design-images' and (select public.is_admin()));
