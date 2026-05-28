export type NoteBlock =
  | { type: "heading"; level: number; text: string; id?: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; language?: string; code: string }
  | { type: "image"; src: string; alt?: string }
  | { type: "toggle"; title: string; id?: string; children?: NoteBlock[] }
  | { type: "list"; style?: string; items: string[] };

export type Note = {
  id: string;
  slug: string;
  title: string;
  description: string;
  matchSnippet?: string | null;
  category: string;
  status: "PUBLISHED";
  blocks: NoteBlock[];
  courseLink?: string | null;
  publishedAt: string;
};

export type Comment = {
  id: string;
  noteId: string;
  parentId?: string | null;
  userName: string;
  replyToUserName?: string | null;
  content: string;
  createdAt: string;
};
