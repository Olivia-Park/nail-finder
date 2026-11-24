// 로그인 후 돌아갈 주소(next)를 검사해요. 서버 · 브라우저 어디서나 써요.
// 우리 사이트 안의 경로("/"로 시작)만 허용하고, 그 밖의 값은 fallback으로 바꿔요.
// - "https://나쁜사이트.com"     → 거부 (다른 사이트로 튕겨 보내는 공격 방지)
// - "//나쁜사이트.com"           → 거부 (브라우저는 이걸 다른 사이트 주소로 읽어요)
// - "/\나쁜사이트.com"           → 거부 (일부 브라우저가 \를 /로 바꿔 읽어요)
export function safeNext(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

// 지금 보고 있는 주소에 ?save=디자인ID를 붙여요.
// 로그인하러 카카오에 다녀온 뒤, 이 값을 보고 그 디자인을 자동으로 찜해요.
export function withSaveParam(path: string, designId: string): string {
  const url = new URL(path, "http://naily.local");
  url.searchParams.set("save", designId);
  return url.pathname + url.search;
}
