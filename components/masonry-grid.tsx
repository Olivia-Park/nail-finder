// 핀터레스트형 사진 그리드 (Figma: Masonry Grid · NailCard)
//
// 화면 폭에 따라 열 수와 간격이 바뀌어요. (Figma Foundation 브레이크포인트 표)
//   모바일 ~767px: 2열 · 간격 8 / 태블릿 768~: 3열 · 12 / PC 1024~: 4열 · 16 / 넓은 PC 1280~: 5열 · 20
//
// 카드는 "지금 가장 짧은 열"에 차례로 넣어요. 그래서 최신순이 왼쪽→오른쪽으로 자연스럽게 읽히고,
// 나중에 무한 스크롤로 카드가 추가돼도 기존 카드가 움직이지 않아요.
// 열 수마다 배치를 미리 계산해 두고, CSS로 화면에 맞는 것만 보여줘요.
// (화면에 숨겨진 배치의 사진은 브라우저가 내려받지 않아서 데이터 낭비가 없어요)
import Image from "next/image";
import Link from "next/link";
import { Layers } from "lucide-react";
import { DesignStats } from "@/components/design-stats";
import { SaveButton } from "@/components/save-button";
import type { DesignCard } from "@/lib/data/designs";

const LAYOUTS = [
  { columns: 2, className: "flex md:hidden gap-2", gap: "gap-2", sizes: "50vw" },
  { columns: 3, className: "hidden md:flex lg:hidden gap-3", gap: "gap-3", sizes: "31vw" },
  { columns: 4, className: "hidden lg:flex xl:hidden gap-4", gap: "gap-4", sizes: "23vw" },
  { columns: 5, className: "hidden xl:flex gap-5", gap: "gap-5", sizes: "224px" },
] as const;

// 너무 긴 사진은 2:3(가로:세로)으로 잘라서 보여줘요. (Figma: "비율이 2:3보다 긴 사진은 2:3으로")
const MAX_HEIGHT_RATIO = 3 / 2;

function displayRatio(design: DesignCard) {
  return Math.min(design.image.height / design.image.width, MAX_HEIGHT_RATIO);
}

// dimUnsaved: 찜한 디자인 화면(/saved)에서 하트를 끈 카드를 바로 빼지 않고 흐리게 남겨 둬요.
//             실수로 눌렀을 때 다시 켤 수 있게. (화면을 다시 열면 빠져요)
export function MasonryGrid({ designs, dimUnsaved = false }: { designs: DesignCard[]; dimUnsaved?: boolean }) {
  return (
    <>
      {LAYOUTS.map((layout) => (
        <div key={layout.columns} className={`items-start ${layout.className}`}>
          {toColumns(designs, layout.columns).map((column, c) => (
            <ul key={c} className={`flex min-w-0 flex-1 flex-col ${layout.gap}`}>
              {column.map((design) => (
                <li
                  key={design.id}
                  // 카드(링크)와 하트(버튼)는 겹쳐 놓기만 하고 서로 안에 넣지 않아요. (링크 안에 버튼을 넣으면 안 돼요)
                  className={`relative ${dimUnsaved ? "transition-opacity duration-200 has-data-[saved=false]:opacity-40" : ""}`}
                >
                  <NailCard design={design} sizes={layout.sizes} />
                  <SaveButton designId={design.id} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      ))}
    </>
  );
}

function NailCard({ design, sizes }: { design: DesignCard; sizes: string }) {
  return (
    <Link href={`/designs/${design.id}`} className="group block cursor-pointer overflow-hidden rounded-xl bg-surface">
      {/* 사진 비율만큼 자리를 미리 잡아 두면, 사진이 늦게 떠도 화면이 들썩이지 않아요. (로딩 중엔 bg-surface 회색) */}
      <div className="relative w-full" style={{ aspectRatio: `1 / ${displayRatio(design)}` }}>
        <Image
          src={design.image.url}
          alt={design.title}
          fill
          sizes={sizes}
          // 마우스를 올리면 살짝 어두워져요. Tailwind v4의 hover는 마우스가 있는 기기에서만 동작해서
          // 터치 기기에서 hover 상태가 남는 문제가 없어요.
          className="object-cover transition-[filter] duration-200 group-hover:brightness-[0.92]"
        />
        {/* 왼쪽 아래: 조회수 · 찜 수 (오른쪽 아래는 찜 버튼 자리) */}
        <DesignStats designId={design.id} viewCount={design.viewCount} saveCount={design.saveCount} variant="card" />
        {/* 사진이 2장 이상이면 오른쪽 위에 작게 표시 (상세 화면에서 넘겨 볼 수 있어요) */}
        {design.imageCount > 1 && (
          <span
            className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-black/45 py-0.5 pr-2 pl-1.5 text-[11px] leading-4 font-medium text-white tabular-nums backdrop-blur-[2px]"
            aria-label={`사진 ${design.imageCount}장`}
          >
            <Layers size={12} strokeWidth={2} aria-hidden />
            {design.imageCount}
          </span>
        )}
      </div>
    </Link>
  );
}

function toColumns(designs: DesignCard[], n: number) {
  const columns: DesignCard[][] = Array.from({ length: n }, () => []);
  const heights = new Array<number>(n).fill(0);
  for (const design of designs) {
    const shortest = heights.indexOf(Math.min(...heights));
    columns[shortest].push(design);
    heights[shortest] += displayRatio(design);
  }
  return columns;
}

// 불러오는 동안 보여줄 회색 카드
export function MasonrySkeleton() {
  const ratios = [1.33, 1, 1.25, 1.5, 1.25, 1.33];
  return (
    <div className="grid animate-pulse grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5 xl:gap-5">
      {ratios.map((r, i) => (
        <div key={i} className="rounded-xl bg-surface" style={{ aspectRatio: `1 / ${r}` }} />
      ))}
    </div>
  );
}
