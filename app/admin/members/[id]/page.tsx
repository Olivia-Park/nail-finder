// 회원 상세 (/admin/members/회원ID · Figma ADMIN 09 [상세])
// 프로필 · 가입일 · 마지막 로그인 · 로그인 방식 · 이메일 전체 + 찜한 디자인 목록(누르면 디자인 수정 화면)
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { getAdminMember } from "@/lib/data/admin-members";
import { STATUS_LABELS, STATUS_TONE, isDesignStatus } from "@/lib/design-status";
import { formatYmd, formatYmdHm } from "@/lib/format-date";
import { MemberAvatar, MemberName } from "../member-parts";

export const metadata: Metadata = { title: "회원 상세" };

const PROVIDERS: Record<string, string> = { kakao: "카카오", email: "이메일(관리자)" };

export default async function AdminMemberPage({ params }: PageProps<"/admin/members/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const member = await getAdminMember(id);
  if (!member) notFound();

  const info: [string, React.ReactNode][] = [
    ["로그인 방식", PROVIDERS[member.provider] ?? member.provider],
    ["이메일", member.email ?? <span className="text-a-fg-tertiary">동의 안 함</span>],
    ["가입일", formatYmdHm(member.createdAt)],
    ["마지막 로그인", member.lastSignInAt ? formatYmdHm(member.lastSignInAt) : "–"],
  ];

  return (
    <>
      <Link href="/admin/members" className="mb-4 inline-flex items-center gap-1 text-[15px] leading-[22px] text-a-fg-secondary hover:text-a-fg">
        <ChevronLeft size={18} strokeWidth={1.75} aria-hidden />
        회원 목록
      </Link>
      <PageHeader title="회원 상세" />

      <Card className="flex flex-col gap-8 md:flex-row md:items-start">
        <div className="flex items-center gap-4 md:w-72 md:shrink-0">
          <MemberAvatar url={member.avatarUrl} size={72} />
          <MemberName nickname={member.nickname} role={member.role} className="text-xl leading-7" />
        </div>
        <dl className="grid flex-1 grid-cols-[120px_1fr] gap-x-6 gap-y-3 text-base leading-6">
          {info.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="font-bold text-a-fg-secondary">{label}</dt>
              <dd className="min-w-0 break-all">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <h2 className="mt-12 mb-4 text-xl leading-7 font-bold">
        찜한 디자인 <span className="text-a-fg-tertiary tabular-nums">{member.saved.length}</span>
      </h2>
      {member.saved.length === 0 ? (
        <p className="rounded-xl border border-dashed border-a-line-strong bg-a-base px-4 py-16 text-center text-base text-a-fg-tertiary">
          아직 찜한 디자인이 없어요.
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4">
          {member.saved.map((s) => (
            <li key={s.designId}>
              <Link href={`/admin/designs/${s.designId}`} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-a-muted">
                  {s.thumbnailUrl && (
                    <Image src={s.thumbnailUrl} alt="" fill sizes="200px" className="object-cover transition-transform group-hover:scale-[1.03]" />
                  )}
                  {s.status && isDesignStatus(s.status) && s.status !== "approved" && (
                    <Badge tone={STATUS_TONE[s.status]} className="absolute top-2 left-2">
                      {STATUS_LABELS[s.status]}
                    </Badge>
                  )}
                </div>
                <p className="mt-2 truncate text-[15px] leading-[22px] font-medium group-hover:underline">{s.title ?? "삭제된 디자인"}</p>
                <p className="text-[13px] leading-5 text-a-fg-tertiary tabular-nums">{formatYmd(s.savedAt)} 찜</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
