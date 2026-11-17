// 공지 본문 서식 (관리자가 쓰고, 사용자 화면이 그려요)
//
// 본문은 HTML이 아니라 "간단한 서식 글자"로 저장해요.
//   ## 소제목                 → 굵은 소제목
//   **굵게**                  → 굵은 글자
//   [보여줄 글자](주소)        → 링크 (사이트 안: /로 시작 · 바깥: https://)
//   ![이미지 설명](https://…) → 이미지 (한 줄에 하나만 · 사이트 안 이미지는 /로 시작)
//   빈 줄                     → 문단 나누기 / 줄바꿈 → 그대로 줄바꿈
//
// 왜 HTML이 아닌가요?
// 저장된 HTML을 화면에 그대로 넣으면(dangerouslySetInnerHTML) 그 안의 <script>가 실행될 수 있어요(XSS).
// 그래서 글자를 직접 해석해서 React 요소로만 그려요. 허용한 4가지 서식 말고는 전부 "그냥 글자"로 보여서 안전해요.

export type NoticeInline =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  | { type: "link"; text: string; href: string };

export type NoticeBlock =
  | { type: "heading"; text: string }
  | { type: "image"; src: string; alt: string }
  | { type: "paragraph"; lines: NoticeInline[][] };

const HEADING = /^##\s+(.+)$/;
const IMAGE = /^!\[([^\]]*)\]\(((?:\/|https:\/\/)[^\s)]+)\)$/;
// **굵게** 또는 [글자](주소) 를 찾는 정규식. 주소는 / 또는 https:// 로 시작해야 해요. (javascript: 같은 주소 차단)
const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(((?:\/|https:\/\/)[^\s)]*)\)/g;

export function parseNoticeBody(body: string): NoticeBlock[] {
  const blocks: NoticeBlock[] = [];
  let paragraph: NoticeInline[][] = [];

  const flush = () => {
    if (paragraph.length > 0) blocks.push({ type: "paragraph", lines: paragraph });
    paragraph = [];
  };

  for (const raw of body.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      flush();
      blocks.push({ type: "heading", text: heading[1] });
      continue;
    }
    const image = IMAGE.exec(line);
    if (image) {
      flush();
      blocks.push({ type: "image", alt: image[1], src: image[2] });
      continue;
    }
    paragraph.push(parseInline(line));
  }
  flush();
  return blocks;
}

function parseInline(line: string): NoticeInline[] {
  const result: NoticeInline[] = [];
  let last = 0;
  for (const match of line.matchAll(INLINE)) {
    if (match.index > last) result.push({ type: "text", text: line.slice(last, match.index) });
    if (match[1] !== undefined) result.push({ type: "bold", text: match[1] });
    else result.push({ type: "link", text: match[2], href: match[3] });
    last = match.index + match[0].length;
  }
  if (last < line.length) result.push({ type: "text", text: line.slice(last) });
  return result;
}

// 본문에 들어 있는 "우리 Storage의 공지 이미지" 경로들 (notices/2026/11/xxx.webp)
// 공지를 지우거나 본문에서 이미지를 뺐을 때, 남은 파일을 정리하는 데 써요.
export function extractNoticeImagePaths(body: string): string[] {
  const paths = new Set<string>();
  for (const m of body.matchAll(/\/storage\/v1\/object\/public\/design-images\/(notices\/[\w/.-]+)/g)) {
    paths.add(m[1]);
  }
  return [...paths];
}

// 날짜를 한국 시간 기준 YYYY-MM-DD로 (서버·브라우저 시간대가 달라도 하루 밀리지 않게)
// en-CA 형식이 마침 2026-11-17 모양이라 그대로 써요.
const DATE_FORMAT = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });

export function formatNoticeDate(iso: string): string {
  return DATE_FORMAT.format(new Date(iso));
}
