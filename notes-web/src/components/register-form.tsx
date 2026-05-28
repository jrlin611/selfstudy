"use client";
import Link from "next/link";
import { useState } from "react";
import { API_BASE } from "@/lib/api-client";

export function RegisterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/signup`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, password }) });
    const d = await res.json();
    setMsg(d.message || d.error || "完成");
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-10 w-full max-w-md rounded bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">注册</h1>
      <input className="mb-3 w-full rounded border p-2" placeholder="昵称" value={name} onChange={(e)=>setName(e.target.value)} />
      <input className="mb-3 w-full rounded border p-2" placeholder="邮箱" value={email} onChange={(e)=>setEmail(e.target.value)} />
      <input className="mb-3 w-full rounded border p-2" type="password" placeholder="密码（至少8位）" value={password} onChange={(e)=>setPassword(e.target.value)} />
      {msg && <p className="mb-3 text-sm text-zinc-600">{msg}</p>}
      <button className="w-full rounded bg-black px-3 py-2 text-white">注册</button>
      <p className="mt-3 text-sm">已有账号？<Link href="/login" className="underline">去登录</Link></p>
    </form>
  );
}
