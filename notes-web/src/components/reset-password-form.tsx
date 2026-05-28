"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { API_BASE } from "@/lib/api-client";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useMemo(() => (searchParams.get("token") || "").trim(), [searchParams]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setError("");
    if (!token) {
      setError("链接缺少 token，请重新申请重置密码邮件");
      return;
    }
    if (password.length < 8) {
      setError("密码至少 8 位");
      return;
    }
    if (password !== confirmPassword) {
      setError("两次输入密码不一致");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/reset_password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "重置失败");
        return;
      }
      setMsg(d.message || "重置成功");
      setTimeout(() => router.push("/login"), 800);
    } catch {
      setError("请求失败，请确认后端已启动");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-10 w-full max-w-md rounded bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">重置密码</h1>
      <input
        className="mb-3 w-full rounded border p-2"
        type="password"
        placeholder="新密码（至少8位）"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <input
        className="mb-3 w-full rounded border p-2"
        type="password"
        placeholder="确认新密码"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
      />
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      {msg && <p className="mb-3 text-sm text-green-700">{msg}</p>}
      <button disabled={loading} className="w-full rounded bg-black px-3 py-2 text-white disabled:opacity-60">
        {loading ? "提交中..." : "确认重置"}
      </button>
      <p className="mt-3 text-sm">返回<Link href="/login" className="underline">登录</Link></p>
    </form>
  );
}
