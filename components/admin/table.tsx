// 표 (디자인 · 공지 · 배너 목록 공통 · Figma A2/A4/A8)
// 흰 카드 안에 표: 머리칸은 연회색(bg/subtle) 높이 48 · 15px 회색 글씨 / 줄은 최소 64 · 16px, 줄 사이는 얇은 선.
//
// 사용법:
//   <Table>
//     <thead><tr><Th>제목</Th><Th className="w-28">등록일</Th></tr></thead>
//     <tbody><Tr><Td>…</Td><Td>…</Td></Tr></tbody>
//   </Table>
export function Table({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-x-auto rounded-xl border border-a-line bg-a-base ${className}`}>
      <table className="w-full border-collapse text-left text-base leading-6">{children}</table>
    </div>
  );
}

export function Th({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
  return (
    <th scope="col" className={`h-12 border-b border-a-line bg-a-subtle px-5 text-[15px] leading-[22px] font-medium whitespace-nowrap text-a-fg-secondary ${className}`}>
      {children}
    </th>
  );
}

export function Tr({ children, className = "", ...rest }: React.ComponentProps<"tr">) {
  return (
    <tr className={`border-b border-a-line last:border-b-0 ${className}`} {...rest}>
      {children}
    </tr>
  );
}

export function Td({ children, className = "", ...rest }: React.ComponentProps<"td">) {
  return (
    <td className={`h-16 px-5 py-3 align-middle ${className}`} {...rest}>
      {children}
    </td>
  );
}

// 데이터가 없을 때 표 대신 보여주는 칸
export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-a-line-strong bg-a-base px-4 py-20 text-center text-base text-a-fg-tertiary">{children}</div>;
}
