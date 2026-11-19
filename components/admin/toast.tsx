"use client";
// 토스트 알림 (Figma Admin/Toast · A0 "시스템 알림 규칙")
// 성공=초록 · 실패=빨강 · 경고=노랑 · 안내=파랑 / 화면 위쪽 가운데(헤더 아래 16px) / 2초 후 사라짐(실패는 4초)
// 라이브러리 sonner를 쓰고, 모양만 Figma에 맞게 바꿨어요.
//
// 사용법: import { notify } from "@/components/admin/toast";
//         notify.success("디자인이 저장되었어요");
import { Toaster, toast } from "sonner";
import { AICON, CircleCheck, CircleX, Info, TriangleAlert } from "./icons";

export function AdminToaster() {
  return (
    <Toaster
      position="top-center"
      offset={80} // 헤더 64 + 16
      duration={2000}
      gap={8}
      expand // 여러 개가 뜨면 겹치지 않고 아래로 쌓여요.
      icons={{
        success: <CircleCheck {...AICON} className="text-a-success" />,
        error: <CircleX {...AICON} className="text-a-danger" />,
        warning: <TriangleAlert {...AICON} className="text-a-warning" />,
        info: <Info {...AICON} className="text-a-info" />,
      }}
      toastOptions={{
        unstyled: true, // sonner 기본 모양을 끄고 아래 클래스로 그려요.
        classNames: {
          toast:
            "flex w-[380px] items-center gap-2.5 rounded-xl border px-4 py-3.5 text-[15px] leading-[22px] font-medium text-a-fg shadow-[0_4px_16px_rgba(0,0,0,0.08)]",
          success: "border-a-success-line bg-a-success-bg",
          error: "border-a-danger-line bg-a-danger-bg",
          warning: "border-a-warning-line bg-a-warning-bg",
          info: "border-a-info-line bg-a-info-bg",
          icon: "flex size-5 shrink-0 items-center justify-center",
        },
      }}
    />
  );
}

export const notify = {
  success: (message: string) => toast.success(message),
  error: (message: string) => toast.error(message, { duration: 4000 }), // 실패는 읽을 시간을 더 줘요.
  warning: (message: string) => toast.warning(message),
  info: (message: string) => toast.info(message),
};
