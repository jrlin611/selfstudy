import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="runoob-footer mt-auto">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm text-zinc-600 md:grid-cols-2">
        <div>
          <h3 className="mb-2 font-semibold text-zinc-800">站点信息</h3>
          <p>· <Link href="/about">关于我们</Link></p>
          <p>· <Link href="/disclaimer">免责声明</Link></p>
          <p>· <Link href="/notes">文章归档</Link></p>
        </div>
        <div>
          <h3 className="mb-2 font-semibold text-zinc-800">关注微信</h3>
          <p>扫码获取更新提醒</p>
          <div className="mt-2 h-16 w-16 rounded border bg-zinc-100 text-center text-xs leading-[64px] text-zinc-500">QR</div>
        </div>
      </div>
      <div className="border-t px-4 py-4 text-center text-xs text-zinc-500">
        Copyright © 2013-2026 自学笔记 All Rights Reserved.
      </div>
    </footer>
  );
}
