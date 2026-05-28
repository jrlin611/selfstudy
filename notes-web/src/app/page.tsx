import { groupNotesByCategory } from "@/lib/notes";
import { CategorySection } from "@/components/category-section";
import { LeftSidebar } from "@/components/left-sidebar";
import type { Note } from "@/lib/types";

function toNote(n: Awaited<ReturnType<typeof groupNotesByCategory>>[number]["notes"][number]): Note {
  return { ...n, blocks: n.blocks || [], status: "PUBLISHED", publishedAt: n.publishedAt, description: n.description, category: n.category, id: n.id, slug: n.slug, title: n.title };
}

export default async function HomePage() {
  const sections = await groupNotesByCategory();
  const categories = sections.map((s) => s.category).filter(Boolean);
  return (
    <div className="grid gap-4 md:grid-cols-[220px_1fr]">
      <LeftSidebar categories={categories} />
      <div>
        <h1 className="text-3xl font-bold">自学笔记</h1>
        <p className="mt-2 text-zinc-600">学的不仅是技术，更是梦想。</p>
        {sections.map((s) => <CategorySection key={s.category} category={s.category} notes={s.notes.map(toNote)} />)}
      </div>
    </div>
  );
}
