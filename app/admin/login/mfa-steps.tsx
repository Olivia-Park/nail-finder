"use client";
// 관리자 로그인 2단계 화면 (/admin/login 안에서 바뀌어 보여요)
//   MfaVerify: 평소 로그인 — 인증 앱의 6자리 숫자 입력
//   MfaSetup : 처음 한 번 — 인증 앱에 QR 코드로 등록 → 6자리 숫자로 확인
import { useActionState, useState, useTransition } from "react";
import { signOut } from "@/app/login/actions";
import { Button, Field, inputClass } from "@/components/admin/ui";
import { startTotpSetup, verifyTotp, type MfaState } from "./mfa-actions";

const initialState: MfaState = { error: null };

// 6자리 숫자 입력칸 + 확인 버튼 (두 화면이 같이 써요)
function CodeForm({ next, factorId, submitLabel }: { next: string; factorId?: string; submitLabel: string }) {
  const [state, formAction, pending] = useActionState(verifyTotp, initialState);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      {factorId && <input type="hidden" name="factorId" value={factorId} />}
      <Field label="인증 번호 6자리">
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
          placeholder="000000"
          className={`${inputClass} tracking-[0.3em]`}
          aria-invalid={Boolean(state.error) || undefined}
        />
      </Field>
      {state.error && (
        <p role="alert" className="text-sm leading-5 text-a-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" variant="primary" loading={pending} className="mt-2 w-full">
        {pending ? "확인 중…" : submitLabel}
      </Button>
    </form>
  );
}

// 다른 계정으로 로그인 (로그아웃 후 처음 화면)
function SwitchAccount() {
  return (
    <form action={signOut} className="mt-4 text-center">
      <button type="submit" className="text-sm leading-5 text-a-fg-tertiary underline underline-offset-2 hover:text-a-fg">
        다른 계정으로 로그인
      </button>
    </form>
  );
}

export function MfaVerify({ next }: { next: string }) {
  return (
    <>
      <h1 className="text-2xl leading-8 font-bold">2단계 인증</h1>
      <p className="mt-1 mb-7 text-sm leading-5 text-a-fg-tertiary">휴대폰 인증 앱에 보이는 Naily의 6자리 숫자를 입력해 주세요.</p>
      <CodeForm next={next} submitLabel="확인" />
      <SwitchAccount />
    </>
  );
}

export function MfaSetup({ next }: { next: string }) {
  const [setup, setSetup] = useState<{ factorId: string; qrCode: string; secret: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function start() {
    setError(null);
    startTransition(async () => {
      const result = await startTotpSetup();
      if (result.ok) setSetup(result);
      else setError(result.error);
    });
  }

  return (
    <>
      <h1 className="text-2xl leading-8 font-bold">2단계 인증 등록</h1>
      <p className="mt-1 mb-7 text-sm leading-5 text-a-fg-tertiary">
        관리자 계정을 지키기 위해 처음 한 번 휴대폰 인증 앱을 등록해요. 다음부터는 비밀번호 다음에 6자리 숫자만 입력하면 돼요.
      </p>

      <ol className="flex flex-col gap-5 text-[15px] leading-[22px]">
        <li>
          <p className="font-bold">1. 인증 앱 설치</p>
          <p className="mt-1 text-sm leading-5 text-a-fg-secondary">Google Authenticator, Microsoft Authenticator 같은 무료 앱을 휴대폰에 설치해요.</p>
        </li>
        <li>
          <p className="font-bold">2. QR 코드 찍기</p>
          {!setup ? (
            <>
              <p className="mt-1 mb-3 text-sm leading-5 text-a-fg-secondary">아래 버튼을 누르면 QR 코드가 나와요. 인증 앱에서 [+] → QR 코드 스캔으로 찍어 주세요.</p>
              <Button onClick={start} loading={pending} className="w-full">
                QR 코드 만들기
              </Button>
              {error && (
                <p role="alert" className="mt-2 text-sm leading-5 text-a-danger">
                  {error}
                </p>
              )}
            </>
          ) : (
            <div className="mt-3 flex flex-col items-center gap-3">
              {/* Supabase가 만들어 준 QR 그림(SVG 데이터)이라 next/image 최적화 대상이 아니에요. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={setup.qrCode} alt="인증 앱 등록용 QR 코드" width={180} height={180} className="rounded-lg border border-a-line bg-white p-2" />
              <div className="w-full rounded-lg bg-a-subtle px-3.5 py-2.5 text-sm leading-5">
                <p className="text-a-fg-tertiary">QR을 못 찍으면 앱에서 &lsquo;키 입력&rsquo;을 고르고 아래 값을 입력해요.</p>
                <p className="mt-1 font-mono break-all select-all">{setup.secret}</p>
              </div>
              <p className="text-[13px] leading-[18px] text-a-fg-tertiary">
                휴대폰을 잃어버릴 때를 대비해, 다른 기기의 인증 앱에도 같은 QR을 함께 찍어 두면 좋아요. 이 QR은 남에게 보여 주지 마세요.
              </p>
            </div>
          )}
        </li>
        {setup && (
          <li>
            <p className="mb-3 font-bold">3. 6자리 숫자로 확인</p>
            <CodeForm next={next} factorId={setup.factorId} submitLabel="등록 완료" />
          </li>
        )}
      </ol>
      <SwitchAccount />
    </>
  );
}
