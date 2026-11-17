"use client";
// 카카오페이 후원 버튼 + QR 팝업 (Figma SCREEN 08 ③ · 09)
// - 버튼: 카카오페이 공식 결제수단 로고 + "카카오페이로 후원하기" (카카오페이 파트너센터 > 운영 가이드 > 결제수단)
//   · 로고는 원본 그대로 사용 (비율·색·투명도·효과 변경 금지) → 파일을 수정하지 않고 높이만 정해서 보여줘요.
//   · 로고 주변 배경은 카카오페이 컬러 #FFEB00만 가능 → 버튼 배경을 #FFEB00(bg-kakaopay)으로 맞췄어요.
//   · '카카오페이'는 띄어 쓰지 않아요.
// - 팝업: 카카오페이 송금 QR 이미지 한 장 (pay 로고 · QR · 이름이 이미지에 다 들어 있어요)
// - 휴대폰으로 보는 사람은 자기 화면의 QR을 찍을 수 없으니, 휴대폰에서만 "앱에서 바로 열기" 링크를 보여줘요.
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, ICON, X } from "@/components/icons";
import { useModal } from "@/components/use-modal";
import { SITE } from "@/lib/site";

export function KakaoPaySupport() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-kakaopay text-kakao-label lg:w-[360px]"
      >
        {/* 공식 로고(payment_icon_yellow_large.png, 241×100)를 높이 24px로 표시. 레티나 화면에서도 선명하도록 큰 파일을 써요. */}
        <Image src="/images/kakaopay/payment_icon_yellow_large.png" alt="" width={241} height={100} className="h-6 w-auto" />
        <span className="text-base leading-6 font-bold">카카오페이로 후원하기</span>
      </button>
      {open && <QrModal onClose={() => setOpen(false)} />}
    </>
  );
}

function QrModal({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, onClose);
  const isTouchDevice = useIsTouchDevice();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true" aria-label="카카오페이 후원 QR">
      <button type="button" aria-label="닫기" tabIndex={-1} onClick={onClose} className="absolute inset-0 animate-fade-in bg-dim" />
      <div ref={ref} className="relative flex w-[min(300px,calc(100vw-48px))] animate-pop-in flex-col items-end gap-2 lg:w-[360px]">
        <button type="button" aria-label="닫기" onClick={onClose} className="flex size-11 items-center justify-center rounded-full text-fg hover:bg-white/10">
          <X size={24} {...ICON} />
        </button>
        {/* QR이 흐려지지 않도록 원본 해상도 그대로 보여줘요 (unoptimized: 자동 압축 안 함) */}
        <Image
          src="/images/kakaopay-qr.png"
          alt="카카오페이 후원 QR 코드"
          width={1080}
          height={1213}
          unoptimized
          preload
          className="h-auto w-full rounded-2xl"
        />
        {isTouchDevice && (
          <a
            href={SITE.kakaoPayUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-1 pt-4 text-sm leading-5 font-medium text-fg-secondary hover:text-fg"
          >
            카카오페이 앱에서 바로 열기
            <ChevronRight size={16} {...ICON} />
          </a>
        )}
      </div>
    </div>
  );
}

// 손가락으로 쓰는 기기(휴대폰·태블릿)인지 확인해요. 마우스가 없고(hover: none) 터치 입력(pointer: coarse)이면 true.
function useIsTouchDevice() {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    // 기기 종류는 화면이 열린 뒤에야 알 수 있어서 여기서 한 번 확인해요.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTouch(window.matchMedia("(hover: none) and (pointer: coarse)").matches);
  }, []);
  return touch;
}
