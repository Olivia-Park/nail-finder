"use client";
// 공지사항 아코디언 목록 (Figma SCREEN 10 · 11)
// - 행 전체를 누르면 바로 아래로 본문이 펼쳐지고, 다시 누르면 접혀요.
// - 한 번에 하나만 열려요. (다른 공지를 열면 기존 공지는 닫힘)
// - 열면 주소가 /notice?open=12 로 바뀌어서, 그 주소를 공유하면 해당 공지가 열린 채로 보여요.
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ICON } from "@/components/icons";
import type { Notice } from "@/lib/data/notices";
import { formatNoticeDate } from "@/lib/notice-format";

export function NoticeList({ notices, initialOpenId }: { notices: Notice[]; initialOpenId: number | null }) {
  // 주소의 open 값이 실제로 있는 공지일 때만 열어요.
  const [openId, setOpenId] = useState<number | null>(
    initialOpenId !== null && notices.some((n) => n.id === initialOpenId) ? initialOpenId : null,
  );
  const itemRefs = useRef(new Map<number, HTMLLIElement>());

  // 공유 링크로 들어왔으면 그 공지까지 스크롤해요. (처음 한 번만)
  const initialRef = useRef(openId);
  useEffect(() => {
    if (initialRef.current !== null) itemRefs.current.get(initialRef.current)?.scrollIntoView({ block: "start" });
  }, []);

  function toggle(id: number) {
    const next = openId === id ? null : id;
    setOpenId(next);

    // 주소만 바꾸고 서버에 다시 요청하지 않아요. (뒤로가기 기록도 쌓지 않음)
    window.history.replaceState(window.history.state, "", next === null ? "/notice" : `/notice?open=${next}`);

    // 위쪽 공지가 접히면서 방금 연 행이 화면 위로 밀려 올라가면, 행 머리가 보이도록 스크롤해요.
    if (next !== null) {
      requestAnimationFrame(() => {
        const el = itemRefs.current.get(next);
        if (el && el.getBoundingClientRect().top < 64) el.scrollIntoView({ block: "start", behavior: "smooth" });
      });
    }
  }

  if (notices.length === 0) {
    return <p className="py-32 text-center text-base leading-6 text-fg-secondary">아직 등록된 공지사항이 없어요</p>;
  }

  return (
    <ul>
      {notices.map((notice) => {
        const open = openId === notice.id;
        const headId = `notice-head-${notice.id}`;
        const bodyId = `notice-${notice.id}`;
        return (
          <li
            key={notice.id}
            ref={(el) => {
              if (el) itemRefs.current.set(notice.id, el);
              else itemRefs.current.delete(notice.id);
            }}
            // 고정 헤더(56 · PC 72) 아래로 스크롤되게 여백을 둬요.
            className="scroll-mt-16 border-b border-line lg:scroll-mt-20"
          >
            <button
              type="button"
              id={headId}
              aria-expanded={open}
              aria-controls={bodyId}
              onClick={() => toggle(notice.id)}
              className="flex w-full items-start gap-3 px-4 py-5 text-left transition-colors hover:bg-white/[0.03] lg:px-0"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <time dateTime={notice.publishedAt} className="text-xs leading-4 text-fg-tertiary">
                  {formatNoticeDate(notice.publishedAt)}
                </time>
                <span className="line-clamp-2 text-base leading-6 text-fg">
                  {notice.isPinned && (
                    <span className="mr-1.5 inline-flex h-5 items-center rounded-full bg-point/15 px-2 align-[1px] text-xs font-bold text-point">
                      공지
                    </span>
                  )}
                  {notice.title}
                </span>
              </span>
              {/* 꺽쇠 하나를 180° 돌려서 열림/닫힘을 표시해요. 제목 첫 줄 높이에 맞춰 위쪽 정렬 */}
              <ChevronDown
                size={20}
                {...ICON}
                className={`mt-[22px] shrink-0 text-fg-tertiary transition-transform duration-200 ${open ? "rotate-180" : ""}`}
              />
            </button>

            {/* 높이 애니메이션: grid 행 높이를 0fr ↔ 1fr로 바꾸면 내용 높이를 몰라도 부드럽게 펼쳐져요. */}
            <div
              id={bodyId}
              role="region"
              aria-labelledby={headId}
              inert={!open} // 닫혀 있을 때는 안의 링크로 탭 이동이 안 되게
              className={`grid transition-[grid-template-rows] duration-[250ms] ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            >
              <div className="overflow-hidden">
                <div className="bg-surface px-4 pt-6 pb-8 lg:rounded-xl lg:px-6 lg:mb-4">
                  {/* 본문: 서버에서 허용한 태그만 남기고 정리(sanitize)한 HTML이라 그대로 넣어도 안전해요. (lib/notice-html.ts) */}
                  <div className="rich-text rich-text-user" dangerouslySetInnerHTML={{ __html: notice.contentHtml }} />
                  {/* 첨부 이미지: 본문 아래에 첨부한 순서대로 */}
                  {notice.images.length > 0 && (
                    <div className="mt-6 flex flex-col gap-3">
                      {notice.images.map((img, i) => (
                        <Image
                          key={img.url}
                          src={img.url}
                          alt={`${notice.title} 첨부 이미지 ${i + 1}`}
                          width={img.width}
                          height={img.height}
                          sizes="(min-width: 768px) 672px, 100vw"
                          className="h-auto w-full rounded-xl bg-elevated"
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
