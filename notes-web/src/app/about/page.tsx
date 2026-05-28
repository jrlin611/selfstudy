import Link from "next/link";

const FEATURES = [
  { title: "零门槛入门", desc: "从基础概念到可运行示例，按需学习、快速上手。" },
  { title: "在线实例驱动", desc: "知识点配合示例内容，强调实践与理解同步。" },
  { title: "内容持续更新", desc: "覆盖前后端、数据库、工程化与 AI 学习方向。" },
  { title: "全栈学习路径", desc: "围绕真实开发流程整理从入门到进阶的路径。" },
];

const STACKS = [
  "Python / 数据科学",
  "JavaScript / TypeScript",
  "SQL / MySQL",
  "C / C++",
  "Linux / 工程化",
  "AI Agent / LLM 应用",
];

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-600">About Us</p>
        <h1 className="mt-2 text-3xl font-bold text-zinc-900">EDA 自学笔记</h1>
        <p className="mt-2 text-lg text-zinc-600">学的不仅是技术，更是梦想。</p>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-600">
          我们希望把复杂知识整理成可以直接上手的学习笔记与实践路径，让每一个热爱学习的人都能从第一行代码开始，逐步建立完整的工程思维。
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/notes" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
            开始学习
          </Link>
          <Link href="/disclaimer" className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">
            了解站点规则
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-bold text-zinc-900">什么是 EDA 自学笔记？</h2>
        <p className="mt-3 text-sm leading-7 text-zinc-600">
          这是一个面向中文学习者的技术学习与参考站点。我们提供结构化笔记、代码片段、章节折叠阅读和评论讨论，帮助你高效复盘与持续积累。
        </p>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {FEATURES.map((f) => (
            <article key={f.title} className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <h3 className="text-base font-semibold text-zinc-800">{f.title}</h3>
              <p className="mt-1 text-sm leading-6 text-zinc-600">{f.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-bold text-zinc-900">覆盖的学习方向</h2>
        <p className="mt-3 text-sm leading-7 text-zinc-600">
          从编程语言到数据库，从系统基础到 AI 方向，我们将持续补充可落地的学习内容。
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {STACKS.map((s) => (
            <span key={s} className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-700">
              {s}
            </span>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-gradient-to-r from-zinc-900 to-zinc-800 p-8 text-white shadow-sm">
        <h2 className="text-2xl font-bold">从入门到进阶，从这里开始。</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-zinc-200">
          无论你是刚开始接触编程，还是正在探索 AI 新方向，都欢迎把这里当作长期学习和技术查阅的起点。
        </p>
        <p className="mt-4 text-sm text-zinc-300">技术这条路没有终点，只有不断刷新的起点。</p>
      </section>
    </div>
  );
}
