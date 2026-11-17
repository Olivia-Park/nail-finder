// 최근 검색어: 로그인 없이 이 기기의 브라우저(localStorage)에 저장해요. (최대 10개, 최근 순)
// 사파리 개인정보 보호 모드 등에서는 저장소 접근이 막힐 수 있어서 try/catch로 감싸요.
// React의 useSyncExternalStore와 함께 쓸 수 있게 "구독(subscribe)" 방식으로 만들었어요.
const KEY = "naily_recent_searches";
const MAX = 10;
const EMPTY: string[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedList: string[] = EMPTY;

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  // 같은 내용이면 같은 배열을 돌려줘야 React가 불필요하게 다시 그리지 않아요.
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    cachedList = Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : EMPTY;
  } catch {
    cachedList = EMPTY;
  }
  return cachedList;
}

function write(list: string[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // 저장이 막힌 환경이면 조용히 넘어가요.
  }
  listeners.forEach((fn) => fn());
}

export const recentSearches = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  getSnapshot: read,
  getServerSnapshot: () => EMPTY,
  add(q: string) {
    const term = q.trim();
    if (!term) return;
    write([term, ...read().filter((v) => v !== term)].slice(0, MAX)); // 중복 제거 후 맨 앞에
  },
  remove(q: string) {
    write(read().filter((v) => v !== q));
  },
  clear() {
    write([]);
  },
};
