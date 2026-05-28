import { cookies } from "next/headers";
import { API_BASE, TOKEN_COOKIE, type NoteDetail, type NoteListItem } from "@/lib/api-client";
import type { Comment } from "@/lib/types";

export async function getServerToken(): Promise<string | undefined> {
  const c = await cookies();
  return c.get(TOKEN_COOKIE)?.value;
}

async function apiFetch<T>(path: string, token?: string): Promise<T | null> {
  const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
  try {
    const res = await fetch(`${API_BASE}${path}`, { headers, cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (e) {
    console.error(`[api-server] request failed: ${path}`, e);
    return null;
  }
}

export async function fetchPublishedNotes(): Promise<NoteListItem[]> {
  return (await apiFetch<NoteListItem[]>("/api/notes")) ?? [];
}

export async function fetchPublishedNotesByQuery(filters?: {
  q?: string;
  category?: string;
}): Promise<NoteListItem[]> {
  const params = new URLSearchParams();
  if (filters?.q?.trim()) params.set("q", filters.q.trim());
  if (filters?.category?.trim()) params.set("category", filters.category.trim());
  const qs = params.toString();
  const path = qs ? `/api/notes?${qs}` : "/api/notes";
  return (await apiFetch<NoteListItem[]>(path)) ?? [];
}

export async function fetchNoteBySlug(slug: string, token?: string): Promise<NoteDetail | null> {
  return await apiFetch<NoteDetail>(`/api/notes/${encodeURIComponent(slug)}`, token);
}

export async function fetchComments(noteId: string): Promise<Comment[]> {
  return (await apiFetch<Comment[]>(`/api/comments?noteId=${encodeURIComponent(noteId)}`)) ?? [];
}
