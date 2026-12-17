// 서버 지역 이전(아일랜드 → 서울)용 사진 복사 스크립트 · 한 번만 쓰고 지워도 되는 파일이에요.
//
// 하는 일: 지금 Supabase(아일랜드)의 공개 사진을 내려받아 → 새 Supabase(서울)에 같은 경로로 올려요.
//          DB에는 사진 "경로"만 저장돼 있어서(예: designs/2026/11/xxx.webp), 경로만 같으면 화면은 그대로 나와요.
//
// 실행 전 준비 (.env.local에 아래 두 줄을 "잠깐" 추가):
//   NEW_SUPABASE_URL=https://새프로젝트주소.supabase.co
//   NEW_SUPABASE_SERVICE_ROLE_KEY=새 프로젝트의 service_role 키   ← 비밀 키! 복사가 끝나면 이 줄은 지워 주세요.
// 실행: VS Code 터미널에서  node scripts/copy-storage.mjs
//
// 복사할 파일 목록은 scripts/storage-files.json (Claude가 지금 DB에서 뽑아 둔 목록)이에요.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const BUCKET = "design-images";

// .env.local 읽기 (따로 라이브러리 설치 없이)
const env = {};
for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const OLD_URL = env.OLD_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
const NEW_URL = env.NEW_SUPABASE_URL;
const NEW_KEY = env.NEW_SUPABASE_SERVICE_ROLE_KEY;
if (!OLD_URL || !NEW_URL || !NEW_KEY) {
  console.error("✖ .env.local에 NEW_SUPABASE_URL, NEW_SUPABASE_SERVICE_ROLE_KEY가 있는지 확인해 주세요.");
  process.exit(1);
}
if (OLD_URL === NEW_URL) {
  console.error("✖ 옛 주소와 새 주소가 같아요. NEXT_PUBLIC_SUPABASE_URL을 바꾸기 전에(또는 OLD_SUPABASE_URL을 넣고) 실행해 주세요.");
  process.exit(1);
}

const files = JSON.parse(readFileSync(new URL("./storage-files.json", import.meta.url), "utf8"));
const target = createClient(NEW_URL, NEW_KEY, { auth: { persistSession: false } });

console.log(`옛 주소: ${OLD_URL}\n새 주소: ${NEW_URL}\n사진 ${files.length}개 복사를 시작해요.\n`);
let ok = 0;
const failed = [];
for (const [i, f] of files.entries()) {
  const label = `[${i + 1}/${files.length}] ${f.p}`;
  try {
    const res = await fetch(`${OLD_URL}/storage/v1/object/public/${BUCKET}/${f.p}`);
    if (!res.ok) throw new Error(`내려받기 실패 (${res.status})`);
    const body = Buffer.from(await res.arrayBuffer());
    const { error } = await target.storage.from(BUCKET).upload(f.p, body, { contentType: f.t || "image/webp", upsert: true });
    if (error) throw new Error(`올리기 실패: ${error.message}`);
    ok++;
    console.log(`✓ ${label}`);
  } catch (e) {
    failed.push(f.p);
    console.log(`✖ ${label} — ${e.message}`);
  }
}
console.log(`\n끝! 성공 ${ok}개 / 실패 ${failed.length}개`);
if (failed.length) console.log("실패한 파일은 다시 실행하면 이어서 올라가요 (같은 파일은 덮어써요).");
console.log("⚠️ 이제 .env.local에서 NEW_SUPABASE_SERVICE_ROLE_KEY 줄을 지워 주세요.");
