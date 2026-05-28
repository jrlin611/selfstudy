import type { Note } from "@/lib/types";
import { NoteCard } from "@/components/note-card";

export function CategorySection({ category, notes }: { category: string; notes: Note[] }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-xl font-bold">{category}</h2>
      <div className="grid gap-3 md:grid-cols-2">{notes.map((n) => <NoteCard key={n.id} note={n} />)}</div>
    </section>
  );
}
