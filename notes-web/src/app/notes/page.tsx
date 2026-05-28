import { getPublishedNotes } from "@/lib/notes";
import { NoteCard } from "@/components/note-card";
import { LeftSidebar } from "@/components/left-sidebar";
import type { Note } from "@/lib/types";

function toNote(n: Awaited<ReturnType<typeof getPublishedNotes>>[number]): Note {
  return { ...n, blocks: n.blocks || [], status: "PUBLISHED" };
}

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; q?: string }>;
}) {
  const { cat, q } = await searchParams;
  const keyword = q?.trim() || "";
  const activeCategory = cat?.trim() || undefined;
  const categoriesBase = await getPublishedNotes({ q: keyword || undefined });
  const notes = await getPublishedNotes({
    q: keyword || undefined,
    category: activeCategory,
  });
  const categories = Array.from(new Set(categoriesBase.map((n) => n.category))).filter(Boolean);
  const targetCategory = activeCategory;

  return (
    <div className="grid gap-4 md:grid-cols-[220px_1fr]">
      <LeftSidebar activeCategory={activeCategory} categories={categories} q={keyword || undefined} />
      <div>
        <form action="/notes" method="get" className="mb-3 flex flex-wrap items-center gap-2">
          <input
            type="search"
            name="q"
            defaultValue={keyword}
            placeholder="搜索标题、简介、正文关键词..."
            className="w-full max-w-md rounded border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          />
          {activeCategory ? <input type="hidden" name="cat" value={activeCategory} /> : null}
          <button className="rounded bg-zinc-900 px-3 py-2 text-sm text-white hover:bg-black">搜索</button>
        </form>
        <h1 className="text-2xl font-bold">
          {targetCategory ? `${targetCategory} · 笔记` : "全部笔记"}
        </h1>
        {keyword ? (
          <p className="mt-1 text-sm text-zinc-500">
            关键词：<span className="font-medium text-zinc-700">{keyword}</span>
          </p>
        ) : null}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {notes.map((n)=> <NoteCard key={n.id} note={toNote(n)} highlight={keyword || undefined} />)}
        </div>
        {notes.length === 0 ? (
          <p className="mt-4 rounded border border-dashed border-zinc-300 bg-zinc-50 px-3 py-4 text-sm text-zinc-500">
            没有匹配结果，试试更短关键词或切换分类。
          </p>
        ) : null}
      </div>
    </div>
  );
}
