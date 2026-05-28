export function DocSidebar({ items }: { items: { id: string; text: string; level: number }[] }) {
  if (!items.length) return null;
  return (
    <aside className="w-56 shrink-0 rounded bg-white p-4 shadow-sm">
      <h3 className="mb-2 font-semibold">目录</h3>
      <ul className="space-y-1 text-sm text-zinc-600">
        {items.map((i) => <li key={i.id}><a href={`#${i.id}`}>{i.text}</a></li>)}
      </ul>
    </aside>
  );
}
