// 아이콘 모음.
// Figma 디자인은 Apple SF Symbols 스타일인데, SF Symbols는 웹에서 쓸 수 없어서
// 모양이 거의 같은 Lucide 아이콘(MIT, 무료)을 써요. (Figma Foundation 문서의 권장 매핑)
// 선 두께 1.75, 색은 글자색(currentColor)을 따라가요.
export {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  ListFilter,
  Menu,
  RotateCcw,
  Search,
  User,
  X,
} from "lucide-react";

// 아이콘 공통 설정: <Search {...ICON} /> 처럼 써요.
export const ICON = { strokeWidth: 1.75, "aria-hidden": true } as const;

// 인스타그램 아이콘: Lucide 최신 버전에서 브랜드 아이콘이 빠져서 직접 그려요. (같은 선 스타일)
export function InstagramIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}
