import Link from "next/link";

export function LeftSidebar({
  activeCategory,
  categories,
  q,
}: {
  activeCategory?: string;
  categories: string[];
  q?: string;
}) {
  const itemClass = (key?: string) =>
    `block rounded px-2 py-1 transition ${
      activeCategory === key
        ? "bg-[#96b97d]/15 text-[#5d7f45] font-semibold"
        : "hover:bg-zinc-100"
    }`;

  return (
    <aside className="w-56 shrink-0 rounded bg-white p-4 shadow-sm">
      <h3 className="mb-2 font-semibold">分类</h3>
      <ul className="space-y-1 text-sm text-zinc-600">
        <li><Link href="/notes" className={itemClass(undefined)}>全部笔记</Link></li>
        {categories.map((category) => (
          <li key={category}>
            <Link
              href={{ pathname: "/notes", query: { ...(q ? { q } : {}), cat: category } }}
              className={itemClass(category)}
            >
              {category}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
