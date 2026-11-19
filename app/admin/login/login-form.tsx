"use client";
// 관리자 로그인 폼 (이메일 + 비밀번호)
// 실제 로그인은 서버 액션 signIn(app/login/actions.ts)이 해요.
import { useActionState } from "react";
import { signIn, type LoginState } from "@/app/login/actions";
import { Button, Field, inputClass } from "@/components/admin/ui";

const initialState: LoginState = { error: null };

export function AdminLoginForm({ next }: { next: string }) {
  // useActionState: 서버 액션의 결과(에러 메시지)와 진행 중 여부(pending)를 받아와요.
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label="이메일">
        <input name="email" type="email" autoComplete="email" required className={inputClass} aria-invalid={Boolean(state.error) || undefined} />
      </Field>
      <Field label="비밀번호">
        <input name="password" type="password" autoComplete="current-password" required className={inputClass} aria-invalid={Boolean(state.error) || undefined} />
      </Field>
      {state.error && (
        <p role="alert" className="text-sm leading-5 text-a-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" variant="primary" loading={pending} className="mt-2 w-full">
        {pending ? "로그인 중…" : "로그인"}
      </Button>
    </form>
  );
}
