"use server";
// 관리자 2단계 인증(OTP) 서버 동작
//
// 흐름: 이메일 · 비밀번호 로그인(1단계) → 휴대폰 인증 앱의 6자리 숫자 입력(2단계) → 관리자 화면
//   - 처음 한 번은 인증 앱에 Naily를 등록해야 해요. (QR 코드 찍기)
//   - 2단계까지 통과하면 로그인 토큰이 "aal2"로 바뀌고, 관리자 화면 · DB 관리자 규칙이 이 값을 확인해요.
//
// 안전 장치: 모든 동작이 "로그인한 관리자 본인"인지 서버에서 다시 확인해요.
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

export type MfaState = { error: string | null };
export type SetupResult = { ok: true; factorId: string; qrCode: string; secret: string } | { ok: false; error: string };

const CODE_PATTERN = /^\d{6}$/;

// 1단계(비밀번호)를 통과한 관리자만 여기 동작을 쓸 수 있어요.
async function requirePasswordStepAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/admin/login");
  return user;
}

// 인증 앱 등록 시작: QR 코드와 직접 입력용 키를 만들어요.
export async function startTotpSetup(): Promise<SetupResult> {
  await requirePasswordStepAdmin();
  const supabase = await createClient();

  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return { ok: false, error: "등록 상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요." };

  // 이미 등록을 마쳤다면 새로 만들지 않아요. (등록된 기기를 바꾸려면 Supabase에서 기존 등록을 지운 뒤 다시)
  if (factors.totp.length > 0) return { ok: false, error: "이미 인증 앱이 등록되어 있어요. 화면을 새로고침해 주세요." };

  // 이전에 QR만 만들고 끝내지 않은 등록이 남아 있으면 지워요. (새로고침할 때마다 쌓이지 않게)
  for (const factor of factors.all) {
    if (factor.factor_type === "totp" && factor.status !== "verified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Naily 관리자 ${Date.now()}`,
    issuer: "Naily",
  });
  if (error || !data) return { ok: false, error: "QR 코드를 만들지 못했어요. 잠시 후 다시 시도해 주세요." };

  return { ok: true, factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

// 6자리 숫자 확인 (첫 등록 · 평소 로그인 모두 이 함수)
export async function verifyTotp(_prev: MfaState, formData: FormData): Promise<MfaState> {
  await requirePasswordStepAdmin();
  const code = String(formData.get("code") ?? "").replace(/\s/g, "");
  const next = safeNext(formData.get("next"), "/admin");
  if (!CODE_PATTERN.test(code)) return { error: "인증 앱에 보이는 6자리 숫자를 입력해 주세요." };

  const supabase = await createClient();
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return { error: "확인하지 못했어요. 잠시 후 다시 시도해 주세요." };

  // 확인할 등록 정보: 이미 등록된 것이 있으면 그것, 없으면(첫 등록 중) 방금 만든 것
  // 브라우저가 보낸 번호를 그대로 믿지 않고, 내 계정에 있는 등록인지 확인해요.
  const requestedId = String(formData.get("factorId") ?? "");
  const factor =
    factors.totp[0] ?? factors.all.find((f) => f.factor_type === "totp" && f.id === requestedId && f.status !== "verified");
  if (!factor) return { error: "등록 정보를 찾지 못했어요. 화면을 새로고침해 주세요." };

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) return { error: "숫자가 맞지 않아요. 인증 앱의 새 숫자로 다시 입력해 주세요." };

  // 성공하면 2단계까지 통과한 로그인 쿠키가 저장되고, 원래 가려던 화면으로 이동해요.
  redirect(next);
}
