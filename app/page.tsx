// 홈 화면. 지금은 "Supabase 연결이 잘 되는지" 확인하는 용도로 태그 목록만 보여줘요.
// 이 파일은 Server Component예요. (맨 위에 'use client'가 없으면 기본이 서버)
// 서버에서 DB를 조회하고, 완성된 HTML을 브라우저로 보내요.
import { getTags, TAG_CATEGORY_LABELS, type Tag, type TagCategory } from "@/lib/data/tags";

export default async function Home() {
  const tags = await getTags();

  // [{category:'color', ...}, ...] 배열을 { color: [...], shape: [...] } 형태로 묶어요.
  const grouped = tags.reduce<Partial<Record<TagCategory, Tag[]>>>((acc, tag) => {
    (acc[tag.category] ??= []).push(tag);
    return acc;
  }, {});

  const categories = Object.keys(TAG_CATEGORY_LABELS) as TagCategory[];

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold">nail-finder</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Supabase 연결 확인: 태그 {tags.length}개를 불러왔어요.
      </p>

      <div className="mt-8 flex flex-col gap-6">
        {categories.map((category) => (
          <section key={category}>
            <h2 className="mb-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              {TAG_CATEGORY_LABELS[category]}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {(grouped[category] ?? []).map((tag) => (
                <li
                  key={tag.id}
                  className="rounded-full border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-700"
                >
                  {tag.name}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
