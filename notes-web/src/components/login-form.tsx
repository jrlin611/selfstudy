"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const r = await login(email, password);
    if (!r.ok) { setError(r.error || "登录失败"); return; }
    router.push("/notes");
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-10 w-full max-w-md rounded bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">登录</h1>
      <input className="mb-3 w-full rounded border p-2" placeholder="邮箱" value={email} onChange={(e)=>setEmail(e.target.value)} />
      <input className="mb-3 w-full rounded border p-2" type="password" placeholder="密码" value={password} onChange={(e)=>setPassword(e.target.value)} />
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <button className="w-full rounded bg-black px-3 py-2 text-white">登录</button>
      <div className="mt-3 flex items-center justify-between text-sm">
        <p>没有账号？<Link href="/register" className="underline">去注册</Link></p>
        <Link href="/forgot-password" className="underline">忘记密码？</Link>
      </div>
    </form>
  );
}
