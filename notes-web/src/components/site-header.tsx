"use client";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";

export function SiteHeader() {
  const { user, logout } = useAuth();
  return (
    <header className="runoob-topbar border-b border-[#86a66f]">
      <div className="mx-auto max-w-6xl px-4 py-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="shrink-0 text-xl font-bold">EDA 自学笔记</Link>

          <nav className="ml-auto flex shrink-0 items-center gap-4 text-sm font-medium">
            {user ? (
              <>
                <span className="text-white/90">{user.name || user.email}</span>
                <button onClick={logout} className="rounded border border-white/40 px-2 py-1">退出</button>
              </>
            ) : (
              <>
                <Link href="/login">登录</Link>
                <Link href="/register">注册</Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
