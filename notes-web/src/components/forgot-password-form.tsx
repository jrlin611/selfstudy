"use client";

import Link from "next/link";
import { useState } from "react";
import { API_BASE } from "@/lib/api-client";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/forgot_password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const d = await res.json();
      const parts = [d.message || d.error || "请求已提交"];
      if (d.dev_reset_url) {
        parts.push(`开发环境重置链接：${d.dev_reset_url}`);
      }
      setMsg(parts.join("\n"));
    } catch {
      setMsg("请求失败，请确认后端已启动");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-10 w-full max-w-md rounded bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">忘记密码</h1>
      <p className="mb-3 text-sm text-zinc-600">输入注册邮箱，我们会发送重置密码链接。</p>
      <input
        className="mb-3 w-full rounded border p-2"
        placeholder="邮箱"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {msg && <p className="mb-3 whitespace-pre-line text-sm text-zinc-700">{msg}</p>}
      <button disabled={loading} className="w-full rounded bg-black px-3 py-2 text-white disabled:opacity-60">
        {loading ? "提交中..." : "发送重置邮件"}
      </button>
      <p className="mt-3 text-sm">想起密码了？<Link href="/login" className="underline">去登录</Link></p>
    </form>
  );
}
