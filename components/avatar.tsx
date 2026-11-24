// 프로필 사진 (Figma Components: Avatar)
// 카카오 프로필 사진이 없으면 회색 원 + 사람 아이콘을 보여줘요.
import Image from "next/image";
import { ICON, User } from "@/components/icons";

export function Avatar({ url, size }: { url: string | null; size: number }) {
  if (!url) {
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-full bg-muted text-fg-secondary"
        style={{ width: size, height: size }}
        aria-hidden
      >
        <User size={Math.round(size * 0.5)} {...ICON} />
      </span>
    );
  }
  // sizes: 화면에 그려지는 크기만큼만 받도록 알려 줘요. (원본 사진은 640px 정도로 커요)
  return (
    <Image
      src={url}
      alt=""
      width={size}
      height={size}
      sizes={`${size}px`}
      className="shrink-0 rounded-full bg-muted object-cover"
      style={{ width: size, height: size }}
    />
  );
}
