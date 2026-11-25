"use client";
// 사용자 화면 전체가 함께 쓰는 "로그인 상태 저장소"예요. (브라우저 전용)
//
// 왜 필요한가요?
//   홈 · 검색의 카드 목록은 모든 방문자에게 똑같아서 서버에 캐시해 둬요. (빠름)
//   그런데 하트 색(내가 찜했는지)과 메뉴의 프로필은 사람마다 달라요.
//   그래서 카드 목록은 캐시된 그대로 두고, "누가 로그인했는지 · 무엇을 찜했는지"만
//   따로 한 번 받아서(components/session/session-bootstrap.tsx) 여기에 넣어요.
//   하트 · 메뉴 · 로그인 시트는 이 저장소를 보고 그려요.
//
// 상태
//   status: "loading"(아직 모름) → "ready"(확인 끝)
//   user:   로그인한 사람 (로그인 전이면 null)
//   saved:  찜한 디자인 ID 모음
//   login:  로그인 바텀시트가 열려 있으면 { reason, next }
import { useSyncExternalStore } from "react";

export type SessionUser = {
  id: string;
  nickname: string | null;
  avatarUrl: string | null;
  email: string | null;
  isAdmin: boolean;
};

export type LoginReason = "save" | "saved" | "menu";

type State = {
  status: "loading" | "ready";
  user: SessionUser | null;
  saved: ReadonlySet<string>;
  savedAtLoad: ReadonlySet<string>; // 페이지를 불러올 때 이미 찜해 둔 것 (찜 수 화면 보정용)
  login: { reason: LoginReason; next: string } | null;
};

const INITIAL: State = { status: "loading", user: null, saved: new Set(), savedAtLoad: new Set(), login: null };

let state: State = INITIAL;
const listeners = new Set<() => void>();

function update(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const session = {
  // 서버에서 받은 최신 정보로 채워요. (로그인 · 로그아웃 후 router.refresh() 때도 다시 불려요)
  hydrate(user: SessionUser | null, savedIds: string[]) {
    update({ status: "ready", user, saved: new Set(savedIds), savedAtLoad: new Set(savedIds) });
  },
  setSaved(designId: string, on: boolean) {
    const saved = new Set(state.saved);
    if (on) saved.add(designId);
    else saved.delete(designId);
    update({ saved });
  },
  openLogin(reason: LoginReason, next: string) {
    update({ login: { reason, next } });
  },
  closeLogin() {
    update({ login: null });
  },
  // 로그아웃 · 탈퇴 직후: 서버 응답을 기다리지 않고 화면에서 바로 로그아웃 상태로
  clear() {
    update({ user: null, saved: new Set(), savedAtLoad: new Set() });
  },
};

// 저장소의 일부만 골라 읽어요. 고른 값이 바뀔 때만 화면이 다시 그려져요.
// 주의: selector는 저장소 안의 값(또는 true/false 같은 단순 값)을 그대로 돌려줘야 해요.
//       { ... } 처럼 매번 새 객체를 만들면 무한히 다시 그려져요.
export function useSession<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(INITIAL), // 서버에서 그릴 때는 항상 "아직 모름"
  );
}

// 지금 보고 있는 주소 (로그인 후 돌아올 곳)
export function currentPath() {
  return window.location.pathname + window.location.search;
}
