-- =====================================================================
-- 0010: 공지사항 새 형식 (Figma ADMIN 04 · 05)
-- SQL Editor에서 한 번 실행하세요.
--
-- 1) 본문: "서식 글자(## 소제목)" → 보이는 그대로 편집하는 에디터(Tiptap)가 만든 HTML
--    서버에서 허용한 태그(소제목 · 굵게 · 기울임 · 목록 · 링크)만 남기고 정리한 뒤 저장해요. (XSS 방지)
-- 2) 이미지: 본문 안이 아니라 아래에 따로 첨부 (최대 3장, 순서대로 표시)
-- 3) 예약 게시: published_at(게시일)을 미래로 저장하면 그 시각부터 보여요. (0007의 RLS 그대로)
--
-- ⚠ 기존 공지(테스트용)의 본문은 새 형식으로 옮기지 않고 지워져요. 필요하면 다시 작성해 주세요.
-- =====================================================================

alter table public.notices drop column body;
alter table public.notices add column content_html text not null default '' check (char_length(content_html) <= 100000);
alter table public.notices add column images jsonb not null default '[]'::jsonb
  check (jsonb_typeof(images) = 'array' and jsonb_array_length(images) <= 3);

comment on column public.notices.content_html is '본문 HTML (서버에서 정리한 것만 저장: h2, p, strong, em, ul, ol, li, a, br)';
comment on column public.notices.images is '첨부 이미지 [{"path": "notices/2026/11/xxx.webp", "width": 1200, "height": 800}] 최대 3장';

-- 수정일(updated_at)은 제목 · 본문 · 이미지 · 공개 여부 · 게시일이 바뀔 때만 갱신해요.
-- (목록에서 "상단 고정"만 켜고 끄는 건 내용 수정이 아니라서 수정일을 바꾸지 않아요.)
drop trigger notices_updated_at on public.notices;
create trigger notices_updated_at before update on public.notices
  for each row
  when ((old.title, old.content_html, old.images, old.is_published, old.published_at)
        is distinct from (new.title, new.content_html, new.images, new.is_published, new.published_at))
  execute function public.set_updated_at();
