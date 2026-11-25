// 이용약관 · 개인정보처리방침 공통 레이아웃 (Figma SCREEN 16)
// 서브 헤더 + 시행일 + 소제목(17 Bold) · 본문(15 회색, 줄 간격 24) · PC는 가운데 최대 720
import { SubHeader } from "@/components/site-header";
import { LEGAL } from "@/lib/legal";

export type LegalSection = { title: string; body: React.ReactNode };

export function LegalDoc({ title, intro, sections }: { title: string; intro: React.ReactNode; sections: LegalSection[] }) {
  return (
    <>
      <SubHeader title={title} narrow />
      <main className="mx-auto w-full max-w-[720px] flex-1 px-5 pt-2 pb-[calc(40px+env(safe-area-inset-bottom))] lg:pt-4">
        <p className="text-[13px] leading-5 text-fg-tertiary">시행일 {LEGAL.effectiveDate}</p>
        <div className="mt-5 text-[15px] leading-6 text-fg-secondary">{intro}</div>
        {sections.map((s) => (
          <section key={s.title} className="mt-8">
            <h2 className="text-[17px] leading-[26px] font-bold text-fg">{s.title}</h2>
            <div className="mt-2 space-y-2 text-[15px] leading-6 text-fg-secondary [&_li]:ml-5 [&_li]:list-disc">{s.body}</div>
          </section>
        ))}
      </main>
    </>
  );
}
