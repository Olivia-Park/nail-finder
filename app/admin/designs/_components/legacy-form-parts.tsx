"use client";
// 예전 관리자 폼 부품 (공지 · 배너 화면이 3 · 4단계에서 새 디자인으로 바뀔 때까지만 써요)
// 새 화면은 components/admin/ui.tsx의 부품을 써 주세요.
export const inputClass = "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm";

export function Section({ title, hint, action, children }: { title: string; hint?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {hint && <p className="text-xs text-zinc-500">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-zinc-600">{label}</span>
      {children}
    </label>
  );
}

export function Choice({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-pressed={checked}
      className={`rounded-full border px-4 py-1.5 text-sm ${checked ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300"}`}
    >
      {label}
    </button>
  );
}
