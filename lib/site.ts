// 사이트 전체에서 쓰는 기본 정보. 이름이나 링크가 바뀌면 여기만 고치면 돼요.
export const SITE = {
  // 대표 주소 (사이트맵 · robots.txt에 쓰여요)
  url: "https://naily.kr",
  name: "Naily",
  nameKo: "네일리",
  tagline: "네일샵에서 보여줄 디자인을 찾아보세요",
  // 카카오톡 채널 1:1 채팅 (제휴·문의하기)
  kakaoChatUrl: "https://pf.kakao.com/_xmbQWX/chat",
  kakaoChannelUrl: "https://pf.kakao.com/_xmbQWX",
  // 인스타그램
  instagramHandle: "naily_korea",
  instagramUrl: "https://www.instagram.com/naily_korea",
  // 카카오페이 송금 링크 (후원하기). 카카오페이 앱 > 송금코드 > 링크 복사로 받은 주소예요.
  // 개인 계정과 연결된 값이라 저장소를 공개(public)로 바꿀 때는 주의하세요.
  kakaoPayUrl: "https://qr.kakaopay.com/FGYdTu7TZ",
};

// 검색엔진 "사이트 주인 확인" 코드 (공개돼도 괜찮은 값이에요)
// 구글 Search Console · 네이버 서치어드바이저에서 "HTML 태그" 방식으로 받은 content="..." 안의 값만 넣어요.
// 비워 두면 태그를 넣지 않아요.
export const SITE_VERIFICATION = {
  google: "9P0D6jOEzFd1XoduTloSir4veJw4MUOWWVVdJtVcm-I",
  naver: "c2e60d1b4f7b54441e04e9ebe6a713bdeeefc675",
};

// 화면 공통 여백: 모바일 16 / 태블릿 24 / PC 32 / 넓은 PC는 1200px 가운데 정렬 (Figma Foundation)
export const CONTAINER = "mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 xl:px-0";
