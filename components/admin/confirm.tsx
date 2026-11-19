"use client";
// 확인 팝업 (Figma A0 "확인 팝업" · ADMIN 05-2)
// 되돌리기 어려운 행동(등록 · 삭제 · 공개 전환) 전에만 써요. 너비 400 · 딤 40% · [취소] [확인 동작]
//
// 사용법 (어느 관리자 화면에서든):
//   const confirm = useConfirm();
//   const ok = await confirm({
//     title: "정말 삭제하시겠습니까?",
//     description: "되돌릴 수 없어요.",
//     confirmLabel: "삭제",
//     danger: true,
//     action: async () => { ...서버 요청... }, // 넣으면 버튼에 로딩 표시 후, 끝나면 닫혀요.
//   });
import { createContext, useCallback, useContext, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useModal } from "@/components/use-modal";
import { Button } from "./ui";

export type ConfirmOptions = {
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean; // 삭제처럼 위험한 동작이면 빨간 버튼
  action?: () => Promise<unknown>; // 확인을 누르면 실행할 일 (실행 중에는 버튼이 비활성)
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);

  // 팝업을 열고, 사용자가 고를 때까지 기다리는 Promise를 돌려줘요.
  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ ...options, resolve })),
    [],
  );

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && (
        <ConfirmDialog
          options={pending}
          onDone={(ok) => {
            pending.resolve(ok);
            setPending(null);
          }}
        />
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm은 ConfirmProvider 안에서만 쓸 수 있어요.");
  return confirm;
}

function ConfirmDialog({ options, onDone }: { options: ConfirmOptions; onDone: (ok: boolean) => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const titleId = useId();
  const descId = useId();

  const cancel = () => {
    if (!busy) onDone(false); // 저장 요청 중에는 닫지 않아요.
  };
  // ESC 닫기 · Tab이 팝업 안에서만 돌기 · 처음 포커스는 첫 버튼([취소])에 → 실수로 Enter를 눌러도 안전
  useModal(panelRef, cancel);

  async function handleConfirm() {
    if (!options.action) return onDone(true);
    setBusy(true);
    try {
      await options.action();
    } finally {
      setBusy(false);
      onDone(true);
    }
  }

  return createPortal(
    <div className="admin-light fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button type="button" aria-label="닫기" tabIndex={-1} onClick={cancel} className="absolute inset-0 animate-fade-in bg-a-dim" />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={options.description ? descId : undefined}
        className="relative w-full max-w-[420px] animate-pop-in rounded-2xl bg-a-base p-7 shadow-xl"
      >
        <h2 id={titleId} className="text-xl leading-7 font-bold">
          {options.title}
        </h2>
        {options.description && (
          <div id={descId} className="mt-2 text-[15px] leading-6 text-a-fg-secondary">
            {options.description}
          </div>
        )}
        <div className="mt-7 flex justify-end gap-2">
          <Button onClick={cancel} disabled={busy}>
            {options.cancelLabel ?? "취소"}
          </Button>
          <Button
            variant="primary"
            loading={busy}
            onClick={handleConfirm}
            className={options.danger ? "bg-a-danger! hover:bg-[#b91c1c]!" : ""}
          >
            {options.confirmLabel ?? "확인"}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
