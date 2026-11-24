// 이메일 가운데 가리기: "jiwonkim@kakao.com" → "jiw***@kakao.com"
// 화면을 누가 옆에서 보거나 캡처해도 전체 주소가 드러나지 않게 해요.
export function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at <= 0) return email;
  const id = email.slice(0, at);
  return `${id.slice(0, Math.min(3, Math.max(1, id.length - 1)))}***${email.slice(at)}`;
}
