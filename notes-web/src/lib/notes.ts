import type { NoteBlock } from "@/lib/types";
import { fetchNoteBySlug, fetchPublishedNotesByQuery, getServerToken } from "@/lib/api-server";
import type { NoteListItem } from "@/lib/api-client";

export type NoteDTO = NoteListItem & { status: "PUBLISHED"; blocks: NoteBlock[]; courseLink?: string | null; hasAccess?: boolean };

export async function getPublishedNotes(filters?: {
  q?: string;
  category?: string;
}): Promise<NoteDTO[]> {
  const list = await fetchPublishedNotesByQuery(filters);
  return list.map((n) => ({ ...n, status: "PUBLISHED", blocks: [] }));
}

export async function getNoteBySlug(slug: string): Promise<NoteDTO | null> {
  const token = await getServerToken();
  const n = await fetchNoteBySlug(slug, token);
  if (!n) return null;
  return { ...n, status: "PUBLISHED", hasAccess: n.hasAccess };
}

export async function groupNotesByCategory() {
  const notes = await getPublishedNotes();
  const map = new Map<string, NoteDTO[]>();
  for (const note of notes) {
    const list = map.get(note.category) ?? [];
    list.push(note);
    map.set(note.category, list);
  }
  return Array.from(map.entries()).map(([category, items]) => ({ category, notes: items }));
}

export function extractToc(blocks: NoteBlock[]) {
  const items: { id: string; text: string; level: number }[] = [];
  for (const block of blocks) {
    if (block.type === "heading") {
      items.push({ id: block.id ?? block.text.toLowerCase().replace(/\s+/g, "-"), text: block.text, level: block.level });
    }
  }
  return items;
}
