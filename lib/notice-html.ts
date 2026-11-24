// 공지 본문 HTML 정리 (서버 전용)
//
// 에디터(Tiptap)가 만든 HTML을 그대로 저장 · 출력하면, 누군가 요청을 조작해
// <script>나 onclick="..." 같은 코드를 넣었을 때 방문자 브라우저에서 실행될 수 있어요(XSS).
// 그래서 저장할 때와 화면에 보여줄 때 두 번, "허용한 태그만" 남기고 나머지는 지워요.
//   허용: 소제목(h2) · 문단(p) · 줄바꿈(br) · 굵게(strong) · 기울임(em) · 목록(ul/ol/li) · 링크(a)
//   링크 주소: https · http · 사이트 안(/로 시작)만
import "server-only";
import sanitizeHtml from "sanitize-html";

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["h2", "p", "br", "strong", "em", "ul", "ol", "li", "a"],
  allowedAttributes: { a: ["href", "target", "rel"] },
  allowedSchemes: ["https", "http"],
  allowedSchemesAppliedToAttributes: ["href"],
  allowProtocolRelative: false, // "//다른사이트.com" 같은 주소 막기
  // 비슷한 태그는 허용한 태그로 바꿔요. (다른 곳에서 복사해 붙여넣은 글 대비)
  transformTags: {
    b: "strong",
    i: "em",
    h1: "h2",
    h3: "h2",
    h4: "h2",
    div: "p",
    // 사이트 밖 링크는 새 탭으로 열고, 열린 페이지가 우리 페이지를 조작하지 못하게 rel을 붙여요.
    a: (tagName, attribs) => {
      const href = attribs.href ?? "";
      const next: sanitizeHtml.Attributes = { href };
      if (!href.startsWith("/")) {
        next.target = "_blank";
        next.rel = "noopener noreferrer";
      }
      return { tagName, attribs: next };
    },
  },
};

export function sanitizeNoticeHtml(html: string): string {
  return sanitizeHtml(html, OPTIONS).trim();
}

// 태그를 뺀 순수 글자 수 (20,000자 제한 · 빈 본문 확인용)
export function noticeTextLength(html: string): number {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, " ")
    .replace(/&[a-z#0-9]+;/gi, "x")
    .trim().length;
}
