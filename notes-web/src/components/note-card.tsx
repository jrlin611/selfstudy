import Link from "next/link";
import type { Note } from "@/lib/types";
import type { ReactNode } from "react";

function renderHighlighted(text: string, keyword?: string): ReactNode {
  const q = (keyword || "").trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${escaped})`, "ig");
  const parts = text.split(re);
  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={idx} className="rounded bg-yellow-200/80 px-0.5 text-yellow-900">
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

export function NoteCard({ note, highlight }: { note: Note; highlight?: string }) {
  const preview = note.matchSnippet?.trim() || note.description;
  const detailHref = highlight?.trim()
    ? `/notes/${note.slug}?q=${encodeURIComponent(highlight.trim())}#search-match-target`
    : `/notes/${note.slug}`;
  return (
    <article className="rounded bg-white p-4 shadow-sm">
      <h3 className="text-lg font-semibold">
        <Link href={detailHref}>{renderHighlighted(note.title, highlight)}</Link>
      </h3>
      <p className="mt-2 text-sm text-zinc-600">{renderHighlighted(preview, highlight)}</p>
      <p className="mt-2 text-xs text-zinc-500">{note.category} · {note.publishedAt}</p>
    </article>
  );
}
