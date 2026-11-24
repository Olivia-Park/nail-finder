// 회원 화면 공통 조각 (Figma ADMIN 09)
import Image from "next/image";
import { User } from "lucide-react";
import { Badge } from "@/components/admin/ui";

// 프로필 사진 (관리자 밝은 테마용). 사진이 없으면 연회색 원 + 사람 아이콘
export function MemberAvatar({ url, size }: { url: string | null; size: number }) {
  if (!url) {
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-full bg-a-muted text-a-fg-tertiary"
        style={{ width: size, height: size }}
        aria-hidden
      >
        <User size={Math.round(size * 0.5)} strokeWidth={1.75} />
      </span>
    );
  }
  return (
    <Image
      src={url}
      alt=""
      width={size}
      height={size}
      sizes={`${size}px`}
      className="shrink-0 rounded-full bg-a-muted object-cover"
      style={{ width: size, height: size }}
    />
  );
}

export function MemberName({ nickname, role, className = "" }: { nickname: string | null; role: string; className?: string }) {
  return (
    <span className={`flex min-w-0 items-center gap-1.5 ${className}`}>
      <span className={`truncate font-bold ${nickname ? "" : "text-a-fg-tertiary"}`}>{nickname ?? "닉네임 없음"}</span>
      {role === "admin" && <Badge tone="inverse">관리자</Badge>}
    </span>
  );
}
