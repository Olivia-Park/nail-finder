"use client";
// 라이트 · 다크 모드 (가오픈 피드백 · 2026-11-25)
//
// 고르는 값: "system"(기본 · 휴대폰/PC 설정을 따름) · "light" · "dark"
// 저장 위치: 이 브라우저의 localStorage("naily-theme") — 로그인과 상관없이 기기마다 따로 기억해요.
// 적용 방법: <html>에 dark 클래스를 붙이거나 떼요. 색은 globals.css의 토큰이 알아서 바뀌어요.
//
// 깜빡임 방지: 페이지가 그려지기 "전"에 아래 THEME_SCRIPT가 먼저 실행돼서 dark 클래스를 붙여요. (app/layout.tsx <head>)
// 그래서 다크 모드 사용자가 흰 화면을 잠깐 보는 일이 없어요.
import { Moon, Smartphone, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

export type ThemeChoice = "system" | "light" | "dark";

const KEY = "naily-theme";
const EVENT = "naily-theme-change";
const META_COLORS = { light: "#ffffff", dark: "#000000" };

// <head>에서 그대로 실행되는 짧은 스크립트 (React보다 먼저)
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${KEY}");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",d?"${META_COLORS.dark}":"${META_COLORS.light}")})}catch(e){}})();`;

function readChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

function systemDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function apply(choice: ThemeChoice) {
  const dark = choice === "dark" || (choice === "system" && systemDark());
  document.documentElement.classList.toggle("dark", dark);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? META_COLORS.dark : META_COLORS.light));
}

export function setTheme(choice: ThemeChoice) {
  try {
    if (choice === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    // 저장이 막힌 브라우저(사생활 보호 모드 등)에서는 이번 방문에만 적용돼요.
  }
  apply(choice);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange); // 다른 탭에서 바꿨을 때
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore(subscribe, readChoice, () => "system");
}

// 루트 레이아웃에 하나만 둬요. "시스템" 모드일 때 휴대폰 설정이 바뀌면(예: 저녁에 자동 다크) 바로 따라가요.
export function ThemeSync() {
  const choice = useThemeChoice();
  useEffect(() => {
    apply(choice);
    if (choice !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [choice]);
  return null;
}

// 전체 메뉴 안의 "화면 모드" 선택 (Figma SCREEN 13)
// 1줄: "화면 모드" + NEW 배지 / 2줄: 폭 가득 아이콘 세그먼트 [시스템 | 라이트 | 다크]
const OPTIONS: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { value: "system", label: "시스템", Icon: Smartphone },
  { value: "light", label: "라이트", Icon: Sun },
  { value: "dark", label: "다크", Icon: Moon },
];

// NEW 배지: 가오픈 기간(~2026-11-30)에만 보여요. 2026-12-01 0시(한국 시간)부터 자동으로 숨김.
// 그 전이라도 화면 모드 버튼을 한 번 누르면 숨김 (이 기기에 "naily-theme-seen" 저장)
const THEME_NEW_UNTIL = "2026-12-01T00:00:00+09:00";
const SEEN_KEY = "naily-theme-seen";

function readShowNew() {
  if (Date.now() >= new Date(THEME_NEW_UNTIL).getTime()) return false;
  try {
    return localStorage.getItem(SEEN_KEY) !== "1";
  } catch {
    return true;
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // 저장이 막힌 브라우저에서는 이번에만 숨겨져요.
  }
}

export function ThemeToggle() {
  const choice = useThemeChoice();
  // 서버에서 그릴 때는 숨기고(false), 브라우저에서 날짜 · 저장값을 확인한 뒤 보여줘요. (깜빡임 · 경고 방지)
  // 버튼을 누르면 테마 변경 이벤트가 나서 다시 읽고, 그때 seen이 저장돼 있어 사라져요.
  const showNew = useSyncExternalStore(subscribe, readShowNew, () => false);

  return (
    <div className="flex flex-col gap-2.5">
      <span id="theme-label" className="flex items-center gap-1.5 text-sm leading-5 text-fg-secondary">
        화면 모드
        {showNew && <span className="rounded-full bg-point px-1.5 text-[10px] leading-4 font-bold text-fg-inverse">NEW</span>}
      </span>
      <div role="radiogroup" aria-labelledby="theme-label" className="grid w-full grid-cols-3 rounded-full bg-muted p-1">
        {OPTIONS.map(({ value, label, Icon }) => {
          const on = choice === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                markSeen();
                setTheme(value);
              }}
              className={`flex h-9 items-center justify-center gap-1 rounded-full text-[13px] leading-5 transition-colors ${
                on ? "bg-canvas font-bold text-fg shadow-[0_1px_2px_rgba(0,0,0,0.15)]" : "text-fg-secondary hover:text-fg"
              }`}
            >
              <Icon size={16} strokeWidth={1.75} aria-hidden />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
