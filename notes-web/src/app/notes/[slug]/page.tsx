import { notFound } from "next/navigation";
import Link from "next/link";
import { getNoteBySlug, extractToc } from "@/lib/notes";
import { NoteContent } from "@/components/note-content";
import { DocSidebar } from "@/components/doc-sidebar";
import { Paywall } from "@/components/paywall";
import { fetchComments } from "@/lib/api-server";
import { CommentSection } from "@/components/comment-section";

export default async function NoteDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { slug } = await params;
  const { q: query } = await searchParams;
  const q = (query || "").trim();
  const note = await getNoteBySlug(slug);
  if (!note) notFound();
  const toc = extractToc(note.blocks);
  const comments = await fetchComments(note.id);

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_220px]">
      <article>
        <p className="mb-3 text-sm"><Link href={q ? `/notes?q=${encodeURIComponent(q)}` : "/notes"}>← 返回全部笔记</Link></p>
        <h1 className="text-3xl font-bold">{note.title}</h1>
        <p className="mt-2 text-sm text-zinc-500">{note.category} · {note.publishedAt}</p>
        {note.hasAccess ? <NoteContent blocks={note.blocks} highlight={q || undefined} /> : <><p className="mt-4">{note.description}</p><Paywall /></>}
        <CommentSection noteId={note.id} initialComments={comments} />
      </article>
      <DocSidebar items={toc} />
    </div>
  );
}
