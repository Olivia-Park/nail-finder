// 관리자 공통 UI 부품 (Figma "Admin Components" + 크기 조정)
// 버튼 · 상태 배지 · 카드 · 페이지 제목 · 입력창 · 셀렉트
//
// [크기 기준] 넓은 모니터에서 읽고 누르기 편하도록 카카오 비즈니스 파트너센터 수준으로 키웠어요.
//   페이지 제목 32 · 카드 제목 20 · 라벨 16 · 본문(표 · 입력) 16 · 보조 14 · 캡션 13
//   버튼 M 44 / S 36 · 입력창 · 셀렉트 44 · 배지 24 · 표 머리칸 48 / 줄 최소 64
// 화면마다 클래스를 길게 쓰지 않고 이 부품을 가져다 써요. 디자인을 바꾸면 여기만 고치면 돼요.
import Link from "next/link";
import { ChevronDown } from "./icons";

// ---------------------------------------------------------------------
// 버튼: M 44 / S 36 · 모서리 8
//   primary(검정): 한 화면에 1개만 · secondary(흰색+테두리) · danger(빨간 글씨) · ghost(글자만)
// ---------------------------------------------------------------------
export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "m" | "s";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-a-inverse text-a-fg-inverse hover:bg-[#2a2a2a] disabled:bg-a-muted disabled:text-a-fg-tertiary",
  secondary: "border border-a-line-strong bg-a-base text-a-fg hover:bg-a-subtle disabled:text-a-fg-tertiary",
  danger: "border border-a-danger-line bg-a-base text-a-danger hover:bg-a-danger-bg disabled:opacity-50",
  ghost: "text-a-fg-secondary hover:bg-a-muted hover:text-a-fg disabled:opacity-50",
};
const SIZE: Record<ButtonSize, string> = {
  m: "h-11 gap-1.5 px-5 text-[15px] font-bold",
  s: "h-9 gap-1 px-3.5 text-sm font-medium",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "m", extra = "") {
  return `inline-flex shrink-0 items-center justify-center rounded-lg leading-5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-a-inverse disabled:cursor-not-allowed ${VARIANT[variant]} ${SIZE[size]} ${extra}`;
}

type ButtonProps = React.ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize; loading?: boolean };

export function Button({ variant = "secondary", size = "m", loading = false, className = "", type = "button", disabled, children, ...rest }: ButtonProps) {
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass(variant, size, className)} {...rest}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}

// 링크인데 버튼처럼 보이게 (예: [+ 등록] → 다른 화면으로 이동)
export function ButtonLink({ href, variant = "secondary", size = "m", className = "", children }: { href: string; variant?: ButtonVariant; size?: ButtonSize; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)}>
      {children}
    </Link>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <span aria-hidden className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} />;
}

// ---------------------------------------------------------------------
// 상태 배지: 높이 24 · 모서리 6 · 13px 굵게
// ---------------------------------------------------------------------
export type BadgeTone = "success" | "warning" | "danger" | "neutral" | "info" | "inverse";

const TONE: Record<BadgeTone, string> = {
  success: "bg-a-success-bg text-a-success",
  warning: "bg-a-warning-bg text-a-warning",
  danger: "bg-a-danger-bg text-a-danger",
  neutral: "bg-a-muted text-a-fg-secondary",
  info: "bg-a-info-bg text-a-info",
  inverse: "bg-a-inverse text-a-fg-inverse",
};

export function Badge({ tone = "neutral", className = "", children }: { tone?: BadgeTone; className?: string; children: React.ReactNode }) {
  return <span className={`inline-flex h-6 shrink-0 items-center rounded-md px-2 text-[13px] leading-[18px] font-bold ${TONE[tone]} ${className}`}>{children}</span>;
}

// ---------------------------------------------------------------------
// 카드: 흰 배경 · 테두리 1 · 모서리 12 · 안쪽 여백 32
// ---------------------------------------------------------------------
export function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`rounded-xl border border-a-line bg-a-base p-5 md:p-8 ${className}`}>{children}</div>;
}

// 페이지 제목(32px Bold) + 오른쪽 버튼 자리
export function PageHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex min-h-11 items-center justify-between gap-4 md:mb-8">
      <h1 className="text-[26px] leading-[36px] font-bold tracking-[-0.01em] md:text-[32px] md:leading-[42px]">{title}</h1>
      {action}
    </div>
  );
}

// ---------------------------------------------------------------------
// 입력창 · 셀렉트: 높이 44 · 모서리 8 · 테두리 border/strong · 포커스 시 검정 테두리 · 글자 16
// ---------------------------------------------------------------------
export const inputClass =
  "h-11 w-full rounded-lg border border-a-line-strong bg-a-base px-3.5 text-base leading-6 text-a-fg outline-none placeholder:text-a-fg-tertiary focus:border-a-inverse disabled:bg-a-muted disabled:text-a-fg-tertiary aria-invalid:border-a-danger";

export const textareaClass = inputClass.replace("h-11 ", "min-h-28 py-2.5 ");

export function Select({ className = "", children, ...rest }: React.ComponentProps<"select">) {
  return (
    <span className={`relative inline-flex ${className}`}>
      <select className={`${inputClass} appearance-none pr-10`} {...rest}>
        {children}
      </select>
      <ChevronDown size={18} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-a-fg-secondary" />
    </span>
  );
}

// 라벨(16px 굵게) + 입력칸 + (오류 문구)
export function Field({ label, required, hint, error, children }: { label: string; required?: boolean; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div>
        <span className="text-base leading-6 font-bold">
          {label}
          {required && <span className="ml-0.5 text-a-danger">*</span>}
        </span>
        {hint && <p className="mt-0.5 text-[13px] leading-5 text-a-fg-tertiary">{hint}</p>}
      </div>
      {children}
      {error && <p className="text-[13px] leading-5 text-a-danger">{error}</p>}
    </div>
  );
}
