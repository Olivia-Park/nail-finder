// 회원 목록 (/admin/members · Figma ADMIN 09)
// 구분 탭(전체 · 회원 · 관리자) → 검색(닉네임/이메일 · 가입일) → 표(사진 · 닉네임 · 이메일 · 가입일 · 마지막 로그인 · 찜 · 관리) → 페이지 번호
// 회원은 조회만 해요. 가입은 카카오 로그인, 탈퇴는 본인이 /me에서 해요.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pagination } from "@/components/admin/pagination";
import { EmptyState, Table, Td, Th, Tr } from "@/components/admin/table";
import { buttonClass, PageHeader } from "@/components/admin/ui";
import {
  MEMBER_PAGE_SIZE,
  MEMBER_TABS,
  memberListHref,
  parseMemberListQuery,
  type MemberListQuery,
  type MemberTab,
} from "@/lib/admin-member-query";
import { getAdminMemberList, type AdminMemberList } from "@/lib/data/admin-members";
import { formatRecent, formatYmd } from "@/lib/format-date";
import { maskEmail } from "@/lib/mask";
import { MemberAvatar, MemberName } from "./member-parts";
import { MemberSearchPanel } from "./search-panel";

export const metadata: Metadata = { title: "회원" };

export default function AdminMembersPage({ searchParams }: PageProps<"/admin/members">) {
  return (
    <>
      <PageHeader title="회원" />
      <Suspense fallback={<ListSkeleton />}>
        <MemberList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function MemberList({ searchParams }: { searchParams: PageProps<"/admin/members">["searchParams"] }) {
  const query = parseMemberListQuery(await searchParams);
  const { rows, total, counts } = await getAdminMemberList(query);
  const totalPages = Math.max(1, Math.ceil(total / MEMBER_PAGE_SIZE));
  const filtered = Boolean(query.q || query.from || query.to);
  const now = new Date();

  return (
    <>
      <Tabs query={query} counts={counts} />
      <MemberSearchPanel key={memberListHref({ ...query, tab: null, page: 1 })} query={query} />
      <p className="mt-8 mb-3 text-[15px] leading-[22px] text-a-fg-secondary">
        총 <strong className="font-bold text-a-fg">{total.toLocaleString("ko-KR")}</strong>명
      </p>

      {rows.length === 0 ? (
        <EmptyState>{filtered ? "조건에 맞는 회원이 없어요." : "아직 가입한 회원이 없어요."}</EmptyState>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th className="w-[88px]">회원</Th>
              <Th>닉네임</Th>
              <Th>이메일</Th>
              <Th className="w-36">가입일</Th>
              <Th className="w-40">마지막 로그인</Th>
              <Th className="w-20 text-right">찜</Th>
              <Th className="w-28">관리</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <Tr key={m.id}>
                <Td>
                  <MemberAvatar url={m.avatarUrl} size={40} />
                </Td>
                <Td className="max-w-0">
                  <MemberName nickname={m.nickname} role={m.role} />
                </Td>
                {/* 목록에서는 가운데를 가려요. 전체 이메일은 상세 화면에서만 */}
                <Td className={`max-w-0 truncate ${m.email ? "" : "text-a-fg-tertiary"}`}>{m.email ? maskEmail(m.email) : "동의 안 함"}</Td>
                <Td className="whitespace-nowrap tabular-nums">{formatYmd(m.createdAt)}</Td>
                <Td className="whitespace-nowrap tabular-nums">{m.lastSignInAt ? formatRecent(m.lastSignInAt, now) : "–"}</Td>
                <Td className="text-right tabular-nums">{m.saves.toLocaleString("ko-KR")}</Td>
                <Td>
                  <Link href={`/admin/members/${m.id}`} className={buttonClass("secondary", "s")}>
                    상세
                  </Link>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}

      <Pagination page={Math.min(query.page, totalPages)} totalPages={totalPages} hrefFor={(page) => memberListHref({ ...query, page })} />
    </>
  );
}

// 구분 탭: 전체 · 회원 · 관리자 + 인원 수 (디자인 목록 상태 탭과 같은 모양)
function Tabs({ query, counts }: { query: MemberListQuery; counts: AdminMemberList["counts"] }) {
  const tabs: { tab: MemberTab | null; label: string; count: number }[] = [
    { tab: null, label: "전체", count: counts.all },
    { tab: "user", label: MEMBER_TABS.user, count: counts.user },
    { tab: "admin", label: MEMBER_TABS.admin, count: counts.admin },
  ];
  return (
    <nav aria-label="구분" className="mb-6 flex gap-5 overflow-x-auto border-b border-a-line whitespace-nowrap md:gap-7">
      {tabs.map((t) => {
        const active = query.tab === t.tab;
        return (
          <Link
            key={t.label}
            href={memberListHref({ ...query, tab: t.tab, page: 1 })}
            aria-current={active ? "page" : undefined}
            className={`-mb-px flex h-12 items-center gap-1.5 border-b-2 text-base leading-6 ${
              active ? "border-a-inverse font-bold text-a-fg" : "border-transparent text-a-fg-secondary hover:text-a-fg"
            }`}
          >
            {t.label}
            <span className={`tabular-nums ${active ? "text-a-fg" : "text-a-fg-tertiary"}`}>{t.count.toLocaleString("ko-KR")}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="h-12 animate-pulse rounded bg-a-muted" />
      <div className="h-36 animate-pulse rounded-xl bg-a-muted" />
      <div className="h-80 animate-pulse rounded-xl bg-a-muted" />
    </div>
  );
}
