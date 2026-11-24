"use client";
// 회원 검색 영역 (Figma ADMIN 09 ③) — 디자인 목록의 검색 영역과 같은 모양
// 1줄: [닉네임 ▾] 셀렉트(닉네임 · 이메일) + 검색어
// 2줄: 가입일 기간
// 2줄: [● 전체] 라디오 + 시작일 → 종료일 | [초기화] [검색]
// - 처음엔 "전체"가 선택돼 있고 날짜 칸은 비어 있어요.
// - 날짜를 하나라도 고르면 "전체"가 자동으로 꺼져서, 기간으로 검색 중인 게 눈에 보여요.
// - "전체"를 누르면 날짜 칸이 비워져요. 검색어 칸에서 Enter를 눌러도 검색돼요.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Button, Select, inputClass } from "@/components/admin/ui";
import { MEMBER_SEARCH_FIELDS, memberListHref, type MemberListQuery, type MemberSearchField } from "@/lib/admin-member-query";

export function MemberSearchPanel({ query }: { query: MemberListQuery }) {
  const router = useRouter();
  const [field, setField] = useState<MemberSearchField>(query.field);
  const [q, setQ] = useState(query.q);
  const [from, setFrom] = useState(query.from ?? "");
  const [to, setTo] = useState(query.to ?? "");

  const allPeriod = !from && !to; // 날짜가 비어 있으면 "전체"
  const invalidRange = Boolean(from && to && from > to); // 시작일이 종료일보다 늦으면 검색 불가

  function search(e?: React.FormEvent) {
    e?.preventDefault();
    if (invalidRange) return;
    // 구분 탭은 그대로 두고, 검색하면 1페이지부터 보여줘요.
    router.push(memberListHref({ tab: query.tab, field, q: q.trim(), from: from || null, to: to || null, page: 1 }));
  }

  function reset() {
    setField("nickname");
    setQ("");
    setFrom("");
    setTo("");
    router.push(memberListHref({ tab: query.tab }));
  }

  // 폰: 라벨이 위, 입력이 아래로 쌓여요 / PC(768~): 왼쪽 라벨 칸 120
  const labelCell = "flex shrink-0 items-center bg-a-subtle px-4 py-2 text-[15px] leading-[22px] font-bold md:w-[120px] md:px-5 md:py-0";

  return (
    <form role="search" onSubmit={search} className="overflow-hidden rounded-xl border border-a-line bg-a-base">
      {/* 1줄: 검색 */}
      <div className="flex flex-col border-b border-a-line md:flex-row">
        <div className={labelCell}>검색</div>
        <div className="flex flex-1 items-center gap-2 px-4 py-3 md:px-5">
          <Select value={field} onChange={(e) => setField(e.target.value as MemberSearchField)} aria-label="검색 대상" className="w-28 shrink-0 md:w-36">
            {Object.entries(MEMBER_SEARCH_FIELDS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={100}
            placeholder={field === "email" ? "이메일 일부를 입력해 주세요" : "닉네임을 입력해 주세요"}
            aria-label="검색어"
            className={`${inputClass} max-w-[480px]`}
          />
        </div>
      </div>

      {/* 2줄: 가입일 기간 + 버튼 */}
      <div className="flex flex-col md:flex-row">
        <div className={labelCell}>가입일</div>
        <div className="flex flex-1 flex-wrap items-center gap-3 px-4 py-3 md:px-5">
          <label className="flex h-11 cursor-pointer items-center gap-2 pr-2 text-base">
            <input
              type="radio"
              name="period"
              checked={allPeriod}
              onChange={() => {
                setFrom("");
                setTo("");
              }}
              className="size-[18px] accent-a-inverse"
            />
            전체
          </label>
          <span className="h-5 w-px bg-a-line" aria-hidden />
          {/* 브라우저 기본 날짜 선택기: 칸을 누르면 달력이 열려요. */}
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
            aria-label="시작일"
            aria-invalid={invalidRange || undefined}
            className={`${inputClass} min-w-0 flex-1 md:w-44! md:flex-none`}
          />
          <ArrowRight size={18} strokeWidth={1.75} className="text-a-fg-tertiary" aria-hidden />
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            aria-label="종료일"
            aria-invalid={invalidRange || undefined}
            className={`${inputClass} min-w-0 flex-1 md:w-44! md:flex-none`}
          />
          {invalidRange && <span className="text-sm text-a-danger">시작일이 종료일보다 늦어요.</span>}

          {/* 오른쪽 끝: 세로 구분선 + [초기화] [검색] — 검색어 · 기간 모두에 적용 */}
          <div className="flex w-full items-center justify-end gap-2 md:ml-auto md:w-auto md:border-l md:border-a-line md:pl-4">
            <Button onClick={reset}>초기화</Button>
            <Button type="submit" variant="primary" disabled={invalidRange}>
              <Search size={18} strokeWidth={2} aria-hidden />
              검색
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
