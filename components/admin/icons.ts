// 관리자 화면 아이콘 (Figma Admin Components: 20px · 선 두께 1.75 · Lucide)
// 사용자 화면 아이콘(components/icons.tsx)과 따로 모아 둬서, 사용자 화면 코드에 관리자 아이콘이 섞이지 않게 해요.
export {
  Bell,
  ChartColumn,
  ChevronDown,
  CircleCheck,
  CircleX,
  Copy,
  Ellipsis,
  House,
  Image as ImageIcon, // next/image의 Image와 이름이 겹치지 않게
  Info,
  LogOut,
  Megaphone,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RectangleHorizontal,
  RotateCw,
  Trash2,
  TriangleAlert,
  Users,
} from "lucide-react";

export const AICON = { size: 20, strokeWidth: 1.75, "aria-hidden": true } as const;
