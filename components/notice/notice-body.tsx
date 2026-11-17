// 공지 본문을 화면에 그려요. (Figma SCREEN 11 ② 본문 영역)
// 사용자 화면과 관리자 "미리보기"가 같은 컴포넌트를 써서, 보이는 모양이 똑같아요.
// 소제목 17px Bold · 본문 14px / 줄간격 22px / 회색 · 이미지 폭 꽉 채움 + 모서리 12
import Link from "next/link";
import { Fragment } from "react";
import { parseNoticeBody, type NoticeInline } from "@/lib/notice-format";

export function NoticeBody({ body }: { body: string }) {
  const blocks = parseNoticeBody(body);
  if (blocks.length === 0) return null;

  return (
    <div className="flex flex-col gap-4 [&>h3+p]:-mt-2">
      {blocks.map((block, i) => {
        if (block.type === "heading") {
          return (
            <h3 key={i} className="text-[17px] leading-6 font-bold tracking-[-0.005em] text-fg">
              {block.text}
            </h3>
          );
        }
        if (block.type === "image") {
          // 이미지 크기를 미리 알 수 없어서 next/image 대신 일반 img를 써요. (본문 이미지는 펼쳤을 때만 불러와요)
          // eslint-disable-next-line @next/next/no-img-element
          return <img key={i} src={block.src} alt={block.alt} loading="lazy" className="h-auto w-full rounded-xl bg-surface" />;
        }
        return (
          <p key={i} className="text-sm leading-[22px] text-fg-secondary">
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {line.map((part, k) => (
                  <InlinePart key={k} part={part} />
                ))}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function InlinePart({ part }: { part: NoticeInline }) {
  if (part.type === "bold") return <strong className="font-bold text-fg">{part.text}</strong>;
  if (part.type === "link") {
    const className = "text-fg underline underline-offset-2";
    // 사이트 안 주소는 새로고침 없이 이동(Link), 바깥 주소는 새 탭으로 열어요.
    return part.href.startsWith("/") ? (
      <Link href={part.href} className={className}>
        {part.text}
      </Link>
    ) : (
      <a href={part.href} target="_blank" rel="noopener noreferrer" className={className}>
        {part.text}
      </a>
    );
  }
  return <>{part.text}</>;
}
