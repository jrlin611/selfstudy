import { API_BASE, TOKEN_COOKIE } from "@/lib/env";
import type { Comment, NoteBlock } from "@/lib/types";

export { API_BASE, TOKEN_COOKIE };

export type ApiUser = { email: string; name?: string | null; role: string; isPaid: boolean };
export type NoteListItem = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  publishedAt: string;
  matchSnippet?: string | null;
};
export type NoteDetail = NoteListItem & { courseLink?: string | null; hasAccess: boolean; blocks: NoteBlock[] };
export type { Comment };
