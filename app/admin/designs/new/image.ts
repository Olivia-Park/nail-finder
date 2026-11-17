// 브라우저에서 이미지를 업로드 전에 정리하는 함수예요.
//
// 왜 변환하나요?
// 1) 용량: 휴대폰 사진은 장당 3~10MB예요. 긴 변을 1600px로 줄이고 WebP로 바꾸면 보통 200~400KB가 돼요.
//    Supabase 무료 플랜은 저장 공간과 전송량에 한도가 있어서 아끼는 게 중요해요.
// 2) 개인정보: 사진 파일에는 촬영 위치(GPS) 같은 EXIF 정보가 들어 있을 수 있어요.
//    캔버스에 다시 그려서 저장하면 이런 정보가 모두 빠져요.

const MAX_EDGE = 1600; // 긴 변 최대 픽셀
const QUALITY = 0.85; // 0~1, 높을수록 화질↑ 용량↑

export type ProcessedImage = {
  blob: Blob;
  width: number;
  height: number;
  extension: "webp" | "jpg";
};

// maxEdge: 긴 변 최대 픽셀. 배너처럼 큰 이미지가 필요할 때만 바꿔서 불러요. (예: PC 배너 2400)
export async function processImage(file: File, maxEdge = MAX_EDGE): Promise<ProcessedImage> {
  // imageOrientation: 휴대폰 사진이 옆으로 누워 보이는 문제를 막아요. (EXIF 회전 정보 반영)
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });

  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("이미지를 처리할 수 없는 브라우저예요.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  // 일부 브라우저(예전 Safari)는 WebP 저장을 못 해서 PNG로 돌려줘요. 그럴 땐 JPEG로 저장해요.
  const webp = await toBlob(canvas, "image/webp");
  if (webp.type === "image/webp") return { blob: webp, width, height, extension: "webp" };

  const jpeg = await toBlob(canvas, "image/jpeg");
  return { blob: jpeg, width, height, extension: "jpg" };
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("이미지 변환에 실패했어요."))),
      type,
      QUALITY,
    );
  });
}

// Storage 안 저장 경로: designs/2026/10/랜덤ID.webp (공지 이미지는 notices/…, 배너는 banners/…)
// 날짜 폴더로 나누면 나중에 대시보드에서 찾기 쉬워요. 이름은 겹치지 않게 랜덤으로 만들어요.
export type StorageFolder = "designs" | "notices" | "banners";

export function makeStoragePath(extension: string, folder: StorageFolder = "designs"): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  return `${folder}/${yyyy}/${mm}/${crypto.randomUUID()}.${extension}`;
}
